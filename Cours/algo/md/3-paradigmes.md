---
title: Paradigmes — glouton, programmation dynamique avancée, backtracking et séparation-évaluation
subtitle: Quatre façons de construire un algorithme, et comment savoir laquelle est correcte pour ton problème.
domains: IA, DATA
tags: algorithme glouton, preuve par échange, Huffman, programmation dynamique, LCS, distance d'édition, Levenshtein, sac à dos, Held-Karp, backtracking, branch and bound
niveau: Avancé (3e année)
duree: 100 min
objectifs: Prouver (ou réfuter par contre-exemple) un algorithme glouton ; concevoir une programmation dynamique (état, transition, ordre, reconstruction) ; implémenter LCS, distance d'édition, sac à dos et TSP en \(O(2^n n^2)\) ; écrire un backtracking avec élagage et une séparation-évaluation ; mesurer l'effet de l'élagage.
---

::: goal Prérequis
- **Algorithmique — Module 2** : récursivité, mémoïsation, tabulation (Fibonacci, rendu de monnaie).
- **Combinatoire & complexité** : récurrences (module 1), analyse de coût (module 2), NP-complétude (module 3) — le sac à dos et le voyageur de commerce y sont NP-difficiles.
- **Module précédent** : propriété de coupe (une preuve gloutonne).
:::

## 1. Choisir un paradigme

| Paradigme | Idée | Quand ça marche | Risque |
| --- | --- | --- | --- |
| **Glouton** | faire le meilleur choix local, ne jamais revenir dessus | si le choix local est prouvablement compatible avec un optimum | résultat faux sans erreur visible |
| **Diviser pour régner** | découper en sous-problèmes **indépendants** | tri fusion, Karatsuba | — |
| **Programmation dynamique** | sous-problèmes **qui se recoupent**, mémorisés | sous-structure optimale + chevauchement | mémoire \(O(\text{nb d'états})\) |
| **Backtracking / B&B** | explorer l'arbre des choix en coupant les branches inutiles | problèmes NP-difficiles de taille modérée | exponentiel dans le pire cas |

## 2. Algorithmes gloutons : la preuve avant le code

### 2.1 Sélection d'activités

Des créneaux \([d_i, f_i)\) ; choisir le **plus grand nombre** de créneaux deux à deux disjoints (salles, intervalles de calcul sur un cluster). Plusieurs gloutons sont plausibles : le plus court d'abord, celui qui commence le plus tôt, celui qui a le moins de conflits… Un seul est correct en général : **celui qui finit le plus tôt**.

::: theorem Preuve par échange
Soit \(a\) l'activité qui finit le plus tôt et \(O\) une solution optimale. Si \(O\) ne contient pas \(a\), remplaçons la première activité de \(O\) par \(a\) : comme \(a\) finit avant elle, aucun conflit n'apparaît, et la solution reste de même taille, donc optimale. Il existe donc un optimum contenant \(a\) ; on recommence sur les activités compatibles avec \(a\). ∎
:::

```python
import random
from itertools import combinations

def glouton_fin(activites):
    choisies, fin = [], float("-inf")
    for d, f in sorted(activites, key=lambda a: a[1]):    # tri par date de FIN
        if d >= fin:
            choisies.append((d, f))
            fin = f
    return choisies

def glouton_court(activites):                              # heuristique fausse, pour comparaison
    choisies = []
    for d, f in sorted(activites, key=lambda a: a[1] - a[0]):
        if all(f <= d2 or f2 <= d for d2, f2 in choisies):
            choisies.append((d, f))
    return choisies

def optimum(activites):
    for k in range(len(activites), 0, -1):
        for c in combinations(activites, k):
            s = sorted(c, key=lambda a: a[1])
            if all(s[i][1] <= s[i + 1][0] for i in range(k - 1)):
                return k
    return 0

rng = random.Random(5)
echecs_court, echecs_fin = 0, 0
for _ in range(300):
    acts = [(d, d + rng.randint(1, 6)) for d in (rng.randint(0, 15) for _ in range(8))]
    opt = optimum(acts)
    echecs_fin += len(glouton_fin(acts)) != opt
    echecs_court += len(glouton_court(acts)) != opt
print(echecs_fin, echecs_court)   # 0 16 : « fin au plus tôt » jamais pris en défaut, « plus court d'abord » 16 fois sur 300
```

### 2.2 Quand le glouton échoue : le rendu de monnaie

Avec les pièces {1, 3, 4}, rendre 6 : le glouton prend 4 puis 1 + 1 (**3 pièces**) alors que 3 + 3 en suffit (**2 pièces**). Le glouton est optimal pour les systèmes de pièces dits **canoniques** (euro, dollar), pas en général. Le correctif est une programmation dynamique : `min_pieces[s] = 1 + min(min_pieces[s - p])`.

::: warn Le danger du glouton
Un glouton faux renvoie **une** solution, plausible, sans aucun message d'erreur. Réflexe : comparer le glouton à une force brute sur des centaines de petites instances aléatoires, comme ci-dessus. Un seul contre-exemple suffit à le réfuter ; seule une preuve le valide.
:::

### 2.3 Codage de Huffman : un glouton optimal pour la compression

Pour coder des symboles de fréquences \(p_i\) par des mots binaires **préfixes** (aucun code n'est préfixe d'un autre), en minimisant la longueur moyenne \(\sum p_i \ell_i\) : fusionner répétitivement les deux symboles les **moins fréquents**. La longueur obtenue est à moins d'un bit de l'entropie \(H = -\sum p_i\log_2 p_i\) (borne de Shannon). Huffman est utilisé dans DEFLATE (zip, gzip, PNG) et JPEG.

```python
import heapq
from collections import Counter
from math import log2

def huffman(texte):
    freq = Counter(texte)
    tas = [(n, i, {c: ""}) for i, (c, n) in enumerate(freq.items())]   # i : départage les égalités
    heapq.heapify(tas)
    compteur = len(tas)
    while len(tas) > 1:
        n1, _, c1 = heapq.heappop(tas)            # les deux moins fréquents
        n2, _, c2 = heapq.heappop(tas)
        fusion = {s: "0" + code for s, code in c1.items()} | {s: "1" + code for s, code in c2.items()}
        heapq.heappush(tas, (n1 + n2, compteur, fusion))
        compteur += 1
    return tas[0][2], freq

texte = "abracadabra"
codes, freq = huffman(texte)
bits = sum(len(codes[c]) for c in texte)
H = -sum(n / len(texte) * log2(n / len(texte)) for n in freq.values())
print(sorted(codes.items()))
print(bits, "bits au lieu de", 8 * len(texte), "| moyenne", round(bits / len(texte), 3), "| entropie", round(H, 3))
# 23 bits au lieu de 88 | moyenne 2.091 | entropie 2.04
```

## 3. Programmation dynamique : une méthode en cinq étapes

1. **État** : quelle information résume un sous-problème ? (préfixes, capacité restante, sous-ensemble visité…)
2. **Transition** : comment l'optimum d'un état se déduit d'états plus petits ?
3. **Cas de base**.
4. **Ordre de calcul** : tout état doit être calculé après ceux dont il dépend.
5. **Reconstruction** : garder de quoi retrouver la solution, pas seulement sa valeur.

Coût = (nombre d'états) × (coût d'une transition).

### 3.1 Plus longue sous-séquence commune (LCS)

Une **sous-séquence** garde l'ordre mais pas la contiguïté. État \(L[i][j]\) = longueur de la LCS des préfixes \(a[:i]\) et \(b[:j]\) :

\[ L[i][j] = \begin{cases} L[i-1][j-1] + 1 & \text{si } a_i = b_j \\ \max(L[i-1][j],\, L[i][j-1]) & \text{sinon} \end{cases} \]

\(O(|a|\cdot|b|)\). C'est le cœur de `diff` et de `git diff` (qui utilise l'algorithme de Myers, une variante optimisée), et de la comparaison de séquences ADN.

### 3.2 Distance d'édition (Levenshtein)

Nombre minimal d'insertions, suppressions et substitutions pour passer d'un mot à l'autre. Correction orthographique, **déduplication floue** en data cleaning (« Société Générale » vs « Societe Generale SA »), recherche approximative.

\[ D[i][j] = \min\big(D[i-1][j] + 1,\; D[i][j-1] + 1,\; D[i-1][j-1] + [a_i \ne b_j]\big),\quad D[i][0] = i,\; D[0][j] = j \]

```python
def lcs(a, b):
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            L[i][j] = L[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(L[i - 1][j], L[i][j - 1])
    res, i, j = [], len(a), len(b)              # reconstruction en remontant la table
    while i and j:
        if a[i - 1] == b[j - 1]:
            res.append(a[i - 1]); i -= 1; j -= 1
        elif L[i - 1][j] >= L[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return L[-1][-1], "".join(reversed(res))

def levenshtein(a, b):
    prec = list(range(len(b) + 1))              # une seule ligne en mémoire : O(|b|)
    for i in range(1, len(a) + 1):
        cour = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            cour[j] = min(prec[j] + 1, cour[j - 1] + 1, prec[j - 1] + (a[i - 1] != b[j - 1]))
        prec = cour
    return prec[-1]

print(lcs("ABCBDAB", "BDCABA"))                     # (4, 'BCBA')
print(levenshtein("chien", "niche"))                # 4
print(levenshtein("Societe Generale", "Société Générale"))   # 4 : quatre « e » devenus « é »
```

::: tip Optimiser la mémoire
Quand une ligne de la table ne dépend que de la précédente, on ne garde que **deux lignes** : \(O(|b|)\) au lieu de \(O(|a|\cdot|b|)\). C'est ce que fait `levenshtein`. Le prix : on perd la reconstruction (l'algorithme de Hirschberg la récupère en espace linéaire, par diviser pour régner).
:::

### 3.3 Sac à dos 0/1, avec reconstruction

```python
def sac_a_dos(objets, capacite):            # objets : (nom, poids, valeur)
    n = len(objets)
    V = [[0] * (capacite + 1) for _ in range(n + 1)]
    for i, (_, p, v) in enumerate(objets, start=1):
        for c in range(capacite + 1):
            V[i][c] = V[i - 1][c]                                   # on ne prend pas l'objet i
            if p <= c and V[i - 1][c - p] + v > V[i][c]:
                V[i][c] = V[i - 1][c - p] + v                       # on le prend
    choix, c = [], capacite
    for i in range(n, 0, -1):                                       # reconstruction
        if V[i][c] != V[i - 1][c]:
            choix.append(objets[i - 1][0])
            c -= objets[i - 1][1]
    return V[n][capacite], choix[::-1]

objets = [("GPU", 5, 60), ("RAM", 3, 50), ("SSD", 4, 70), ("CPU", 2, 30)]
print(sac_a_dos(objets, 8))   # (120, ['RAM', 'SSD']) : la meilleure valeur pour 8 kg
```

Rappel du module de complexité : \(O(n \cdot C)\) est **pseudo-polynomial**. Le sac à dos **fractionnaire** (on peut couper les objets), lui, se résout par un glouton sur le rapport valeur/poids.

### 3.4 DP sur sous-ensembles : le voyageur de commerce de Held-Karp

État \((S, j)\) : coût minimal d'un chemin qui part de la ville 0, visite exactement l'ensemble \(S\) et se termine en \(j \in S\). Un sous-ensemble est codé par un **masque de bits** (bit \(i\) à 1 si la ville \(i\) est dans \(S\)).

\[ C(S, j) = \min_{k \in S\setminus\{j\}} C(S \setminus \{j\}, k) + d(k, j) \]

\(2^n \cdot n\) états, \(n\) transitions chacun : \(O(2^n n^2)\). Exponentiel, mais pour \(n = 20\) : environ \(4\cdot10^8\) opérations, contre \(19!/2 \approx 6\cdot10^{16}\) circuits pour la force brute.

```python
import random
from itertools import permutations

def held_karp(d):
    n = len(d)
    INF = float("inf")
    C = [[INF] * n for _ in range(1 << n)]
    C[1][0] = 0                                       # ensemble {0}, on est en 0
    for S in range(1 << n):
        if not S & 1:                                 # tous les chemins partent de 0
            continue
        for j in range(n):
            if C[S][j] == INF:
                continue
            for k in range(n):
                if not S & (1 << k):                  # k pas encore visité
                    T = S | (1 << k)
                    C[T][k] = min(C[T][k], C[S][j] + d[j][k])
    plein = (1 << n) - 1
    return min(C[plein][j] + d[j][0] for j in range(1, n))

def brute(d):
    n = len(d)
    return min(sum(d[a][b] for a, b in zip((0,) + p, p + (0,))) for p in permutations(range(1, n)))

rng = random.Random(2)
for _ in range(5):
    n = 8
    pts = [(rng.random(), rng.random()) for _ in range(n)]
    d = [[((x1 - x2) ** 2 + (y1 - y2) ** 2) ** 0.5 for x2, y2 in pts] for x1, y1 in pts]
    print(round(held_karp(d), 6) == round(brute(d), 6))   # True cinq fois
```

::: quiz Quiz 4.1 — Reconnaître une DP
Quelle propriété rend la programmation dynamique **plus efficace** que la récursion naïve ?

- [ ] Les sous-problèmes sont indépendants
- [x] Les mêmes sous-problèmes reviennent de nombreuses fois (chevauchement) et on mémorise leur solution
- [ ] Le choix local est toujours optimal
- [ ] Le problème est dans P
  > Sans chevauchement (tri fusion), la mémoïsation n'apporte rien : c'est du diviser pour régner. La DP exige en plus la **sous-structure optimale** (un optimum se construit à partir d'optimums de sous-problèmes). Elle s'applique aussi à des problèmes NP-difficiles (Held-Karp), en temps exponentiel mais bien moins que la force brute.
:::

## 4. Backtracking : explorer intelligemment

Le backtracking construit une solution **pas à pas** et revient en arrière dès qu'un choix partiel ne peut plus mener à une solution valide. L'efficacité vient entièrement de l'**élagage** : couper le plus tôt possible.

```python
def n_reines(n):
    compte, noeuds = 0, 0
    colonnes, diag1, diag2 = set(), set(), set()

    def place(ligne):
        nonlocal compte, noeuds
        noeuds += 1
        if ligne == n:
            compte += 1
            return
        for c in range(n):
            if c in colonnes or (ligne - c) in diag1 or (ligne + c) in diag2:
                continue                          # élagage : cette case est attaquée
            colonnes.add(c); diag1.add(ligne - c); diag2.add(ligne + c)
            place(ligne + 1)
            colonnes.remove(c); diag1.remove(ligne - c); diag2.remove(ligne + c)   # retour arrière

    place(0)
    return compte, noeuds

print(n_reines(8))    # (92, 2057) : 92 solutions, 2 057 positions partielles visitées
print(8 ** 8)         # 16777216 placements « une reine par ligne » sans élagage
```

Les trois ensembles donnent un test de conflit en \(O(1)\) : deux cases sont sur la même diagonale ssi elles ont même `ligne - colonne` (ou même `ligne + colonne` pour l'autre sens). Élaguer réduit ici l'exploration d'un facteur 8 000.

## 5. Séparation et évaluation (branch and bound)

Pour un problème d'**optimisation**, on élague aussi les branches qui ne peuvent **pas battre** la meilleure solution déjà trouvée. Il faut une **borne optimiste** calculable rapidement. Pour le sac à dos, la borne est la valeur du sac à dos **fractionnaire** sur les objets restants (glouton par rapport valeur/poids) : on ne peut pas faire mieux en entier qu'en fractionnaire.

```python
import random

def sac_bnb(objets, capacite):
    objets = sorted(objets, key=lambda o: o[1] / o[0], reverse=True)   # (poids, valeur) par ratio décroissant
    meilleur, noeuds = 0, 0

    def borne(i, poids, valeur):                 # relaxation fractionnaire : majorant de ce qu'on peut atteindre
        for p, v in objets[i:]:
            if poids + p <= capacite:
                poids, valeur = poids + p, valeur + v
            else:
                return valeur + v * (capacite - poids) / p
        return valeur

    def explore(i, poids, valeur):
        nonlocal meilleur, noeuds
        noeuds += 1
        meilleur = max(meilleur, valeur)
        if i == len(objets) or borne(i, poids, valeur) <= meilleur:
            return                               # élagage : impossible de battre le meilleur
        p, v = objets[i]
        if poids + p <= capacite:
            explore(i + 1, poids + p, valeur + v)   # branche « on prend » d'abord
        explore(i + 1, poids, valeur)

    explore(0, 0, 0)
    return meilleur, noeuds

def sac_dp(objets, capacite):
    V = [0] * (capacite + 1)
    for p, v in objets:
        for c in range(capacite, p - 1, -1):
            V[c] = max(V[c], V[c - p] + v)
    return V[capacite]

rng = random.Random(4)
objets = [(rng.randint(5, 40), rng.randint(10, 100)) for _ in range(30)]
cap = sum(p for p, _ in objets) // 2
valeur, noeuds = sac_bnb(objets, cap)
print(valeur == sac_dp(objets, cap), noeuds, "nœuds explorés sur", 2 ** 31 - 1, "possibles")
# True 48 nœuds explorés sur 2147483647 possibles
```

Sur cette instance, la borne fractionnaire est si serrée que seuls 48 nœuds sont visités pour 30 objets. Ce n'est pas une garantie : sur des instances construites pour être difficiles (valeurs proportionnelles aux poids), l'élagage devient beaucoup moins efficace.

C'est le principe des solveurs industriels de programmation linéaire en nombres entiers (Gurobi, CPLEX, CBC, OR-Tools) : relaxation continue pour borner, branchement sur une variable fractionnaire, élagage massif.

::: quiz Quiz 4.2 — Le rôle de la borne
En séparation-évaluation pour un problème de **maximisation**, quelle propriété doit avoir la borne calculée en chaque nœud ?

- [ ] Être une solution réalisable de la branche
- [x] Majorer la meilleure valeur atteignable dans la branche (être optimiste)
- [ ] Être exacte
- [ ] Minorer la valeur de la branche
  > On élague quand même la valeur la plus optimiste de la branche ne bat pas la meilleure solution connue. Une borne qui sous-estimerait pourrait faire couper la branche contenant l'optimum : l'algorithme deviendrait faux. Plus la borne est serrée, plus on élague.
:::

::: exo Exercice 1 — Glouton ou pas ?
Pour chaque problème, dis si le glouton proposé est optimal ; sinon, donne un contre-exemple.
1. Sac à dos 0/1, glouton par meilleur rapport valeur/poids.
2. Rendu de monnaie en euros (1, 2, 5, 10, 20, 50 centimes…), glouton par plus grande pièce.
3. Minimiser le temps d'attente **moyen** de tâches sur une seule machine : les plus courtes d'abord.
4. Couvrir un ensemble d'éléments par le moins de sous-ensembles possible : prendre à chaque fois celui qui couvre le plus d'éléments non couverts.
?? Voir la solution
1. **Non.** Capacité 10, objets (poids 6, valeur 7) — ratio 1,17 — et deux objets (5, 5) — ratio 1. Le glouton prend le premier (valeur 7) puis plus rien ne rentre ; l'optimum prend les deux autres (10).
2. **Oui** : le système euro est canonique (vérifiable par un critère de Kozen-Zaks ou une DP comparative sur les petits montants).
3. **Oui** : preuve par échange — si une tâche longue précède une courte, les échanger diminue la somme des temps d'attente.
4. **Non optimal**, mais c'est une **\(\ln n\)-approximation** garantie, et l'on sait (sauf P = NP) qu'on ne peut pas faire significativement mieux en temps polynomial. Contre-exemple : éléments 1..6, ensembles A = {1, 2, 3, 4}, B = {1, 2, 5}, C = {3, 4, 6}. Le glouton prend A (4 nouveaux éléments) ; il reste {5, 6}, que B et C couvrent chacun à moitié : 3 ensembles au total, alors que B et C suffisent.
:::

::: exo Exercice 2 — Concevoir une DP : découpage de texte
Étant donné une chaîne sans espaces (« jeveuxdesdonnees ») et un dictionnaire de mots, détermine si elle peut être découpée en mots du dictionnaire et renvoie un découpage. Donne l'état, la transition, l'ordre et le coût.
?? Voir la solution
État \(ok[i]\) : le préfixe `s[:i]` est découpable. Transition : \(ok[i] = \exists j < i,\; ok[j] \wedge s[j:i] \in D\). Base \(ok[0] = \text{vrai}\). Ordre : \(i\) croissant. Coût \(O(n^2)\) tests (ou \(O(n \cdot L)\) en ne testant que les longueurs ≤ \(L\), la longueur du plus long mot).

```python
def decoupe(s, dico):
    L = max(map(len, dico))
    prec = [None] * (len(s) + 1)        # prec[i] = début du dernier mot du découpage de s[:i]
    prec[0] = 0
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - L), i):
            if prec[j] is not None and s[j:i] in dico:
                prec[i] = j
                break
    if prec[-1] is None:
        return None
    mots, i = [], len(s)
    while i > 0:
        mots.append(s[prec[i]:i])
        i = prec[i]
    return mots[::-1]

dico = {"je", "veux", "des", "donnees", "do", "nnees", "de"}
print(decoupe("jeveuxdesdonnees", dico))   # ['je', 'veux', 'des', 'donnees']
print(decoupe("jeveuxdu", dico))           # None
```

C'est le problème de **segmentation** des langues sans espaces (chinois, japonais) et des hashtags ; les tokenizers modernes (BPE, WordPiece) résolvent une variante avec des scores.
:::

::: culture Repères historiques
- **Richard Bellman** invente la programmation dynamique à la RAND Corporation dans les années 1950 ; il raconte avoir choisi le mot « dynamique » pour que son financeur, hostile au mot « recherche », ne puisse pas y trouver à redire.
- **David Huffman** (1952) trouve son code optimal comme étudiant au MIT, pour éviter un examen final — son professeur, Robert Fano, n'avait pas résolu le problème.
- **Vladimir Levenshtein** (1965) définit la distance qui porte son nom ; **Michael Held et Richard Karp** (1962) publient l'algorithme du TSP par DP sur sous-ensembles, toujours le meilleur exact connu dans le pire cas.
- **Ailsa Land et Alison Doig** (1960) inventent la séparation-évaluation pour la programmation linéaire en nombres entiers.

Ressources : [cp-algorithms — programmation dynamique](https://cp-algorithms.com/), [Google OR-Tools](https://developers.google.com/optimization), [Algorithms — Jeff Erickson (livre libre)](https://jeffe.cs.illinois.edu/teaching/algorithms/).
:::

## Synthèse

| Situation | Paradigme | Vérification |
| --- | --- | --- |
| Choix local prouvablement sûr | glouton | preuve par échange + test contre force brute |
| Sous-problèmes qui se recoupent | DP | état, transition, base, ordre, reconstruction |
| Sous-ensembles d'un petit ensemble | DP sur masques | \(O(2^n \cdot \text{poly}(n))\) |
| Satisfaction de contraintes | backtracking | élaguer tôt, tests de conflit en \(O(1)\) |
| Optimisation NP-difficile, taille moyenne | branch and bound | borne optimiste (relaxation) |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/2-graphes-avances|Graphes avancés — poids négatifs, arbres couvrants, composantes fortes et flots]]
- **Suivant** : [[Cours/algo/md/4-structures-avancees|Structures de données avancées — union-find, arbres de Fenwick et de segments, tries, caches, filtres de Bloom]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Liens** : [[Cours/combinatoire-complexite/md/2-complexite-calculatoire|P, NP et réductions]] · [[Cours/combinatoire-complexite/md/0-denombrement-avance|Séries génératrices (sac à dos)]]
