---
title: Complexité, structures de données, tris et recherche
subtitle: Choisir la bonne structure et le bon algorithme en raisonnant en notation O — la base de tout entretien technique.
domains: DATA, BIG DATA
tags: complexité, notation O, tableau dynamique, liste chaînée, pile, file, deque, table de hachage, tri fusion, tri rapide, recherche dichotomique, deux pointeurs
niveau: Intermédiaire
duree: 75 min
objectifs: Estimer la complexité en temps et en mémoire d'un code ; connaître le coût des opérations des structures Python ; choisir entre liste, deque, set, dict et heap ; implémenter et analyser tri fusion, tri rapide et recherche dichotomique ; reconnaître les techniques classiques (hachage, deux pointeurs, fenêtre glissante).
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
- Dichotomie \(O(\log n)\) sur des données triées ou une fonction monotone ; `bisect`.
- Techniques : hachage, deux pointeurs, fenêtre glissante, préfixes cumulés ; échanger mémoire contre temps.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
