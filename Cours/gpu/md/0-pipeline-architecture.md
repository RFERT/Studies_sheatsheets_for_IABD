---
title: GPU — du pipeline graphique à l'architecture massivement parallèle
subtitle: Pourquoi une puce conçue pour dessiner des triangles est devenue le moteur de l'IA : latence contre débit, milliers de cœurs, warps et hiérarchie mémoire.
domains: DATA, IA
tags: GPU, carte graphique, CPU contre GPU, latence, débit, parallélisme de données, SIMT, pipeline graphique, sommets, rastérisation, shaders, pixels, ray tracing, SM, CU, cœurs CUDA, warp, wavefront, ordonnanceur, divergence, registres, mémoire partagée, occupation, GPGPU
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer la différence de philosophie entre CPU (latence) et GPU (débit) ; décrire le pipeline graphique (sommets, rastérisation, fragments, ray tracing) ; comprendre l'organisation d'un GPU (SM/CU, cœurs, warps de 32 threads, ordonnanceurs) ; expliquer la divergence de branchement, la hiérarchie mémoire (registres, mémoire partagée, caches, VRAM) et l'occupation ; reconnaître les problèmes adaptés au GPU.
---

::: goal Prérequis
- [[Cours/processeur/Index Processeur|Le processeur]] : pipeline, caches, SIMD.
- Notions de [[Cours/deep-learning/Index Deep Learning|Deep Learning]] pour les exemples (produit matriciel).
:::

## 1. Latence contre débit

| | **CPU** | **GPU** |
| --- | --- | --- |
| Objectif | finir **une** tâche le plus vite possible (**latence**) | finir **énormément** de tâches identiques par seconde (**débit**) |
| Cœurs | 8 à 192, très complexes (exécution dans le désordre, gros caches, prédiction de branchement) | des **milliers** d'unités de calcul simples, regroupées |
| Surface de la puce | beaucoup de cache et de logique de contrôle | surtout des **unités de calcul** |
| Cacher l'attente mémoire | caches et spéculation | **basculer** instantanément vers d'autres threads prêts |
| Idéal pour | code séquentiel, branchements, système, logique métier | même calcul sur des millions de données : pixels, matrices, tenseurs |

Une image : le CPU est une poignée de chefs cuisiniers très polyvalents ; le GPU, une brigade de milliers de commis qui épluchent tous des pommes de terre en même temps. Pour un plat complexe et unique, le chef gagne ; pour éplucher dix tonnes de pommes de terre, la brigade l'emporte.

Le calcul qui domine le Deep Learning, le **produit matriciel**, est idéal pour le GPU : chaque élément du résultat est un produit scalaire **indépendant** des autres, et il y en a des millions.

## 2. Le pipeline graphique

Le GPU a d'abord été conçu pour afficher des scènes 3D, 60 fois par seconde ou plus.

```text
 Sommets (x, y, z) des triangles
   │  VERTEX SHADER : transformer chaque sommet (position dans la scène, caméra, perspective)
   ▼
 Triangles projetés sur l'écran
   │  RASTÉRISATION : déterminer quels pixels chaque triangle couvre (matériel fixe)
   ▼
 Fragments (pixels candidats)
   │  FRAGMENT / PIXEL SHADER : calculer la couleur (textures, éclairage, ombres)
   ▼
 Tests de profondeur, mélange → image dans la mémoire vidéo → écran
```

Un écran 4K compte 8,3 millions de pixels ; à 120 images par seconde, cela fait un milliard de calculs de couleur par seconde, tous **indépendants** : le parallélisme de données à l'état pur.

Les **shaders** sont de petits programmes exécutés pour chaque sommet ou chaque pixel. Depuis 2006-2007, les GPU utilisent des unités de calcul **unifiées** et **programmables** pour tous les types de shaders : ils sont devenus des processeurs parallèles généralistes, ce qui a ouvert la voie au **GPGPU** (calcul généraliste sur GPU) avec **CUDA** (NVIDIA, 2007), puis OpenCL.

Le **ray tracing** (lancer de rayons) simule le trajet de la lumière : pour chaque pixel, on lance des rayons et on cherche quels objets ils touchent, ce qui donne des reflets et des ombres réalistes. Les GPU récents ont des unités dédiées (RT cores) qui accélèrent ces tests d'intersection, et les images sont souvent **reconstruites par réseau de neurones** (suréchantillonnage DLSS, FSR, XeSS) : l'IA est revenue au graphisme.

## 3. L'architecture d'un GPU

Prenons la terminologie de NVIDIA (AMD utilise des équivalents) :

```text
 GPU
 ├── des dizaines à plus d'une centaine de SM (Streaming Multiprocessors ; « Compute Units » chez AMD)
 │     ├── 4 ordonnanceurs de warps
 │     ├── 128 « cœurs CUDA » (unités de calcul FP32/INT32)
 │     ├── 4 Tensor Cores (produits matriciels, voir module 2)
 │     ├── un gros banc de registres (256 Kio)
 │     └── mémoire partagée + cache L1 (≈ 128 à 256 Kio, configurable)
 ├── cache L2 partagé (des dizaines de Mo)
 └── VRAM (GDDR ou HBM) : de 8 à plus de 180 Go
```

### Warps et SIMT

Un programme GPU (un **noyau**, *kernel*) est lancé sur une **grille** de milliers à millions de **threads**, regroupés en **blocs** de threads ; chaque bloc s'exécute sur un SM. À l'intérieur, les threads sont exécutés par paquets de **32**, les **warps** (« wavefronts » de 32 ou 64 chez AMD) : les 32 threads d'un warp exécutent **la même instruction** au même moment, chacun sur ses propres données. C'est le modèle **SIMT** (*Single Instruction, Multiple Threads*), proche du SIMD des CPU mais présenté au programmeur comme des threads indépendants.

Un SM garde **beaucoup plus** de warps actifs qu'il ne peut en exécuter à la fois (jusqu'à 48 ou 64). Quand un warp attend la mémoire (plusieurs centaines de cycles), l'ordonnanceur passe **sans coût** à un autre warp prêt : c'est ainsi que le GPU **cache** la latence mémoire, au lieu d'utiliser de gros caches et la spéculation comme le CPU. D'où la notion d'**occupation** : la proportion de warps actifs par rapport au maximum ; si chaque thread utilise trop de registres ou de mémoire partagée, moins de warps tiennent sur le SM et la latence n'est plus cachée.

### La divergence

Si, dans un warp, certains threads prennent la branche `if` et d'autres la branche `else`, le warp exécute **les deux branches l'une après l'autre**, en désactivant à chaque fois les threads concernés : c'est la **divergence**.

```python
def cycles_warp(conditions, cout_if=10, cout_else=10):
    """Un warp exécute chaque branche empruntée par AU MOINS un de ses 32 threads."""
    branches = set(conditions)
    return (cout_if if True in branches else 0) + (cout_else if False in branches else 0)

import random
random.seed(1)
homogene = [True] * 32                                   # tous les threads prennent le même chemin
alterne = [i % 2 == 0 for i in range(32)]                # un thread sur deux
aleatoire = [random.random() < 0.5 for _ in range(32)]
print("homogène :", cycles_warp(homogene), "cycles ; alterné :", cycles_warp(alterne),
      "cycles ; aléatoire :", cycles_warp(aleatoire), "cycles")
```

Un code avec beaucoup de branchements **dépendant des données** (parcours d'arbres, logique métier) gaspille donc la puissance du GPU, alors qu'un calcul régulier (produits matriciels, convolutions, opérations élément par élément) l'exploite pleinement.

### La hiérarchie mémoire

| Niveau | Taille | Latence approximative | Portée |
| --- | --- | --- | --- |
| registres | 256 Kio par SM | ≈ 1 cycle | un thread |
| **mémoire partagée** / L1 | 100 à 256 Kio par SM | ≈ 20-30 cycles | threads d'un même bloc |
| cache L2 | des dizaines de Mo | ≈ 200 cycles | tout le GPU |
| **VRAM** (mémoire globale) | Go | ≈ 400-800 cycles | tout le GPU |
| RAM du CPU (via PCIe) | — | très lente (µs) | à éviter au milieu des calculs |

La **mémoire partagée** est gérée **explicitement** par le programmeur (ou par la bibliothèque) : c'est le secret des produits matriciels rapides. On charge des **tuiles** des matrices depuis la VRAM vers la mémoire partagée, puis chaque valeur y est réutilisée de nombreuses fois par les threads du bloc. Les noyaux optimisés comme **FlashAttention** (2022) appliquent ce principe au mécanisme d'attention des Transformers : ils évitent d'écrire la grande matrice d'attention en VRAM, et gagnent ainsi un facteur important en vitesse et en mémoire.

Les accès à la VRAM doivent être **coalescés** : quand les 32 threads d'un warp lisent 32 adresses **consécutives**, le GPU les regroupe en quelques transactions ; s'ils lisent des adresses dispersées, il en faut 32. On retrouve la localité spatiale des caches CPU.

## 4. Quels problèmes pour le GPU ?

| Adapté | Peu adapté |
| --- | --- |
| produits matriciels, convolutions, attention (Deep Learning) | logique avec beaucoup de branchements dépendant des données |
| opérations élément par élément sur de grands tableaux | petits volumes (le lancement d'un noyau et le transfert coûtent plus que le calcul) |
| simulations physiques, rendu, traitement d'image et de vidéo | algorithmes intrinsèquement séquentiels (chaque étape dépend de la précédente) |
| jointures et agrégations massives (RAPIDS cuDF, bases de données GPU) | accès mémoire aléatoires et dispersés |
| génération et entraînement de modèles | données qui ne tiennent pas en VRAM et font des allers-retours par PCIe |

::: quiz Quiz 1.1 — Philosophie
Pourquoi un GPU possède-t-il de petits caches et des milliers d'unités de calcul, alors qu'un CPU consacre une grande partie de sa surface aux caches ?

- [ ] Parce que les GPU n'accèdent jamais à la mémoire
- [x] Parce que le GPU cache la latence mémoire en basculant entre de très nombreux threads prêts, alors que le CPU la réduit avec de gros caches et la spéculation pour accélérer un petit nombre de threads
- [ ] Parce que les caches sont interdits dans les GPU
- [ ] Parce que le GPU fonctionne à plus haute fréquence
  > Ce sont deux stratégies opposées : optimiser la **latence** d'un thread (CPU) ou le **débit** de milliers de threads (GPU). La fréquence des GPU est d'ailleurs généralement plus basse que celle des CPU.
:::

::: quiz Quiz 1.2 — Warps
Dans un warp de 32 threads, 31 threads prennent la branche `if` (20 cycles) et 1 seul prend la branche `else` (20 cycles). Combien de cycles le warp consomme-t-il ?

- [ ] 20
- [x] 40
- [ ] 640
- [ ] 1 280
  > Le warp exécute chaque branche empruntée par au moins un thread : `if` puis `else`, soit 40 cycles, même si un seul thread a besoin de la seconde. C'est le coût de la divergence.
:::

::: quiz Quiz 1.3 — Mémoire partagée
À quoi sert principalement la mémoire partagée d'un SM dans un produit matriciel optimisé ?

- [ ] À stocker le système d'exploitation
- [x] À charger des tuiles de matrices une seule fois depuis la VRAM, puis à les réutiliser de nombreuses fois par les threads du bloc, ce qui réduit le trafic vers la VRAM
- [ ] À communiquer avec le CPU
- [ ] À stocker l'image affichée
  > La VRAM est lente et sa bande passante limitée. Chaque élément d'une tuile sert à plusieurs produits : le relire en mémoire partagée (≈ 20 cycles) plutôt qu'en VRAM (plusieurs centaines) est la clé des performances.
:::

::: exo Exercice 1 — CPU ou GPU ?
Pour chaque tâche, indique si un GPU est pertinent, et pourquoi : (a) entraîner un réseau convolutif sur 1 million d'images ; (b) appliquer des règles métier complexes (des dizaines de `if` imbriqués) à 10 000 dossiers clients ; (c) calculer une jointure et une agrégation sur une table de 2 milliards de lignes ; (d) inverser une matrice 50 × 50 une seule fois ; (e) générer du texte avec un modèle de 7 milliards de paramètres.
?? Voir la solution
| Tâche | GPU ? | Raison |
| --- | --- | --- |
| (a) réseau convolutif sur 1 M d'images | **oui** | convolutions et produits matriciels massivement parallèles ; c'est l'usage type |
| (b) règles métier sur 10 000 dossiers | **non** | branchements dépendant des données (divergence), petit volume : le CPU est plus simple et suffisant |
| (c) jointure et agrégation sur 2 milliards de lignes | **possible** | des moteurs GPU (RAPIDS cuDF, moteurs SQL accélérés) excellent si les données tiennent en VRAM ; sinon un moteur colonnaire CPU (DuckDB, Polars, Spark) reste souvent le meilleur choix |
| (d) inverser une matrice 50 × 50 une fois | **non** | le temps de transfert et de lancement dépasse largement le calcul (quelques microsecondes sur CPU) |
| (e) génération avec un modèle de 7 milliards de paramètres | **oui** (ou NPU, ou CPU avec quantification) | il faut relire tous les poids pour chaque jeton : la bande passante de la VRAM est décisive (voir le module 2) |

Règle générale : un GPU est intéressant quand il y a **beaucoup** de calcul **régulier** sur des données qui **restent** dans sa mémoire. Le surcoût fixe (transfert PCIe, lancement des noyaux) doit être amorti.
:::

::: culture Repères
- **1999** : NVIDIA lance la GeForce 256, présentée comme le « premier GPU » (transformations et éclairage en matériel). **2006-2007** : architecture unifiée (GeForce 8800) et **CUDA**.
- **2012** : AlexNet (Krizhevsky, Sutskever, Hinton) gagne la compétition ImageNet en s'entraînant sur **deux** cartes GeForce GTX 580 : début de la révolution du Deep Learning sur GPU.
- **2018** : premières cartes grand public avec ray tracing matériel et Tensor Cores (génération Turing).

Ressources : [NVIDIA : CUDA C++ Programming Guide](https://docs.nvidia.com/cuda/cuda-c-programming-guide/), [Making Deep Learning Go Brrrr From First Principles (Horace He)](https://horace.io/brrr_intro.html), [FlashAttention (2022)](https://arxiv.org/abs/2205.14135), [A trip through the Graphics Pipeline (Fabian Giesen)](https://fgiesen.wordpress.com/2011/07/09/a-trip-through-the-graphics-pipeline-2011-index/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Philosophie | CPU = latence (gros caches, spéculation) ; GPU = débit (milliers d'unités, bascule entre threads) |
| Pipeline graphique | vertex shader, rastérisation, fragment shader ; shaders unifiés → GPGPU (CUDA, 2007) ; ray tracing + IA |
| Architecture | SM/CU, cœurs, Tensor Cores, registres, mémoire partagée, L2, VRAM |
| Exécution | grilles, blocs, warps de 32 (SIMT) ; occupation ; divergence = branches exécutées l'une après l'autre |
| Mémoire | registres → mémoire partagée → L2 → VRAM → RAM du CPU ; tuiles, accès coalescés, FlashAttention |
| Usage | calcul régulier et massif sur des données qui restent en VRAM ; éviter branchements, petits volumes, transferts fréquents |

## 🔗 Voir aussi

- **Matière** : [[Cours/gpu/Index GPU|Index GPU & accélérateurs]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/gpu/md/1-vram-precision-cuda|VRAM, Tensor Cores, précisions, NPU et CUDA]]
- **Liens** : [[Cours/processeur/Index Processeur|Processeur]] · [[Cours/deep-learning/Index Deep Learning|Deep Learning]] · [[Cours/memoire-vive/Index Mémoire vive|Mémoire vive]]
