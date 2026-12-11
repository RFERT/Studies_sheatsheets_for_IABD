---
title: Le processeur — caches, multicœur, SIMD, fabrication et failles matérielles
subtitle: La hiérarchie mémoire qui nourrit les cœurs, le parallélisme sous toutes ses formes, la fabrication des puces, et ce que Spectre et Meltdown ont révélé.
domains: DATA, IA
tags: processeur, cache, L1, L2, L3, ligne de cache, localité spatiale, localité temporelle, cohérence de cache, MESI, faux partage, multicœur, SMT, Hyper-Threading, cœurs hybrides, big.LITTLE, SIMD, SSE, AVX, AVX-512, NEON, vectorisation, wafer, finesse de gravure, chiplets, TDP, turbo, throttling, Spectre, Meltdown, canal auxiliaire
niveau: Intermédiaire
duree: 80 min
objectifs: Expliquer la hiérarchie de caches et ses ordres de grandeur ; exploiter la localité spatiale et temporelle (mesures NumPy à l'appui) ; comprendre la cohérence de cache et le faux partage ; distinguer cœurs, SMT et cœurs hybrides ; relier SIMD et vectorisation ; décrire fabrication, finesse de gravure, chiplets, TDP, turbo et throttling ; expliquer le principe de Spectre et Meltdown.
---

::: goal Prérequis
- [[Cours/processeur/md/0-cycle-ipc-pipeline|Module 1]] : cycle, IPC, pipeline, spéculation.
- [[Cours/systemes-exploitation/md/1-memoire-concurrence|Mémoire virtuelle]] et [[Cours/performance/md/1-vectorisation-cache-parallelisme|vectorisation]] utiles.
:::

## 1. La hiérarchie de caches

Un cœur peut traiter plusieurs instructions par cycle, mais lire la mémoire vive prend environ **100 ns**, soit **plusieurs centaines de cycles**. Sans intermédiaire, le processeur passerait son temps à attendre. Les **caches** sont de petites mémoires **SRAM** très rapides, intégrées à la puce, qui gardent les données récemment ou prochainement utilisées.

| Niveau | Taille typique (2025) | Latence approximative | Partage |
| --- | --- | --- | --- |
| registres | quelques centaines d'octets | < 1 ns (1 cycle) | par cœur |
| **L1** (données + instructions séparés) | 32 à 64 Kio chacun | ≈ 1 ns (4-5 cycles) | par cœur |
| **L2** | 1 à 3 Mio | ≈ 3-5 ns (≈ 12-15 cycles) | par cœur (ou paire de cœurs) |
| **L3** | 16 à 128 Mio | ≈ 10-20 ns (≈ 40-60 cycles) | partagé entre les cœurs |
| **RAM** (DRAM) | 8 à 512 Gio | ≈ 80-100 ns | toute la machine |
| **SSD NVMe** | To | ≈ 50-100 µs | — |

Pour se représenter ces écarts : si un accès au L1 durait **une seconde**, un accès à la RAM durerait près de **deux minutes**, et une lecture sur SSD environ **une journée**.

Les données circulent entre la RAM et les caches par **lignes de cache** de **64 octets** : lire un seul octet rapatrie toute la ligne. Les caches fonctionnent parce que les programmes ont de la **localité** :

- **temporelle** : une donnée utilisée sera probablement réutilisée bientôt (variable de boucle, petit dictionnaire) ;
- **spatiale** : les données voisines seront probablement utilisées bientôt (parcours d'un tableau).

Le processeur **précharge** aussi (*prefetch*) les lignes suivantes quand il détecte un parcours régulier.

### Mesurer l'effet de la localité

```python
import time
import numpy as np

a = np.random.default_rng(0).random((4000, 4000))      # 128 Mo, stocké ligne par ligne (ordre C)

def chrono(f):
    debut = time.perf_counter(); f(); return time.perf_counter() - debut

t_lignes = min(chrono(lambda: [a[i, :].sum() for i in range(a.shape[0])]) for _ in range(3))
t_colonnes = min(chrono(lambda: [a[:, j].sum() for j in range(a.shape[1])]) for _ in range(3))
print(f"par lignes   : {t_lignes * 1e3:.0f} ms (lecture contiguë, lignes de cache pleinement utilisées)")
print(f"par colonnes : {t_colonnes * 1e3:.0f} ms (saut de 32 000 octets entre deux éléments)")
print(f"ordre mémoire : C={a.flags['C_CONTIGUOUS']}, F={a.flags['F_CONTIGUOUS']}")
```

En ordre C (ligne par ligne, celui de NumPy par défaut), deux éléments successifs d'une **colonne** sont séparés de 4 000 × 8 = 32 000 octets : chaque accès rapatrie une ligne de 64 octets dont on n'utilise que 8. Le même calcul est **plusieurs fois plus lent**. Leçons : parcourir les données dans l'ordre où elles sont rangées ; un format **colonnaire** (Parquet, Arrow, pandas, Polars) est rapide pour les agrégations par colonne précisément pour cette raison.

Un petit simulateur montre le même phénomène avec le **taux de succès** (*hit rate*) d'un cache :

```python
def taux_succes(adresses, taille_ligne=64, nb_lignes=512):
    """Cache à correspondance directe : chaque ligne mémoire va dans un seul emplacement possible."""
    cache = [None] * nb_lignes
    succes = 0
    for adr in adresses:
        ligne = adr // taille_ligne
        place = ligne % nb_lignes
        if cache[place] == ligne:
            succes += 1
        else:
            cache[place] = ligne                        # échec : on charge la ligne
    return succes / len(adresses)

n = 100_000
print(f"séquentiel (pas de 8 o)   : {taux_succes(range(0, 8 * n, 8)):.1%}")        # 7 succès sur 8
print(f"pas de 64 o (1 par ligne) : {taux_succes(range(0, 64 * n, 64)):.1%}")
print(f"petit tableau relu 10 fois: {taux_succes(list(range(0, 8 * 2000, 8)) * 10):.1%}")   # localité temporelle
```

## 2. Plusieurs cœurs : cohérence et faux partage

Un processeur **multicœur** contient plusieurs cœurs complets, chacun avec ses L1 et L2. Si deux cœurs gardent une copie de la même ligne et que l'un la modifie, l'autre ne doit plus lire l'ancienne valeur : un **protocole de cohérence** (famille **MESI** : Modifiée, Exclusive, Partagée, Invalide) invalide automatiquement les copies périmées.

Ce mécanisme a un coût caché, le **faux partage** (*false sharing*) : deux threads modifient deux variables **différentes** qui se trouvent dans la **même ligne** de 64 octets. La ligne fait alors des allers-retours incessants entre les caches des deux cœurs, et le programme parallèle peut devenir plus lent que la version séquentielle. Le remède consiste à séparer (aligner) les données écrites par des threads différents, ou à accumuler localement puis fusionner.

## 3. SMT et cœurs hybrides

| Technique | Principe | Gain typique |
| --- | --- | --- |
| **Multicœur** | plusieurs cœurs complets | presque linéaire si le programme est bien parallèle (voir Amdahl) |
| **SMT** (*Simultaneous MultiThreading*, Hyper-Threading chez Intel) | un cœur présente **deux** threads matériels qui partagent ses unités d'exécution : quand l'un attend la mémoire, l'autre utilise les unités libres | de l'ordre de 10 à 30 % selon la charge ; parfois nul ou négatif |
| **Cœurs hybrides** (big.LITTLE d'ARM, cœurs P/E d'Intel depuis 2021) | des cœurs **performants** et des cœurs **efficaces** (plus petits, plus économes) sur la même puce ; l'OS place les tâches selon leur besoin | autonomie (téléphones, portables) et débit multitâche |

Un processeur annoncé « 8 cœurs / 16 threads » a 8 cœurs physiques avec SMT. Pour un calcul numérique intensif (NumPy, scikit-learn), régler le nombre de threads sur le nombre de **cœurs physiques** donne souvent de meilleurs résultats que sur le nombre de threads logiques. `os.cpu_count()` renvoie le nombre de processeurs **logiques**.

## 4. SIMD : une instruction, plusieurs données

Les instructions **SIMD** (*Single Instruction, Multiple Data*) traitent un **vecteur** de valeurs en une seule instruction, grâce à de larges registres :

| Extension | Largeur des registres | float32 par instruction |
| --- | --- | --- |
| SSE (x86, 1999) | 128 bits | 4 |
| AVX / AVX2 (x86, 2011-2013) | 256 bits | 8 |
| AVX-512 (x86) | 512 bits | 16 |
| NEON (ARM) | 128 bits | 4 |
| SVE / SVE2 (ARM), RVV (RISC-V) | longueur variable | selon l'implémentation |

Une addition de deux tableaux de 1 000 float32 peut ainsi demander 125 instructions AVX2 au lieu de 1 000 instructions scalaires. C'est l'une des raisons pour lesquelles NumPy, les bibliothèques d'algèbre linéaire (BLAS : OpenBLAS, MKL) et les moteurs comme DuckDB ou Polars sont si rapides : leurs boucles en C, C++ ou Rust sont **vectorisées**, alors qu'une boucle Python traite un nombre à la fois. Les instructions spécialisées pour l'IA (AMX d'Intel, extensions de produit matriciel d'ARM) poussent l'idée jusqu'à des **tuiles** de matrices.

## 5. Fabrication, consommation et chaleur

Les puces sont fabriquées sur des **galettes** (*wafers*) de silicium de 300 mm de diamètre, par photolithographie : la lumière (ultraviolet extrême, EUV, à 13,5 nm de longueur d'onde, pour les finesses les plus avancées) grave les motifs couche après couche. Une galette porte des dizaines à des centaines de puces ; une partie est défectueuse (**rendement**), d'autant plus que la puce est grande.

| Notion | À savoir |
| --- | --- |
| **Finesse de gravure** (« 5 nm », « 3 nm », « 18A ») | désormais une **appellation commerciale** de génération de procédé, qui ne correspond plus à une dimension physique précise du transistor ; plus fin = plus de transistors, moins de consommation à performance égale |
| **Fonderies** | TSMC (Taïwan) fabrique pour Apple, AMD, NVIDIA, Qualcomm ; Samsung ; Intel fabrique aussi pour lui-même et pour d'autres ; ASML (Pays-Bas) est le seul fournisseur de machines EUV |
| **Chiplets** | au lieu d'une grande puce monolithique (rendement faible), plusieurs petites puces assemblées dans un même boîtier (AMD Ryzen et EPYC depuis 2019, Apple M Ultra, Intel Core Ultra) ; meilleurs rendements, mélange de procédés |
| **TDP** (*Thermal Design Power*) | puissance thermique que le système de refroidissement doit pouvoir évacuer en charge soutenue ; ce n'est pas une consommation maximale |
| **Turbo** | le processeur monte au-dessus de sa fréquence de base tant que la température, la puissance et le courant le permettent |
| **Throttling** | baisse de fréquence imposée quand la puce atteint sa limite de température (souvent autour de 95 à 105 °C) : un portable mal refroidi perd une grande partie de ses performances en charge longue |

Pour un entraînement ou un calcul long, c'est la performance **soutenue** qui compte, pas le pic de quelques secondes : surveiller fréquence et température (voir le cours Diagnostic).

## 6. Spectre et Meltdown

Révélées en **janvier 2018**, ces failles touchent la **microarchitecture** elle-même, sur presque tous les processeurs de deux décennies.

- L'exécution **spéculative** (module 1) exécute des instructions qui seront ensuite annulées : leurs résultats architecturaux disparaissent…
- … mais pas leurs **traces microarchitecturales** : une ligne de cache chargée pendant la spéculation **reste** dans le cache.
- En mesurant le **temps d'accès** à différentes adresses (rapide = en cache), un attaquant déduit quelle donnée a été lue spéculativement : c'est une **attaque par canal auxiliaire** (*side channel*).

| Faille | Principe |
| --- | --- |
| **Meltdown** (CVE-2017-5754) | sur certains processeurs (Intel notamment), une lecture de la mémoire du **noyau** depuis un programme utilisateur était exécutée spéculativement avant que le contrôle de droits ne l'annule ; corrigé par l'isolation des tables de pages du noyau (KPTI) puis dans le matériel |
| **Spectre** (CVE-2017-5753, 5715) | on « entraîne » le prédicteur de branchement pour qu'un programme victime exécute spéculativement un chemin qui lit ses propres secrets ; plus difficile à corriger, des variantes continuent d'apparaître |

Les correctifs (microcode, noyau, compilateurs, navigateurs) ont parfois coûté quelques pour cent de performance sur les charges riches en appels système. Leçon : les optimisations de performance peuvent créer des failles, et la frontière matériel/logiciel fait partie de la surface d'attaque (voir le cours Cybersécurité).

::: quiz Quiz 2.1 — Localité
Pourquoi sommer les colonnes d'un grand tableau NumPy en ordre C (`a[:, j].sum()` pour chaque j) est-il plus lent que sommer ses lignes ?

- [ ] Parce que les colonnes contiennent plus d'éléments
- [x] Parce que les éléments d'une colonne ne sont pas contigus en mémoire : chaque accès charge une ligne de cache de 64 octets dont on n'utilise qu'un élément
- [ ] Parce que NumPy ne sait pas sommer les colonnes
- [ ] Parce que le processeur ne précharge jamais rien
  > En ordre C, une ligne du tableau est contiguë ; deux éléments d'une colonne sont séparés de toute une ligne. On gâche la **localité spatiale**. `a.sum(axis=0)` est en revanche optimisé par NumPy, qui parcourt la mémoire dans le bon ordre.
:::

::: quiz Quiz 2.2 — Faux partage
Quatre threads incrémentent chacun leur propre compteur, rangés dans un tableau de 4 entiers de 8 octets. Le programme ne s'accélère pas avec les threads. Cause probable ?

- [ ] Les entiers de 8 octets sont trop petits
- [x] Le faux partage : les quatre compteurs sont dans la même ligne de cache de 64 octets, qui fait des allers-retours entre les cœurs à chaque écriture
- [ ] Le prédicteur de branchement
- [ ] Le SIMD est désactivé
  > Les variables sont différentes, mais la cohérence de cache travaille au niveau de la **ligne**. Espacer les compteurs de 64 octets (remplissage), ou accumuler dans des variables locales et additionner à la fin, supprime le problème.
:::

::: quiz Quiz 2.3 — Spectre
Sur quel mécanisme repose fondamentalement la famille d'attaques Spectre ?

- [ ] Un mot de passe faible
- [ ] Un dépassement de tampon dans le noyau
- [x] L'exécution spéculative, qui laisse des traces dans les caches, mesurables par le temps d'accès (canal auxiliaire)
- [ ] Une faille du protocole TLS
  > Les résultats des instructions spéculatives sont annulés, mais l'état du cache ne l'est pas. Mesurer finement des temps d'accès suffit pour faire « fuir » des données qu'on n'a pas le droit de lire.
:::

::: exo Exercice 2 — Choisir un processeur pour un poste data
Tu dois choisir entre deux processeurs de bureau pour un poste qui fait du pandas/Polars, de l'entraînement scikit-learn et des compilations : A (8 cœurs / 16 threads, 5,4 GHz en turbo, 32 Mo de L3, AVX-512) et B (16 cœurs dont 8 P et 8 E / 24 threads, 5,2 GHz en turbo, 36 Mo de L3, AVX2). Analyse les critères pertinents et indique ce que tu mesurerais pour décider.
?? Voir la solution
Critères :

- **Parallélisme de la charge** : la compilation, les forêts aléatoires (`n_jobs=-1`) et Polars exploitent bien de nombreux cœurs, ce qui favorise B. pandas reste en grande partie monothread : la performance d'**un** cœur compte (IPC × fréquence, très proches ici).
- **SIMD** : AVX-512 peut accélérer certains calculs numériques (bibliothèques qui l'exploitent : certaines opérations NumPy, BLAS, bases de données en colonnes), ce qui avantage A, mais le gain dépend fortement du logiciel.
- **Caches** : L3 comparables ; un L3 plus gros aide les jointures et agrégations dont les données de travail tiennent presque en cache.
- **Cœurs hybrides** : les cœurs E de B augmentent le débit, mais l'ordonnanceur de l'OS doit bien placer les threads ; certaines bibliothèques répartissent le travail en parts égales, et les cœurs E plus lents ralentissent alors l'ensemble.
- **Thermique** : le TDP et le refroidissement déterminent la performance **soutenue** sur un entraînement de 30 minutes.

Méthode de décision : mesurer sur **ses propres charges** (comme vu dans le cours Performance), avec des tests publiés reproduisant des charges proches (compilation, NumPy, Polars, scikit-learn), plutôt que de comparer des fiches techniques. Sans données, B est généralement le meilleur choix pour un mélange de charges parallèles ; A pour du calcul vectorisé spécifique qui exploite AVX-512.
:::

::: culture Repères
- **1965** : Gordon Moore observe que le nombre de transistors par puce double à intervalles réguliers (tous les deux ans, selon sa révision de 1975) : c'est la **loi de Moore**. **1968** : l'IBM System/360 modèle 85 introduit le premier cache commercial.
- **1971** : l'Intel 4004 compte 2 300 transistors ; les plus grosses puces actuelles en comptent plus de 100 milliards. **2002** : Hyper-Threading sur le Pentium 4 ; **2005** : premiers processeurs double cœur grand public ; **2011** : ARM big.LITTLE.
- **2018** : publication de Spectre et Meltdown (Jann Horn de Google Project Zero, et des équipes universitaires de Graz, Pennsylvanie, Adélaïde, entre autres).

Ressources : [Latency numbers every programmer should know](https://colin-scott.github.io/personal_website/research/interactive_latency.html), [Ulrich Drepper, *What Every Programmer Should Know About Memory*](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf), [Site officiel Meltdown et Spectre](https://meltdownattack.com/), [WikiChip](https://en.wikichip.org/), [TSMC : technologies de procédés](https://www.tsmc.com/english/dedicatedFoundry/technology/logic).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Caches | L1 (≈ 1 ns), L2, L3 partagé (≈ 10-20 ns), RAM (≈ 100 ns) ; lignes de 64 octets ; localité temporelle et spatiale ; préchargement |
| Pratique | parcourir dans l'ordre de stockage ; formats colonnaires pour les agrégations |
| Multicœur | cohérence MESI ; faux partage à éviter |
| SMT, hybrides | 2 threads par cœur (gain partiel) ; cœurs P/E ; threads de calcul = cœurs physiques |
| SIMD | SSE, AVX, AVX-512, NEON ; ce qui rend NumPy, BLAS, Polars rapides |
| Fabrication | wafers, EUV, « nm » commerciaux, chiplets ; TDP, turbo, throttling, performance soutenue |
| Failles | Spectre et Meltdown : spéculation + traces dans le cache + mesure du temps |

## 🔗 Voir aussi

- **Matière** : [[Cours/processeur/Index Processeur|Index Le processeur]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/processeur/md/0-cycle-ipc-pipeline|Cycle d'instruction, IPC et pipeline]]
- **Liens** : [[Cours/memoire-vive/Index Mémoire vive|La mémoire vive]] · [[Cours/gpu/Index GPU|GPU et accélérateurs]] · [[Cours/performance/Index Performance|Performance]] · [[Cours/cybersecurite/Index Cybersécurité|Cybersécurité]]
