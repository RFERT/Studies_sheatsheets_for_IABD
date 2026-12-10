---
title: Performance — mesurer et profiler (CPU et mémoire)
subtitle: Ne rien optimiser avant d'avoir mesuré : benchmarks fiables, profileurs CPU et analyse de la mémoire.
domains: DATA, IA, BIG DATA
tags: performance, optimisation, benchmark, timeit, perf_counter, profilage, cProfile, pstats, snakeviz, py-spy, line_profiler, flame graph, mémoire, tracemalloc, getsizeof, memory_usage, pandas, dtypes, catégories, loi d'Amdahl
niveau: Intermédiaire
duree: 70 min
objectifs: Formuler un objectif de performance mesurable ; écrire un benchmark fiable avec timeit ; trouver les points chauds avec cProfile et py-spy et lire un flame graph ; mesurer la mémoire avec tracemalloc et pandas ; réduire l'empreinte mémoire d'un DataFrame ; raisonner avec la loi d'Amdahl.
---

::: goal Prérequis
- **Python**, **NumPy**, **pandas**.
- [[Cours/algo/Index Algorithmique|Algorithmique]] : notation \(O(\cdot)\).
:::

## 1. La règle d'or : mesurer d'abord

> « L'optimisation prématurée est la racine de tous les maux. » (Donald Knuth, 1974)

La phrase complète est plus nuancée : Knuth ajoute qu'il ne faut pas laisser passer les **3 % critiques**. L'intuition sur « ce qui est lent » est très souvent fausse ; le profileur, lui, ne se trompe pas.

```text
1. Objectif chiffré      « le rapport doit tourner en < 5 min sur 10 M de lignes »
2. Mesure de référence   benchmark reproductible, données réalistes
3. Profil                où va le temps ? (souvent 1 ou 2 fonctions)
4. Optimiser le point chaud, et seulement lui
5. Re-mesurer            vérifier le gain ET l'exactitude (tests !)
```

### Loi d'Amdahl

Si une partie représentant une fraction \(p\) du temps total est accélérée d'un facteur \(s\), le gain global vaut :

\[ S = \frac{1}{(1 - p) + \dfrac{p}{s}} \]

Accélérer **10 fois** une fonction qui ne pèse que 20 % du temps donne \(S = 1 / (0{,}8 + 0{,}02) \approx 1{,}22\) : 22 % de gain seulement. Rendre **infiniment** rapide cette même fonction plafonne à \(1/0{,}8 = 1{,}25\). D'où l'importance de profiler pour viser la partie dominante. La même loi borne le gain de la **parallélisation** : la partie séquentielle finit par dominer.

## 2. Benchmarker correctement

```python
import timeit

donnees = list(range(10_000))
ensemble = set(donnees)

# timeit répète l'exécution et désactive le ramasse-miettes pendant la mesure
t_liste = min(timeit.repeat("9_999 in donnees", globals=globals(), number=1_000, repeat=5))
t_set = min(timeit.repeat("9_999 in ensemble", globals=globals(), number=1_000, repeat=5))
print(f"liste : {t_liste * 1e3:.2f} ms   set : {t_set * 1e3:.3f} ms   rapport ≈ {t_liste / t_set:.0f}×")
```

Dans Jupyter : `%timeit expr` (une ligne) et `%%timeit` (une cellule). Pour un bloc plus long, `time.perf_counter()` (horloge monotone haute résolution, à préférer à `time.time()`).

| Piège de mesure | Correction |
| --- | --- |
| une seule exécution | répéter ; prendre le **minimum** (bruit le plus faible) ou la médiane |
| données jouets (100 lignes) | données de **taille réaliste** : les complexités ne se révèlent qu'à l'échelle |
| premier appel inclus (import, compilation JIT, cache froid) | prévoir un tour d'échauffement |
| comparer deux codes qui ne calculent pas la même chose | vérifier l'égalité des résultats (`np.allclose`) |
| machine chargée (navigateur, autres jobs) | mesurer au calme, ou comparer en relatif sur la même session |
| GPU asynchrone (PyTorch) | `torch.cuda.synchronize()` avant d'arrêter le chronomètre |

## 3. Profiler le CPU

Un **profileur** mesure le temps passé dans chaque fonction. Deux familles :

| Type | Exemple | Principe | Usage |
| --- | --- | --- | --- |
| **déterministe** | `cProfile` (bibliothèque standard) | intercepte chaque appel et retour de fonction | développement ; surcoût notable sur les petites fonctions |
| **échantillonnage** | `py-spy`, `scalene` | regarde la pile N fois par seconde | production, programme déjà lancé ; surcoût très faible |

```python
import cProfile, pstats, io

def nettoyer(ligne):
    return ligne.strip().lower()

def compter_mots(lignes):
    comptes = {}
    for ligne in lignes:
        for mot in nettoyer(ligne).split():
            comptes[mot] = comptes.get(mot, 0) + 1
    return comptes

def doublons_lents(mots):
    vus, doublons = [], []
    for m in mots:
        if m in vus:              # recherche linéaire dans une liste : O(n) à chaque fois
            doublons.append(m)
        vus.append(m)
    return doublons

def pipeline():
    lignes = [f"  Mot{i % 500} autre{i % 7} FIN  " for i in range(20_000)]
    comptes = compter_mots(lignes)
    doublons_lents([f"id{i % 3000}" for i in range(6_000)])
    return comptes

profil = cProfile.Profile()
profil.enable()
pipeline()
profil.disable()

sortie = io.StringIO()
pstats.Stats(profil, stream=sortie).sort_stats("cumulative").print_stats(6)
print("\n".join(sortie.getvalue().splitlines()[:16]))
```

Colonnes à lire dans `pstats` :

- `ncalls` : nombre d'appels ; un nombre énorme signale une fonction appelée dans une boucle ;
- `tottime` : temps passé **dans** la fonction elle-même, hors sous-appels. Trier par `tottime` donne le **point chaud** ;
- `cumtime` : temps **cumulé**, sous-appels compris. Trier par `cumtime` donne la **branche** coûteuse.

Ici, `doublons_lents` domine malgré moins d'éléments : elle est en \(O(n^2)\) à cause du `in` sur une liste. Remplacer `vus` par un `set` la rend linéaire.

```bash
python -m cProfile -o profil.out mon_script.py     # profil complet dans un fichier
snakeviz profil.out                                # visualisation interactive dans le navigateur (pip install snakeviz)

py-spy top --pid 12345                             # « top » des fonctions d'un processus en cours
py-spy record -o flame.svg -- python mon_script.py  # flame graph SVG

kernprof -l -v mon_script.py                       # line_profiler : temps LIGNE par ligne (fonctions @profile)
```

::: def Flame graph (Brendan Gregg, 2011)
Chaque rectangle est une fonction ; sa **largeur** est proportionnelle au temps passé (elle et ses appels) ; l'empilement vertical montre la **pile d'appels**. On cherche les **plateaux larges** en haut des piles : c'est là que le CPU travaille réellement. L'axe horizontal n'est **pas** le temps chronologique (les piles sont triées par ordre alphabétique).
:::

## 4. Mesurer la mémoire

```python
import sys, tracemalloc
import numpy as np

print(sys.getsizeof(1), sys.getsizeof([1, 2, 3]))   # 28 et 88 octets : objets Python « lourds »
# getsizeof est SUPERFICIEL : il ignore les objets référencés par la liste

liste = list(range(1_000_000))
tableau = np.arange(1_000_000, dtype=np.int64)
print(f"NumPy : {tableau.nbytes / 1e6:.0f} Mo (8 octets par entier)")

tracemalloc.start()
avant = tracemalloc.take_snapshot()
gros = [str(i) * 3 for i in range(200_000)]
apres = tracemalloc.take_snapshot()
for stat in apres.compare_to(avant, "lineno")[:1]:
    print(stat)                                    # fichier:ligne, taille allouée, nombre de blocs
courant, pic = tracemalloc.get_traced_memory()
print(f"courant {courant / 1e6:.1f} Mo, pic {pic / 1e6:.1f} Mo")
tracemalloc.stop()
```

Une liste Python de 1 million d'entiers occupe environ 8 Mo de pointeurs **plus** 28 octets par objet entier (hors petits entiers mis en cache), soit plus de 30 Mo, contre 8 Mo pour le tableau NumPy contigu. Pour le suivi global d'un processus : `memray` (Bloomberg) ou `scalene`, qui profile CPU et mémoire ligne par ligne.

### Réduire la mémoire d'un DataFrame

```python
import numpy as np
import pandas as pd

n = 1_000_000
rng = np.random.default_rng(0)
df = pd.DataFrame({
    "pays": rng.choice(["FR", "DE", "ES", "IT", "BE"], n),
    "age": rng.integers(18, 90, n),
    "score": rng.random(n),
})
avant = df.memory_usage(deep=True).sum() / 1e6          # deep=True : compte vraiment les chaînes

optim = df.assign(
    pays=df["pays"].astype("category"),                 # 5 valeurs distinctes → codes entiers
    age=pd.to_numeric(df["age"], downcast="unsigned"),  # int64 → uint8
    score=df["score"].astype("float32"),                # précision suffisante pour un score
)
apres = optim.memory_usage(deep=True).sum() / 1e6
print(f"{avant:.0f} Mo → {apres:.0f} Mo ({avant / apres:.0f}× moins)")
print(optim.dtypes.to_dict())
```

| Levier | Gain typique | Attention |
| --- | --- | --- |
| `category` pour les colonnes texte à faible cardinalité | ×5 à ×50 | inutile si presque toutes les valeurs sont distinctes |
| `downcast` des entiers, `float32` | ×2 à ×8 | débordement, perte de précision |
| `usecols=` et `dtype=` dès `read_csv` | on ne charge pas l'inutile | — |
| lecture par morceaux (`chunksize=`) | mémoire bornée | agrégations à recombiner |
| format **Parquet** (colonnes, compression, types conservés) | fichiers ×5 à ×10 plus petits, lecture plus rapide | — |
| changer d'outil : Polars, DuckDB, Spark | traitement hors mémoire ou distribué | coût d'apprentissage |

::: quiz Quiz 1.1 — Amdahl
Une fonction représente 60 % du temps d'un job. Tu la rends 3 fois plus rapide. Quel est le gain global ?

- [ ] 3×
- [ ] 1,8×
- [x] 1,67×
- [ ] 1,2×
  > \(S = 1 / (0{,}4 + 0{,}6/3) = 1 / 0{,}6 \approx 1{,}67\). Le job passe de 100 % à 60 % de son temps initial. Même infiniment rapide, la fonction laisserait 40 % : gain maximal de 2,5×.
:::

::: quiz Quiz 1.2 — Lire un profil
Dans un tri par `tottime`, la fonction `parse_date` arrive en tête avec `ncalls = 4 000 000` et `tottime = 38 s`. Quelle piste est la plus prometteuse ?

- [ ] Acheter un processeur plus rapide
- [x] Éviter d'appeler `parse_date` ligne par ligne : convertir toute la colonne d'un coup (`pd.to_datetime(df["date"], format=...)`) ou mémoïser si les valeurs se répètent
- [ ] Ajouter des `print` dans `parse_date`
- [ ] Passer `parse_date` en récursif
  > Quatre millions d'appels d'une fonction Python ont un coût fixe élevé (appel, conversion). La solution est de **ne plus boucler en Python** : une opération vectorisée traite la colonne en C. Si beaucoup de dates sont identiques, un cache évite aussi de recalculer.
:::

::: quiz Quiz 1.3 — Mémoire
Pourquoi `df.memory_usage()` sans `deep=True` sous-estime-t-il la mémoire d'une colonne de chaînes de type `object` ?

- [ ] Parce que pandas compresse les chaînes automatiquement
- [x] Parce qu'il ne compte que les pointeurs (8 octets par ligne), pas les objets chaînes pointés
- [ ] Parce que les chaînes sont stockées sur le disque
- [ ] Il ne la sous-estime pas
  > Une colonne `object` est un tableau de **références** vers des objets Python. Sans `deep=True`, pandas ne compte que ces références. Avec `deep=True`, il mesure chaque chaîne. C'est le même piège que `sys.getsizeof`, qui est superficiel.
:::

::: exo Exercice 1 — Profiler puis optimiser
Ce code calcule, pour chaque transaction, si le client figure dans une liste noire, et met 40 s sur les vraies données :

```python
import random

random.seed(1)
liste_noire = [f"C{random.randint(0, 10**6)}" for _ in range(20_000)]
transactions = [f"C{random.randint(0, 10**6)}" for _ in range(20_000)]

def suspects(transactions, liste_noire):
    return [t for t in transactions if t in liste_noire]
```

1. Sans profileur, prédis la complexité. Mesure ensuite avec `timeit`.
2. Propose une version optimisée, vérifie que le résultat est identique et mesure le gain.
?? Voir la solution
`t in liste_noire` parcourt la liste : \(O(m)\) par transaction, donc \(O(n \cdot m)\) au total, soit 400 millions de comparaisons dans le pire cas. Avec un `set` (table de hachage), le test d'appartenance est en \(O(1)\) en moyenne : \(O(n + m)\) au total.

```python
import random, timeit

random.seed(1)
liste_noire = [f"C{random.randint(0, 10**6)}" for _ in range(20_000)]
transactions = [f"C{random.randint(0, 10**6)}" for _ in range(20_000)]

def suspects(transactions, liste_noire):
    return [t for t in transactions if t in liste_noire]

def suspects_rapide(transactions, liste_noire):
    noire = set(liste_noire)                      # construit une seule fois : O(m)
    return [t for t in transactions if t in noire]

assert suspects(transactions, liste_noire) == suspects_rapide(transactions, liste_noire)   # même résultat, même ordre
lent = min(timeit.repeat(lambda: suspects(transactions, liste_noire), number=1, repeat=3))
rapide = min(timeit.repeat(lambda: suspects_rapide(transactions, liste_noire), number=1, repeat=3))
print(f"{lent:.2f} s → {rapide * 1e3:.1f} ms  (≈ {lent / rapide:.0f}× plus rapide)")
```

Le gain (de l'ordre du millier de fois ici) vient d'un changement de **complexité**, pas d'une micro-optimisation. Erreur fréquente : écrire `if t in set(liste_noire)` **dans** la compréhension, ce qui reconstruit l'ensemble à chaque itération et rend le code encore plus lent. En pandas, l'équivalent est `df[df["client"].isin(liste_noire)]`.
:::

::: culture Repères
- **1974** : Donald Knuth, *Structured Programming with go to Statements*, contient la célèbre phrase sur l'optimisation prématurée.
- **1967** : Gene Amdahl présente l'argument qui deviendra sa loi ; **1988** : John Gustafson la nuance (avec plus de processeurs, on traite souvent de **plus gros** problèmes).
- **2011** : Brendan Gregg invente les flame graphs pour analyser des performances MySQL.

Ressources : [Documentation timeit](https://docs.python.org/fr/3/library/timeit.html), [Les profileurs Python](https://docs.python.org/fr/3/library/profile.html), [py-spy](https://github.com/benfred/py-spy), [Scalene](https://github.com/plasma-umass/scalene), [Brendan Gregg : Flame Graphs](https://www.brendangregg.com/flamegraphs.html), [pandas : scaling to large datasets](https://pandas.pydata.org/docs/user_guide/scale.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Démarche | objectif chiffré → mesure de référence → profil → optimiser le point chaud → re-mesurer et tester |
| Amdahl | \(S = 1/((1-p) + p/s)\) : viser la partie dominante ; la partie séquentielle borne le parallélisme |
| Benchmark | `timeit` répété (minimum), données réalistes, échauffement, résultats identiques |
| CPU | cProfile + pstats (`tottime` = point chaud, `cumtime` = branche), py-spy en production, line_profiler, flame graphs |
| Mémoire | `getsizeof` superficiel, `tracemalloc`, `memory_usage(deep=True)` ; category, downcast, float32, Parquet, chunks |
| Gains majeurs | changer de complexité (set, dict), vectoriser : bien avant les micro-optimisations |

## 🔗 Voir aussi

- **Matière** : [[Cours/performance/Index Performance|Index Performance & profilage]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/performance/md/1-vectorisation-cache-parallelisme|Vectorisation, cache et parallélisme]]
- **Liens** : [[Cours/algo/Index Algorithmique|Algorithmique]] · [[Cours/python/Index Python & Data|Python & Data]] · [[Cours/debogage/Index Débogage|Débogage]]
