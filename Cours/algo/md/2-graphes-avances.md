---
title: Graphes avancés — poids négatifs, arbres couvrants, composantes fortes et flots
subtitle: Les algorithmes de graphes qui font tourner les réseaux, la logistique et les moteurs de recommandation.
domains: IA, DATA, BIG DATA
tags: graphes, Bellman-Ford, Floyd-Warshall, A*, Kruskal, Prim, union-find, composantes fortement connexes, Kosaraju, flot maximal, coupe minimale, couplage
niveau: Avancé (3e année)
duree: 100 min
objectifs: Choisir l'algorithme de plus court chemin adapté (poids négatifs, toutes paires, heuristique) ; construire un arbre couvrant minimal et prouver la correction par la propriété de coupe ; calculer les composantes fortement connexes ; résoudre un flot maximal et un couplage biparti ; relier chaque algorithme à un usage data.
---

::: goal Prérequis
- **Algorithmique — Module 2** : représentation par listes d'adjacence, BFS, DFS, Dijkstra, tri topologique, tas (`heapq`).
- **Combinatoire & complexité — Module 2** : analyse de coût, notations O.
- **Mathématiques — Module 6** : vocabulaire des graphes.
:::

## 1. Rappel et carte des algorithmes

On note \(n = |V|\) le nombre de sommets et \(m = |E|\) le nombre d'arêtes. Un graphe est représenté par un dictionnaire de listes d'adjacence `{u: [(v, poids), ...]}` : \(O(n + m)\) en mémoire.

| Problème | Conditions | Algorithme | Coût |
| --- | --- | --- | --- |
| Plus court chemin, une source | poids ≥ 0 | Dijkstra (tas) | \(O((n + m)\log n)\) |
| | poids quelconques | **Bellman-Ford** | \(O(nm)\) |
| | graphe acyclique (DAG) | relaxation en ordre topologique | \(O(n + m)\) |
| | poids ≥ 0 + heuristique admissible | **A\*** | souvent bien moins que Dijkstra |
| Toutes les paires | dense, poids quelconques sans cycle négatif | **Floyd-Warshall** | \(O(n^3)\) |
| Arbre couvrant minimal | non orienté, connexe | **Kruskal** / **Prim** | \(O(m\log n)\) |
| Composantes fortement connexes | orienté | **Kosaraju** / Tarjan | \(O(n + m)\) |
| Flot maximal | capacités | **Edmonds-Karp** | \(O(nm^2)\) |
| Couplage biparti maximum | biparti | flot, ou Hopcroft-Karp | \(O(m\sqrt n)\) |

::: viz graphe Rappel : Dijkstra pas à pas
algo: dijkstra
depart: A
Revois le principe glouton de Dijkstra : on fixe à chaque étape le sommet non visité de plus petite distance. Ce choix n'est correct que parce que les poids sont **positifs** — c'est exactement l'hypothèse que la section suivante va casser.
:::

## 2. Poids négatifs : Bellman-Ford

### 2.1 Pourquoi Dijkstra échoue

Dijkstra fige un sommet dès qu'il est extrait du tas : il suppose qu'aucun chemin passant par un sommet plus lointain ne peut devenir plus court. Avec un poids négatif, c'est faux. Exemple : A→B (1), A→C (4), C→B (−5). Dijkstra fige B à 1, alors que A→C→B vaut −1.

Les poids négatifs apparaissent dès qu'on modélise des **gains** : arbitrage de devises (\(-\log\) des taux de change), récompenses, réductions de coût.

### 2.2 L'algorithme

On **relâche** toutes les arêtes \(n - 1\) fois : `dist[v] = min(dist[v], dist[u] + w)`. Après \(k\) passes, `dist[v]` est correct pour tous les plus courts chemins utilisant au plus \(k\) arêtes ; un plus court chemin simple en a au plus \(n - 1\). Une \(n\)-ième passe qui améliore encore quelque chose prouve l'existence d'un **cycle de poids négatif** (le « plus court chemin » n'existe alors plus : on peut tourner indéfiniment).

```python
import heapq
from math import inf

def bellman_ford(n, aretes, s):
    dist = [inf] * n
    dist[s] = 0
    for _ in range(n - 1):
        change = False
        for u, v, w in aretes:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                change = True
        if not change:                      # arrêt anticipé : déjà stable
            break
    cycle_negatif = any(dist[u] + w < dist[v] for u, v, w in aretes)
    return dist, cycle_negatif

def dijkstra(n, aretes, s):
    adj = [[] for _ in range(n)]
    for u, v, w in aretes:
        adj[u].append((v, w))
    dist, vu, tas = [inf] * n, [False] * n, [(0, s)]
    dist[s] = 0
    while tas:
        d, u = heapq.heappop(tas)
        if vu[u]:
            continue
        vu[u] = True                        # u est figé définitivement
        for v, w in adj[u]:
            if not vu[v] and d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(tas, (dist[v], v))
    return dist

A, B, C = 0, 1, 2
aretes = [(A, B, 1), (A, C, 4), (C, B, -5)]
print(dijkstra(3, aretes, A))       # [0, 1, 4]   faux pour B
print(bellman_ford(3, aretes, A))   # ([0, -1, 4], False)
print(bellman_ford(3, aretes + [(B, C, 2)], A)[1])   # True : C -> B -> C vaut -3
```

### 2.3 Application : détecter un arbitrage

Un taux de change \(r_{ij}\) convertit 1 unité de \(i\) en \(r_{ij}\) unités de \(j\). Un cycle est profitable si \(\prod r > 1\), c'est-à-dire \(\sum -\log r < 0\) : un **cycle négatif** dans le graphe pondéré par \(-\log r_{ij}\).

```python
from math import log, inf

taux = {("EUR", "USD"): 1.10, ("USD", "JPY"): 150.0, ("JPY", "EUR"): 0.0062,
        ("USD", "EUR"): 0.90, ("EUR", "JPY"): 160.0}
devises = sorted({d for paire in taux for d in paire})
idx = {d: i for i, d in enumerate(devises)}
aretes = [(idx[a], idx[b], -log(r)) for (a, b), r in taux.items()]

dist = [0.0] * len(devises)              # départ « virtuel » de toutes les devises à la fois
for _ in range(len(devises) - 1):
    for u, v, w in aretes:
        dist[v] = min(dist[v], dist[u] + w)
print(any(dist[u] + w < dist[v] - 1e-12 for u, v, w in aretes))   # True
print(round(1.10 * 150.0 * 0.0062, 4))   # 1.023 : EUR -> USD -> JPY -> EUR rapporte 2,3 %
```

::: warn Tolérance numérique
Avec des flottants, comparer `dist[u] + w < dist[v]` peut détecter de faux cycles dus aux arrondis : on ajoute une marge (`- 1e-12`). Les vrais systèmes de trading tiennent aussi compte des frais, qui ajoutent un coût positif sur chaque arête.
:::

## 3. Toutes les paires : Floyd-Warshall

Programmation dynamique sur les **sommets intermédiaires autorisés** : \(d_k[i][j]\) = plus court chemin de \(i\) à \(j\) n'utilisant que les sommets \(0..k-1\) comme intermédiaires.

\[ d_{k+1}[i][j] = \min\big(d_k[i][j],\; d_k[i][k] + d_k[k][j]\big) \]

Trois boucles imbriquées, la boucle sur \(k\) à l'**extérieur** :

```python
from math import inf

def floyd_warshall(n, aretes):
    d = [[0 if i == j else inf for j in range(n)] for i in range(n)]
    for u, v, w in aretes:
        d[u][v] = min(d[u][v], w)
    for k in range(n):                      # k DOIT être la boucle externe
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    cycle_negatif = any(d[i][i] < 0 for i in range(n))
    return d, cycle_negatif

aretes = [(0, 1, 3), (1, 2, -2), (0, 2, 4), (2, 3, 1), (3, 0, 2)]
d, neg = floyd_warshall(4, aretes)
for ligne in d:
    print(ligne)
print(neg)
# [0, 3, 1, 2]
# [1, 0, -2, -1]
# [3, 6, 0, 1]
# [2, 5, 3, 0]
# False
```

\(O(n^3)\) en temps, \(O(n^2)\) en mémoire : idéal pour des graphes **denses** de quelques centaines à quelques milliers de sommets (matrice de distances pour un clustering, centralité de proximité). Pour un graphe creux de millions de sommets, on lance plutôt Dijkstra depuis chaque source utile.

::: quiz Quiz 3.1 — L'ordre des boucles
Que se passe-t-il si l'on place la boucle sur \(k\) à l'**intérieur** (`for i: for j: for k:`) ?

- [ ] Rien, l'addition est commutative
- [x] L'algorithme devient faux : `d[i][j]` est figé avant que `d[i][k]` et `d[k][j]` aient atteint leurs valeurs finales
- [ ] Il devient plus rapide
- [ ] Il ne détecte plus les cycles négatifs mais reste correct sinon
  > La récurrence exige qu'en traitant \(k\), **toutes** les distances utilisant les intermédiaires \(< k\) soient déjà calculées. Avec \(k\) à l'intérieur, on calcule `d[0][j]` en une seule fois à partir de valeurs encore provisoires. C'est l'erreur la plus courante sur cet algorithme.
:::

## 4. Guider la recherche : A\*

Dijkstra explore « en cercles » autour de la source. A\* trie le tas par \(f(v) = g(v) + h(v)\), où \(g\) est la distance déjà parcourue et \(h\) une **estimation** de la distance restante jusqu'à la cible.

::: def Heuristique admissible et cohérente
\(h\) est **admissible** si elle ne surestime jamais la vraie distance restante : A\* renvoie alors un chemin optimal. Elle est **cohérente** si \(h(u) \le w(u,v) + h(v)\) pour toute arête : chaque sommet n'est alors traité qu'une fois, comme dans Dijkstra. La distance à vol d'oiseau sur une carte est cohérente ; \(h = 0\) redonne exactement Dijkstra.
:::

```python
import heapq

def a_etoile(grille, depart, arrivee):
    lignes, cols = len(grille), len(grille[0])
    h = lambda p: abs(p[0] - arrivee[0]) + abs(p[1] - arrivee[1])   # Manhattan : admissible sur une grille 4-voisins
    g = {depart: 0}
    tas, explores = [(h(depart), depart)], 0
    while tas:
        f, p = heapq.heappop(tas)
        if f > g[p] + h(p):                 # entrée périmée du tas
            continue
        explores += 1
        if p == arrivee:
            return g[p], explores
        for dl, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (p[0] + dl, p[1] + dc)
            if 0 <= q[0] < lignes and 0 <= q[1] < cols and grille[q[0]][q[1]] == ".":
                if g[p] + 1 < g.get(q, float("inf")):
                    g[q] = g[p] + 1
                    heapq.heappush(tas, (g[q] + h(q), q))
    return None, explores

carte = ["." * 30 for _ in range(30)]
carte[15] = "." * 5 + "#" * 20 + "." * 5           # un mur horizontal
print(a_etoile(carte, (0, 15), (29, 15)))           # (49, 460) : 49 pas, 460 cases explorées sur 900
```

Le mur impose un détour : 49 pas au lieu de 29. A\* explore 460 cases ; avec \(h = 0\) (c'est-à-dire Dijkstra), le même code en explore 879, presque toute la grille.

En pratique (GPS, jeux vidéo, planification de robots), A\* explore une fraction des sommets que visiterait Dijkstra. La qualité de \(h\) fait tout : plus elle est proche de la vraie distance (sans la dépasser), moins on explore.

::: quiz Quiz 3.2 — Heuristique trop optimiste… ou pas assez
Sur une grille où l'on se déplace en 4 directions (coût 1), on utilise pour A\* l'heuristique \(h = 2 \times\) distance de Manhattan. Que se passe-t-il ?

- [ ] A\* reste optimal et explore moins
- [x] A\* explore souvent moins, mais peut renvoyer un chemin non optimal, car \(h\) surestime
- [ ] A\* ne termine plus
- [ ] A\* devient identique à Dijkstra
  > Une heuristique qui surestime n'est plus admissible : A\* peut atteindre la cible par un détour avant d'avoir exploré le vrai plus court chemin. C'est le principe du « weighted A\* » : on échange l'optimalité contre la vitesse, avec une solution au pire 2 fois trop longue ici.
:::

## 5. Arbre couvrant minimal (ACM)

Relier tous les sommets d'un graphe **non orienté** connexe avec un coût total minimal : réseau électrique, câblage, et en data le **clustering hiérarchique à lien simple** (couper les \(k - 1\) arêtes les plus lourdes d'un ACM donne \(k\) clusters).

::: theorem Propriété de coupe
Pour toute partition des sommets en deux ensembles \((S, V \setminus S)\), l'arête la plus légère qui traverse la coupe appartient à un ACM. (Preuve par échange : si un ACM \(T\) ne la contient pas, l'ajouter crée un cycle qui traverse la coupe par une autre arête, plus lourde ; l'échanger donne un arbre au moins aussi léger.)
:::

**Kruskal** : trier les arêtes par poids croissant, ajouter chaque arête qui ne crée pas de cycle. Le test de cycle utilise une structure **union-find** (détaillée au module 5) : « \(u\) et \(v\) sont-ils déjà dans la même composante ? ». **Prim** : faire grandir un seul arbre depuis un sommet, en ajoutant toujours l'arête la plus légère qui en sort (tas). Les deux sont des applications directes de la propriété de coupe.

```python
import heapq

def kruskal(n, aretes):
    parent = list(range(n))
    def trouve(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]   # compression de chemin (par moitiés)
            x = parent[x]
        return x
    arbre, poids = [], 0
    for w, u, v in sorted(aretes):
        ru, rv = trouve(u), trouve(v)
        if ru != rv:                        # pas de cycle : u et v dans deux composantes différentes
            parent[ru] = rv
            arbre.append((u, v, w))
            poids += w
    return poids, arbre

def prim(n, aretes):
    adj = [[] for _ in range(n)]
    for w, u, v in aretes:
        adj[u].append((w, v))
        adj[v].append((w, u))
    dans, tas, poids = [False] * n, [(0, 0)], 0
    while tas:
        w, u = heapq.heappop(tas)
        if dans[u]:
            continue
        dans[u], poids = True, poids + w
        for wv, v in adj[u]:
            if not dans[v]:
                heapq.heappush(tas, (wv, v))
    return poids

aretes = [(7, 0, 1), (5, 0, 3), (8, 1, 2), (9, 1, 3), (7, 1, 4), (5, 2, 4),
          (15, 3, 4), (6, 3, 5), (8, 4, 5), (9, 4, 6), (11, 5, 6)]
print(kruskal(7, aretes))   # (39, [(0, 3, 5), (2, 4, 5), (3, 5, 6), (0, 1, 7), (1, 4, 7), (4, 6, 9)])
print(prim(7, aretes))      # 39
```

## 6. Composantes fortement connexes

Dans un graphe **orienté**, deux sommets sont fortement connectés si chacun peut atteindre l'autre. Les composantes fortement connexes (CFC) forment une partition ; en contractant chacune en un point, on obtient un **DAG** (le graphe des composantes).

**Kosaraju** (deux DFS) :
1. DFS sur \(G\), en notant l'ordre de **fin** de traitement des sommets.
2. DFS sur le graphe **transposé** \(G^T\), en partant des sommets par ordre de fin **décroissant** : chaque arbre de ce second parcours est exactement une CFC.

```python
def kosaraju(n, arcs):
    adj = [[] for _ in range(n)]
    radj = [[] for _ in range(n)]
    for u, v in arcs:
        adj[u].append(v)
        radj[v].append(u)

    ordre, vu = [], [False] * n
    for s in range(n):                       # 1re passe : DFS itératif, ordre de fin
        if vu[s]:
            continue
        vu[s] = True
        pile = [(s, iter(adj[s]))]
        while pile:
            u, it = pile[-1]
            v = next(it, None)
            if v is None:
                pile.pop()
                ordre.append(u)              # u est terminé
            elif not vu[v]:
                vu[v] = True
                pile.append((v, iter(adj[v])))

    comp = [-1] * n
    c = 0
    for s in reversed(ordre):                # 2e passe sur le graphe transposé
        if comp[s] != -1:
            continue
        pile, comp[s] = [s], c
        while pile:
            u = pile.pop()
            for v in radj[u]:
                if comp[v] == -1:
                    comp[v] = c
                    pile.append(v)
        c += 1
    return comp

arcs = [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 5), (5, 3), (6, 5), (6, 7), (7, 6)]
comp = kosaraju(8, arcs)
groupes = {}
for sommet, c in enumerate(comp):
    groupes.setdefault(c, []).append(sommet)
print(sorted(groupes.values()))   # [[0, 1, 2], [3, 4, 5], [6, 7]]
```

Usages : détecter des **dépendances circulaires** (imports de modules, tâches d'un pipeline qui devraient former un DAG), trouver des communautés à « influence réciproque » dans un graphe social orienté, résoudre 2-SAT en temps linéaire (une formule 2-SAT est insatisfiable ssi une variable et sa négation sont dans la même CFC).

::: info Pourquoi la DFS itérative ?
Python limite la récursion à environ 1 000 appels par défaut : une DFS récursive sur un graphe chemin de 10 000 sommets lève `RecursionError`. Les versions itératives avec pile explicite (comme ci-dessus) sont la norme pour des graphes réels.
:::

## 7. Flots et coupes

Un **réseau de flot** est un graphe orienté avec une **capacité** \(c(u,v) \ge 0\) sur chaque arc, une source \(s\) et un puits \(t\). Un flot respecte les capacités et la conservation (ce qui entre dans un sommet intermédiaire en ressort). On cherche le flot de **valeur maximale** de \(s\) à \(t\).

**Ford-Fulkerson** : tant qu'il existe un **chemin augmentant** de \(s\) à \(t\) dans le **graphe résiduel** (capacités restantes, plus des arcs **inverses** qui permettent d'annuler du flot), on pousse le goulot de ce chemin. **Edmonds-Karp** choisit le chemin le plus court en nombre d'arcs (BFS), ce qui garantit \(O(nm^2)\).

::: theorem Flot max = coupe min (Ford & Fulkerson, 1956)
La valeur maximale d'un flot de \(s\) à \(t\) est égale à la capacité minimale d'une **coupe** séparant \(s\) de \(t\) (ensemble d'arcs dont la suppression déconnecte \(t\) de \(s\)). À la fin de l'algorithme, les sommets atteignables depuis \(s\) dans le graphe résiduel définissent une coupe minimale.
:::

```python
from collections import deque

def edmonds_karp(n, arcs, s, t):
    cap = [[0] * n for _ in range(n)]
    for u, v, c in arcs:
        cap[u][v] += c
    flot = 0
    while True:
        parent = [-1] * n
        parent[s] = s
        file = deque([s])
        while file and parent[t] == -1:             # BFS dans le graphe résiduel
            u = file.popleft()
            for v in range(n):
                if parent[v] == -1 and cap[u][v] > 0:
                    parent[v] = u
                    file.append(v)
        if parent[t] == -1:                         # plus de chemin augmentant
            cote_s = [v for v in range(n) if parent[v] != -1]
            return flot, cote_s
        goulot, v = float("inf"), t
        while v != s:
            goulot = min(goulot, cap[parent[v]][v])
            v = parent[v]
        v = t
        while v != s:
            cap[parent[v]][v] -= goulot
            cap[v][parent[v]] += goulot              # arc inverse : on pourra « annuler » ce flot
            v = parent[v]
        flot += goulot

arcs = [(0, 1, 16), (0, 2, 13), (1, 2, 10), (2, 1, 4), (1, 3, 12),
        (3, 2, 9), (2, 4, 14), (4, 3, 7), (3, 5, 20), (4, 5, 4)]
print(edmonds_karp(6, arcs, 0, 5))   # (23, [0, 1, 2, 4]) : coupe {1->3 : 12, 4->3 : 7, 4->5 : 4} = 23
```

### 7.1 Couplage biparti par le flot

Affecter des candidats à des postes (chacun au plus un poste, chaque poste au plus un candidat, uniquement selon les compatibilités) : on ajoute une source reliée à chaque candidat et chaque poste relié à un puits, toutes les capacités valant 1. Le flot maximal est le **nombre maximal d'affectations**. Même schéma pour : affecter des tâches à des machines, des étudiants à des projets, des annonces à des emplacements publicitaires.

```python
# suite du bloc précédent : réutilise edmonds_karp
def couplage_max(candidats, postes, compatibles):
    n = 2 + len(candidats) + len(postes)
    s, t = 0, n - 1
    ic = {c: 1 + i for i, c in enumerate(candidats)}
    ip = {p: 1 + len(candidats) + j for j, p in enumerate(postes)}
    arcs = [(s, ic[c], 1) for c in candidats] + [(ip[p], t, 1) for p in postes]
    arcs += [(ic[c], ip[p], 1) for c, p in compatibles]
    return edmonds_karp(n, arcs, s, t)[0]

compat = [("Ada", "data"), ("Ada", "ml"), ("Bob", "data"), ("Eve", "data"), ("Eve", "devops"), ("Lin", "ml")]
print(couplage_max(["Ada", "Bob", "Eve", "Lin"], ["data", "ml", "devops"], compat))   # 3
```

::: tip Ce qu'il faut savoir reconnaître
Beaucoup de problèmes « d'affectation » ou de « découpage » sont des flots déguisés : coupe minimale pour la **segmentation d'images** (séparer un objet du fond), couplage pour l'**affectation**, flot à coût minimal pour la **logistique**. Si les affectations ont des **coûts** et qu'on veut minimiser le total, c'est le problème d'**affectation** : algorithme hongrois, `scipy.optimize.linear_sum_assignment`.
:::

::: exo Exercice 1 — Choisir l'algorithme
Pour chaque situation, choisis l'algorithme et justifie :
1. Itinéraire routier entre deux villes, 10 millions de carrefours, coordonnées GPS connues.
2. Matrice des temps de trajet entre 300 entrepôts.
3. Planification de tâches avec gains et pertes (poids négatifs), graphe sans cycle.
4. Détecter si un ensemble de packages a des dépendances circulaires, et lesquelles.
5. Relier 50 antennes par fibre au coût total minimal.
?? Voir la solution
1. **A\*** avec la distance à vol d'oiseau divisée par la vitesse maximale (heuristique admissible) ; en production, on pré-calcule en plus des raccourcis (*contraction hierarchies*).
2. **Floyd-Warshall** : \(300^3 = 2{,}7\cdot10^7\) opérations, matrice de 90 000 cases ; ou 300 Dijkstra si le graphe routier est creux.
3. Relaxation dans l'**ordre topologique** : \(O(n + m)\), valable avec des poids négatifs puisqu'il n'y a pas de cycle. Bellman-Ford fonctionnerait mais serait plus lent.
4. **CFC** (Kosaraju/Tarjan) : chaque composante de taille > 1 est un groupe de dépendances circulaires. Un simple tri topologique dirait seulement « il y a un cycle ».
5. **Arbre couvrant minimal** (Kruskal ou Prim) sur le graphe complet pondéré par le coût de chaque liaison.
:::

::: exo Exercice 2 — Lire une coupe minimale
Dans le réseau du code de la section 7, la coupe trouvée est \(S = \{0, 1, 2, 4\}\). Liste les arcs de \(S\) vers \(V \setminus S\), vérifie que leur capacité totale vaut 23, puis explique pourquoi l'arc \(3 \to 2\) (capacité 9) n'est **pas** compté.
?? Voir la solution
Arcs de \(S\) vers \(\{3, 5\}\) : \(1 \to 3\) (12), \(4 \to 3\) (7), \(4 \to 5\) (4). Total : \(12 + 7 + 4 = 23\) = valeur du flot, comme l'annonce le théorème. L'arc \(3 \to 2\) va de \(V \setminus S\) **vers** \(S\) : la capacité d'une coupe ne compte que les arcs dans le sens source → puits. Ces arcs saturés sont les **goulots** du réseau : augmenter la capacité d'un autre arc ne changerait rien au débit maximal.
:::

::: culture Une brève histoire des graphes
- **Leonhard Euler** (1736) fonde la théorie des graphes avec les ponts de Königsberg.
- **Edsger Dijkstra** conçoit son algorithme en 1956 « en vingt minutes, à la terrasse d'un café d'Amsterdam », sans papier.
- **Richard Bellman** (1958) et **Lester Ford** (1956) publient indépendamment l'algorithme de relaxation ; Bellman invente aussi le terme « programmation dynamique ».
- **Ford et Fulkerson** (1956) prouvent le théorème flot max/coupe min, motivé par l'étude du réseau ferroviaire soviétique par l'armée américaine : il s'agissait de trouver la coupe la moins coûteuse.
- **Peter Hart, Nils Nilsson et Bertram Raphael** (1968) créent A\* pour le robot Shakey du SRI.
- **Kruskal** (1956) et **Prim** (1957) ; l'algorithme de Prim avait été découvert par **Vojtěch Jarník** en 1930, et un premier algorithme d'ACM par **Otakar Borůvka** en 1926 pour électrifier la Moravie.

Ressources : [NetworkX — documentation des algorithmes](https://networkx.org/documentation/stable/reference/algorithms/index.html), [cp-algorithms — graphes](https://cp-algorithms.com/), [visualgo.net — animations](https://visualgo.net/).
:::

## Synthèse

| Besoin | Algorithme | Idée clé |
| --- | --- | --- |
| Poids négatifs, détecter un cycle négatif | Bellman-Ford | \(n - 1\) passes de relaxation |
| Toutes les paires (dense) | Floyd-Warshall | DP sur les intermédiaires, \(k\) à l'extérieur |
| Une cible, heuristique disponible | A\* | \(f = g + h\), \(h\) admissible |
| Relier à coût minimal | Kruskal / Prim | propriété de coupe, union-find |
| Dépendances circulaires | Kosaraju / Tarjan | deux DFS (graphe transposé) |
| Débit, affectation | Edmonds-Karp, couplage | chemins augmentants, flot = coupe |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
- **Suivant** : [[Cours/algo/md/3-paradigmes|Paradigmes — glouton, programmation dynamique avancée, backtracking et séparation-évaluation]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Prérequis** : [[Cours/algo/md/1-arbres-graphes-dp|Algorithmique — graphes]] · [[Cours/mathematiques/md/module-6-graphes|Mathématiques — Module 6 Graphes]]
