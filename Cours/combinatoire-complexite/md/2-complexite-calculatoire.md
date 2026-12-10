---
title: Complexité calculatoire — P, NP, réductions et limites du calcul
subtitle: Reconnaître un problème intrinsèquement difficile, le prouver par réduction, et savoir quoi faire ensuite.
domains: IA, DATA, BIG DATA
tags: P, NP, NP-complet, NP-difficile, réduction polynomiale, SAT, Cook-Levin, pseudo-polynomial, approximation, indécidabilité, problème de l'arrêt
niveau: Avancé (3e année)
duree: 90 min
objectifs: Définir P et NP par la vérification d'un certificat ; écrire et justifier une réduction polynomiale dans le bon sens ; expliquer la NP-complétude et ses conséquences ; distinguer polynomial et pseudo-polynomial ; choisir une stratégie face à un problème NP-difficile (exact, approché, heuristique, solveur) ; démontrer l'indécidabilité de l'arrêt.
---

::: goal Prérequis
- **Module précédent** : notations asymptotiques, coût d'un algorithme.
- **Module 1** : ordres de grandeur de \(2^n\) et \(n!\).
- **Algorithmique — Module 2** : graphes, programmation dynamique.
- Logique propositionnelle de base (**Mathématiques — Module 0**) : variables booléennes, ET, OU, NON.
:::

## 1. La question : existe-t-il un algorithme **efficace** ?

Les modules précédents analysaient **un** algorithme. Ici, on classe des **problèmes** : quel est le meilleur coût possible, tous algorithmes confondus ? Pour certains problèmes, on connaît un algorithme polynomial (plus court chemin, tri, flot maximal). Pour d'autres (voyageur de commerce, coloration, sac à dos), on ne connaît que des algorithmes exponentiels — et une théorie explique pourquoi on n'en trouvera probablement pas de meilleurs.

| \(n\) | \(n^2\) opérations | \(n^3\) | \(2^n\) | \(n!\) |
| --- | --- | --- | --- | --- |
| 20 | 400 | 8 000 | 10⁶ (1 ms) | 2,4 · 10¹⁸ (77 ans) |
| 50 | 2 500 | 125 000 | 10¹⁵ (13 jours) | 3 · 10⁶⁴ |
| 100 | 10 000 | 10⁶ | 1,3 · 10³⁰ (4 · 10¹³ ans) | — |

(temps à 10⁹ opérations par seconde). Un ordinateur 1 000 fois plus rapide fait passer la taille traitable d'un algorithme en \(2^n\) de \(n\) à \(n + 10\) seulement. Pour \(n^2\), de \(n\) à \(32\,n\). **Aucun progrès matériel ne compense une croissance exponentielle.**

## 2. Problèmes de décision, P et NP

::: def Problème de décision
Une question à réponse **oui/non** sur une entrée encodée en binaire, de taille \(|x|\) bits. Exemple : « ce graphe a-t-il un cycle hamiltonien ? », « existe-t-il un sous-ensemble de ces entiers de somme exactement \(S\) ? ». La version **optimisation** (« quel est le plus court circuit ? ») se ramène à une suite de questions de décision (« existe-t-il un circuit de longueur ≤ \(L\) ? ») par dichotomie sur \(L\).
:::

::: def La classe P
Les problèmes de décision résolubles par un algorithme **déterministe** en temps \(O(|x|^k)\) pour une constante \(k\). Exemples : connexité d'un graphe, plus court chemin, 2-coloration (graphe biparti), programmation linéaire (en variables **réelles**), test de primalité (AKS, 2002).
:::

::: def La classe NP
Les problèmes de décision pour lesquels, quand la réponse est **oui**, il existe un **certificat** de taille polynomiale qu'on peut **vérifier** en temps polynomial. NP signifie *Nondeterministic Polynomial* (et **pas** « non polynomial »).
:::

Exemple : SAT (« cette formule booléenne est-elle satisfiable ? »). Le certificat est une **affectation** des variables ; vérifier qu'elle satisfait la formule prend un temps linéaire. **Trouver** une telle affectation, en revanche, semble demander d'essayer les \(2^n\) possibilités.

```python
from itertools import product

# Formule en forme normale conjonctive : liste de clauses, littéral k = variable k, -k = NON variable k
formule = [[1, -2, 3], [-1, 2], [2, 3], [-3, -1]]

def verifie(formule, affectation):            # O(taille de la formule) : c'est le vérificateur NP
    return all(any((lit > 0) == affectation[abs(lit)] for lit in clause) for clause in formule)

def resout_brute(formule, n):                 # O(2^n · taille) : la recherche
    for valeurs in product([False, True], repeat=n):
        affectation = dict(enumerate(valeurs, start=1))
        if verifie(formule, affectation):
            return affectation
    return None

print(resout_brute(formule, 3))                         # {1: False, 2: False, 3: True}
print(verifie(formule, {1: True, 2: True, 3: True}))    # False : la clause [-3, -1] est violée
```

On a \(P \subseteq NP\) : si l'on sait résoudre en temps polynomial, on sait vérifier (on ignore le certificat et on résout). La question **P = NP ?** — trouver est-il fondamentalement plus dur que vérifier ? — est ouverte depuis 1971 et fait partie des sept problèmes du millénaire du Clay Institute (1 million de dollars).

::: quiz Quiz 3.1 — Qu'est-ce qui est dans NP ?
Lequel de ces problèmes est **dans NP** (en plus d'être éventuellement dans P) ?

- [ ] « Ce programme Python s'arrête-t-il sur toutes ses entrées ? »
- [x] « Ce graphe peut-il être colorié avec 3 couleurs sans que deux voisins aient la même ? »
- [ ] « Cette position d'échecs généralisés sur un échiquier n × n est-elle gagnante ? »
- [ ] Aucun : NP ne contient que des problèmes non polynomiaux
  > Le certificat de 3-coloration est un coloriage, vérifiable en parcourant les arêtes. Le premier problème est **indécidable** (section 7). Les échecs généralisés sont EXPTIME-complets : un « certificat » de victoire est un arbre de stratégie exponentiel. Et NP contient P : la dernière affirmation confond NP avec « non polynomial ».
:::

## 3. Réductions polynomiales

::: def Réduction
\(A \le_p B\) (« \(A\) se réduit à \(B\) ») s'il existe une transformation \(f\), calculable en temps polynomial, telle que \(x\) est une instance « oui » de \(A\) **si et seulement si** \(f(x)\) est une instance « oui » de \(B\). Conséquence : si \(B\) est facile, \(A\) l'est aussi ; si \(A\) est difficile, \(B\) l'est aussi. \(B\) est **au moins aussi dur** que \(A\).
:::

::: warn Le sens de la réduction
Pour prouver qu'un **nouveau** problème \(X\) est difficile, on réduit un problème **connu difficile** vers \(X\) : \(\text{SAT} \le_p X\). Réduire \(X\) vers SAT montre seulement que \(X\) n'est **pas plus dur** que SAT — ce qui est vrai de tout problème de NP et ne prouve rien sur sa difficulté. C'est l'erreur la plus fréquente en examen.
:::

### 3.1 Un exemple complet : stable ↔ couverture ↔ clique

Dans un graphe \(G = (V, E)\) :

- un **stable** (independent set) est un ensemble de sommets deux à deux **non** reliés ;
- une **couverture** (vertex cover) est un ensemble de sommets qui touche **toutes** les arêtes ;
- une **clique** est un ensemble de sommets deux à deux **reliés**.

**Lemme.** \(S\) est un stable \(\iff\) \(V \setminus S\) est une couverture. *Preuve* : une arête non couverte par \(V \setminus S\) aurait ses deux extrémités dans \(S\), ce qui contredit « stable » ; et réciproquement. ∎

Donc « \(G\) a un stable de taille ≥ \(k\) » \(\iff\) « \(G\) a une couverture de taille ≤ \(n - k\) » : la réduction \(f(G, k) = (G, n - k)\) est triviale et polynomiale. De même, \(S\) est un stable de \(G\) ssi c'est une clique du **graphe complémentaire** \(\bar G\). Les trois problèmes sont équivalents à une transformation près.

```python
import random
from itertools import combinations

def graphe_aleatoire(n, p, rng):
    return {(u, v) for u, v in combinations(range(n), 2) if rng.random() < p}

def est_stable(S, aretes):
    return all(not (u in S and v in S) for u, v in aretes)

def est_couverture(C, aretes):
    return all(u in C or v in C for u, v in aretes)

def max_stable(n, aretes):          # force brute : du plus grand au plus petit
    for k in range(n, -1, -1):
        for S in combinations(range(n), k):
            if est_stable(set(S), aretes):
                return k

def min_couverture(n, aretes):
    for k in range(n + 1):
        for C in combinations(range(n), k):
            if est_couverture(set(C), aretes):
                return k

rng = random.Random(7)
for _ in range(5):
    n = 10
    E = graphe_aleatoire(n, 0.35, rng)
    a, b = max_stable(n, E), min_couverture(n, E)
    print(a, b, a + b == n)          # la somme vaut toujours n (lemme vérifié)
```

## 4. NP-complétude

::: def NP-difficile, NP-complet
Un problème \(X\) est **NP-difficile** si **tout** problème de NP se réduit à \(X\). Il est **NP-complet** s'il est NP-difficile **et** dans NP. Un problème NP-complet est donc un « plus dur » de NP : un algorithme polynomial pour **un seul** d'entre eux donnerait P = NP.
:::

::: theorem Cook (1971) – Levin (1973)
SAT est NP-complet.
:::

*Idée de la preuve.* Un problème de NP est décrit par une machine qui vérifie un certificat en \(p(n)\) étapes. On écrit une formule booléenne dont les variables décrivent l'état de la machine (ruban, position, état interne) à chaque instant, et dont les clauses imposent que chaque étape respecte les règles de la machine et que la réponse finale soit « oui ». La formule est de taille polynomiale et satisfiable ssi un certificat valide existe.

Ensuite, on n'a plus besoin de revenir aux machines : pour montrer qu'un problème \(X \in NP\) est NP-complet, il **suffit** de réduire un problème NP-complet connu vers \(X\). En 1972, **Richard Karp** en publie 21 d'un coup, par une chaîne de réductions :

```text
SAT ──► 3-SAT ──► STABLE ──► COUVERTURE ──► ...
                    │
                    ├──► CLIQUE
          3-SAT ──► 3-COLORATION
          3-SAT ──► SOMME DE SOUS-ENSEMBLE ──► SAC À DOS, PARTITION
     ... ──► CYCLE HAMILTONIEN ──► VOYAGEUR DE COMMERCE (décision)
```

### 4.1 Des problèmes NP-difficiles cachés dans le Machine Learning

| Problème | Résultat | Conséquence pratique |
| --- | --- | --- |
| Arbre de décision **optimal** (le plus petit cohérent avec les données) | NP-complet (Hyafil & Rivest, 1976) | CART est **glouton** : il choisit la meilleure coupure locale |
| K-means **optimal** (inertie minimale) | NP-difficile, même pour \(k = 2\) (Aloise et al., 2009) | l'algorithme de Lloyd trouve un **minimum local** ; d'où `n_init` |
| Meilleur sous-ensemble de \(k\) variables pour une régression | NP-difficile (Natarajan, 1995) | Lasso (relaxation convexe), sélection pas à pas |
| Entraîner un réseau de 3 neurones à zéro erreur | NP-complet (Blum & Rivest, 1992) | descente de gradient sans garantie d'optimum global |
| Inférence exacte dans un réseau bayésien | NP-difficile (Cooper, 1990) | échantillonnage (MCMC), inférence variationnelle |

Ce tableau explique un trait de culture du ML : **on optimise approximativement des objectifs NP-difficiles**, et on juge le résultat sur la généralisation plutôt que sur l'optimalité.

::: quiz Quiz 3.2 — Sens de la réduction
Tu veux prouver que ton nouveau problème d'ordonnancement ORDO est NP-difficile. Que dois-tu montrer ?

- [ ] ORDO ≤p 3-SAT
- [x] 3-SAT ≤p ORDO (ou un autre problème NP-complet connu ≤p ORDO)
- [ ] ORDO est dans NP
- [ ] Qu'aucun algorithme polynomial n'a été trouvé pour ORDO
  > Il faut montrer que résoudre ORDO permettrait de résoudre un problème déjà connu difficile. Appartenir à NP sert à passer de « NP-difficile » à « NP-complet », pas à prouver la difficulté. Et l'absence d'algorithme connu n'est pas une preuve.
:::

## 5. Polynomial ou pseudo-polynomial ?

**Somme de sous-ensemble** : étant donné des entiers \(a_1, \dots, a_n\) et une cible \(S\), existe-t-il un sous-ensemble de somme \(S\) ? Une programmation dynamique résout le problème en \(O(n \cdot S)\) :

```python
from itertools import combinations

def somme_brute(a, S):                    # O(2^n · n)
    return any(sum(c) == S for k in range(len(a) + 1) for c in combinations(a, k))

def somme_dp(a, S):                       # O(n · S) : ensemble des sommes atteignables
    atteignable = [True] + [False] * S
    for x in a:
        for s in range(S, x - 1, -1):     # décroissant : chaque entier utilisé au plus une fois
            if atteignable[s - x]:
                atteignable[s] = True
    return atteignable[S]

a = [3, 34, 4, 12, 5, 2]
print(somme_brute(a, 9), somme_dp(a, 9))      # True True (4 + 5, ou 3 + 4 + 2)
print(somme_brute(a, 30), somme_dp(a, 30))    # False False
```

Le problème est pourtant NP-complet. Contradiction ? Non : la **taille de l'entrée** est le nombre de **bits**. Écrire \(S\) demande \(\log_2 S\) bits ; \(O(n\cdot S) = O(n \cdot 2^{\log_2 S})\) est **exponentiel en la taille de l'entrée**. Avec des nombres de 64 bits, la table aurait \(2^{64}\) cases. On parle d'algorithme **pseudo-polynomial** : polynomial en la **valeur** des nombres, pas en leur **taille**. Ces problèmes sont dits **faiblement** NP-complets ; ils sont faciles quand les nombres sont petits (budgets en euros, capacités en kilos).

## 6. Que faire face à un problème NP-difficile ?

« NP-difficile » ne veut pas dire « impossible » : cela veut dire « pas d'algorithme **exact**, **rapide** et **général** à la fois ». On renonce à l'un des trois.

| Stratégie | On renonce à | Exemples |
| --- | --- | --- |
| Exact sur petites instances | la vitesse générale | backtracking avec élagage, DP exponentielle (Held-Karp \(O(2^n n^2)\) pour le TSP) |
| Solveurs SAT / programmation linéaire en nombres entiers | la garantie de temps | OR-Tools, CP-SAT, Gurobi, PuLP : résolvent souvent des instances industrielles énormes |
| Approximation garantie | l'optimalité (avec une borne) | couverture 2-approchée, TSP métrique 1,5-approché (Christofides) |
| Heuristiques | toute garantie | glouton, recherche locale, recuit simulé, algorithmes génétiques |
| Exploiter une structure | la généralité | graphes de faible largeur arborescente, petites valeurs (pseudo-polynomial), complexité paramétrée |

### 6.1 Une approximation garantie : la couverture par couplage

Tant qu'il reste une arête \((u, v)\) non couverte, on ajoute **les deux** extrémités. Les arêtes choisies sont deux à deux disjointes (un couplage) ; toute couverture, même optimale, doit contenir **au moins une** extrémité de chacune d'elles. Donc \(|C_{\text{algo}}| = 2 \times (\text{nb d'arêtes choisies}) \le 2\,|C_{\text{opt}}|\) : un facteur 2 garanti, en temps linéaire.

```python
import random
from itertools import combinations

def couverture_2approx(aretes):
    C = set()
    for u, v in aretes:
        if u not in C and v not in C:   # arête encore non couverte
            C |= {u, v}
    return C

def min_couverture(n, aretes):
    for k in range(n + 1):
        for C in combinations(range(n), k):
            if all(u in C or v in C for u, v in aretes):
                return k

rng = random.Random(1)
pire = 0
for _ in range(200):
    n = 10
    E = [(u, v) for u, v in combinations(range(n), 2) if rng.random() < 0.3]
    opt = min_couverture(n, E)
    if opt:
        pire = max(pire, len(couverture_2approx(E)) / opt)
print("pire rapport observé :", round(pire, 2), "≤ 2")
```

Ce rapport garanti est une **preuve**, pas une observation : la simulation ne fait que l'illustrer. Pour un problème d'approximation, l'énoncé complet comporte toujours la borne **et** sa démonstration.

## 7. Au-delà de NP : ce qu'aucun programme ne peut faire

Certains problèmes ne sont pas seulement difficiles : ils sont **indécidables**, aucun algorithme ne les résout, quel que soit le temps alloué.

::: theorem Turing (1936) — problème de l'arrêt
Il n'existe pas de programme `termine(p, x)` qui, pour tout programme `p` et toute entrée `x`, répond correctement `True` si `p(x)` s'arrête et `False` sinon.
:::

*Preuve par diagonalisation.* Supposons qu'un tel `termine` existe, et construisons :

```python
def paradoxe(p):
    if termine(p, p):        # « p s'arrête-t-il quand on lui donne son propre code ? »
        while True:          # … si oui, boucler indéfiniment
            pass
    return "fini"            # … si non, s'arrêter
```

Que fait `paradoxe(paradoxe)` ? S'il s'arrête, alors `termine(paradoxe, paradoxe)` vaut `True`, donc il boucle : contradiction. S'il boucle, `termine` vaut `False`, donc il s'arrête : contradiction. L'hypothèse est fausse : `termine` ne peut pas exister. ∎

Le **théorème de Rice** (1953) généralise : toute propriété **non triviale** du **comportement** d'un programme (« renvoie-t-il toujours un entier positif ? », « contient-il une fuite de données personnelles ? ») est indécidable. Conséquence très concrète : les linters, analyseurs statiques et détecteurs de vulnérabilités sont nécessairement **incomplets** ou **approximatifs** (faux positifs ou faux négatifs). Le borrow checker de Rust, par exemple, refuse certains programmes corrects : c'est le prix d'une analyse décidable et sûre.

::: info La carte des classes (ce qu'on sait et ce qu'on croit)
\(P \subseteq NP \subseteq PSPACE \subseteq EXP\), et l'on sait que \(P \neq EXP\) : au moins une inclusion est stricte, mais on ignore laquelle. La factorisation d'entiers est dans \(NP \cap coNP\) et n'est probablement **pas** NP-complète ; la sécurité de RSA repose sur sa difficulté **supposée**, pas sur un théorème. Un ordinateur quantique la résoudrait en temps polynomial (algorithme de Shor, 1994), mais on ne pense pas qu'il résolve les problèmes NP-complets en temps polynomial.
:::

::: exo Exercice 1 — Construire une réduction
Le problème **PARTITION** : peut-on couper une liste d'entiers en deux parties de même somme ? Montre que PARTITION ≤p SOMME-SOUS-ENSEMBLE, puis l'inverse (indice : ajouter un ou deux nombres bien choisis). Vérifie la seconde réduction par force brute sur des instances aléatoires.
?? Voir la solution
**PARTITION ≤p SOMME** : si la somme totale \(T\) est impaire, répondre non ; sinon demander une sous-somme égale à \(T/2\). Transformation en \(O(n)\).

**SOMME ≤p PARTITION** (le sens qui prouve que PARTITION est NP-difficile) : pour \((a, S)\) de total \(T\), on ajoute les deux nombres \(T + S\) et \(2T - S\). Nouveau total : \(4T\), chaque moitié doit valoir \(2T\). Les deux grands nombres ne peuvent pas être du même côté (leur somme \(3T > 2T\)). Le côté de \(2T - S\) doit donc compléter avec des \(a_i\) de somme \(S\) : une partition existe ssi une sous-somme \(S\) existe.

```python
import random
from itertools import combinations

def somme_ok(a, S):
    return any(sum(c) == S for k in range(len(a) + 1) for c in combinations(a, k))

def partition_ok(b):
    T = sum(b)
    return T % 2 == 0 and somme_ok(b, T // 2)

def reduction(a, S):
    T = sum(a)
    return a + [T + S, 2 * T - S]

rng = random.Random(0)
accord = all(
    somme_ok(a, S) == partition_ok(reduction(a, S))
    for _ in range(300)
    for a in [[rng.randint(1, 20) for _ in range(rng.randint(1, 7))]]
    for S in [rng.randint(0, sum(a))]
)
print(accord)    # True sur 300 instances
```

La vérification expérimentale ne remplace pas la preuve « ssi » ci-dessus, mais elle attrape très vite une réduction fausse — bonne habitude avant de rédiger.
:::

::: exo Exercice 2 — Classer des problèmes
Pour chaque problème, indique s'il est dans P, NP-complet, ou indécidable, et justifie en une phrase :
1. Existe-t-il un chemin de longueur ≤ \(L\) entre deux sommets (poids positifs) ?
2. Existe-t-il un chemin **simple** de longueur ≥ \(L\) entre deux sommets ?
3. Peut-on affecter 30 examens à 5 créneaux sans conflit pour un étudiant ?
4. Ce script SQL termine-t-il pour toute base de données ? (SQL avec requêtes récursives non bornées)
5. Peut-on 2-colorier ce graphe ?
?? Voir la solution
1. **P** : Dijkstra, \(O((n + m)\log n)\).
2. **NP-complet** : avec \(L = n - 1\), c'est le chemin hamiltonien. Minimiser est facile, maximiser un chemin **simple** ne l'est pas.
3. **NP-complet** : c'est une 5-coloration du graphe des conflits (sommets = examens, arêtes = étudiant commun). En pratique : solveur de contraintes ou heuristique gloutonne (DSATUR).
4. **Indécidable** en général (Rice) : un langage assez expressif peut simuler une machine de Turing. Les outils réels ajoutent des limites (profondeur, timeout).
5. **P** : un parcours BFS qui alterne les couleurs détecte un cycle impair en \(O(n + m)\). Passer de 2 à 3 couleurs fait basculer dans NP-complet.
:::

::: culture Une histoire de la complexité
- **Alan Turing** (1936) définit le calcul et prouve l'indécidabilité de l'arrêt, la même année qu'**Alonzo Church** avec le λ-calcul.
- **Kurt Gödel**, dans une lettre à John von Neumann en 1956, pose en substance la question P = NP — lettre redécouverte en 1988.
- **Jack Edmonds** (1965) propose « polynomial = efficace » ; **Stephen Cook** (1971) et **Leonid Levin** (1973, indépendamment en URSS) prouvent la NP-complétude de SAT ; **Richard Karp** (1972) montre que 21 problèmes classiques sont NP-complets. Cook et Karp ont reçu le prix Turing.
- Paradoxe moderne : SAT est NP-complet, mais les solveurs CDCL actuels résolvent des formules à des millions de variables issues de la vérification de puces ou de la planification. La difficulté « dans le pire cas » ne dit pas tout des instances réelles.

Ressources : [The P versus NP problem — Clay Mathematics Institute](https://www.claymath.org/millennium/p-vs-np/), [Complexity Zoo (catalogue des classes)](https://complexityzoo.net/), [Computers and Intractability — Garey & Johnson (1979), le catalogue de référence des problèmes NP-complets](https://en.wikipedia.org/wiki/Computers_and_Intractability).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| P | résoluble en temps polynomial |
| NP | « oui » vérifiable en temps polynomial grâce à un certificat |
| Réduction \(A \le_p B\) | \(B\) au moins aussi dur que \(A\) ; pour prouver la difficulté de \(X\) : connu \(\le_p X\) |
| NP-complet | dans NP et NP-difficile ; SAT, 3-SAT, clique, couverture, coloration, sac à dos… |
| Pseudo-polynomial | \(O(n\cdot S)\) : polynomial en la valeur, exponentiel en la taille binaire |
| Stratégies | exact petit \(n\), solveurs, approximation garantie, heuristiques, structure |
| Indécidable | arrêt, théorème de Rice : toute analyse de programmes est approximative |

## 🔗 Voir aussi

- **Matière** : [[Cours/combinatoire-complexite/Index Combinatoire & complexité|Index Combinatoire & complexité]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/combinatoire-complexite/md/1-analyse-algorithmes|Analyse d'algorithmes]]
- **Suite logique** : [[Cours/algo-avancee/Index Algorithmique avancée|Algorithmique avancée]]
- **Liens** : [[Cours/mathematiques/md/module-7-discret-complexite|Mathématiques — Module 7]] · [[Cours/machine-learning/md/2-arbres-ensembles|ML — Arbres (CART glouton)]]
