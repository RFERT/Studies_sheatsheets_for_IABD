---
title: La mémoire vive — timings, bande passante, ECC et mémoire virtuelle
subtitle: Lire une fiche technique de barrette, calculer débit et latence, comprendre les canaux, la mémoire unifiée, la correction d'erreurs, le swap et les autres mémoires de la machine.
domains: DATA, IA
tags: mémoire vive, fréquence, MT/s, timings, CAS latency, CL, latence, bande passante, dual channel, quad channel, contrôleur mémoire, XMP, EXPO, mémoire unifiée, Apple Silicon, ECC, code de Hamming, SECDED, mémoire virtuelle, swap, OOM, ROM, flash NOR, firmware
niveau: Intermédiaire
duree: 70 min
objectifs: Convertir des timings en nanosecondes et calculer une bande passante théorique ; expliquer l'intérêt des canaux multiples et du contrôleur mémoire intégré ; comprendre la mémoire unifiée ; implémenter un code de Hamming correcteur d'erreurs et expliquer l'ECC ; relier RAM, mémoire virtuelle et swap ; situer ROM, flash NOR et firmware.
---

::: goal Prérequis
- [[Cours/memoire-vive/md/0-cellules-organisation-generations|Module 1]] : cellules, organisation, générations.
- [[Cours/systemes-exploitation/md/1-memoire-concurrence|Mémoire virtuelle]] (rappelée ici).
:::

## 1. Fréquence et timings : la latence

Une barrette est vendue par exemple comme « DDR5-6000 CL30-36-36-76 ». Les **timings** sont des nombres de **cycles d'horloge** :

| Timing | Signification |
| --- | --- |
| **CL** (*CAS Latency*) | cycles entre la commande de lecture d'une colonne et l'arrivée des données (rangée déjà ouverte) |
| **tRCD** | cycles entre l'ouverture d'une rangée (ACTIVATE) et la lecture possible d'une colonne |
| **tRP** | cycles pour refermer une rangée (PRECHARGE) |
| **tRAS** | durée minimale pendant laquelle une rangée reste ouverte |

Un cycle d'horloge dure \(2000 / \text{MT/s}\) nanosecondes (la DDR transfère deux fois par cycle). La **latence réelle** d'un CL vaut donc :

\[ t_{CL}\,(\text{ns}) = \frac{CL \times 2000}{\text{vitesse en MT/s}} \]

```python
def latence_ns(cl, mts):
    return cl * 2000 / mts

for nom, cl, mts in [("DDR4-2400 CL17", 17, 2400), ("DDR4-3200 CL16", 16, 3200),
                     ("DDR5-4800 CL40", 40, 4800), ("DDR5-6000 CL30", 30, 6000)]:
    print(f"{nom:15} → {latence_ns(cl, mts):5.2f} ns")
```

Comparer des CL bruts n'a pas de sens : une DDR5-6000 CL30 a exactement la **même** latence CAS (10 ns) qu'une DDR4-3200 CL16, malgré un CL presque deux fois plus élevé. Les premières DDR5 (4800 CL40, soit 16,7 ns) étaient en revanche un peu **plus lentes** en latence que la bonne DDR4, tout en offrant plus de débit. La latence absolue de la DRAM stagne autour de 10 à 15 ns pour le CAS (et de 70 à 100 ns pour un accès complet vu du processeur, contrôleur et caches compris) depuis vingt ans : ce sont le **débit** et la **capacité** qui progressent.

## 2. La bande passante

\[ \text{débit théorique} = \text{MT/s} \times \text{largeur du bus (octets)} \times \text{nombre de canaux} \]

Un canal DDR fait 64 bits, soit 8 octets (en DDR5, deux sous-canaux de 32 bits par barrette, mais 64 bits au total).

```python
def bande_passante_go_s(mts, largeur_bits=64, canaux=1):
    return mts * 1e6 * (largeur_bits / 8) * canaux / 1e9

print(f"DDR4-3200, 1 canal      : {bande_passante_go_s(3200):6.1f} Go/s")
print(f"DDR4-3200, 2 canaux     : {bande_passante_go_s(3200, canaux=2):6.1f} Go/s")
print(f"DDR5-6000, 2 canaux     : {bande_passante_go_s(6000, canaux=2):6.1f} Go/s")
print(f"DDR5-6400, 12 canaux    : {bande_passante_go_s(6400, canaux=12):6.1f} Go/s  (serveur)")
print(f"LPDDR5X-8533, bus 128 b : {bande_passante_go_s(8533, largeur_bits=128):6.1f} Go/s  (portable)")
print(f"GDDR7 32 Gbit/s, 256 b  : {bande_passante_go_s(32000, largeur_bits=256):6.1f} Go/s  (carte graphique)")
```

### Les canaux

Un processeur de bureau a généralement **deux canaux** mémoire ; il faut **une barrette par canal** (en suivant le manuel de la carte mère : souvent les emplacements A2 et B2) pour doubler le débit. Une seule barrette de 32 Go est **plus lente** que deux barrettes de 16 Go pour les charges sensibles au débit (graphique intégré, calcul vectorisé, IA locale). Les processeurs de serveur ont 8 à 12 canaux, d'où leur supériorité pour les traitements analytiques en mémoire.

### Le contrôleur mémoire et les profils

Le **contrôleur mémoire**, autrefois dans le chipset de la carte mère, est **intégré au processeur** depuis l'AMD Athlon 64 (2003) et l'Intel Core i7 « Nehalem » (2008) : la latence a fortement baissé. À l'achat, une barrette « DDR5-6000 » fonctionne souvent par défaut à une vitesse standard plus basse (4 800 ou 5 600 MT/s) : il faut activer son **profil** dans l'UEFI, **XMP** (Intel) ou **EXPO** (AMD), pour atteindre la vitesse annoncée (voir le cours Monter un PC).

## 3. La mémoire unifiée

Sur un PC classique, le processeur a sa RAM (DDR) et la carte graphique sa VRAM (GDDR) : pour calculer sur GPU, il faut **copier** les données de l'une à l'autre à travers le bus PCIe.

Dans une **architecture à mémoire unifiée** (puces Apple M, consoles PlayStation 5 et Xbox Series, nombreux processeurs de téléphone), CPU, GPU et NPU partagent **la même** mémoire physique, à haut débit (de 100 Go/s à plus de 800 Go/s sur les puces haut de gamme), soudée tout près de la puce.

| Avantages | Limites |
| --- | --- |
| aucune copie entre CPU et GPU | mémoire **non extensible** (soudée) : choisir la capacité à l'achat |
| le GPU peut utiliser presque toute la RAM : un portable de 64 Go peut charger un modèle qui ne tiendrait pas dans une carte graphique de 16 Go | débit souvent inférieur à celui d'une carte graphique haut de gamme |
| consommation réduite | coût élevé des grandes capacités |

## 4. Corriger les erreurs : l'ECC

Les bits en mémoire peuvent s'inverser spontanément : particules cosmiques, rayonnement des matériaux, défaut de fabrication, Rowhammer. Une étude de Google (2009) sur ses serveurs a mesuré des taux d'erreurs bien plus élevés qu'on ne le pensait, concentrés sur certaines barrettes. Sur un serveur qui tourne des mois avec des centaines de gigaoctets, une erreur silencieuse peut corrompre une base de données ou un modèle.

La mémoire **ECC** (*Error-Correcting Code*) ajoute des bits de contrôle : typiquement **8 bits pour 64 bits de données**, qui permettent de **corriger** toute erreur sur un bit et de **détecter** les erreurs sur deux bits (**SECDED**). Le principe est celui des **codes de Hamming** :

```python
def hamming74_coder(d):
    """4 bits de données → 7 bits (positions 1 à 7 ; parités en positions 1, 2 et 4)."""
    d1, d2, d3, d4 = d
    p1 = d1 ^ d2 ^ d4                    # contrôle les positions 1, 3, 5, 7
    p2 = d1 ^ d3 ^ d4                    # contrôle les positions 2, 3, 6, 7
    p3 = d2 ^ d3 ^ d4                    # contrôle les positions 4, 5, 6, 7
    return [p1, p2, d1, p3, d2, d3, d4]

def hamming74_decoder(m):
    m = list(m)
    s1 = m[0] ^ m[2] ^ m[4] ^ m[6]
    s2 = m[1] ^ m[2] ^ m[5] ^ m[6]
    s3 = m[3] ^ m[4] ^ m[5] ^ m[6]
    position = s1 + 2 * s2 + 4 * s3      # le « syndrome » donne directement la position de l'erreur
    if position:
        m[position - 1] ^= 1             # correction
    return [m[2], m[4], m[5], m[6]], position

donnees = [1, 0, 1, 1]
mot = hamming74_coder(donnees)
for i in range(7):                       # on inverse chaque bit tour à tour : toujours corrigé
    abime = mot.copy(); abime[i] ^= 1
    corrige, pos = hamming74_decoder(abime)
    assert corrige == donnees and pos == i + 1
print("mot codé :", mot, "→ toutes les erreurs sur un bit sont corrigées")
```

Le **syndrome** (les trois bits de parité recalculés) donne directement, en binaire, la position du bit fautif. Un bit de parité global supplémentaire permet en plus de **détecter** (sans corriger) deux erreurs : c'est le SECDED utilisé par la mémoire ECC des serveurs.

| | ECC « système » (barrettes ECC) | ECC « sur la puce » (DDR5) |
| --- | --- | --- |
| Protège | le trajet puce → contrôleur et les données en mémoire | uniquement les cellules **à l'intérieur** de la puce |
| Signale les erreurs à l'OS | oui (journaux, alertes) | non |
| Où | serveurs, stations de travail (avec processeur et carte mère compatibles) | toute barrette DDR5 (pour compenser la densité) |

Une barrette DDR5 grand public n'est donc **pas** de la mémoire ECC au sens serveur. Pour un serveur de base de données ou un entraînement de plusieurs jours, l'ECC est fortement recommandée.

## 5. Quand la RAM manque : mémoire virtuelle et swap

Rappel du cours Systèmes d'exploitation : chaque processus voit un **espace d'adressage virtuel** ; le système le fait correspondre à la RAM physique **page par page** (4 Kio). Quand la RAM est pleine, il **évince** des pages vers le **swap** (fichier ou partition d'échange sur disque) et les relit au besoin.

| Situation | Symptôme | Que faire |
| --- | --- | --- |
| swap occasionnel de pages inutilisées | rien de visible | normal : la RAM libérée sert de cache disque |
| **écroulement** (*thrashing*) : la mémoire de travail dépasse la RAM | disque à 100 %, machine qui ne répond plus | réduire la charge (types de données, lecture par morceaux), ajouter de la RAM |
| plus de RAM **ni** de swap | l'**OOM killer** tue un processus (code 137 dans un conteneur) | idem ; fixer des limites mémoire réalistes |

Sur un SSD, le swap est bien plus rapide que sur un disque dur, mais reste environ **mille fois** plus lent que la RAM. Windows parle de **fichier d'échange** (`pagefile.sys`) ; macOS et Linux compressent aussi les pages en mémoire (zram, mémoire compressée) avant de recourir au disque.

## 6. Les autres mémoires de la machine

| Mémoire | Volatile ? | Rôle |
| --- | --- | --- |
| **ROM** (*Read-Only Memory*) au sens strict | non | gravée à la fabrication ; aujourd'hui surtout de petites ROM de démarrage dans les puces (*boot ROM*), point de départ de la chaîne de confiance |
| **flash NOR** (SPI) | non | petite puce (16 à 64 Mo) de la carte mère qui contient le **firmware UEFI** ; lecture rapide octet par octet, on peut y exécuter le code directement |
| **flash NAND** | non | stockage de masse (SSD, clés USB, téléphones) ; lecture par pages (voir le cours Stockage) |
| **CMOS / NVRAM** | sauvegardée par une pile ou en flash | réglages du firmware et horloge temps réel (voir le cours Carte mère) |

Le mot « ROM » est aujourd'hui souvent employé abusivement : on « flashe une ROM » sur un téléphone Android, alors qu'il s'agit d'une image système écrite en mémoire flash réinscriptible.

::: quiz Quiz 2.1 — Latence
Quelle barrette a la plus faible latence CAS absolue : DDR4-3600 CL18 ou DDR5-7200 CL34 ?

- [ ] DDR4-3600 CL18, car 18 < 34
- [x] DDR5-7200 CL34 : environ 9,4 ns contre 10 ns
- [ ] Elles sont identiques
- [ ] On ne peut pas comparer des générations différentes
  > \(18 \times 2000 / 3600 = 10\) ns ; \(34 \times 2000 / 7200 \approx 9{,}44\) ns. Comparer des CL bruts n'a de sens qu'à vitesse égale. Et la DDR5-7200 offre en plus deux fois plus de débit.
:::

::: quiz Quiz 2.2 — Canaux
Pourquoi installer 2 × 16 Go plutôt que 1 × 32 Go sur un PC de bureau bicanal ?

- [ ] Parce que les barrettes de 32 Go n'existent pas
- [x] Pour utiliser les deux canaux mémoire et doubler la bande passante théorique
- [ ] Pour avoir 64 Go au total
- [ ] Parce que l'ECC l'exige
  > Avec une seule barrette, un seul canal est actif : la capacité est la même, mais le débit est divisé par deux, ce qui pénalise le graphique intégré, le calcul vectorisé et l'IA locale.
:::

::: quiz Quiz 2.3 — ECC
Dans le code de Hamming (7,4), le syndrome recalculé vaut \(s_1 = 1, s_2 = 1, s_3 = 0\). Que fait le décodeur ?

- [ ] Il déclare le mot irrécupérable
- [x] Il inverse le bit en position 3 (\(1 + 2 \times 1 + 4 \times 0 = 3\)), qui est le premier bit de données
- [ ] Il inverse le bit en position 6
- [ ] Il ne fait rien, car la somme des syndromes est paire
  > Le syndrome lu en binaire (\(s_3 s_2 s_1 = 011\)) désigne la position fautive, ici 3. Un syndrome nul signifie « pas d'erreur détectée ».
:::

::: exo Exercice 2 — Dimensionner la mémoire d'une station data
Tu configures une station de travail pour des analyses pandas/Polars sur des fichiers Parquet de 20 Go (environ 60 Go une fois chargés en mémoire), et pour faire tourner localement un modèle de langage de 14 milliards de paramètres quantifié en 4 bits. Le processeur a 2 canaux DDR5 et 4 emplacements.

1. Quelle capacité recommander, en combien de barrettes ?
2. Quel débit mémoire théorique avec de la DDR5-5600, et quel débit de génération maximal pour le modèle ?
3. Faut-il de l'ECC ?
?? Voir la solution
```python
besoin_analyse = 60                       # Go en mémoire pour les DataFrames
modele = 14e9 * 0.5 / 1e9                 # 4 bits = 0,5 octet par paramètre → 7 Go
systeme_et_marges = 16                    # OS, navigateur, IDE, copies intermédiaires de pandas
print("besoin estimé ≈", besoin_analyse + modele + systeme_et_marges, "Go")

debit = 5600e6 * 8 * 2 / 1e9              # 2 canaux de 64 bits
print(f"débit théorique : {debit:.1f} Go/s ; génération ≤ {debit / modele:.0f} jetons/s")
```

1. Le besoin dépasse 80 Go : **96 Go** (2 × 48 Go) ou **128 Go** (2 × 64 Go). On préfère **deux** grosses barrettes (une par canal) à quatre : avec 4 barrettes DDR5, la vitesse maximale stable baisse souvent nettement. Pandas fait souvent des **copies** intermédiaires : la marge n'est pas un luxe ; Polars, plus économe, ou la lecture de colonnes choisies réduisent le besoin.
2. Environ 89,6 Go/s ; le modèle de 7 Go peut générer au plus ≈ 13 jetons/s (borne supérieure), ce qui est confortable pour un usage interactif.
3. L'ECC n'est pas indispensable pour une station d'analyse dont les résultats sont reproductibles. Elle devient recommandée si la machine sert de **serveur** (base de données, calculs de plusieurs jours, données critiques), ce qui suppose un processeur et une carte mère compatibles.
:::

::: culture Repères
- **1950** : le code de Richard Hamming (Bell Labs), inventé parce que ses calculs du week-end échouaient à cause d'erreurs de lecture des cartes perforées.
- **2003** : l'AMD Athlon 64 intègre le contrôleur mémoire au processeur ; Intel suit en 2008. **2009** : étude de Google (Schroeder, Pinheiro, Weber) sur les erreurs DRAM en production.
- **2020** : la puce Apple M1 popularise la mémoire unifiée sur ordinateur personnel.

Ressources : [Hamming code (3Blue1Brown, vidéo)](https://www.youtube.com/watch?v=X8jsijhllIA), [DRAM Errors in the Wild (Google, 2009)](https://research.google/pubs/dram-errors-in-the-wild-a-large-scale-field-study/), [JEDEC](https://www.jedec.org/), [Documentation Linux : mémoire et swap](https://docs.kernel.org/admin-guide/mm/index.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Timings | CL, tRCD, tRP, tRAS en cycles ; latence (ns) = CL × 2000 / MT/s ; la latence absolue stagne |
| Débit | MT/s × 8 octets × canaux ; une barrette par canal ; serveurs à 8-12 canaux |
| Contrôleur, profils | intégré au processeur ; activer XMP/EXPO pour la vitesse annoncée |
| Mémoire unifiée | CPU, GPU et NPU partagent la même RAM rapide ; pas de copie ; non extensible |
| ECC | Hamming, syndrome = position de l'erreur ; SECDED ; l'ECC sur puce de la DDR5 n'est pas l'ECC serveur |
| Manque de RAM | swap, thrashing, OOM killer ; SSD ≈ 1 000 fois plus lent que la RAM |
| Autres mémoires | boot ROM, flash NOR (firmware), NAND (stockage), NVRAM/CMOS |

## 🔗 Voir aussi

- **Matière** : [[Cours/memoire-vive/Index Mémoire vive|Index La mémoire vive]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/memoire-vive/md/0-cellules-organisation-generations|Cellules, organisation et générations]]
- **Liens** : [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]] · [[Cours/carte-mere/Index Carte mère|Carte mère]] · [[Cours/gpu/Index GPU|GPU]] · [[Cours/monter-pc/Index Monter un PC|Monter un PC]]
