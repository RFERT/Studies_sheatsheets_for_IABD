---
title: Arbres, tas, graphes, récursivité et programmation dynamique
subtitle: Les structures non linéaires et les grandes stratégies de résolution — de l'arbre binaire de recherche au plus court chemin et à la mémoïsation.
domains: DATA, BIG DATA, IA
tags: récursivité, arbre binaire de recherche, tas, heapq, file de priorité, graphe, BFS, DFS, Dijkstra, programmation dynamique, mémoïsation
niveau: Intermédiaire
duree: 90 min
objectifs: Écrire une fonction récursive correcte (cas de base, réduction) ; utiliser un arbre binaire de recherche et un tas ; représenter et parcourir un graphe (BFS, DFS, Dijkstra) ; reconnaître un problème de programmation dynamique et le résoudre par mémoïsation ou tabulation.
---

::: goal Ce que tu sauras faire à la fin
- Trouver les k plus grandes valeurs d'un flux en \(O(n \log k)\).
- Calculer un plus court chemin dans un graphe pondéré.
- Transformer un algorithme exponentiel en algorithme polynomial grâce à la programmation dynamique.
:::

## 1. La récursivité

Une fonction **récursive** s'appelle elle-même sur un problème **plus petit**. Deux ingrédients obligatoires :

1. un ou plusieurs **cas de base** qui s'arrêtent ;
2. une **réduction** qui rapproche strictement du cas de base.

```python
def taille_dossier(noeud) -> int:
    """Taille totale d'une arborescence {nom, taille, enfants}."""
    if not noeud["enfants"]:                       # cas de base : un fichier
        return noeud["taille"]
    return noeud["taille"] + sum(taille_dossier(e) for e in noeud["enfants"])   # réduction
```

C'est la traduction directe du raisonnement par **récurrence** (maths, module 0). Chaque appel occupe une place sur la **pile d'appels** : Python limite la profondeur à environ 1 000 par défaut (`RecursionError`) ; pour des profondeurs importantes, on passe à une version itérative avec une pile explicite.

## 2. Arbres

Un **arbre** est un graphe connexe sans cycle : une racine, des nœuds, des feuilles. On le rencontre partout : système de fichiers, DOM d'une page web, arbre de décision, analyse syntaxique.

### Arbre binaire de recherche (ABR)

Pour chaque nœud : tout ce qui est à **gauche** est plus petit, tout ce qui est à **droite** est plus grand. La recherche descend d'un seul côté à chaque étape : \(O(h)\), où \(h\) est la hauteur.

```python
class Noeud:
    def __init__(self, cle):
        self.cle, self.g, self.d = cle, None, None

def inserer(racine, cle):
    if racine is None:
        return Noeud(cle)
    if cle < racine.cle:
        racine.g = inserer(racine.g, cle)
    else:
        racine.d = inserer(racine.d, cle)
    return racine

def en_ordre(r):                       # parcours infixe : renvoie les clés TRIÉES
    return [] if r is None else en_ordre(r.g) + [r.cle] + en_ordre(r.d)
```

::: warn Arbre déséquilibré
Insérer des clés **déjà triées** (1, 2, 3, …) produit un arbre en forme de liste : \(h = n\) et les opérations deviennent \(O(n)\). Les arbres **équilibrés** (AVL, rouge-noir, B-arbres des bases de données) garantissent \(h = O(\log n)\). C'est un **B-arbre** qui se cache derrière un index SQL (cours SQL).
:::

### Le tas (file de priorité)

Un **tas min** est un arbre binaire complet où chaque parent est **inférieur** à ses enfants : le minimum est toujours à la racine. Stocké dans un simple tableau (les enfants de l'indice \(i\) sont en \(2i + 1\) et \(2i + 2\)).

| Opération | Coût |
|---|---|
| lire le minimum | \(O(1)\) |
| insérer (`heappush`) | \(O(\log n)\) |
| extraire le minimum (`heappop`) | \(O(\log n)\) |
| construire à partir d'une liste (`heapify`) | \(O(n)\) |

```python
import heapq

def top_k(flux, k):
    """Les k plus grandes valeurs d'un flux, en O(n log k) et O(k) mémoire."""
    tas = []
    for x in flux:
        if len(tas) < k:
            heapq.heappush(tas, x)
        elif x > tas[0]:                   # plus grand que le plus petit des k meilleurs
            heapq.heapreplace(tas, x)      # retire le min et insère x
    return sorted(tas, reverse=True)
```

::: quiz Quiz 2.1 — Tas
Pourquoi utiliser un tas **min** de taille k pour garder les k **plus grandes** valeurs ?
- [ ] C'est une erreur, il faut un tas max
- [x] Parce que la racine est la plus petite des k meilleures : c'est elle qu'il faut comparer à chaque nouvelle valeur et remplacer si besoin
- [ ] Parce que heapq ne propose que des tas min
> Le seuil d'entrée dans le top k est la plus petite des valeurs retenues, disponible en O(1) à la racine d'un tas min. Chaque remplacement coûte O(log k). (Il est vrai que heapq ne fournit que des tas min, mais ce n'est pas la raison de ce choix.)
:::

## 3. Graphes

Un graphe = des **sommets** et des **arêtes** (orientées ou non, pondérées ou non). Réseaux sociaux, routes, dépendances entre tâches, pages web, molécules.

```python
# liste d'adjacence (graphe creux) : dict sommet -> liste de (voisin, poids)
G = {"A": [("B", 4), ("C", 2)], "B": [("C", 1), ("D", 5)],
     "C": [("B", 1), ("D", 8)], "D": []}
```

| Représentation | Mémoire | Tester une arête | Parcourir les voisins |
|---|---|---|---|
| Matrice d'adjacence | \(O(V^2)\) | \(O(1)\) | \(O(V)\) |
| Liste d'adjacence | \(O(V + E)\) | \(O(\deg)\) | \(O(\deg)\) |

### Parcours

::: viz graphe BFS, DFS et Dijkstra pas à pas
algo: bfs
depart: A
Déroule le BFS : la file fait progresser le parcours par « couches » de même distance. Passe en DFS : la pile (ici la récursion) s'enfonce puis revient en arrière. Passe enfin en Dijkstra et observe les distances provisoires s'améliorer.
:::

```python
from collections import deque
import heapq

def bfs(G, depart):
    """Distance en nombre d'arêtes depuis depart (graphe non pondéré)."""
    dist, file = {depart: 0}, deque([depart])
    while file:
        u = file.popleft()
        for v, _ in G[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                file.append(v)
    return dist

def dijkstra(G, depart):
    """Plus courtes distances pondérées (poids >= 0), en O((V + E) log V)."""
    dist, tas = {depart: 0}, [(0, depart)]
    while tas:
        d, u = heapq.heappop(tas)
        if d > dist[u]:
            continue                       # entrée périmée du tas
        for v, w in G[u]:
            if d + w < dist.get(v, float("inf")):
                dist[v] = d + w
                heapq.heappush(tas, (d + w, v))
    return dist

print(dijkstra(G, "A"))   # {'A': 0, 'B': 3, 'C': 2, 'D': 8}
```

| Algorithme | Résout | Structure | Complexité |
|---|---|---|---|
| BFS | plus court chemin **non pondéré**, composantes | file | \(O(V + E)\) |
| DFS | connexité, cycles, **tri topologique** | pile / récursion | \(O(V + E)\) |
| Dijkstra | plus court chemin, poids **≥ 0** | tas | \(O((V + E)\log V)\) |
| Bellman-Ford | poids négatifs, détection de cycles négatifs | — | \(O(VE)\) |

::: tip Tri topologique
Ordonner des tâches qui dépendent les unes des autres (pipeline de données, `dvc repro`, compilation, DAG Airflow) : c'est un tri topologique d'un graphe orienté sans cycle. En Python : `graphlib.TopologicalSorter`.
:::

## 4. La programmation dynamique

Quand un problème se décompose en **sous-problèmes qui se répètent**, la récursion naïve recalcule les mêmes choses un nombre exponentiel de fois. La **programmation dynamique** (PD) calcule chaque sous-problème **une seule fois**.

```python
from functools import lru_cache

def fib_naif(n):                        # O(φⁿ) ≈ O(1,6ⁿ) : fib(40) prend des dizaines de secondes
    return n if n < 2 else fib_naif(n - 1) + fib_naif(n - 2)

@lru_cache(maxsize=None)                # mémoïsation : O(n)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

Deux styles :

| | Mémoïsation (haut → bas) | Tabulation (bas → haut) |
|---|---|---|
| Principe | récursion + cache | remplir un tableau dans l'ordre des dépendances |
| Avantage | proche de la formulation récursive | pas de limite de récursion, souvent plus rapide, mémoire réductible |

### Exemple : le rendu de monnaie

Nombre **minimal** de pièces pour rendre une somme \(S\) avec des pièces de valeurs données. Le glouton (« toujours la plus grosse pièce ») échoue en général : avec les pièces {1, 3, 4} et \(S = 6\), il donne 4 + 1 + 1 (3 pièces) alors que 3 + 3 (2 pièces) est optimal.

Sous-problème : \(m(s)\) = nombre minimal de pièces pour la somme \(s\) ; \(m(0) = 0\) et \(m(s) = 1 + \min_{p \le s} m(s - p)\).

```python
def rendu_monnaie(pieces, S):
    INF = float("inf")
    m = [0] + [INF] * S                    # m[s] pour s = 0..S
    for s in range(1, S + 1):
        for p in pieces:
            if p <= s and m[s - p] + 1 < m[s]:
                m[s] = m[s - p] + 1
    return m[S] if m[S] < INF else -1      # O(S × nb_pieces)

print(rendu_monnaie([1, 3, 4], 6))   # 2
```

::: why Reconnaître un problème de PD
Deux signes : une **sous-structure optimale** (la solution optimale se construit à partir de solutions optimales de sous-problèmes) et des **sous-problèmes qui se chevauchent**. Exemples classiques : sac à dos, plus longue sous-séquence commune (le cœur de `diff` et de `git`), distance d'édition (correcteur orthographique), plus courts chemins (Bellman-Ford), alignement de séquences ADN, algorithme de Viterbi.
:::

::: quiz Quiz 2.2 — Programmation dynamique
Pourquoi `fib_naif(40)` est-il si lent alors que `fib(40)` mémoïsé est instantané ?
- [ ] Parce que lru_cache compile la fonction
- [x] Parce que la version naïve recalcule les mêmes valeurs un nombre exponentiel de fois ; la mémoïsation calcule chaque fib(k) une seule fois
- [ ] Parce que la récursion est interdite en Python
> fib_naif(40) fait plus de 300 millions d'appels : fib(38) est calculé 2 fois, fib(37) 3 fois, fib(36) 5 fois… Avec le cache, il n'y a que 41 calculs distincts.
:::

::: exo Exercice 1 — Plus longue sous-séquence commune
Écris `lcs(a, b)` qui renvoie la **longueur** de la plus longue sous-séquence commune de deux chaînes (lettres pas forcément contiguës, dans l'ordre). Exemple : `lcs("ABCBDAB", "BDCABA") = 4` (par exemple « BCBA »). Donne la récurrence puis le code par tabulation.
?? Voir la solution
Soit \(L[i][j]\) la LCS des \(i\) premiers caractères de a et des \(j\) premiers de b. \(L[0][j] = L[i][0] = 0\) ; si \(a_i = b_j\), \(L[i][j] = L[i-1][j-1] + 1\) ; sinon \(L[i][j] = \max(L[i-1][j],\ L[i][j-1])\).
```python
def lcs(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                L[i][j] = L[i - 1][j - 1] + 1
            else:
                L[i][j] = max(L[i - 1][j], L[i][j - 1])
    return L[-1][-1]
```
Complexité \(O(|a| \cdot |b|)\) en temps et en mémoire (réductible à deux lignes). C'est ce calcul qui permet à `diff` d'afficher les lignes ajoutées et supprimées entre deux versions d'un fichier.
:::

::: exo Exercice 2 — Planifier des tâches
Des tâches ont des dépendances : `{"nettoyer": [], "features": ["nettoyer"], "entrainer": ["features"], "rapport": ["entrainer", "nettoyer"]}` (tâche → tâches à faire avant). Propose un algorithme qui donne un ordre d'exécution valide et détecte un cycle. Quelle est sa complexité ?
?? Voir la solution
Un **tri topologique** (algorithme de Kahn) : calculer pour chaque tâche le nombre de prérequis non faits ; mettre dans une file celles qui en ont 0 ; retirer une tâche de la file, l'ajouter à l'ordre, décrémenter les tâches qui en dépendent, enfiler celles qui tombent à 0. Si à la fin toutes les tâches n'ont pas été placées, il y a un **cycle**. Complexité \(O(V + E)\). Ordre possible : nettoyer, features, entrainer, rapport. En Python :
```python
from graphlib import TopologicalSorter
deps = {"nettoyer": [], "features": ["nettoyer"], "entrainer": ["features"], "rapport": ["entrainer", "nettoyer"]}
print(list(TopologicalSorter(deps).static_order()))   # lève CycleError en cas de cycle
```
:::

::: culture Culture & histoire
- **1956–1959** — Edsger Dijkstra conçoit son algorithme de plus court chemin « en vingt minutes, à la terrasse d'un café d'Amsterdam », sans papier ni crayon, et le publie en 1959.
- **1953** — Richard Bellman introduit la **programmation dynamique** ; il expliquera avoir choisi le mot « dynamique » notamment parce qu'il sonnait bien auprès de ses financeurs, peu amateurs de recherche « mathématique ».
- **1962** — Georgy Adelson-Velsky et Evgenii Landis inventent l'arbre **AVL** ; **1964** — J. W. J. Williams invente le **tas** pour le tri par tas ; **1970–1972** — Rudolf Bayer et Edward McCreight créent les **B-arbres**, toujours au cœur des bases de données.
- **1736** — Leonhard Euler résout le problème des sept ponts de Königsberg : acte de naissance de la théorie des graphes.
- [Visualgo (FR)](https://visualgo.net/fr)
- [Introduction à l'algorithmique (Cormen et al.)](https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/)
- [LeetCode / France-IOI (entraînement)](https://www.france-ioi.org/)
:::

## Synthèse

::: note À retenir
- Récursivité : cas de base + réduction ; limite de profondeur ~1 000 en Python.
- ABR : recherche en \(O(h)\), \(h = O(\log n)\) seulement si **équilibré** ; les index de bases de données sont des B-arbres.
- Tas (`heapq`) : min en \(O(1)\), insertion/extraction en \(O(\log n)\) ; top-k en \(O(n \log k)\).
- Graphes : liste d'adjacence ; BFS (file, non pondéré), DFS (pile, cycles, tri topologique), Dijkstra (tas, poids ≥ 0).
- PD : sous-structure optimale + sous-problèmes répétés → mémoïsation (`lru_cache`) ou tabulation ; le glouton n'est pas toujours optimal.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/0-complexite-structures-tris|Complexité, structures de données, tris et recherche]]
- **Récursion fonctionnelle** : [[Cours/prog-fonctionnelle/md/4-recursion-immutabilite|Module 4 — Récursion et structures de données immuables]]
