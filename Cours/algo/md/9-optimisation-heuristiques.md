---
title: Optimisation et heuristiques — approximation, recherche locale, recuit simulé, algorithmes génétiques et programmation linéaire
subtitle: Que faire quand le problème est NP-difficile mais qu'il faut quand même une réponse, bonne, et vite ?
domains: IA, DATA
tags: optimisation combinatoire, NP-difficile, algorithme d'approximation, facteur d'approximation, couverture par sommets, couverture d'ensembles, voyageur de commerce, TSP, arbre couvrant, plus proche voisin, recherche locale, 2-opt, optimum local, recuit simulé, métaheuristique, algorithme génétique, sac à dos, programmation linéaire, simplexe, relaxation, programmation linéaire en nombres entiers, scipy, linprog, milp, OR-Tools, recherche d'hyperparamètres
niveau: Avancé (3e année)
duree: 110 min
objectifs: Distinguer algorithme **exact**, **d'approximation** (avec garantie) et **heuristique** (sans garantie) ; prouver un facteur d'approximation simple (couverture par sommets, TSP métrique) ; améliorer une solution par **recherche locale** (2-opt) et s'échapper des optima locaux par **recuit simulé** ; écrire un **algorithme génétique** ; modéliser un problème en **programmation linéaire** (en nombres entiers) et le résoudre avec SciPy ; relier ces méthodes à l'optimisation des modèles d'IA.
---

::: goal Prérequis
- **Module 3** : arbres couvrants (Prim, Kruskal). **Module 4** : glouton, programmation dynamique, sac à dos, séparation-évaluation.
- **Combinatoire & complexité, module 3** : NP-complétude (on sait que l'optimum exact est hors de portée en général).
- **Mathématiques** : optimisation (gradient, convexité), probabilités élémentaires.
:::

## 1. Trois façons de répondre

| Approche | Garantie | Exemple | Quand |
| --- | --- | --- | --- |
| **Exacte** | l'optimum | DP, séparation-évaluation, solveur PLNE | petites instances, ou structure favorable |
| **Approximation** | à un facteur \(\alpha\) de l'optimum, **prouvé** | 2-approximation de la couverture par sommets | besoin d'une borne de qualité |
| **Heuristique / métaheuristique** | aucune (mais souvent excellente en pratique) | 2-opt, recuit simulé, génétique | grandes instances, contraintes compliquées |

Pour un problème de **minimisation**, un algorithme est une \(\alpha\)-approximation si, sur **toute** instance, il renvoie une solution de coût \(\le \alpha \cdot OPT\), en temps polynomial. La difficulté : prouver cela **sans connaître** \(OPT\). L'astuce est toujours la même : trouver une **borne inférieure** de \(OPT\) facile à calculer, et comparer la solution à cette borne.

## 2. Des algorithmes d'approximation

### 2.1 Couverture par sommets : 2-approximation

Choisir un ensemble minimal de sommets qui touche **toutes** les arêtes (placer le moins de caméras possible pour surveiller tous les couloirs). Algorithme : tant qu'il reste une arête non couverte \((u, v)\), prendre **ses deux extrémités**.

```python
import itertools, random

def couverture_approx(aretes):
    couverture = set()
    for u, v in aretes:
        if u not in couverture and v not in couverture:
            couverture |= {u, v}                      # on prend les deux extrémités
    return couverture

def couverture_exacte(sommets, aretes):
    for taille in range(len(sommets) + 1):           # exponentiel : petites instances seulement
        for choix in itertools.combinations(sommets, taille):
            s = set(choix)
            if all(u in s or v in s for u, v in aretes):
                return s

rnd = random.Random(3)
pires = 0
for _ in range(200):
    sommets = range(9)
    aretes = [(u, v) for u, v in itertools.combinations(sommets, 2) if rnd.random() < 0.3]
    approx, opt = couverture_approx(aretes), couverture_exacte(sommets, aretes)
    assert len(approx) <= 2 * len(opt)
    pires = max(pires, len(approx) / max(len(opt), 1))
print("pire rapport observé :", round(pires, 2))   # 2.0 : la borne est atteinte sur certaines instances
```

**Preuve du facteur 2.** Les arêtes choisies par l'algorithme n'ont **aucune extrémité commune** (c'est un couplage) : quand on en choisit une, ses deux extrémités sont libres. Toute couverture, y compris l'optimale, doit contenir **au moins une** extrémité de chacune de ces arêtes disjointes : \(OPT \ge\) nombre d'arêtes choisies. L'algorithme prend **exactement deux** sommets par arête choisie : \(\lvert C \rvert = 2 \times\) nombre d'arêtes choisies \(\le 2 \cdot OPT\). ∎

### 2.2 Le voyageur de commerce métrique : 2-approximation par l'arbre couvrant

Visiter \(n\) villes et revenir au départ, par la tournée la plus courte. Si les distances vérifient l'**inégalité triangulaire** (c'est le cas des distances euclidiennes ou routières) :

1. calculer un **arbre couvrant minimal** \(T\) ;
2. le parcourir en profondeur et visiter les villes dans l'ordre de **première rencontre** (parcours préfixe).

**Preuve.** Retirer une arête d'une tournée optimale donne un arbre couvrant, donc \(\text{poids}(T) \le OPT\). Le parcours en profondeur emprunte chaque arête de \(T\) deux fois (coût \(2\,\text{poids}(T)\)) ; sauter les villes déjà vues ne rallonge jamais le trajet, grâce à l'inégalité triangulaire. Donc tournée \(\le 2 \cdot OPT\). ∎ (L'algorithme de **Christofides**, 1976, atteint 1,5.)

```python
import math

rnd = random.Random(7)
villes = [(rnd.random(), rnd.random()) for _ in range(40)]
dist = lambda a, b: math.dist(villes[a], villes[b])
longueur = lambda t: sum(dist(t[i], t[(i + 1) % len(t)]) for i in range(len(t)))

def tournee_arbre(n):
    """Prim en O(n²), puis parcours préfixe de l'arbre."""
    dans, parent, cle = [False] * n, [None] * n, [math.inf] * n
    cle[0] = 0
    enfants = [[] for _ in range(n)]
    poids = 0
    for _ in range(n):
        u = min((v for v in range(n) if not dans[v]), key=lambda v: cle[v])
        dans[u] = True
        poids += cle[u]
        if parent[u] is not None:
            enfants[parent[u]].append(u)
        for v in range(n):
            if not dans[v] and dist(u, v) < cle[v]:
                cle[v], parent[v] = dist(u, v), u
    ordre, pile = [], [0]
    while pile:
        u = pile.pop()
        ordre.append(u)
        pile.extend(reversed(enfants[u]))
    return ordre, poids

def plus_proche_voisin(n):
    tour, reste = [0], set(range(1, n))
    while reste:
        suivant = min(reste, key=lambda v: dist(tour[-1], v))
        tour.append(suivant)
        reste.remove(suivant)
    return tour

t_arbre, poids_acm = tournee_arbre(len(villes))
t_ppv = plus_proche_voisin(len(villes))
print(f"borne inférieure (ACM) : {poids_acm:.3f}")
print(f"tournée par l'arbre    : {longueur(t_arbre):.3f}")
print(f"plus proche voisin     : {longueur(t_ppv):.3f}")
# borne inférieure (ACM) : 4.063
# tournée par l'arbre    : 5.732
# plus proche voisin     : 6.021
```

La garantie est une borne **dans le pire cas** : en pratique, ces tournées sont souvent à 15-25 % de l'optimum, et on les **améliore** ensuite par recherche locale.

### 2.3 Couverture d'ensembles : le glouton à \(\ln n\)

Choisir le moins d'ensembles possible pour couvrir un univers (choisir des émetteurs pour couvrir des villes, des tests pour couvrir des fonctionnalités, des features pour couvrir des cas). Le glouton prend à chaque fois l'ensemble qui couvre **le plus d'éléments encore non couverts**. Il garantit un facteur \(H(n) \le \ln n + 1\), et on sait (Dinur et Steurer, 2014) qu'on ne peut pas faire significativement mieux en temps polynomial, sauf si P = NP.

```python
def couverture_ensembles(univers, ensembles):
    reste, choix = set(univers), []
    while reste:
        meilleur = max(ensembles, key=lambda nom: len(ensembles[nom] & reste))
        if not ensembles[meilleur] & reste:
            raise ValueError("impossible de tout couvrir")
        choix.append(meilleur)
        reste -= ensembles[meilleur]
    return choix

antennes = {"Nord": set(range(1, 8)), "Sud": set(range(8, 15)),
            "T1": {1, 2, 3, 4, 8, 9, 10, 11}, "T2": {5, 6, 12, 13}, "T3": {7, 14}}
print(couverture_ensembles(range(1, 15), antennes))   # ['T1', 'T2', 'T3']
```

Le glouton prend d'abord T1 (8 villes, plus que les 7 de Nord ou de Sud), puis doit compléter avec T2 et T3 : 3 antennes, alors que **Nord + Sud** suffisent. Un glouton raisonnable n'est pas optimal, mais sa garantie en \(\ln n\) tient toujours.

## 3. La recherche locale

Partir d'une solution, et la modifier par petits **mouvements** tant que cela l'améliore. Il faut choisir un **voisinage** : l'ensemble des solutions atteignables en un mouvement.

Pour le TSP, le mouvement **2-opt** retire deux arêtes \((a, b)\) et \((c, d)\) de la tournée, et reconnecte en \((a, c)\) et \((b, d)\), ce qui revient à **inverser** le segment entre les deux. Un 2-opt élimine en particulier tous les **croisements** (en géométrie euclidienne, une tournée qui se croise peut toujours être raccourcie).

```python
def deux_opt(tour):
    tour = tour[:]
    n = len(tour)
    ameliore = True
    while ameliore:
        ameliore = False
        for i in range(n - 1):
            for j in range(i + 2, n if i > 0 else n - 1):
                a, b, c, d = tour[i], tour[i + 1], tour[j], tour[(j + 1) % n]
                gain = dist(a, b) + dist(c, d) - dist(a, c) - dist(b, d)
                if gain > 1e-12:
                    tour[i + 1:j + 1] = reversed(tour[i + 1:j + 1])   # inverser le segment
                    ameliore = True
    return tour

t_2opt = deux_opt(t_ppv)
print(f"plus proche voisin + 2-opt : {longueur(t_2opt):.3f}")   # 5.421 (contre 6.021 avant)
```

La recherche locale s'arrête sur un **optimum local** : aucune modification du voisinage n'améliore, mais rien ne garantit que ce soit l'optimum global. Pour aller plus loin, il faut parfois **accepter de dégrader** temporairement la solution.

::: quiz Quiz 10.1 — Optimum local
Ta recherche locale 2-opt s'arrête. Que peux-tu affirmer ?
- [ ] La tournée est optimale
- [x] Aucune inversion de segment ne raccourcit la tournée, mais une modification plus large le pourrait
- [ ] La tournée est à moins de 2 fois l'optimum
- [ ] L'algorithme a bouclé
> On est à un optimum **local** pour le voisinage 2-opt. Des voisinages plus riches (3-opt, Or-opt, Lin-Kernighan) ou des **redémarrages** depuis d'autres solutions trouvent souvent mieux. Le 2-opt n'apporte aucune garantie de facteur dans le pire cas, même si, en pratique, il est souvent à environ 5 % de l'optimum sur des villes aléatoires.
:::

## 4. Le recuit simulé

Inspiré du refroidissement lent des métaux (Kirkpatrick, Gelatt et Vecchi, 1983). À chaque étape, on tire un mouvement au hasard :

- s'il améliore, on l'accepte ;
- s'il dégrade de \(\Delta > 0\), on l'accepte quand même avec probabilité \(e^{-\Delta / T}\).

La **température** \(T\) diminue progressivement : au début, on explore largement (on accepte beaucoup de dégradations), à la fin, on ne fait plus que descendre.

```python
def recuit(tour, T0=0.5, T_fin=1e-4, etapes=60_000, graine=0):
    r = random.Random(graine)
    tour = tour[:]
    n = len(tour)
    actuel = longueur(tour)
    meilleur, meilleure = actuel, tour[:]
    alpha = (T_fin / T0) ** (1 / etapes)              # refroidissement géométrique
    T = T0
    for _ in range(etapes):
        i, j = sorted(r.sample(range(1, n), 2))       # mouvement 2-opt aléatoire
        a, b, c, d = tour[i - 1], tour[i], tour[j], tour[(j + 1) % n]
        delta = dist(a, c) + dist(b, d) - dist(a, b) - dist(c, d)
        if delta < 0 or r.random() < math.exp(-delta / T):
            tour[i:j + 1] = reversed(tour[i:j + 1])
            actuel += delta
            if actuel < meilleur:
                meilleur, meilleure = actuel, tour[:]
        T *= alpha
    return meilleure

aleatoire = list(range(len(villes)))
random.Random(1).shuffle(aleatoire)
t_recuit = recuit(aleatoire)
print(f"tournée aléatoire      : {longueur(aleatoire):.3f}")
print(f"recuit simulé          : {longueur(t_recuit):.3f}")
print(f"recuit puis 2-opt      : {longueur(deux_opt(t_recuit)):.3f}")
# tournée aléatoire      : 18.786
# recuit simulé          : 4.834
# recuit puis 2-opt      : 4.834
```

Parti d'une tournée aléatoire, le recuit trouve une tournée de 4,834, nettement meilleure que le plus proche voisin + 2-opt (5,421), et à moins de 19 % de la borne inférieure de l'arbre couvrant (4,063) : l'optimum est donc entre 4,063 et 4,834. Le 2-opt final n'améliore plus rien, car le recuit a fini sa course en ne faisant plus que des descentes 2-opt.

::: tip Régler un recuit
- \(T_0\) : de l'ordre d'une **dégradation typique** (on veut accepter environ la moitié des mauvais mouvements au début).
- Refroidissement géométrique \(T \leftarrow \alpha T\) avec \(\alpha\) proche de 1 ; plus il est lent, meilleur est le résultat (et plus c'est long).
- Garder la **meilleure** solution jamais vue, pas seulement la solution courante.
- Calculer le coût d'un mouvement **incrémentalement** (\(\Delta\) en \(O(1)\) ici), jamais en recalculant toute la solution.
:::

## 5. Les algorithmes génétiques

On fait évoluer une **population** de solutions (Holland, 1975) : **sélection** des meilleures, **croisement** (on combine deux parents), **mutation** (petite modification aléatoire). Testons sur un sac à dos 0/1 dont on connaît l'optimum grâce à la programmation dynamique du module 4.

```python
rnd = random.Random(11)
poids = [rnd.randint(5, 40) for _ in range(30)]
valeurs = [rnd.randint(10, 100) for _ in range(30)]
CAP = 250

def sac_dp(poids, valeurs, cap):
    meilleur = [0] * (cap + 1)
    for p, v in zip(poids, valeurs):
        for c in range(cap, p - 1, -1):               # à l'envers : chaque objet une seule fois
            meilleur[c] = max(meilleur[c], meilleur[c - p] + v)
    return meilleur[cap]

def fitness(g):
    p = sum(pi for pi, x in zip(poids, g) if x)
    v = sum(vi for vi, x in zip(valeurs, g) if x)
    return v if p <= CAP else CAP - p                 # solution infaisable : pénalité

def genetique(taille=80, generations=150, p_mut=1 / 30, graine=0):
    r = random.Random(graine)
    pop = [[r.random() < 0.2 for _ in poids] for _ in range(taille)]
    for _ in range(generations):
        pop.sort(key=fitness, reverse=True)
        elite = pop[: taille // 5]                    # élitisme : on garde les meilleurs
        enfants = []
        while len(elite) + len(enfants) < taille:
            p1 = max(r.sample(pop, 3), key=fitness)   # sélection par tournoi
            p2 = max(r.sample(pop, 3), key=fitness)
            coupe = r.randrange(1, len(poids))
            enfant = p1[:coupe] + p2[coupe:]          # croisement en un point
            enfant = [(not x) if r.random() < p_mut else x for x in enfant]   # mutation
            enfants.append(enfant)
        pop = elite + enfants
    return max(pop, key=fitness)

print("optimum (DP) :", sac_dp(poids, valeurs, CAP))
print("génétique    :", [fitness(genetique(graine=s)) for s in range(5)])
# optimum (DP) : 962
# génétique    : [961, 957, 957, 962, 962]
```

Sur 5 graines, l'algorithme génétique atteint l'optimum 2 fois et reste à moins de 0,6 % les autres fois. Sur 30 objets, la DP en \(O(n \cdot C)\) reste bien plus rapide et exacte : le génétique n'a d'intérêt que si le problème réel a des contraintes que la DP ne sait pas exprimer.

::: warn Une heuristique se mesure, elle ne se devine pas
Une métaheuristique a beaucoup de paramètres (taille de population, taux de mutation, température…) et ses résultats **varient** d'une graine à l'autre. On la compare toujours à une **référence** (optimum exact sur de petites instances, borne inférieure, heuristique simple) et sur **plusieurs graines**, comme on le fait ci-dessus. Un algorithme génétique non comparé à un simple 2-opt ou à un glouton n'a rien prouvé.
:::

## 6. La programmation linéaire

Beaucoup de problèmes d'allocation s'écrivent avec des variables continues, un objectif **linéaire** et des contraintes **linéaires** :

\[
\max_{x} \; c^\top x \quad \text{sous} \quad A x \le b, \; x \ge 0
\]

L'ensemble des solutions est un **polyèdre convexe**, et l'optimum est atteint en un **sommet**. Le **simplexe** (Dantzig, 1947) se déplace de sommet en sommet ; les méthodes de **points intérieurs** (Karmarkar, 1984) traversent le polyèdre et sont polynomiales. Les solveurs résolvent des millions de variables.

**Exemple.** Une usine fabrique des chaises (bénéfice 45 €) et des tables (100 €). Une chaise demande 5 h de menuiserie et 2 h de finition ; une table 10 h et 6 h. On dispose de 403 h de menuiserie et 183 h de finition par semaine.

```python
from scipy.optimize import linprog, milp, LinearConstraint, Bounds
import numpy as np

c = np.array([45, 100])                    # bénéfices (chaises, tables)
A = np.array([[5, 10], [2, 6]])            # heures de menuiserie, de finition
b = np.array([403, 183])

lp = linprog(-c, A_ub=A, b_ub=b, bounds=[(0, None)] * 2)       # linprog minimise : on prend -c
print("continu :", np.round(lp.x, 2), "bénéfice", round(-lp.fun, 2))

ent = milp(-c, constraints=LinearConstraint(A, ub=b), integrality=[1, 1], bounds=Bounds(0, np.inf))
print("entier  :", ent.x, "bénéfice", round(-ent.fun, 2))
arrondi = np.floor(lp.x)
print("arrondi :", arrondi, "bénéfice", c @ arrondi)
# continu : [58.8 10.9] bénéfice 3736.0
# entier  : [58. 11.] bénéfice 3710.0
# arrondi : [58. 10.] bénéfice 3610.0
```

On ne fabrique pas 0,8 chaise : il faut des **entiers**. Arrondir la solution continue à l'inférieur est réalisable mais perd 100 € ; le vrai optimum entier, (58, 11), n'est **pas** l'arrondi de la solution continue. La relaxation (3 736 €) borne l'optimum entier par le haut : ici, l'écart n'est que de 0,7 %. En nombres entiers (**PLNE**, *MILP*), le problème devient NP-difficile en général. Les solveurs combinent alors la **relaxation linéaire** (qui fournit une borne, comme au module 4) avec la séparation-évaluation et des coupes. Outils : `scipy.optimize.milp` (solveur HiGHS), **PuLP**, **OR-Tools** (Google), et les solveurs commerciaux Gurobi et CPLEX.

::: quiz Quiz 10.2 — Relaxation et arrondi
Un PLNE de planification a une relaxation continue de valeur 1 000 (maximisation). Un arrondi astucieux de la solution continue donne une solution entière de valeur 940. Que sais-tu de l'optimum entier \(OPT\) ?
- [ ] \(OPT = 1\,000\)
- [ ] \(OPT = 940\)
- [x] \(940 \le OPT \le 1\,000\), donc la solution trouvée est à au plus 6 % de l'optimum
- [ ] Rien, car la relaxation peut être inférieure à \(OPT\)
> En maximisation, relâcher l'intégrité ne peut qu'**augmenter** l'optimum : la relaxation est une borne supérieure. Toute solution entière réalisable est une borne inférieure. L'écart relatif (*gap*), ici \((1\,000 - 940) / 1\,000 = 6\) %, est exactement ce qu'affichent les solveurs PLNE pendant la résolution.
:::

## 7. Et l'IA dans tout ça ?

- **Entraîner un réseau de neurones** est une recherche locale en espace **continu** : la descente de gradient suit la pente, sans garantie d'optimum global (le problème n'est pas convexe). Le **momentum**, le bruit du SGD et les *learning rate schedules* jouent un rôle proche de la température du recuit : ils aident à quitter les mauvaises régions.
- **Optimiser des hyperparamètres** : la recherche aléatoire bat souvent la grille (Bergstra et Bengio, 2012), l'optimisation **bayésienne** et les algorithmes évolutionnaires (Optuna, CMA-ES) prennent le relais. La recherche d'architectures (NAS) a beaucoup utilisé les algorithmes génétiques.
- **Recherche opérationnelle et ML se combinent** : un modèle prédit la demande, un PLNE décide des stocks ou des tournées de livraison. Un solveur choisit, le modèle estime.

::: exo Exercice 1 — Prouver une borne inférieure
Pour le TSP métrique, montre que la longueur de toute tournée est au moins le poids de l'arbre couvrant minimal, puis explique pourquoi l'algorithme « plus proche voisin » n'a pas, lui, de garantie de facteur constant.
?? Voir la solution
Une tournée est un cycle passant par toutes les villes. En retirer une arête donne un **chemin** qui relie toutes les villes, donc un arbre couvrant ; son poids est au moins celui de l'arbre couvrant **minimal**, et la tournée pèse encore plus (l'arête retirée a un poids positif). Donc \(OPT \ge \text{poids}(ACM)\).

Le plus proche voisin, lui, est **myope** : il peut se laisser entraîner loin de villes oubliées, qu'il doit ensuite aller chercher par de longs trajets. Rosenkrantz, Stearns et Lewis (1977) ont construit des familles d'instances où son rapport à l'optimum croît comme \(\log n\) : aucun facteur constant ne tient.
:::

::: exo Exercice 2 — Modéliser une affectation
Trois data scientists (Ana, Bob, Cléo) doivent prendre chacun **un** projet parmi trois (P1, P2, P3). Le temps estimé (en jours) est : Ana (4, 7, 3), Bob (2, 6, 5), Cléo (5, 3, 6). Modélise en PLNE et résous avec `milp`, puis vérifie par force brute.
?? Voir la solution
Variables binaires \(x_{ij} = 1\) si la personne \(i\) prend le projet \(j\). Minimiser \(\sum_{ij} t_{ij} x_{ij}\) sous \(\sum_j x_{ij} = 1\) (chaque personne, un projet) et \(\sum_i x_{ij} = 1\) (chaque projet, une personne).
```python
t = np.array([[4, 7, 3], [2, 6, 5], [5, 3, 6]])
A_eq = np.zeros((6, 9))
for i in range(3):
    A_eq[i, 3 * i:3 * i + 3] = 1          # personne i : un seul projet
    A_eq[3 + i, i::3] = 1                 # projet i : une seule personne
res = milp(t.ravel(), constraints=LinearConstraint(A_eq, lb=1, ub=1), integrality=np.ones(9), bounds=Bounds(0, 1))
print(res.x.reshape(3, 3).astype(int).tolist(), res.fun)
brute = min(itertools.permutations(range(3)), key=lambda p: sum(t[i, p[i]] for i in range(3)))
print(brute, sum(t[i, brute[i]] for i in range(3)))
# [[0, 0, 1], [1, 0, 0], [0, 1, 0]] 8.0
# (2, 0, 1) 8
```
Ana prend P3, Bob P1, Cléo P2 : 8 jours. Le problème d'affectation a une particularité : sa relaxation continue a **toujours** une solution entière (matrice totalement unimodulaire), et l'**algorithme hongrois** (Kuhn, 1955) le résout en \(O(n^3)\) (`scipy.optimize.linear_sum_assignment`).
:::

::: culture Repères historiques
- **1939** — Leonid Kantorovitch formule la programmation linéaire pour planifier la production en URSS ; **1947** — George Dantzig invente le **simplexe** ; Kantorovitch et Koopmans reçoivent le prix Nobel d'économie en **1975**.
- **1955** — Harold Kuhn publie l'**algorithme hongrois**, qu'il nomme en hommage aux mathématiciens hongrois Kőnig et Egerváry.
- **1975** — John Holland publie *Adaptation in Natural and Artificial Systems*, fondateur des algorithmes **génétiques**.
- **1976** — Nicos Christofides publie sa 1,5-approximation du TSP métrique ; elle n'a été (très légèrement) battue qu'en **2020** (Karlin, Klein et Oveis Gharan).
- **1983** — Kirkpatrick, Gelatt et Vecchi publient le **recuit simulé** dans *Science* ; **1984** — Narendra Karmarkar, les points intérieurs.
- **2006** — Concorde résout exactement un TSP de 85 900 villes (puce électronique), record de l'époque.
- Ressources : [SciPy : optimisation](https://docs.scipy.org/doc/scipy/reference/optimize.html) · [Google OR-Tools](https://developers.google.com/optimization) · [The Traveling Salesman Problem (Concorde, Univ. Waterloo)](https://www.math.uwaterloo.ca/tsp/) · [The Design of Approximation Algorithms, Williamson et Shmoys (livre gratuit)](https://www.designofapproxalgs.com/)
:::

## Synthèse

::: note À retenir
- Exact (optimum), **approximation** (facteur \(\alpha\) prouvé grâce à une borne de \(OPT\)), **heuristique** (aucune garantie, à mesurer).
- Couverture par sommets : prendre les deux extrémités → 2 ; TSP métrique : arbre couvrant + parcours préfixe → 2 (Christofides : 1,5) ; couverture d'ensembles : glouton → \(\ln n + 1\).
- **Recherche locale** (2-opt) : descend jusqu'à un optimum **local**. **Recuit simulé** : accepte une dégradation \(\Delta\) avec probabilité \(e^{-\Delta/T}\), \(T\) décroissante.
- **Génétique** : population, sélection, croisement, mutation, élitisme ; toujours comparer à une référence et sur plusieurs graines.
- **PL** : objectif et contraintes linéaires, optimum en un sommet (simplexe, points intérieurs) ; **PLNE** NP-difficile, résolu par relaxation + séparation-évaluation ; le *gap* mesure la distance à l'optimum.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/8-gros-volumes|Algorithmique des gros volumes — hiérarchie mémoire, tri externe, jointures et MapReduce]]
- **Suivant** : [[Cours/algo/md/10-examen|Examen final — Algorithmique]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Théorie et maths** : [[Cours/combinatoire-complexite/md/2-complexite-calculatoire|Complexité calculatoire — P, NP, réductions et limites du calcul]] · [[Cours/mathematiques/md/module-5-optimisation|Module 5 — Analyse & Optimisation]]
