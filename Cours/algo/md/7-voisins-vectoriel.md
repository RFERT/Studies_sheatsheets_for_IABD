---
title: Plus proches voisins et recherche vectorielle — k-d tree, LSH, HNSW, IVF et quantification
subtitle: Retrouver en quelques millisecondes les vecteurs les plus proches parmi des millions, le cœur du RAG, de la recommandation et de la détection de doublons.
domains: IA, DATA, BIG DATA
tags: plus proches voisins, k-NN, recherche vectorielle, embeddings, similarité cosinus, distance euclidienne, fléau de la dimension, k-d tree, LSH, SimHash, hyperplans aléatoires, HNSW, graphe de proximité, IVF, k-means, quantification par produit, PQ, FAISS, rappel@k, base vectorielle, RAG
niveau: Avancé (3e année)
duree: 110 min
objectifs: Formuler la recherche des \(k\) plus proches voisins et la résoudre exactement en vectorisant le calcul ; expliquer le **fléau de la dimension** et pourquoi les arbres (k-d tree) s'effondrent en grande dimension ; mettre en œuvre trois familles d'index **approchés** (LSH, graphes de proximité type HNSW, partitionnement IVF) ; mesurer le compromis **rappel / vitesse / mémoire** ; dimensionner un index avec la quantification par produit.
---

::: goal Prérequis
- **Module 1** : complexité, tas (`heapq`), dichotomie. **Module 6** : hachage et MinHash (la LSH en est la cousine).
- **Mathématiques** : produit scalaire, normes, angle entre deux vecteurs ; **Python** : NumPy (diffusion, `argpartition`).
- **Machine Learning** : k-means et k plus proches voisins (on réutilise les idées, pas le code).
:::

## 1. Le problème

On dispose de \(n\) vecteurs de dimension \(d\) (des *embeddings* de textes, d'images, de produits, d'utilisateurs) et d'une requête \(q\). On veut les \(k\) vecteurs **les plus proches** de \(q\).

| Usage | Vecteurs | Ordre de grandeur |
| --- | --- | --- |
| RAG : retrouver les passages utiles pour un LLM | embeddings de textes, \(d \approx 384\) à 3 072 | \(10^5\) à \(10^9\) passages |
| Recommandation « produits similaires » | embeddings de produits | \(10^6\) à \(10^8\) |
| Détection de doublons, d'images proches | embeddings d'images | \(10^7\) et plus |
| Classifieur k-NN, détection d'anomalies | variables numériques | \(10^4\) à \(10^7\) |

### 1.1 Quelle distance ?

- **Euclidienne** \(\lVert x - q \rVert\) : variables numériques comparables (penser à **standardiser**).
- **Cosinus** \(\cos(x, q) = \dfrac{x \cdot q}{\lVert x\rVert \lVert q\rVert}\) : embeddings, où seule la **direction** compte.

Pour des vecteurs **normalisés** (\(\lVert x \rVert = \lVert q \rVert = 1\)), les deux sont équivalentes :

\[
\lVert x - q \rVert^2 = \lVert x\rVert^2 + \lVert q\rVert^2 - 2\, x \cdot q = 2 - 2\cos(x, q)
\]

Minimiser la distance revient donc à maximiser le cosinus, c'est-à-dire le produit scalaire. C'est pourquoi les bases vectorielles normalisent souvent les vecteurs à l'insertion.

### 1.2 La force brute, bien écrite

La recherche exacte coûte \(O(nd)\) par requête. En Python pur, c'est lent ; avec NumPy, c'est un produit matrice-vecteur optimisé (BLAS), souvent **suffisant jusqu'à quelques centaines de milliers de vecteurs**.

```python
import numpy as np

rng = np.random.default_rng(0)
n, d, k = 20_000, 64, 5
amas = rng.normal(size=(300, d))                       # de vrais embeddings forment des amas (thèmes, catégories)
X = (amas[rng.integers(0, 300, n)] + 0.5 * rng.normal(size=(n, d))).astype(np.float32)
q = rng.normal(size=d).astype(np.float32)

def knn_exact(X, q, k):
    d2 = (X ** 2).sum(axis=1) - 2 * X @ q + q @ q      # ||x - q||² pour tous les x, sans boucle
    idx = np.argpartition(d2, k)[:k]                   # les k plus petits en O(n), non triés
    return idx[np.argsort(d2[idx])]                    # on ne trie que ces k-là

verite = knn_exact(X, q, k)
naif = np.argsort(np.linalg.norm(X - q, axis=1))[:k]
print(verite.tolist(), (verite == naif).all())   # [14946, 17283, 7369, 12612, 8854] True
```

::: tip `argpartition` plutôt que `argsort`
Trier les \(n\) distances coûte \(O(n \log n)\). `np.argpartition` place les \(k\) plus petites devant en \(O(n)\) (c'est le *quickselect* du module 6) : on ne trie ensuite que ces \(k\) éléments.
:::

## 2. Le fléau de la dimension

En grande dimension, les distances **se concentrent** : le plus proche et le plus lointain voisin sont presque à la même distance. Mesurons-le sur des points uniformes dans un hypercube :

```python
for dim in (2, 10, 100, 1000):
    P = rng.random((2_000, dim))
    dist = np.linalg.norm(P[1:] - P[0], axis=1)
    print(dim, round((dist.max() - dist.min()) / dist.min(), 2))
# 2 46.19
# 10 5.66
# 100 0.44
# 1000 0.13
```

Le **contraste relatif** \((d_{\max} - d_{\min})/d_{\min}\) s'effondre quand la dimension augmente. Deux conséquences :

1. Les méthodes qui **élaguent** l'espace (arbres) ne peuvent plus exclure de régions : elles finissent par tout visiter.
2. La notion même de « plus proche voisin » perd son sens sur des données **sans structure**. Heureusement, les embeddings réels vivent près de variétés de **faible dimension intrinsèque** : c'est ce qui rend la recherche approchée efficace en pratique.

## 3. Les arbres k-d : parfaits en petite dimension

Un **k-d tree** coupe l'espace récursivement par un hyperplan perpendiculaire à un axe, à la **médiane** des points. Pour chercher le plus proche voisin, on descend du côté de la requête, puis on ne visite l'autre côté que si la **boule** autour de la requête (de rayon = meilleure distance trouvée) traverse l'hyperplan.

```python
def construire(points, ids, prof=0):
    if len(ids) == 0:
        return None
    axe = prof % points.shape[1]
    ids = ids[np.argsort(points[ids, axe])]
    m = len(ids) // 2
    return (ids[m], axe, construire(points, ids[:m], prof + 1), construire(points, ids[m + 1:], prof + 1))

def plus_proche(noeud, points, q, meilleur=(np.inf, -1), visites=None):
    if noeud is None:
        return meilleur
    i, axe, gauche, droite = noeud
    visites[0] += 1
    dist = np.linalg.norm(points[i] - q)
    if dist < meilleur[0]:
        meilleur = (dist, i)
    ecart = q[axe] - points[i, axe]
    proche, loin = (gauche, droite) if ecart < 0 else (droite, gauche)
    meilleur = plus_proche(proche, points, q, meilleur, visites)
    if abs(ecart) < meilleur[0]:                   # la boule traverse l'hyperplan : il faut regarder
        meilleur = plus_proche(loin, points, q, meilleur, visites)
    return meilleur

for dim in (2, 8, 32):
    P = rng.random((5_000, dim))
    arbre = construire(P, np.arange(len(P)))
    total, justes = 0, 0
    for _ in range(50):
        r = rng.random(dim)
        visites = [0]
        _, i = plus_proche(arbre, P, r, visites=visites)
        total += visites[0]
        justes += i == np.argmin(np.linalg.norm(P - r, axis=1))
    print(f"d={dim:>2} : {total / 50 / len(P):.1%} des points visités, {justes}/50 exacts")
# d= 2 : 0.4% des points visités, 50/50 exacts
# d= 8 : 11.0% des points visités, 50/50 exacts
# d=32 : 100.0% des points visités, 50/50 exacts
```

La recherche reste **exacte** (le test de la boule ne rate jamais le bon voisin), mais en dimension 32 elle visite **tous** les nœuds : autant faire de la force brute, sans le coût de la récursion. Les k-d trees (et leurs cousins, *ball trees*) sont excellents pour des données **géographiques** (\(d = 2\) ou 3) ou des tables de quelques variables, et c'est ce qu'utilise `sklearn.neighbors` dans ces cas-là.

::: quiz Quiz 8.1 — Choisir l'index
Tu dois trouver les 10 restaurants les plus proches d'un utilisateur (latitude, longitude) parmi 2 millions, des milliers de fois par seconde. Quel choix ?
- [x] Un arbre spatial (k-d tree, R-tree, ou un geohash), exact et rapide en dimension 2
- [ ] Un index HNSW, car c'est le plus moderne
- [ ] La force brute NumPy sur les 2 millions de points à chaque requête
- [ ] Une LSH à hyperplans aléatoires
> En dimension 2, l'élagage des arbres est redoutable : on ne visite qu'une infime partie des points, et la réponse est exacte. Les index approchés (HNSW, LSH) sont faits pour la grande dimension. Les bases géographiques (PostGIS) utilisent des R-trees ou des grilles pour la même raison.
:::

## 4. La recherche approchée (ANN)

En grande dimension, on accepte de **rater parfois** le vrai voisin en échange d'une vitesse de 10 à 1 000 fois supérieure. On mesure la qualité par le **rappel@k** : la proportion des \(k\) vrais voisins retrouvés.

\[
\text{rappel@}k = \frac{\lvert \text{résultat} \cap \text{vrais } k \text{ voisins} \rvert}{k}
\]

Trois grandes familles se partagent le terrain.

### 4.1 LSH : hacher pour que les proches se percutent

Une fonction de hachage **sensible à la localité** (LSH) donne la **même** valeur aux vecteurs proches avec une forte probabilité, et à l'opposé du hachage classique. Pour le cosinus (Charikar, 2002) : tirer un hyperplan aléatoire de normale \(r\), et garder le **signe** de \(r \cdot x\). Deux vecteurs d'angle \(\theta\) tombent du même côté avec probabilité :

\[
\Pr[\operatorname{signe}(r \cdot x) = \operatorname{signe}(r \cdot y)] = 1 - \frac{\theta}{\pi}
\]

```python
x = rng.normal(size=d)
y = x + 0.6 * rng.normal(size=d)                       # un vecteur assez proche de x
theta = np.arccos(x @ y / np.linalg.norm(x) / np.linalg.norm(y))
R = rng.normal(size=(100_000, d))                      # 100 000 hyperplans aléatoires
empirique = np.mean(np.sign(R @ x) == np.sign(R @ y))
print(round(1 - theta / np.pi, 3), round(empirique, 3))   # 0.842 0.845 : la formule est vérifiée
```

On concatène \(b\) bits pour former une **clé** de seau (les vecteurs éloignés se séparent vite), et on construit \(L\) tables indépendantes (un voisin proche a de bonnes chances de partager **au moins un** seau). On ne calcule ensuite les vraies distances que sur les **candidats**.

```python
from collections import defaultdict

Xn = X / np.linalg.norm(X, axis=1, keepdims=True)      # cosinus : on normalise

def index_lsh(Xn, b, L, graine=0):
    r = np.random.default_rng(graine)
    tables = []
    for _ in range(L):
        plans = r.normal(size=(b, Xn.shape[1]))
        bits = (Xn @ plans.T > 0)
        cles = bits @ (1 << np.arange(b))              # b bits → un entier
        seaux = defaultdict(list)
        for i, c in enumerate(cles):
            seaux[int(c)].append(i)
        tables.append((plans, seaux))
    return tables

def cherche_lsh(tables, Xn, q, k):
    b = tables[0][0].shape[0]
    cand = set()
    for plans, seaux in tables:
        cle = int((plans @ q > 0) @ (1 << np.arange(b)))
        cand.update(seaux.get(cle, []))
    cand = np.fromiter(cand, dtype=int)
    meilleurs = cand[np.argsort(-(Xn[cand] @ q))[:k]]   # vraies similarités sur les seuls candidats
    return meilleurs, len(cand)

requetes = Xn[:200] + 0.5 * rng.normal(size=(200, d)) / np.sqrt(d)   # requêtes proches de points existants
requetes /= np.linalg.norm(requetes, axis=1, keepdims=True)
vrais = [set(np.argsort(-(Xn @ r))[:10]) for r in requetes]
for b, L in ((16, 4), (12, 8), (8, 16)):
    tables = index_lsh(Xn, b, L)
    rappel, cands = 0, 0
    for r, v in zip(requetes, vrais):
        res, nc = cherche_lsh(tables, Xn, r, 10)
        rappel += len(v & set(res.tolist())) / 10
        cands += nc
    print(f"b={b:>2}, L={L:>2} : rappel@10 = {rappel / 200:.2f}, {cands / 200 / n:.2%} des points examinés")
# b=16, L= 4 : rappel@10 = 0.11, 0.03% des points examinés
# b=12, L= 8 : rappel@10 = 0.41, 0.39% des points examinés
# b= 8, L=16 : rappel@10 = 0.92, 7.38% des points examinés
```

Plus de bits par clé : des seaux plus petits, donc moins de candidats mais un rappel plus faible. Avec 8 bits et 16 tables, on retrouve 92 % des vrais voisins en n'examinant que 7 % des points. Plus de tables : un meilleur rappel, mais plus de mémoire et de candidats. La LSH a des **garanties théoriques** et se distribue très bien (c'est l'idée de MinHash + LSH du module 6 pour le Jaccard), mais en pratique, sur des embeddings, les graphes font mieux.

### 4.2 Graphes de proximité : la promenade gloutonne (NSW, HNSW)

Idée : relier chaque vecteur à des voisins proches pour former un **graphe**, puis chercher en **marchant** dans ce graphe : depuis un point d'entrée, aller vers le voisin le plus proche de la requête, et ainsi de suite. Pour ne pas s'arrêter au premier minimum local, on garde une liste des **ef** meilleurs candidats (une recherche « en faisceau »).

```python
import heapq

def cherche_graphe(voisins, B, q, ef, k, entree=0):
    vus = {entree}
    s = float(B[entree] @ q)
    candidats = [(-s, entree)]                      # tas max (par similarité) des points à explorer
    resultats = [(s, entree)]                       # tas min des ef meilleurs trouvés
    while candidats:
        ms, u = heapq.heappop(candidats)
        if -ms < resultats[0][0] and len(resultats) >= ef:
            break                                   # plus rien de prometteur à explorer
        for v in voisins[u]:
            if v in vus:
                continue
            vus.add(v)
            sv = float(B[v] @ q)
            if len(resultats) < ef or sv > resultats[0][0]:
                heapq.heappush(candidats, (-sv, v))
                heapq.heappush(resultats, (sv, v))
                if len(resultats) > ef:
                    heapq.heappop(resultats)
    meilleurs = sorted(resultats, reverse=True)[:k]
    return [v for _, v in meilleurs], len(vus)

def evaluer(voisins, B, requetes, vrais, efs):
    for ef in efs:
        rappel, vus_tot = 0, 0
        for r, v in zip(requetes, vrais):
            res, nv = cherche_graphe(voisins, B, r, ef, 10)
            rappel += len(v & set(res)) / 10
            vus_tot += nv
        print(f"  ef={ef:>3} : rappel@10 = {rappel / len(vrais):.2f}, {vus_tot / len(vrais) / len(B):.1%} des points examinés")

N = 5_000
B = Xn[:N]
req = B[:200] + 0.5 * rng.normal(size=(200, d)) / np.sqrt(d)
req /= np.linalg.norm(req, axis=1, keepdims=True)
vrais_g = [set(np.argsort(-(B @ r))[:10]) for r in req]
```

**Premier essai** : relier chaque point à ses 12 plus proches voisins (graphe *k*-NN).

```python
sims = B @ B.T
np.fill_diagonal(sims, -np.inf)
knn = np.argpartition(-sims, 12, axis=1)[:, :12].tolist()
print("graphe k-NN :")
evaluer(knn, B, req, vrais_g, (10, 40, 160))
#   ef= 10 : rappel@10 = 0.01, 0.7% des points examinés
#   ef= 40 : rappel@10 = 0.03, 1.6% des points examinés
#   ef=160 : rappel@10 = 0.04, 4.2% des points examinés
```

C'est un échec : les voisins d'un point appartiennent presque tous à **son propre amas**, le graphe se découpe en îlots, et la promenade ne quitte jamais l'amas du point d'entrée. Il manque des **liens longs** pour traverser l'espace.

**Second essai, NSW** (*Navigable Small World*) : insérer les points **un par un**, en reliant chacun (dans les deux sens) à ses \(M\) plus proches voisins **parmi ceux déjà insérés**. Les premiers points, insérés quand l'index est encore clairsemé, reçoivent naturellement des liens lointains : on obtient un graphe « petit monde », à la fois local et traversable.

```python
M = 8
nsw = [[] for _ in range(N)]
for i in range(1, N):
    proches = np.argsort(-(B[:i] @ B[i]))[:M]       # ici en force brute ; un vrai NSW les cherche… avec le graphe
    for j in proches.tolist():
        nsw[i].append(j)
        nsw[j].append(i)
print("graphe NSW :")
evaluer(nsw, B, req, vrais_g, (10, 20, 40))
#   ef= 10 : rappel@10 = 0.96, 2.8% des points examinés
#   ef= 20 : rappel@10 = 1.00, 3.6% des points examinés
#   ef= 40 : rappel@10 = 1.00, 5.8% des points examinés
```

Avec moins de 3 % des points examinés, on retrouve 96 % des vrais voisins.

Le paramètre **ef** règle le compromis **à la requête**, sans reconstruire l'index. **HNSW** (*Hierarchical Navigable Small World*, Malkov et Yashunin, 2016) perfectionne NSW avec deux idées :

- des **couches** hiérarchiques, comme une *skip list* : les couches hautes, très clairsemées, ne contiennent que des liens longs qui amènent en quelques sauts dans la bonne région ; la couche basse contient tous les points. Les liens longs ne dépendent plus de l'ordre d'insertion ;
- une **heuristique de sélection des voisins** qui garde des liens dans des directions variées, pour que la marche gloutonne ne se bloque pas.

Paramètres usuels : `M` (liens par sommet, 16 à 64), `efConstruction` (qualité de construction), `efSearch` (compromis rappel / vitesse à la requête). HNSW est l'index par défaut de la plupart des bases vectorielles (pgvector, Qdrant, Weaviate, Milvus, Elasticsearch, Lucene). Son défaut : la **mémoire** (les vecteurs et le graphe doivent tenir en RAM).

### 4.3 IVF : partitionner avec k-means

L'index **IVF** (*inverted file*) regroupe les vecteurs en \(c\) **cellules** par k-means. À la requête, on ne fouille que les `nprobe` cellules dont le centre est le plus proche.

```python
def kmeans(X, c, iters=15, graine=0):
    r = np.random.default_rng(graine)
    centres = X[r.choice(len(X), c, replace=False)]
    for _ in range(iters):
        affect = np.argmax(X @ centres.T, axis=1)                # cosinus : plus grand produit scalaire
        for j in range(c):
            membres = X[affect == j]
            if len(membres):
                centres[j] = membres.mean(axis=0) / np.linalg.norm(membres.mean(axis=0))
    return centres, affect

centres, affect = kmeans(Xn, 100)
cellules = [np.flatnonzero(affect == j) for j in range(100)]
for nprobe in (1, 5, 20):
    rappel, examines = 0, 0
    for r, v in zip(requetes, vrais):
        proches = np.argsort(-(centres @ r))[:nprobe]
        cand = np.concatenate([cellules[j] for j in proches])
        res = cand[np.argsort(-(Xn[cand] @ r))[:10]]
        rappel += len(v & set(res.tolist())) / 10
        examines += len(cand)
    print(f"nprobe={nprobe:>2} : rappel@10 = {rappel / 200:.2f}, {examines / 200 / n:.1%} des points examinés")
# nprobe= 1 : rappel@10 = 0.99, 1.1% des points examinés
# nprobe= 5 : rappel@10 = 1.00, 5.1% des points examinés
# nprobe=20 : rappel@10 = 1.00, 20.1% des points examinés
```

Ici, l'IVF brille parce que les données forment des amas, exactement ce que k-means sait capturer. Sur des données plus diffuses, il faut augmenter `nprobe` : sur du bruit gaussien sans structure, ce même code ne dépasse pas 0,7 de rappel avec 20 % des points examinés.

### 4.4 Compresser : la quantification par produit (PQ)

Stocker 100 millions d'embeddings de dimension 768 en `float32` demande \(10^8 \times 768 \times 4\) octets, soit environ **307 Go**. La **quantification par produit** (Jégou et al., 2011) coupe chaque vecteur en \(m\) sous-vecteurs, apprend 256 centres par sous-espace (k-means), et remplace chaque sous-vecteur par l'**indice** de son centre, sur 1 octet.

```python
n_vec, dim, m_pq = 100_000_000, 768, 96
brut = n_vec * dim * 4
pq = n_vec * m_pq                                   # 1 octet par sous-vecteur
print(f"{brut / 1e9:.0f} Go -> {pq / 1e9:.1f} Go (x{brut / pq:.0f})")   # 307 Go -> 9.6 Go (x32)
```

Les distances se calculent ensuite **sans décompresser** : pour une requête, on pré-calcule une table de \(m \times 256\) distances partielles, puis chaque distance n'est qu'une somme de \(m\) lectures de table. **IVF-PQ** (partitionnement + compression) est l'index historique de FAISS pour le milliard de vecteurs. On **re-classe** souvent (*re-ranking*) les meilleurs candidats avec les vecteurs exacts.

::: quiz Quiz 8.2 — Régler un index HNSW
Ton RAG rate parfois le bon passage (rappel@10 = 0,88). La latence actuelle est de 3 ms et le budget est de 20 ms. Que fais-tu d'abord ?
- [ ] Reconstruire l'index avec un autre algorithme
- [x] Augmenter `efSearch`, qui améliore le rappel au prix d'un peu de latence, sans reconstruire l'index
- [ ] Réduire la dimension des embeddings
- [ ] Passer en force brute
> `efSearch` est le bouton prévu pour ce compromis, réglable à chaud. On mesure rappel@10 et latence pour plusieurs valeurs et on garde la plus petite qui atteint l'objectif. Si cela ne suffit pas, on regarde `M` / `efConstruction` (reconstruction), puis la qualité des embeddings eux-mêmes : un index parfait sur de mauvais embeddings reste un mauvais RAG.
:::

## 5. Choisir en pratique

| Situation | Choix raisonnable |
| --- | --- |
| \(n \le 10^5\), quelques requêtes | force brute NumPy / PyTorch (exact, zéro réglage) |
| \(d \le 10\) (géographie, tableaux) | k-d tree, ball tree, R-tree |
| \(10^5\) à \(10^8\) vecteurs, tout tient en RAM | **HNSW** |
| \(10^8\) et plus, mémoire contrainte | **IVF-PQ** (FAISS), index sur disque (DiskANN) |
| similarité de **Jaccard** sur des ensembles | MinHash + LSH (module 6) |
| filtres métier (prix, langue) + similarité | base vectorielle avec **filtrage** (attention : un filtre très sélectif dégrade HNSW) |

::: warn Les pièges classiques
- Mélanger les métriques : un index construit pour le produit scalaire interrogé avec des vecteurs **non normalisés** ne fait pas du cosinus.
- Évaluer le rappel sur des requêtes **trop faciles** (les points de l'index eux-mêmes) : il paraît parfait. Il faut des requêtes réalistes.
- Oublier la **mise à jour** : supprimer dans un HNSW laisse des « trous » ; un IVF dont les données dérivent doit être réentraîné.
- Croire que l'index corrige des embeddings inadaptés : vérifier d'abord la pertinence avec la force brute.
:::

::: exo Exercice 1 — Dimensionner un RAG
Une entreprise veut indexer 20 millions de passages, avec des embeddings de dimension 1 024 en `float32`. Elle dispose de serveurs de 64 Go de RAM. (a) Quelle mémoire pour les vecteurs bruts ? (b) Un HNSW avec `M = 32` stocke environ \(2M\) voisins par point au niveau 0, sous forme d'entiers de 4 octets : quel surcoût ? (c) Que proposes-tu ?
?? Voir la solution
(a) \(2 \times 10^7 \times 1024 \times 4 \approx 81{,}9\) Go : ça ne tient pas dans 64 Go.

(b) \(2 \times 10^7 \times 64 \times 4 \approx 5{,}1\) Go de liens, en plus.

(c) Plusieurs options, à combiner :
- **compresser** : quantification scalaire en `int8` (divise par 4 : environ 20 Go) ou PQ, puis re-classer les meilleurs candidats avec les vecteurs exacts stockés sur disque ;
- réduire la dimension (certains modèles d'embeddings permettent de **tronquer** les vecteurs, comme ceux entraînés en « Matryoshka ») ;
- **partitionner** sur plusieurs serveurs (*sharding*), en interrogeant tous les fragments et en fusionnant les top-k : le top-k global est inclus dans l'union des top-k locaux (module 9).
```python
print(round(2e7 * 1024 * 4 / 1e9, 1), round(2e7 * 64 * 4 / 1e9, 1), round(2e7 * 1024 / 1e9, 1))   # 81.9 5.1 20.5
```
:::

::: exo Exercice 2 — Mesurer avant de conclure
Écris une fonction `rappel_at_k(trouves, vrais, k)` pour un lot de requêtes, puis explique pourquoi on rapporte toujours le rappel **avec** une mesure de coût.
?? Voir la solution
```python
def rappel_at_k(trouves, vrais, k):
    """trouves, vrais : listes (une par requête) d'identifiants ; moyenne des recouvrements."""
    return sum(len(set(t[:k]) & set(v[:k])) / k for t, v in zip(trouves, vrais)) / len(vrais)

print(rappel_at_k([[1, 2, 3], [4, 5, 9]], [[1, 2, 3], [4, 5, 6]], 3))   # 0.8333333333333333
```
Un rappel de 1 s'obtient toujours… en examinant tous les points (force brute). Le rappel seul ne dit rien : on trace la **courbe rappel / requêtes par seconde** (ou rappel / points examinés, rappel / mémoire), comme le fait le banc d'essai [ann-benchmarks](https://ann-benchmarks.com/). On choisit ensuite le point de fonctionnement qui respecte le budget de latence.
:::

::: culture Repères historiques
- **1951** — Evelyn Fix et Joseph Hodges introduisent la règle des **k plus proches voisins** ; **1967** — Cover et Hart prouvent que son erreur est au plus le double de l'erreur optimale de Bayes (quand \(n \to \infty\)).
- **1957** — Richard Bellman forge l'expression « **fléau de la dimension** » (*curse of dimensionality*).
- **1975** — Jon Bentley invente le **k-d tree**.
- **1998** — Piotr Indyk et Rajeev Motwani formalisent la **LSH** ; **2002** — Moses Charikar propose le hachage par hyperplans aléatoires (**SimHash**).
- **2011** — Hervé Jégou, Matthijs Douze et Cordelia Schmid (Inria) publient la **quantification par produit** ; **2017** — Facebook AI publie **FAISS**.
- **2016** — Yury Malkov et Dmitry Yashunin publient **HNSW**, aujourd'hui l'index dominant des bases vectorielles.
- Ressources : [FAISS (wiki)](https://github.com/facebookresearch/faiss/wiki) · [ann-benchmarks](https://ann-benchmarks.com/) · [Article HNSW (arXiv 1603.09320)](https://arxiv.org/abs/1603.09320) · [pgvector](https://github.com/pgvector/pgvector) · [scikit-learn : plus proches voisins](https://scikit-learn.org/stable/modules/neighbors.html)
:::

## Synthèse

::: note À retenir
- Vecteurs normalisés : \(\lVert x - q\rVert^2 = 2 - 2\cos\) → distance euclidienne et cosinus donnent les mêmes voisins.
- Force brute vectorisée + `argpartition` : exacte, \(O(nd)\), suffisante jusqu'à ~\(10^5\) vecteurs.
- Fléau de la dimension : les distances se concentrent, l'élagage des **arbres** échoue au-delà de ~10 à 20 dimensions.
- ANN = compromis **rappel / vitesse / mémoire**, mesuré par rappel@k : **LSH** (hachage par hyperplans, \(\Pr = 1 - \theta/\pi\)), **graphes** (HNSW, réglage `efSearch`), **IVF** (k-means + `nprobe`), **PQ** (compression ×10 à ×30).
- Toujours valider avec la force brute sur des requêtes réalistes.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/6-graphes-data|Graphes pour la data — PageRank, centralités, communautés et triangles]]
- **Suivant** : [[Cours/algo/md/8-gros-volumes|Algorithmique des gros volumes — hiérarchie mémoire, tri externe, jointures et MapReduce]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **ML et IA** : [[Cours/machine-learning/md/3-non-supervise|Apprentissage non supervisé]] · [[Cours/deep-learning/md/6-transformers|Attention et Transformers]] · [[Cours/python/md/module-1-numpy|Module 1 — NumPy : le calcul vectoriel]]
