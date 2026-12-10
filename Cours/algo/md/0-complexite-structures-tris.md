---
title: Complexité, structures de données, tris et recherche
subtitle: Choisir la bonne structure et le bon algorithme en raisonnant en notation O — la base de tout entretien technique.
domains: DATA, BIG DATA
tags: complexité, notation O, tableau dynamique, liste chaînée, pile, file, deque, table de hachage, tri fusion, tri rapide, recherche dichotomique, deux pointeurs, invariant de boucle, variant, preuve de correction, test différentiel, tri par comptage, tri par base, radix, coût amorti, préfixes cumulés
niveau: Fondamentaux (3e année)
duree: 110 min
objectifs: Estimer la complexité en temps et en mémoire d'un code ; connaître le coût des opérations des structures Python ; choisir entre liste, deque, set, dict et heap ; implémenter et analyser tri fusion, tri rapide et recherche dichotomique ; **prouver** une boucle avec un invariant et un variant ; trier en temps linéaire (comptage, base) ; expliquer le coût **amorti** ; reconnaître les techniques classiques (hachage, deux pointeurs, fenêtre glissante, préfixes cumulés, dichotomie sur la réponse).
---

::: goal Ce que tu sauras faire à la fin
- Dire en un coup d'œil si une boucle est en \(O(n)\), \(O(n \log n)\) ou \(O(n^2)\).
- Remplacer un `if x in liste` dans une boucle par la bonne structure (×1 000 plus rapide).
- Écrire une recherche dichotomique sans bug de bornes.
:::

## 1. Mesurer le coût d'un algorithme

On compte le nombre d'opérations élémentaires **en fonction de la taille \(n\)** de l'entrée, dans le **pire cas**, en ne gardant que le terme dominant (cours de maths, module 7).

| Complexité | Nom | \(n = 10^6\) (ordre de grandeur, à ~10⁸ opérations/s) | Exemple |
|---|---|---|---|
| \(O(1)\) | constante | instantané | accès `liste[i]`, `dict[clé]` |
| \(O(\log n)\) | logarithmique | ~20 opérations | recherche dichotomique |
| \(O(n)\) | linéaire | ~10 ms | parcours, `max`, `sum` |
| \(O(n \log n)\) | quasi linéaire | ~0,2 s | tri |
| \(O(n^2)\) | quadratique | ~3 heures | double boucle sur les paires |
| \(O(2^n)\) | exponentielle | impossible | tous les sous-ensembles |

```python
def a_doublon_lent(v):                 # O(n²) : compare toutes les paires
    for i in range(len(v)):
        for j in range(i + 1, len(v)):
            if v[i] == v[j]:
                return True
    return False

def a_doublon(v):                      # O(n) en moyenne : un set mémorise ce qu'on a vu
    vus = set()
    for x in v:
        if x in vus:
            return True
        vus.add(x)
    return False
```

::: tip Complexité en mémoire
La version rapide utilise \(O(n)\) mémoire supplémentaire (le set) : on **échange de la mémoire contre du temps**, compromis omniprésent (index de base de données, caches, mémoïsation).
:::

## 2. Le coût des structures Python

| Opération | `list` | `deque` | `set` / `dict` | `heapq` (sur une liste) |
|---|---|---|---|---|
| accès par indice | \(O(1)\) | \(O(n)\) | — | — |
| ajout / retrait **en fin** | \(O(1)\) amorti | \(O(1)\) | — | — |
| ajout / retrait **en début** | \(O(n)\) | \(O(1)\) | — | — |
| `x in …` | \(O(n)\) | \(O(n)\) | \(O(1)\) en moyenne | \(O(n)\) |
| insertion | \(O(n)\) | \(O(n)\) | \(O(1)\) en moyenne | \(O(\log n)\) (`heappush`) |
| retirer le minimum | \(O(n)\) | \(O(n)\) | — | \(O(\log n)\) (`heappop`) |

### Tableau dynamique (`list`)

Une liste Python est un **tableau contigu** de pointeurs. Quand il est plein, Python alloue un tableau plus grand (environ 1,125 fois plus, plus une constante) et recopie : une recopie coûte \(O(n)\) mais arrive rarement, d'où un `append` en \(O(1)\) **amorti**. Insérer au début décale tous les éléments : \(O(n)\).

### Pile et file

- **Pile** (LIFO, dernier entré premier sorti) : `list` avec `append` / `pop`. Usages : annuler, parcours en profondeur, vérifier des parenthèses, pile d'appels.
- **File** (FIFO) : `collections.deque` avec `append` / `popleft`. Usages : parcours en largeur, files d'attente de tâches. `list.pop(0)` est en \(O(n)\) : à éviter.

```python
from collections import deque
def parentheses_equilibrees(s: str) -> bool:
    paires, pile = {")": "(", "]": "[", "}": "{"}, []
    for c in s:
        if c in "([{":
            pile.append(c)
        elif c in paires:
            if not pile or pile.pop() != paires[c]:
                return False
    return not pile
```

### Table de hachage (`dict`, `set`)

Une fonction de hachage transforme la clé en indice d'un tableau ; les **collisions** sont gérées par la structure (sondage en Python). Tant que le tableau n'est pas trop rempli (il est agrandi au-delà d'environ deux tiers), recherche et insertion sont en \(O(1)\) **en moyenne**. Les clés doivent être **hachables** (immuables : `str`, `int`, `tuple`… pas `list`).

::: quiz Quiz 1.1 — Choisir une structure
Tu traites 1 million de transactions et dois vérifier, pour chacune, si son identifiant de carte figure dans une liste noire de 50 000 cartes. Quelle structure pour la liste noire ?
- [ ] Une `list`, triée une fois
- [x] Un `set`
- [ ] Une `deque`
> Avec un set, chaque test d'appartenance est en O(1) en moyenne : environ 1 million d'opérations. Avec une list non triée, 1 million × 50 000 comparaisons. Une liste triée + dichotomie (O(log n)) fonctionnerait aussi, mais le set est plus simple et plus rapide.
:::

## 3. Les tris

| Tri | Pire cas | Moyenne | Mémoire | Stable | Idée |
|---|---|---|---|---|---|
| Insertion | \(O(n^2)\) | \(O(n^2)\) | \(O(1)\) | oui | insérer chaque élément à sa place ; excellent si presque trié |
| **Fusion** | \(O(n \log n)\) | \(O(n \log n)\) | \(O(n)\) | oui | diviser en deux, trier, fusionner |
| **Rapide** (quicksort) | \(O(n^2)\) | \(O(n \log n)\) | \(O(\log n)\) | non | partitionner autour d'un pivot |
| Tas (heapsort) | \(O(n \log n)\) | \(O(n \log n)\) | \(O(1)\) | non | extraire le max d'un tas |
| **Timsort** (`sorted`) | \(O(n \log n)\) | \(O(n \log n)\) | \(O(n)\) | oui | fusion + insertion, exploite les séquences déjà triées |

::: theorem Borne inférieure
Tout tri **par comparaisons** effectue, dans le pire cas, au moins \(\log_2(n!) \approx n \log_2 n\) comparaisons : il faut distinguer les \(n!\) ordres possibles, et chaque comparaison ne donne qu'un bit d'information. Les tris en \(O(n \log n)\) sont donc optimaux. (Les tris par comptage ou par base, qui ne comparent pas, contournent cette borne pour des clés entières bornées.)
:::

```python
def tri_fusion(v):
    if len(v) <= 1:
        return v
    m = len(v) // 2
    g, d = tri_fusion(v[:m]), tri_fusion(v[m:])     # diviser (récursion)
    res, i, j = [], 0, 0
    while i < len(g) and j < len(d):                # fusionner deux listes triées : O(n)
        if g[i] <= d[j]:                            # <= : garde l'ordre des égaux (stable)
            res.append(g[i]); i += 1
        else:
            res.append(d[j]); j += 1
    return res + g[i:] + d[j:]
```

Récurrence : \(T(n) = 2T(n/2) + O(n)\) → \(\log_2 n\) niveaux de récursion, chacun coûtant \(O(n)\) : \(O(n \log n)\).

::: tip Stabilité
Un tri **stable** garde l'ordre d'origine des éléments égaux. Utile pour trier sur plusieurs critères : trier par prénom, **puis** (tri stable) par nom donne un ordre par nom puis prénom. `sorted` et `list.sort` de Python sont stables.
:::

## 4. La recherche dichotomique

Sur un tableau **trié**, on compare au milieu et on élimine la moitié à chaque étape : \(O(\log n)\). Un million d'éléments : au plus 20 comparaisons.

```python
def recherche(v, cible):
    """Indice de cible dans v trié, ou -1."""
    g, d = 0, len(v) - 1
    while g <= d:                     # intervalle fermé [g, d]
        m = (g + d) // 2
        if v[m] == cible:
            return m
        if v[m] < cible:
            g = m + 1                 # la cible est à droite de m
        else:
            d = m - 1                 # la cible est à gauche de m
    return -1
```

::: warn Les bugs classiques
Mauvais invariant (`g < d` au lieu de `g <= d` avec un intervalle fermé → rate le dernier élément), `g = m` au lieu de `m + 1` (**boucle infinie**). En Python, le module `bisect` (`bisect_left`, `bisect_right`) fournit une implémentation sûre, qui sert aussi à trouver un **point d'insertion**.
:::

La dichotomie s'applique à toute fonction **monotone** : trouver le plus petit seuil qui satisfait une condition (capacité minimale d'un serveur, débit, hyperparamètre), la racine d'une fonction croissante, une version fautive (`git bisect`, cours Git).

## 5. Techniques classiques

| Technique | Quand | Exemple |
|---|---|---|
| **Hachage** | compter, dédoublonner, retrouver vite | « deux nombres dont la somme vaut k » en \(O(n)\) |
| **Deux pointeurs** | tableau trié, paires, fusion | paire de somme k dans un tableau trié en \(O(n)\) |
| **Fenêtre glissante** | sous-tableau contigu optimal | somme maximale de k éléments consécutifs en \(O(n)\) |
| **Tri préalable** | regrouper, comparer des voisins | intervalles qui se chevauchent |
| **Préfixes cumulés** | sommes de nombreux intervalles | somme de `v[i:j]` en \(O(1)\) après \(O(n)\) |

```python
def deux_sommes(v, k):
    """Indices (i, j) avec v[i] + v[j] == k, en O(n) grâce à un dict."""
    vus = {}                           # valeur -> indice
    for j, x in enumerate(v):
        if k - x in vus:
            return vus[k - x], j
        vus[x] = j
    return None
```

## 6. Prouver qu'un algorithme est correct

Tester montre la présence de bugs, pas leur absence. Pour une boucle, on raisonne avec un **invariant** : une propriété vraie avant chaque tour. La preuve a trois temps, comme une récurrence :

1. **Initialisation** : l'invariant est vrai avant le premier tour.
2. **Conservation** : s'il est vrai avant un tour, il l'est encore après.
3. **Terminaison** : quand la boucle s'arrête, l'invariant (avec la condition d'arrêt) donne le résultat voulu.

Il faut aussi prouver que la boucle **s'arrête**, grâce à un **variant** : une quantité entière positive qui diminue strictement à chaque tour.

| Algorithme | Invariant | Variant |
| --- | --- | --- |
| tri par insertion | `v[:i]` est trié et contient les \(i\) premiers éléments d'origine | \(n - i\) |
| dichotomie (intervalle fermé) | si `cible` est dans `v`, elle est dans `v[g..d]` | \(d - g + 1\) (taille de l'intervalle) |
| `somme_max_fenetre` | `s` vaut la somme de la fenêtre courante, `best` le maximum des fenêtres déjà vues | \(n - i\) |

Dans la dichotomie, `g = m + 1` conserve l'invariant parce que `v[m] < cible` et que `v` est trié : la cible ne peut pas être dans `v[g..m]`. Avec `g = m`, le variant ne diminue plus quand \(d = g + 1\) : c'est exactement la boucle infinie signalée plus haut.

En pratique, on complète la preuve par un **test différentiel** : comparer l'algorithme à une version naïve, évidente, sur des milliers d'entrées aléatoires (y compris vides et avec doublons).

```python
import random

def tri_insertion(v):
    v = list(v)
    for i in range(1, len(v)):
        x, j = v[i], i - 1              # invariant : v[:i] est trié
        while j >= 0 and v[j] > x:      # on décale les plus grands vers la droite
            v[j + 1] = v[j]
            j -= 1
        v[j + 1] = x                    # v[:i+1] est trié : invariant conservé
    return v

rnd = random.Random(0)
for _ in range(1000):
    v = [rnd.randint(-5, 5) for _ in range(rnd.randint(0, 12))]
    assert tri_insertion(v) == sorted(v)
    s, c = sorted(v), rnd.randint(-6, 6)
    i = recherche(s, c)
    assert (i == -1 and c not in s) or s[i] == c
print("1000 tests aléatoires OK")   # 1000 tests aléatoires OK
```

::: quiz Quiz 1.2 — L'invariant de la dichotomie
Avec l'intervalle fermé `[g, d]` et l'invariant « si la cible est dans `v`, elle est dans `v[g..d]` », pourquoi la boucle s'écrit-elle `while g <= d` ?
- [ ] Par convention, cela ne change rien
- [x] Parce que l'intervalle `[g, d]` n'est vide que lorsque `g > d` : tant que `g <= d`, il reste au moins un candidat à examiner
- [ ] Pour éviter un dépassement d'entier
- [ ] Parce que `m` peut valoir `d + 1`
> L'invariant dit où chercher ; la condition de boucle doit donc tester que cet intervalle n'est pas vide. Avec `g < d`, on s'arrêterait quand il reste un seul élément (`g == d`) sans l'avoir comparé. À la sortie, l'intervalle est vide et l'invariant garantit que la cible n'est pas dans `v` : renvoyer -1 est correct.
:::

## 7. Trier sans comparer : comptage et base

La borne \(n \log n\) ne vaut que pour les tris **par comparaisons**. Si les clés sont des entiers dans un petit intervalle \([0, k)\), on peut **compter** :

```python
def tri_comptage(v, k):
    """Entiers de [0, k) : O(n + k), stable."""
    compte = [0] * (k + 1)
    for x in v:
        compte[x + 1] += 1
    for i in range(k):                  # préfixes cumulés : position de départ de chaque valeur
        compte[i + 1] += compte[i]
    sortie = [None] * len(v)
    for x in v:                         # parcours dans l'ordre d'origine : tri STABLE
        sortie[compte[x]] = x
        compte[x] += 1
    return sortie

def tri_base(v, base=10):
    """Tri par base (radix LSD) d'entiers positifs : O(d · (n + base)), d = nombre de chiffres."""
    exp = 1
    while v and max(v) // exp > 0:
        seaux = [[] for _ in range(base)]
        for x in v:
            seaux[(x // exp) % base].append(x)   # tri stable sur le chiffre courant
        v = [x for s in seaux for x in s]
        exp *= base
    return v

print(tri_comptage([3, 1, 4, 1, 5, 9, 2, 6], 10))   # [1, 1, 2, 3, 4, 5, 6, 9]
print(tri_base([170, 45, 75, 90, 802, 24, 2, 66]))  # [2, 24, 45, 66, 75, 90, 170, 802]
```

Le tri par base traite les chiffres du **moins** significatif au plus significatif. Il ne fonctionne que si chaque passe est **stable** : l'ordre obtenu sur les chiffres précédents doit survivre aux égalités du chiffre courant. Usages : trier des millions d'identifiants, d'adresses IP, de dates ; c'est aussi le principe des tris sur GPU.

::: quiz Quiz 1.3 — Choisir un tri
Tu dois trier 50 millions d'âges (entiers de 0 à 120). Quel tri a la meilleure complexité ?
- [ ] Tri fusion, en \(O(n \log n)\)
- [x] Tri par comptage, en \(O(n + k)\) avec \(k = 121\)
- [ ] Tri rapide, en \(O(n \log n)\) en moyenne
- [ ] Tri par insertion, car les âges sont souvent proches
> Avec seulement 121 valeurs possibles, compter les occurrences suffit : une passe pour compter, une pour reconstruire. Le tri par comptage contourne la borne \(n \log n\) parce qu'il ne compare jamais deux éléments. Il devient inutilisable si \(k\) est énorme (des entiers sur 64 bits) : on passe alors au tri par base.
:::

## 8. Le coût amorti, en bref

`list.append` est parfois en \(O(n)\) (quand il faut agrandir le tableau et tout recopier), mais en \(O(1)\) **amorti** : sur \(n\) ajouts, le coût **total** est \(O(n)\). Observons les agrandissements de CPython :

```python
import sys

v, agrandissements = [], []
for i in range(100):
    avant = sys.getsizeof(v)
    v.append(i)
    if sys.getsizeof(v) != avant:
        agrandissements.append(len(v))
print(agrandissements)   # sous CPython 3.13 : [1, 5, 9, 17, 25, 33, 41, 53, 65, 77, 93]
```

La capacité croît **géométriquement** (d'environ 12,5 % ici, d'un facteur 2 dans d'autres langages). Les recopies successives coûtent \(c + c\,q^{-1} + c\,q^{-2} + \dots \le c \cdot \frac{q}{q-1}\) : une série géométrique, donc \(O(n)\) au total pour \(n\) ajouts. Une croissance **additive** (+10 cases à chaque fois) donnerait au contraire \(O(n^2)\). L'analyse amortie (méthodes de l'agrégat et du potentiel) est détaillée dans le cours **Combinatoire & complexité, module 2**.

Pour t'entraîner, lis ce code avant de répondre au quiz :

```python
def f(n):
    total = 0
    for i in range(n):
        j = 1
        while j < n:
            total += 1
            j *= 2
    return total
```

::: quiz Quiz 1.4 — Lire une complexité
Quelle est la complexité de la fonction `f` ci-dessus ?
- [ ] \(O(n)\)
- [x] \(O(n \log n)\)
- [ ] \(O(n^2)\)
- [ ] \(O(\log n)\)
> La boucle interne double `j` à chaque tour : elle fait \(\lceil \log_2 n \rceil\) tours. Elle est exécutée \(n\) fois : \(O(n \log n)\). Par exemple `f(1024)` vaut \(1\,024 \times 10 = 10\,240\).
:::

::: exo Exercice 1 — Complexités
Donne la complexité en temps de chaque fonction et propose une version plus rapide pour la dernière.
```python
def f1(v): return sorted(v)[len(v) // 2]
def f2(v): return [x for x in v if x in v[:10]]
def f3(v, w): return [x for x in v if x in w]          # v et w de taille n
```
?? Voir la solution
`f1` : tri \(O(n \log n)\) (la médiane peut s'obtenir en \(O(n)\) en moyenne avec *quickselect*). `f2` : `v[:10]` est de taille constante 10 → \(O(n)\) (mais crée une copie de 10 éléments à chaque tour : sortir `set(v[:10])` de la boucle). `f3` : `x in w` est en \(O(n)\) dans une liste → \(O(n^2)\). Version \(O(n)\) : `sw = set(w)` puis `[x for x in v if x in sw]`.
:::

::: exo Exercice 2 — Fenêtre glissante
Écris une fonction qui renvoie la somme maximale de `k` éléments **consécutifs** d'une liste, en \(O(n)\). Exemple : `[2, 1, 5, 1, 3, 2]`, `k = 3` → 9.
?? Voir la solution
```python
def somme_max_fenetre(v, k):
    s = best = sum(v[:k])
    for i in range(k, len(v)):
        s += v[i] - v[i - k]          # on ajoute l'entrant, on retire le sortant
        best = max(best, s)
    return best
```
La version naïve recalcule chaque somme en \(O(k)\), soit \(O(nk)\). Fenêtres : 8, 7, **9**, 6 → 9.
:::

::: exo Exercice 3 — Dichotomie sur la réponse
Des colis de poids `[3, 2, 2, 4, 1, 4]` doivent être livrés **dans cet ordre** en `D = 3` jours, avec un camion qui part chaque jour et ne doit pas dépasser sa capacité. Quelle est la **capacité minimale** du camion ? Écris un algorithme en \(O(n \log S)\), où \(S\) est la somme des poids.
?? Voir la solution
La fonction « on peut livrer en \(D\) jours avec la capacité \(c\) » est **monotone** : si elle est vraie pour \(c\), elle l'est pour toute capacité plus grande. On cherche donc par dichotomie la plus petite capacité qui convient, entre `max(poids)` (sinon le plus lourd ne part jamais) et `sum(poids)` (tout en un jour). Chaque test est un remplissage glouton en \(O(n)\).
```python
def jours_necessaires(poids, c):
    jours, charge = 1, 0
    for p in poids:
        if charge + p > c:              # le camion est plein : on part le lendemain
            jours, charge = jours + 1, 0
        charge += p
    return jours

def capacite_min(poids, D):
    g, d = max(poids), sum(poids)
    while g < d:                        # invariant : la réponse est dans [g, d]
        m = (g + d) // 2
        if jours_necessaires(poids, m) <= D:
            d = m                       # m convient : la réponse est ≤ m
        else:
            g = m + 1                   # m ne convient pas : la réponse est > m
    return g

print(capacite_min([3, 2, 2, 4, 1, 4], 3))   # 6
```
Avec 6 : [3, 2] [2, 4] [1, 4]. Avec 5, il faudrait 4 jours. Ce schéma, « chercher la plus petite valeur qui satisfait un test monotone », se retrouve partout : dimensionner un serveur, choisir un seuil de décision, trouver le premier commit fautif avec `git bisect`.
:::

::: exo Exercice 4 — Compter les sous-tableaux de somme k
Combien de sous-tableaux **contigus** de `[1, 2, 3, -2, 2, 1]` ont pour somme 3 ? Donne un algorithme en \(O(n)\).
?? Voir la solution
La somme de `v[i:j]` vaut `P[j] - P[i]`, où `P` est le tableau des **préfixes cumulés**. On cherche donc, pour chaque `j`, combien de préfixes antérieurs valent `P[j] - k` : un dictionnaire de compteurs le donne en \(O(1)\).
```python
from collections import Counter

def nb_sous_tableaux(v, k):
    vus, prefixe, total = Counter({0: 1}), 0, 0   # le préfixe vide vaut 0
    for x in v:
        prefixe += x
        total += vus[prefixe - k]                 # sous-tableaux qui se terminent ici
        vus[prefixe] += 1
    return total

v = [1, 2, 3, -2, 2, 1]
brute = sum(sum(v[i:j]) == 3 for i in range(len(v)) for j in range(i + 1, len(v) + 1))
print(nb_sous_tableaux(v, 3), brute)   # 5 5
```
La fenêtre glissante ne marche pas ici, à cause des nombres **négatifs** : agrandir la fenêtre ne fait plus forcément croître la somme. Les préfixes + hachage fonctionnent dans tous les cas.
:::

::: culture Culture & histoire
- **1945** — John von Neumann décrit le **tri fusion** ; **1959–1961** — Tony Hoare invente le **tri rapide** (quicksort) à Moscou, pour trier des mots à traduire.
- **1946** — John Mauchly évoque la recherche dichotomique ; une étude de Jon Bentley montre que la plupart des programmeurs professionnels n'en écrivent pas une version correcte du premier coup — et un bug de **dépassement d'entier** dans `(g + d) / 2` est resté des années dans la bibliothèque standard de Java (2006). En Python, les entiers n'ont pas ce problème.
- **2002** — Tim Peters conçoit **Timsort** pour Python ; il est ensuite adopté par Java, Android et V8.
- **1968–** — Donald Knuth publie *The Art of Computer Programming*, et popularise l'analyse en notation O.
- [Visualgo : structures et algorithmes animés](https://visualgo.net/fr)
- [Complexité des opérations Python (wiki officiel)](https://wiki.python.org/moin/TimeComplexity)
:::

## Synthèse

::: note À retenir
- Notation O : terme dominant, pire cas ; \(O(\log n)\) ≪ \(O(n)\) ≪ \(O(n \log n)\) ≪ \(O(n^2)\).
- `x in set` en \(O(1)\) moyen, `x in list` en \(O(n)\) ; `deque` pour une file ; `list.pop(0)` est lent.
- Tri optimal par comparaisons : \(O(n \log n)\) ; fusion stable \(O(n)\) mémoire ; quicksort \(O(n^2)\) au pire ; `sorted` = Timsort stable.
- Dichotomie \(O(\log n)\) sur des données triées ou une fonction monotone ; `bisect` ; « dichotomie sur la réponse » pour trouver le plus petit paramètre qui convient.
- Correction : **invariant** (initialisation, conservation, terminaison) + **variant** pour l'arrêt, complétés par un test différentiel contre la force brute.
- Tris sans comparaison : comptage \(O(n + k)\), base \(O(d(n + b))\), qui exigent des passes **stables**.
- `append` en \(O(1)\) **amorti** grâce à une croissance géométrique de la capacité.
- Techniques : hachage, deux pointeurs, fenêtre glissante, préfixes cumulés ; échanger mémoire contre temps.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
