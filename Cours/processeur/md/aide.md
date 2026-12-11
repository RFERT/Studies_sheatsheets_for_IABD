---
title: Antisèche Processeur
subtitle: Cycle d'instruction, IPC et fréquence, pipeline et aléas, superscalaire et désordre, prédiction de branchement, caches, cohérence, SMT, SIMD, fabrication et Spectre — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: processeur, CPU, cycle d'instruction, micro-opérations, fréquence, IPC, mur de la puissance, pipeline, aléas, superscalaire, exécution dans le désordre, renommage de registres, prédiction de branchement, cache, L1, L2, L3, ligne de cache, localité, MESI, faux partage, SMT, cœurs P et E, SIMD, AVX, NEON, EUV, chiplets, TDP, Spectre, Meltdown
niveau: Révision express
---

Fiche de révision des deux modules : exécuter plus d'instructions par cycle, puis nourrir le processeur en données.

## Performance

\[ \text{temps} = \frac{\text{instructions}}{\text{IPC} \times \text{fréquence}} \]

Les GHz seuls ne disent rien : l'**IPC** (instructions par cycle) compte autant. **Mur de la puissance** : \(P \approx C V^2 f\) ; monter la fréquence exige plus de tension → la chaleur explose → on a multiplié les **cœurs**.

## Pipeline

Chercher → décoder (x86 : en **micro-opérations**) → exécuter → accès mémoire → écrire. Idéalement une instruction terminée **par cycle**.

| Aléa | Cause | Parade |
| --- | --- | --- |
| de données | une instruction attend le résultat de la précédente | **transfert** (forwarding), réordonnancement |
| de contrôle | branchement : quelle instruction charger ? | **prédiction** + spéculation |
| structurel | deux instructions veulent la même unité | dupliquer les unités |

## Superscalaire et désordre

Plusieurs instructions **lancées par cycle** ; exécution **dans le désordre** sur une fenêtre de centaines d'instructions ; **renommage de registres** (supprime les fausses dépendances) ; validation (*retire*) **dans l'ordre**.

## Prédiction de branchement

Compteur à 2 bits, puis prédicteurs à **historique** (TAGE, perceptrons). Mauvaise prédiction ≈ **15-20 cycles** perdus. Remèdes : données **triées**, code **sans branchement** (`np.where`, masques).

## Hiérarchie de caches

| Niveau | Latence typique | Taille typique |
| --- | --- | --- |
| registres | < 1 ns | quelques centaines d'octets |
| L1 | ≈ 1 ns | 32-64 Kio par cœur |
| L2 | quelques ns | 1-2 Mio par cœur |
| L3 (partagé) | ≈ 10-20 ns | dizaines de Mio |
| RAM | ≈ 100 ns | Go |

Unité de transfert : la **ligne de 64 octets**. **Localité** temporelle (réutiliser) et spatiale (voisins) ; préchargement matériel.

```python
import numpy as np, time
a = np.random.default_rng(0).random((4000, 4000))      # stockage par lignes (ordre C)
t = time.perf_counter(); a.sum(axis=1); t_lignes = time.perf_counter() - t
t = time.perf_counter(); sum(a[:, j].sum() for j in range(4000)); t_colonnes = time.perf_counter() - t
print(f"par lignes {t_lignes * 1e3:.0f} ms, colonne par colonne {t_colonnes * 1e3:.0f} ms")
```

Parcourir dans l'**ordre de stockage** ; formats **colonnaires** (Parquet, Arrow) pour les agrégations.

## Multicœur, SMT, hybrides

- Cohérence **MESI** (Modified, Exclusive, Shared, Invalid) ; **faux partage** : deux cœurs écrivent des variables différentes de la **même ligne** → la ligne fait des allers-retours.
- **SMT** (Hyper-Threading) : 2 threads par cœur, gain partiel ; cœurs **P** (performance) et **E** (efficacité) ; pour du calcul, autant de threads que de **cœurs physiques**.

## SIMD

Une instruction, plusieurs données : SSE, **AVX2**, AVX-512 (x86), **NEON**/SVE (ARM). C'est ce qui rend NumPy, BLAS ou Polars rapides.

## Fabrication et énergie

Wafers, lithographie **EUV**, « nm » devenus **commerciaux** (plus une dimension physique), **chiplets** ; TDP, turbo, *throttling* thermique : regarder la performance **soutenue**.

## Spectre et Meltdown (2018)

Exécution **spéculative** + traces laissées dans le **cache** + mesure du **temps** d'accès → lecture de données interdites. Correctifs logiciels et matériels, avec un coût de performance.

::: quiz Auto-test — branchements
Pourquoi une boucle `if x > 128` sur un tableau trié peut-elle être bien plus rapide que sur le même tableau mélangé ?
- [ ] Le cache est plus grand
- [x] Le prédicteur de branchement devine presque toujours juste sur des données triées
- [ ] Le tri réduit le nombre d'éléments
> Sur données aléatoires, la moitié des prédictions échouent, chacune coûtant ~15-20 cycles.
:::

::: culture Ressources
- [Agner Fog : optimisation et microarchitecture](https://www.agner.org/optimize/) · [What Every Programmer Should Know About Memory (U. Drepper)](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf) · [Meltdown and Spectre](https://meltdownattack.com/)
:::
