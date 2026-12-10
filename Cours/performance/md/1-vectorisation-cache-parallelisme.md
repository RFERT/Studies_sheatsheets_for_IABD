---
title: Performance — vectorisation, cache et parallélisme
subtitle: Sortir de la boucle Python, choisir la bonne structure, mémoïser, et paralléliser au bon niveau (threads, processus, async).
domains: DATA, IA, BIG DATA
tags: performance, vectorisation, NumPy, broadcasting, pandas, apply, Numba, structures de données, set, deque, heapq, bisect, mémoïsation, lru_cache, joblib, GIL, threads, multiprocessing, concurrent.futures, asyncio, free-threading, I/O-bound, CPU-bound
niveau: Intermédiaire
duree: 80 min
objectifs: Remplacer les boucles Python par des opérations vectorisées NumPy/pandas ; choisir la structure de données adaptée (set, dict, deque, heapq, bisect) ; mémoïser avec lru_cache et joblib.Memory ; distinguer tâches CPU-bound et I/O-bound et choisir entre threads, processus et asyncio en tenant compte du GIL et du Python free-threaded.
---

::: goal Prérequis
- [[Cours/performance/md/0-mesurer-profiler|Module 1]] : benchmark, profilage, Amdahl.
- **NumPy** et **pandas** ; notions de processus et threads (voir [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]]).
:::

## 1. Pourquoi une boucle Python est lente

À chaque tour de boucle, l'interpréteur CPython décode l'instruction, vérifie dynamiquement les **types**, manipule des **objets** alloués sur le tas (chaque nombre est un objet de 28 octets ou plus) et gère les compteurs de références. NumPy, lui, applique **une** boucle compilée en C sur un bloc mémoire **contigu** de valeurs brutes, et peut utiliser les instructions **SIMD** du processeur (plusieurs nombres par instruction).

```python
import timeit
import numpy as np

rng = np.random.default_rng(0)
prix = rng.random(1_000_000) * 100
qte = rng.integers(1, 10, 1_000_000)

def total_boucle(prix, qte):
    total = 0.0
    for p, q in zip(prix, qte):
        total += p * q
    return total

def total_vectorise(prix, qte):
    return float(prix @ qte)              # produit scalaire, ou (prix * qte).sum()

assert np.isclose(total_boucle(prix, qte), total_vectorise(prix, qte))
t1 = min(timeit.repeat(lambda: total_boucle(prix, qte), number=1, repeat=3))
t2 = min(timeit.repeat(lambda: total_vectorise(prix, qte), number=1, repeat=3))
print(f"boucle {t1 * 1e3:.0f} ms, vectorisé {t2 * 1e3:.2f} ms : ≈ {t1 / t2:.0f}×")
```

### Penser en tableaux

| Boucle Python | Équivalent vectorisé |
| --- | --- |
| `if x > 0: y = x else: y = 0` | `np.where(x > 0, x, 0)` ou `np.maximum(x, 0)` |
| plusieurs conditions imbriquées | `np.select([c1, c2], [v1, v2], default=v3)` |
| compter les valeurs qui vérifient une condition | `(x > seuil).sum()` (les booléens valent 0/1) |
| calcul cumulatif | `np.cumsum`, `np.cumprod`, `np.maximum.accumulate` |
| distances entre tous les points | **broadcasting** : `a[:, None, :] - b[None, :, :]` |
| `df.apply(f, axis=1)` ligne par ligne | opérations sur colonnes entières, `.str`, `.dt`, `merge`, `groupby().transform` |

```python
import numpy as np
import pandas as pd

# Broadcasting : distance euclidienne de 1 000 points à 50 centres, sans boucle
rng = np.random.default_rng(1)
points, centres = rng.random((1_000, 2)), rng.random((50, 2))
d = np.sqrt(((points[:, None, :] - centres[None, :, :]) ** 2).sum(axis=2))   # forme (1000, 50)
print(d.shape, d.argmin(axis=1)[:5])                    # centre le plus proche de chaque point (k-means !)

# pandas : apply ligne par ligne vs colonnes
df = pd.DataFrame({"ca": rng.random(200_000) * 1000, "pays": rng.choice(["FR", "DE"], 200_000)})
tva = {"FR": 0.20, "DE": 0.19}
lent = df.apply(lambda r: r["ca"] * (1 + tva[r["pays"]]), axis=1)    # une fonction Python par ligne
rapide = df["ca"] * (1 + df["pays"].map(tva))                          # deux opérations vectorisées
assert np.allclose(lent, rapide)
```

::: warn Les limites de la vectorisation
- Le broadcasting crée des tableaux **intermédiaires** : `(1000, 50, 2)` passe encore, `(10⁶, 10⁵, 2)` demande des téraoctets. Découper en blocs, ou utiliser des structures adaptées (`scipy.spatial.cKDTree` pour les plus proches voisins).
- Certains algorithmes sont **intrinsèquement séquentiels** (chaque étape dépend de la précédente, avec des branchements). On les compile alors : **Numba** (`@njit` compile une fonction Python numérique en code machine via LLVM), **Cython**, ou une extension en **Rust** avec PyO3 (voir [[Cours/rust/Index Rust|Rust]]).
:::

## 2. La bonne structure de données

| Besoin | Mauvais choix | Bon choix | Complexité |
| --- | --- | --- | --- |
| test d'appartenance répété | `list` (`in` en \(O(n)\)) | `set` / `dict` | \(O(1)\) en moyenne |
| file FIFO (ajout à droite, retrait à gauche) | `list.pop(0)` (\(O(n)\)) | `collections.deque` | \(O(1)\) aux deux bouts |
| les k plus grands d'un flux | trier tout (\(O(n \log n)\)) | `heapq.nlargest(k, …)` | \(O(n \log k)\) |
| priorité dynamique (Dijkstra, ordonnanceur) | liste triée à chaque insertion | `heapq` | \(O(\log n)\) par opération |
| recherche dans une liste triée | parcours | `bisect` | \(O(\log n)\) |
| compter des occurrences | `dict` + `if` | `collections.Counter` | \(O(n)\), code plus clair |
| concaténer beaucoup de chaînes | `s += morceau` en boucle | `"".join(morceaux)` | linéaire garanti |

```python
from collections import deque, Counter
import heapq, bisect

fenetre = deque(maxlen=3)                     # fenêtre glissante : les anciens éléments sortent seuls
for x in [5, 1, 4, 2, 8]:
    fenetre.append(x)
print(list(fenetre))                          # [4, 2, 8]

print(heapq.nlargest(3, [7, 1, 9, 4, 12, 3])) # [12, 9, 7]

seuils = [0, 18, 30, 50, 65]                  # tranches d'âge triées
tranches = ["<18", "18-29", "30-49", "50-64", "65+"]
print(tranches[bisect.bisect_right(seuils, 42) - 1])   # 30-49

print(Counter("abracadabra").most_common(2))  # [('a', 5), ('b', 2)]
```

## 3. Cache et mémoïsation

**Mémoïser** consiste à retenir le résultat d'une fonction **pure** (même entrée → même sortie, sans effet de bord) pour ne pas le recalculer.

```python
from functools import lru_cache
import time

@lru_cache(maxsize=None)                 # functools.cache est un alias plus court (Python 3.9+)
def chemins(n, k):
    """Nombre de chemins dans une grille n×k (déplacements droite/bas) : récurrence naïve exponentielle."""
    if n == 0 or k == 0:
        return 1
    return chemins(n - 1, k) + chemins(n, k - 1)

debut = time.perf_counter()
print(chemins(16, 16), f"{(time.perf_counter() - debut) * 1e3:.1f} ms")   # 601080390, C(32,16)
print(chemins.cache_info())             # hits, misses, taille du cache
```

Sans cache, `chemins(16, 16)` ferait plus d'un milliard d'appels (\(2\binom{32}{16} - 1\)) ; avec, il n'y a que 288 calculs distincts : les \(17 \times 17\) couples \((n, k)\), sauf \((0, 0)\), jamais atteint. `cache_info()` le confirme (`misses=288`). C'est exactement l'idée de la **programmation dynamique** (voir [[Cours/algo/Index Algorithmique|Algorithmique]]).

| Outil | Portée | Usage |
| --- | --- | --- |
| `functools.lru_cache(maxsize=N)` | mémoire, un processus | fonctions pures appelées avec des arguments **hashables** ; `maxsize` borne la mémoire |
| `joblib.Memory(dossier).cache` | **disque**, survit aux redémarrages | étapes coûteuses d'un notebook ou d'un pipeline (features, embeddings) |
| Redis, memcached | partagé entre machines | cache applicatif (voir le cours Architecture logicielle) |
| `st.cache_data` (Streamlit) | application web | éviter de recharger les données à chaque interaction |

::: warn Pièges du cache
- Ne mémoïser que des fonctions **pures** : mettre en cache `lire_stock()` sert des valeurs périmées.
- Les arguments doivent être **hashables** : un DataFrame ou une liste provoque `TypeError: unhashable type`.
- Sur une **méthode**, `lru_cache` garde une référence vers `self` : les objets ne sont jamais libérés. Préférer `functools.cached_property` pour un attribut calculé une fois par instance.
:::

## 4. Parallélisme : threads, processus, asyncio

D'abord, qualifier la tâche :

- **I/O-bound** : le programme **attend** (réseau, disque, base de données). Le CPU est presque inactif.
- **CPU-bound** : le programme **calcule** (parsing, boucles numériques, entraînement).

Le **GIL** (*Global Interpreter Lock*) de CPython empêche deux threads d'exécuter du **bytecode Python** en même temps. Il est **relâché** pendant les attentes d'entrées/sorties et dans beaucoup de code C (NumPy, compression, hachage).

| Outil | Idéal pour | Pourquoi |
| --- | --- | --- |
| `ThreadPoolExecutor` | I/O-bound (appels HTTP, lectures S3) | le GIL est libéré pendant l'attente ; threads légers |
| `ProcessPoolExecutor`, `multiprocessing` | CPU-bound en Python pur | un interpréteur (et un GIL) par processus ; coût : démarrage et **sérialisation** (pickle) des données |
| `asyncio` | des milliers de connexions simultanées | un seul thread, coopératif ; nécessite des bibliothèques asynchrones (`httpx`, `aiohttp`) |
| NumPy, Polars, scikit-learn (`n_jobs=-1`) | calcul numérique | le parallélisme est déjà **à l'intérieur**, en code natif |

```python
import time
from concurrent.futures import ThreadPoolExecutor

def telecharger(i):
    time.sleep(0.2)                      # simule une requête réseau de 200 ms (I/O : GIL libéré)
    return i * i

debut = time.perf_counter()
sequentiel = [telecharger(i) for i in range(10)]
t_seq = time.perf_counter() - debut

debut = time.perf_counter()
with ThreadPoolExecutor(max_workers=10) as pool:
    parallele = list(pool.map(telecharger, range(10)))     # conserve l'ordre des entrées
t_par = time.perf_counter() - debut

assert sequentiel == parallele
print(f"séquentiel {t_seq:.1f} s, 10 threads {t_par:.1f} s")   # ≈ 2.0 s contre ≈ 0.2 s
```

```python
import asyncio, time

async def appel_api(i):
    await asyncio.sleep(0.2)             # en vrai : await client.get(url) avec httpx.AsyncClient
    return i

async def main():
    limite = asyncio.Semaphore(100)      # ne pas ouvrir 10 000 connexions d'un coup
    async def borne(i):
        async with limite:
            return await appel_api(i)
    return await asyncio.gather(*(borne(i) for i in range(1_000)))

debut = time.perf_counter()
resultats = asyncio.run(main())
print(len(resultats), f"appels en {time.perf_counter() - debut:.1f} s")   # ≈ 2 s (10 vagues de 100)
```

Pour un calcul CPU-bound en Python pur, on utilise `ProcessPoolExecutor` dans un script protégé par `if __name__ == "__main__":` (obligatoire sous Windows et macOS, où les processus fils réimportent le module). Le gain n'est réel que si chaque tâche est **assez grosse** pour amortir la sérialisation : on envoie des **lots**, pas un élément à la fois (`chunksize=` dans `pool.map`).

::: info Python sans GIL
Depuis Python 3.13, une version **free-threaded** (sans GIL, PEP 703) est disponible en option, d'abord expérimentale. Avec Python 3.14, elle est **officiellement prise en charge** (PEP 779), tout en restant optionnelle et non installée par défaut. Les threads peuvent alors exécuter du Python en parallèle sur plusieurs cœurs, à condition que les extensions C utilisées soient compatibles. Le code doit protéger correctement ses données partagées (verrous) : le GIL masquait certaines erreurs de concurrence.
:::

::: quiz Quiz 2.1 — Choisir l'outil
Un script télécharge 5 000 fichiers JSON depuis une API (≈ 300 ms d'attente chacun), puis fait un petit traitement. Quel outil apporte le plus de gain ?

- [ ] `ProcessPoolExecutor` avec autant de processus que de cœurs
- [x] `ThreadPoolExecutor` (quelques dizaines de threads) ou `asyncio` avec une limite de concurrence
- [ ] Vectoriser avec NumPy
- [ ] Aucun : le GIL empêche tout parallélisme
  > La tâche est **I/O-bound** : le temps est passé à attendre le réseau, et le GIL est libéré pendant l'attente. Des threads ou de l'asynchrone recouvrent ces attentes. Des processus fonctionneraient aussi, mais ils sont plus lourds sans rien apporter. Respecter les limites de débit de l'API (sémaphore, backoff).
:::

::: quiz Quiz 2.2 — Vectorisation
Quelle expression remplace `[1 if x > 0 else -1 if x < 0 else 0 for x in arr]` de façon vectorisée ?

- [ ] `arr.apply(signe)`
- [x] `np.sign(arr)`
- [ ] `np.where(arr > 0, 1, -1)`
- [ ] `sorted(arr)`
  > `np.sign` renvoie -1, 0 ou 1 en C sur tout le tableau. `np.where(arr > 0, 1, -1)` oublie le cas 0. Les tableaux NumPy n'ont pas de méthode `.apply`. Pour des conditions arbitraires, on utiliserait `np.select`.
:::

::: quiz Quiz 2.3 — lru_cache
Pourquoi `@lru_cache` sur `def features(df: pd.DataFrame)` échoue-t-il à l'appel ?

- [ ] Parce que pandas interdit les décorateurs
- [x] Parce que le cache utilise les arguments comme clés de dictionnaire, et un DataFrame n'est pas hashable
- [ ] Parce que `maxsize` vaut 0 par défaut
- [ ] Il ne peut pas échouer
  > `lru_cache` construit une clé à partir des arguments : ils doivent être hashables (immuables). On passe alors un identifiant (chemin de fichier, date de partition), ou on utilise `joblib.Memory`, qui hache le contenu des arguments.
:::

::: exo Exercice 2 — Accélérer un calcul de features
Ce code calcule, pour chaque client, le nombre de commandes et le panier moyen sur les 30 derniers jours, et met plusieurs minutes :

```text
resultats = []
for client in df_clients["id"]:
    sous = df_cmd[(df_cmd["client"] == client) & (df_cmd["date"] >= limite)]
    resultats.append({"client": client, "n": len(sous), "panier": sous["montant"].mean()})
features = pd.DataFrame(resultats)
```

1. Quelle est la complexité de cette boucle ? 2. Réécris-la de façon vectorisée et vérifie l'équivalence sur des données générées.
?? Voir la solution
Pour chaque client, le filtre parcourt **toutes** les commandes : \(O(C \times N)\) (10⁵ clients × 10⁶ commandes = 10¹¹ comparaisons). Un `groupby` trie ou hache les commandes **une seule fois** : \(O(N)\) ou \(O(N \log N)\).

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
df_clients = pd.DataFrame({"id": np.arange(300)})
df_cmd = pd.DataFrame({
    "client": rng.integers(0, 320, 5_000),                   # quelques clients inconnus
    "date": pd.Timestamp("2026-03-31") - pd.to_timedelta(rng.integers(0, 90, 5_000), unit="D"),
    "montant": rng.random(5_000) * 100,
})
limite = pd.Timestamp("2026-03-01")

# Version lente (référence)
lent = []
for client in df_clients["id"]:
    sous = df_cmd[(df_cmd["client"] == client) & (df_cmd["date"] >= limite)]
    lent.append({"client": client, "n": len(sous), "panier": sous["montant"].mean()})
lent = pd.DataFrame(lent)

# Version vectorisée : filtrer une fois, agréger une fois, puis rattacher à tous les clients
agg = (df_cmd[df_cmd["date"] >= limite]
       .groupby("client")["montant"]
       .agg(n="size", panier="mean"))
rapide = (df_clients.rename(columns={"id": "client"})
          .merge(agg, left_on="client", right_index=True, how="left")
          .fillna({"n": 0})
          .astype({"n": int}))

pd.testing.assert_frame_equal(lent, rapide.reset_index(drop=True), check_dtype=False)
print("résultats identiques ;", rapide.head(3).to_dict("records"))
```

Points d'attention : la jointure `how="left"` conserve les clients **sans** commande (comme la boucle, qui donne `n = 0` et `panier = NaN`) ; `assert_frame_equal` garantit l'équivalence **avant** de mesurer le gain. Sur les vraies volumétries, on passe de plusieurs minutes à moins d'une seconde. Au-delà de la mémoire d'une machine, la même requête s'écrit en DuckDB, Polars ou Spark.
:::

::: culture Repères
- **1992** : Guido van Rossum introduit le GIL avec le support des threads ; il simplifie la gestion mémoire par comptage de références.
- **2006** : Travis Oliphant publie NumPy en unifiant Numeric et Numarray ; en 2020, l'article *Array programming with NumPy* paraît dans *Nature*.
- **2023** : la PEP 703 (Sam Gross) pour un CPython sans GIL est acceptée ; le build free-threaded arrive en option dans Python 3.13 (2024), puis devient officiellement pris en charge dans 3.14 (2025).

Ressources : [NumPy : broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html), [concurrent.futures](https://docs.python.org/fr/3/library/concurrent.futures.html), [asyncio](https://docs.python.org/fr/3/library/asyncio.html), [PEP 703](https://peps.python.org/pep-0703/), [PEP 779](https://peps.python.org/pep-0779/), [Numba](https://numba.pydata.org/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Vectorisation | une boucle C sur des données contiguës au lieu d'objets Python ; `np.where`, `np.select`, broadcasting, colonnes pandas plutôt que `apply` |
| Limites | mémoire des intermédiaires ; algorithmes séquentiels → Numba, Cython, Rust |
| Structures | `set`/`dict` pour l'appartenance, `deque`, `heapq`, `bisect`, `Counter`, `"".join` |
| Cache | fonctions pures et arguments hashables ; `lru_cache` (mémoire), `joblib.Memory` (disque), Redis (partagé) |
| Parallélisme | I/O-bound → threads ou asyncio ; CPU-bound pur Python → processus (gros lots) ; code natif → parallélisme interne |
| GIL | bloque le bytecode Python simultané, relâché pendant les I/O et dans NumPy ; free-threading optionnel (3.13 expérimental, 3.14 pris en charge) |

## 🔗 Voir aussi

- **Matière** : [[Cours/performance/Index Performance|Index Performance & profilage]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/performance/md/0-mesurer-profiler|Mesurer et profiler]]
- **Liens** : [[Cours/python/Index Python & Data|Python & Data]] · [[Cours/big-data/Index Big Data|Big Data]] · [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]] · [[Cours/rust/Index Rust|Rust]]
