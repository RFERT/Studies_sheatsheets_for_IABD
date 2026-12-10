---
title: La mémoire vive — cellules, organisation et générations
subtitle: Pourquoi la RAM « s'efface », comment une barrette organise des milliards de bits, et ce qui distingue DDR5, LPDDR5X, GDDR et HBM.
domains: DATA, IA
tags: mémoire vive, RAM, DRAM, SRAM, cellule, condensateur, rafraîchissement, banque, rangée, colonne, page ouverte, barrette, DIMM, SO-DIMM, CAMM, DDR4, DDR5, LPDDR5X, GDDR6, GDDR7, HBM, mémoire volatile, densité
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Comparer cellules DRAM (1 transistor + 1 condensateur) et SRAM (6 transistors) et expliquer le rafraîchissement ; décrire l'organisation en puces, banques, rangées et colonnes et le coût d'un changement de rangée ; distinguer les générations DDR, LPDDR, GDDR et HBM et leurs usages (PC, téléphone, carte graphique, accélérateurs d'IA).
---

::: goal Prérequis
- [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Architecture des ordinateurs]] : bits, transistors, bus.
- [[Cours/processeur/md/1-caches-multicoeur-simd-fabrication|Hiérarchie de caches]] (le niveau juste au-dessus).
:::

## 1. DRAM et SRAM : deux façons de retenir un bit

| | **SRAM** (statique) | **DRAM** (dynamique) |
| --- | --- | --- |
| Cellule | **6 transistors** formant deux inverseurs rebouclés (une bascule) | **1 transistor + 1 condensateur** |
| Retient le bit | tant qu'elle est alimentée, sans rien faire | sous forme de **charge électrique** qui **fuit** : il faut la **rafraîchir** |
| Vitesse | très rapide (≈ 1 ns) | plus lente (dizaines de ns) |
| Densité, coût | faible densité, chère | **très dense**, bon marché par bit |
| Usage | caches L1, L2, L3, registres | mémoire principale (barrettes), mémoire graphique |

C'est pourquoi un ordinateur combine quelques dizaines de mégaoctets de SRAM (caches) et des gigaoctets de DRAM : la DRAM offre la **capacité**, la SRAM la **vitesse**.

### Pourquoi la RAM « s'efface »

Dans une cellule DRAM, le bit est une charge stockée dans un minuscule condensateur (quelques femtofarads). Cette charge **fuit** en quelques dizaines de millisecondes. Le contrôleur mémoire **rafraîchit** donc périodiquement toutes les rangées : il les lit et les réécrit. La norme impose de rafraîchir chaque cellule toutes les **64 ms** pour la DDR4 et **32 ms** pour la DDR5 (moins à haute température). Pendant un rafraîchissement, la banque concernée est indisponible : c'est une petite perte de performance permanente.

La lecture d'une cellule DRAM est **destructive** : la charge, très faible, est captée par un amplificateur de lecture puis **réécrite**. Et quand on coupe le courant, tout disparaît : la RAM est **volatile** (le cours Stockage traite des mémoires non volatiles).

::: tip Une conséquence de sécurité : le cold boot
Refroidie, la DRAM conserve ses données plusieurs secondes, voire minutes, après une coupure. En 2008, des chercheurs (Princeton) ont montré qu'on pouvait ainsi récupérer des clés de chiffrement de disque en redémarrant une machine sur un autre système. D'où l'intérêt d'éteindre (et pas seulement de mettre en veille) un portable chiffré avant de le laisser sans surveillance, et des protections matérielles récentes (chiffrement de la mémoire).
:::

## 2. L'organisation d'une barrette

```text
 Barrette (DIMM) ── plusieurs puces DRAM, regroupées en rangs (ranks)
   └─ Puce ── plusieurs groupes de banques (bank groups)
        └─ Banque ── une matrice de cellules : des dizaines de milliers de rangées × un millier de colonnes
             ┌───────────────────────────────┐
             │ rangée 0  ■ ■ □ ■ □ □ ■ ■ ... │
             │ rangée 1  □ ■ ■ □ ■ ■ □ □ ... │ ← ACTIVATE : la rangée entière est copiée
             │ ...                            │   dans le tampon de rangée (« page ouverte »)
             └───────────────────────────────┘
                       tampon de rangée → READ colonne n → données vers le bus
```

Lire une donnée se fait en trois temps :

1. **ACTIVATE** : ouvrir la **rangée** voulue, copiée dans le **tampon de rangée** de la banque ;
2. **READ** / **WRITE** : accéder aux **colonnes** voulues dans ce tampon (très rapide si la rangée est déjà ouverte : *row hit*) ;
3. **PRECHARGE** : refermer la rangée avant d'en ouvrir une autre dans la même banque.

Accéder à des adresses **voisines** (même rangée) est donc bien plus rapide que sauter partout (changement de rangée : *row miss*), ce qui renforce l'intérêt de la **localité** déjà vue pour les caches. Le contrôleur mémoire **entrelace** les adresses entre banques et canaux pour que plusieurs accès progressent en parallèle.

::: warn Rowhammer
En activant **très rapidement** et de façon répétée une rangée, on peut provoquer des fuites électriques qui **inversent des bits** dans les rangées voisines (découvert en 2014). Des attaques ont exploité ce phénomène pour obtenir des privilèges élevés depuis un programme ordinaire, voire depuis du JavaScript dans un navigateur. Les mémoires récentes intègrent des contre-mesures (rafraîchissement ciblé des rangées voisines), et l'**ECC** (module 2) aide à détecter ces erreurs.
:::

### Formats physiques

| Format | Usage |
| --- | --- |
| **DIMM** (≈ 13 cm) | ordinateurs de bureau et serveurs (UDIMM non tamponnée, RDIMM tamponnée pour les serveurs) |
| **SO-DIMM** (≈ 7 cm) | portables, mini-PC |
| **CAMM2** | nouveau format compact et démontable pour portables (norme JEDEC de 2023), alternative à la mémoire soudée |
| **soudée** sur la carte mère | ultraportables, téléphones, Mac à puce Apple : plus compacte et plus économe, mais **non extensible** |

## 3. Les générations

**DDR** (*Double Data Rate*) : les données sont transférées sur les **deux** fronts de l'horloge. La vitesse s'exprime en **MT/s** (millions de transferts par seconde), souvent abusivement notée « MHz » : une DDR5-6000 fait 6 000 MT/s avec une horloge de 3 000 MHz.

| Famille | Vitesses typiques | Points clés | Où |
| --- | --- | --- | --- |
| **DDR4** (2014) | 2 133 à 3 200 MT/s (plus en surcadencé) | 1,2 V ; un canal de 64 bits par barrette | PC et serveurs jusqu'aux années 2020 |
| **DDR5** (2020) | 4 800 à plus de 8 000 MT/s | 1,1 V ; **deux sous-canaux de 32 bits** par barrette (plus de parallélisme) ; gestion de l'alimentation **sur la barrette** (PMIC) ; ECC interne à la puce | PC et serveurs actuels |
| **LPDDR5 / LPDDR5X** (*Low Power*) | 6 400 à plus de 8 500 MT/s | très basse tension, modes d'économie agressifs ; soudée au plus près du processeur | téléphones, tablettes, ultraportables, Apple Silicon |
| **GDDR6 / GDDR6X / GDDR7** (*Graphics*) | 16 à plus de 30 Gbit/s **par broche** | optimisée pour le **débit** sur un bus large (128 à 512 bits) plutôt que la latence | cartes graphiques, consoles |
| **HBM2e / HBM3 / HBM3E** (*High Bandwidth Memory*) | de l'ordre de 1 To/s **par pile** | puces DRAM **empilées** verticalement et reliées par des milliers de connexions (TSV), posées à côté du processeur sur un **interposeur** ; bus de 1 024 bits par pile | accélérateurs d'IA (GPU de datacenter), supercalculateurs |

Les générations ne sont **pas** compatibles entre elles : une barrette DDR5 ne rentre pas dans un emplacement DDR4 (détrompeur à une position différente), et le processeur doit gérer la génération choisie.

::: def Pourquoi HBM pour l'IA ?
Un grand modèle de langage doit relire **tous** ses poids (des dizaines de gigaoctets) pour générer **chaque** mot. La vitesse de génération est donc souvent limitée par la **bande passante mémoire**, pas par la puissance de calcul. Un GPU de datacenter avec 3 à 8 To/s de HBM peut relire 80 Go de poids plusieurs dizaines de fois par seconde ; un PC avec 100 Go/s de DDR5, une fois par seconde environ. C'est pourquoi la HBM est devenue l'un des composants les plus stratégiques (et les plus chers) de l'industrie (voir le cours GPU).
:::

::: quiz Quiz 1.1 — DRAM ou SRAM
Pourquoi les caches du processeur utilisent-ils de la SRAM et la mémoire principale de la DRAM ?

- [ ] Parce que la SRAM est moins chère
- [x] Parce que la SRAM est beaucoup plus rapide mais occupe environ 6 transistors par bit, alors que la DRAM (1 transistor + 1 condensateur) est bien plus dense et moins chère par bit
- [ ] Parce que la DRAM ne perd jamais ses données
- [ ] Parce que la SRAM doit être rafraîchie
  > Compromis vitesse/densité : quelques dizaines de Mo de SRAM rapide (caches) devant des Go de DRAM dense. C'est la DRAM, pas la SRAM, qui nécessite un rafraîchissement.
:::

::: quiz Quiz 1.2 — Rangées
Pourquoi un parcours séquentiel d'un grand tableau est-il plus rapide pour la DRAM qu'un accès aléatoire, même sans tenir compte des caches ?

- [ ] Parce que la DRAM ne sait pas faire d'accès aléatoires
- [x] Parce que les adresses voisines tombent dans la rangée déjà ouverte (tampon de rangée) : on évite les cycles de fermeture et d'ouverture de rangée
- [ ] Parce que le rafraîchissement est désactivé pendant les parcours séquentiels
- [ ] Parce que les données séquentielles sont compressées
  > Un *row hit* ne demande que la commande de lecture de colonne ; un *row miss* impose PRECHARGE puis ACTIVATE, soit des dizaines de nanosecondes supplémentaires.
:::

::: quiz Quiz 1.3 — Générations
Quelle mémoire équipe typiquement un accélérateur d'IA de datacenter, et pourquoi ?

- [ ] De la DDR4, car elle est bon marché
- [ ] De la LPDDR5X, car elle consomme peu
- [x] De la HBM, empilée près de la puce, pour sa bande passante de plusieurs To/s
- [ ] De la SRAM uniquement
  > L'entraînement et l'inférence des grands modèles sont souvent limités par le débit mémoire. La HBM offre un bus très large (1 024 bits par pile) sur une très courte distance, au prix d'un coût et d'une complexité de fabrication élevés.
:::

::: exo Exercice 1 — Combien de mémoire pour un modèle ?
Un modèle de langage a 8 milliards de paramètres.

1. Quelle mémoire occupent ses poids en float32, en bfloat16 et en quantification 4 bits ?
2. Pour générer un jeton, il faut relire tous les poids. Quel débit maximal (jetons par seconde) peut-on espérer, en bfloat16, avec une DDR5 bicanal à 90 Go/s, une LPDDR5X d'ordinateur portable à 120 Go/s, et une GPU à 3 300 Go/s de HBM3 ?
?? Voir la solution
```python
parametres = 8e9
for nom, octets in [("float32", 4), ("bfloat16", 2), ("4 bits", 0.5)]:
    print(f"{nom:9}: {parametres * octets / 1e9:5.0f} Go")

poids_bf16 = parametres * 2                          # 16 Go à relire pour CHAQUE jeton
for systeme, debit_go_s in [("DDR5 bicanal", 90), ("LPDDR5X portable", 120), ("GPU HBM3", 3300)]:
    print(f"{systeme:17}: ≤ {debit_go_s * 1e9 / poids_bf16:6.1f} jetons/s")
```

1. 32 Go en float32, 16 Go en bfloat16, 4 Go en 4 bits (plus un peu de mémoire pour le contexte et l'activation).
2. Borne supérieure (en ne comptant que la lecture des poids) : environ 5,6 jetons/s en DDR5, 7,5 en LPDDR5X et plus de 200 sur la GPU. Le débit mémoire, et non la puissance de calcul, limite la génération : c'est pourquoi on **quantifie** les modèles (4 fois moins de données à lire en 4 bits) pour les faire tourner sur un PC, et pourquoi les machines à **mémoire unifiée** à haut débit (module 2) sont appréciées pour l'IA locale.
:::

::: culture Repères
- **1966** : Robert Dennard (IBM) invente la cellule DRAM à un transistor ; **1970** : l'Intel 1103, première DRAM commerciale (1 Kibit), remplace les mémoires à tores de ferrite.
- **2000** : la DDR succède à la SDRAM ; puis DDR2 (2003), DDR3 (2007), DDR4 (2014), DDR5 (2020). Les normes sont publiées par le **JEDEC**.
- **2013** : première norme HBM (AMD et SK hynix) ; **2014** : découverte de Rowhammer (Kim et al., Carnegie Mellon et Intel).

Ressources : [JEDEC : normes mémoire](https://www.jedec.org/), [Ulrich Drepper, *What Every Programmer Should Know About Memory*](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf), [Rowhammer (article de 2014, PDF)](https://users.ece.cmu.edu/~yoonguk/papers/kim-isca14.pdf), [Cold boot attacks (Princeton, 2008)](https://citp.princeton.edu/our-work/memory/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Cellules | SRAM (6 transistors, rapide, caches) contre DRAM (1T1C, dense, mémoire principale) |
| Volatilité | charge qui fuit → rafraîchissement (64 ms DDR4, 32 ms DDR5) ; lecture destructive ; cold boot |
| Organisation | puces, rangs, groupes de banques, banques, rangées et colonnes ; ACTIVATE, READ, PRECHARGE ; row hit vs row miss ; Rowhammer |
| Formats | DIMM, SO-DIMM, CAMM2, soudée |
| Générations | DDR4, DDR5 (2 sous-canaux, PMIC), LPDDR5X (mobile), GDDR6/7 (graphique), HBM (IA, To/s) ; MT/s et non MHz |

## 🔗 Voir aussi

- **Matière** : [[Cours/memoire-vive/Index Mémoire vive|Index La mémoire vive]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/memoire-vive/md/1-timings-bande-passante-ecc|Timings, bande passante, ECC et mémoire virtuelle]]
- **Liens** : [[Cours/processeur/Index Processeur|Processeur]] · [[Cours/gpu/Index GPU|GPU]] · [[Cours/stockage/Index Stockage|Stockage]]
