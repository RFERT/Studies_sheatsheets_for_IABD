---
title: Antisèche Performance
subtitle: Mesurer d'abord, loi d'Amdahl, benchmark, profilage CPU et mémoire, vectorisation, structures de données, cache, parallélisme et GIL — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: performance, optimisation, mesure, benchmark, timeit, Amdahl, cProfile, pstats, py-spy, line_profiler, flame graph, mémoire, tracemalloc, pandas, category, float32, Parquet, vectorisation, NumPy, broadcasting, set, dict, deque, heapq, lru_cache, threads, processus, asyncio, GIL, free-threading
niveau: Révision express
---

Fiche de révision des deux modules : mesurer et profiler, puis accélérer.

## La démarche

Objectif **chiffré** → mesure de référence → **profil** → optimiser le **point chaud** → re-mesurer et vérifier que les résultats sont identiques. « Premature optimization is the root of all evil » (Knuth) : mesurer d'abord.

## Loi d'Amdahl

\[ S = \frac{1}{(1 - p) + p/s} \]

\(p\) : part du temps accélérée, \(s\) : facteur d'accélération de cette part.

```python
def amdahl(p, s): return 1 / ((1 - p) + p / s)
print(f"{amdahl(0.9, 10):.2f}x  {amdahl(0.9, 1e9):.2f}x  {amdahl(0.5, 100):.2f}x")   # plafond = 1/(1-p)
```

## Benchmarker

```python
import timeit
liste, ens = list(range(10_000)), set(range(10_000))
t_l = min(timeit.repeat(lambda: 9_999 in liste, number=1_000, repeat=5))
t_s = min(timeit.repeat(lambda: 9_999 in ens, number=1_000, repeat=5))
print(f"list : {t_l * 1e3:.2f} ms, set : {t_s * 1e3:.3f} ms pour 1000 recherches")
```

Répéter et garder le **minimum**, données **réalistes**, échauffement, comparer des résultats **identiques**. Jupyter : `%timeit`.

## Profiler

| Outil | Usage |
| --- | --- |
| `python -m cProfile -s cumtime app.py` | profil par fonction ; **tottime** = point chaud propre, **cumtime** = branche |
| **py-spy** (`py-spy top --pid`) | échantillonnage d'un processus en production, sans le modifier |
| line_profiler | ligne par ligne dans une fonction |
| flame graph | largeur = temps cumulé |
| `tracemalloc` | allocations mémoire par ligne |

## Mémoire et pandas

`sys.getsizeof` est **superficiel** ; `df.memory_usage(deep=True)`. Réduire : `category` pour les chaînes répétées, *downcast* des entiers, `float32`, lire seulement les colonnes utiles, **Parquet**, traitement par **chunks**.

## Les gains majeurs

1. **Changer de complexité** : `in` sur `set`/`dict` en O(1) au lieu de `list` O(n) ; `deque` pour une file ; `heapq` pour un top-k ; `bisect` dans une liste triée ; `Counter` ; `"".join` plutôt que `+=` en boucle.
2. **Vectoriser** : une boucle C sur des données contiguës.

```python
import numpy as np
x = np.random.default_rng(0).normal(size=1_000_000)
categorie = np.select([x < -1, x > 1], ["bas", "haut"], default="moyen")   # au lieu d'un apply ligne par ligne
print(dict(zip(*np.unique(categorie, return_counts=True))))
```

Limites : mémoire des tableaux intermédiaires ; algorithmes intrinsèquement séquentiels → Numba, Cython, Rust.

## Cache

Fonctions **pures** à arguments hashables : `functools.lru_cache` (mémoire), `joblib.Memory` (disque), Redis (partagé entre processus).

## Parallélisme

| Charge | Outil |
| --- | --- |
| attente d'E/S (réseau, disque) | **threads** ou **asyncio** |
| calcul en pur Python | **processus** (`ProcessPoolExecutor`), par gros lots |
| NumPy, bibliothèques natives | leur parallélisme interne |

**GIL** : un seul thread exécute du bytecode Python à la fois ; relâché pendant les E/S et dans NumPy. Python **free-threading** (sans GIL) : expérimental en 3.13, officiellement pris en charge (optionnel) en 3.14.

::: quiz Auto-test — Amdahl
Un traitement passe 80 % du temps dans une fonction qu'on accélère infiniment. Gain maximal ?
- [ ] infini
- [x] 5 fois
- [ ] 1,8 fois
> \(1/(1 - 0{,}8) = 5\) : les 20 % restants deviennent le plafond.
:::

::: culture Ressources
- [Profilers Python](https://docs.python.org/3/library/profile.html) · [py-spy](https://github.com/benfred/py-spy) · [NumPy : broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html) · [Python free-threading (HOWTO)](https://docs.python.org/3/howto/free-threading-python.html)
:::
