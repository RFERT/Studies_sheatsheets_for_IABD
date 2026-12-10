---
title: Module 10 — Compagnon : la programmation fonctionnelle en Python
subtitle: Tout ce que tu as appris en Rust, transposé en Python pour tes TP data : générateurs paresseux, itertools, functools, immutabilité, pattern matching, et les pièges propres à Python.
domains: DATA, BIG DATA, IA
tags: Python, programmation fonctionnelle, compréhension, générateur, yield, paresse, itertools, accumulate, pairwise, batched, groupby, functools, reduce, partial, lru_cache, cache, operator, itemgetter, dataclass frozen, NamedTuple, match, pattern matching, Union, assert_never, Pandas, pipe, assign, Polars, closure tardive
niveau: Intermédiaire
duree: 70 min
objectifs: Retrouver en Python les outils des modules précédents (**générateurs** = itérateurs paresseux, **itertools**, **functools**) ; écrire des pipelines de données **paresseux** qui tiennent en mémoire ; rendre ses données **immuables** (`frozen=True`, `NamedTuple`) ; modéliser un type somme avec **`match`** et le vérifier avec `assert_never` ; éviter les **pièges** propres à Python (closures tardives, générateurs épuisés, arguments par défaut mutables, somme de flottants).
---

## 1. Le dictionnaire Rust ↔ Python

| Notion | Rust | Python |
|---|---|---|
| fonction anonyme | `\|x\| x * 2` | `lambda x: x * 2` (une seule expression) |
| itérateur paresseux | `v.iter().map(f).filter(p)` | générateur `(f(x) for x in v if p(x))` |
| consommateur | `collect`, `sum`, `count` | `list(…)`, `sum(…)`, `len(list(…))` |
| `fold` | `fold(init, f)` | `functools.reduce(f, it, init)` |
| `scan` | `scan(…)` | `itertools.accumulate` |
| `windows(2)` / `chunks(n)` | slices | `itertools.pairwise` / `itertools.batched` (3.12) |
| `zip`, `enumerate`, `chain`, `take`, `take_while` | idem | `zip`, `enumerate`, `itertools.chain`, `itertools.islice`, `itertools.takewhile` |
| application partielle | closure | `functools.partial` |
| mémoïsation | `HashMap` capturé | `@functools.cache` / `@lru_cache` |
| `struct` immuable | par défaut | `@dataclass(frozen=True)`, `NamedTuple` |
| `enum` + `match` exhaustif | vérifié par le compilateur | `match` (3.10) + type checker + `assert_never` |
| `Option` / `Result` | types | `X \| None` ; exceptions (pas de `Result` standard) |

::: info Python est multi-paradigme… avec un penchant impératif
Guido van Rossum a souvent dit préférer les compréhensions aux `map` / `filter` / `lambda`, et a fait passer
`reduce` dans `functools` en Python 3. Le Python idiomatique est donc « fonctionnel par les compréhensions et les
générateurs ». Le gain principal n'est pas la vitesse (Python reste interprété) mais la **paresse** et la **clarté**.
:::

## 2. Compréhensions et générateurs : la paresse en Python

```python
notes = [12, 8, 15, 19, 9, 14]

carres_pairs = [n * n for n in notes if n % 2 == 0]       # liste : IMPATIENTE, tout est calculé
gen = (n * n for n in notes if n % 2 == 0)                  # générateur : PARESSEUX (parenthèses)
print(carres_pairs, sum(gen))                               # [144, 64, 196] 404
print(sum(gen))                                             # 0 : un générateur ne se parcourt qu'UNE fois !

mentions = {n: ("reçu" if n >= 10 else "ajourné") for n in notes}   # compréhension de dictionnaire
print(mentions[8], len({n % 5 for n in notes}))            # ajourné 4 : compréhension d'ensemble
```

Une fonction avec `yield` est un **générateur** : l'équivalent Python d'un `impl Iterator` écrit à la main
(module 2), avec la même paresse.

```python
from itertools import islice

def fibonacci():
    a, b = 0, 1
    while True:                 # infini : sans risque, car rien n'est calculé d'avance
        yield a
        a, b = b, a + b

def lire_mesures(lignes):
    """Un pipeline paresseux : chaque ligne traverse toute la chaîne, une à la fois."""
    for ligne in lignes:
        champs = ligne.strip().split(";")
        if len(champs) == 2 and champs[1].replace(".", "", 1).isdigit():
            yield champs[0], float(champs[1])

print(list(islice(fibonacci(), 10)))                        # [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
brut = ["T1;21.5", "T2;abc", "T1;22.5", "", "T3;19"]
print(list(lire_mesures(brut)))                             # [('T1', 21.5), ('T1', 22.5), ('T3', 19.0)]
```

::: tip Traiter un fichier plus gros que la mémoire
`for ligne in open("10Go.csv")` lit le fichier **ligne par ligne**. En enchaînant des générateurs
(`lire_mesures(open(...))`, puis un filtre, puis un `sum`), la mémoire utilisée reste constante quelle que soit la
taille du fichier. Une compréhension de **liste** à la place chargerait tout en mémoire.
:::

## 3. `itertools` : les adaptateurs

```python
from itertools import accumulate, batched, chain, groupby, islice, pairwise, product, takewhile

ventes = [120, 80, 200, 50, 150]
print(list(accumulate(ventes)))                          # [120, 200, 400, 450, 600]  (scan : cumul)
print(list(accumulate(ventes, max)))                     # [120, 120, 200, 200, 200]  (maximum courant)
print([b - a for a, b in pairwise(ventes)])              # [-40, 120, -150, 100]      (windows(2))
print(list(batched(range(7), 3)))                        # [(0, 1, 2), (3, 4, 5), (6,)]  (chunks)
print(list(chain([1, 2], (3, 4))))                       # [1, 2, 3, 4]
print(list(takewhile(lambda x: x < 100, [10, 50, 150, 20])))   # [10, 50]
print(len(list(product("AB", repeat=3))))                # 8 combinaisons AAA … BBB

# groupby regroupe les éléments CONSÉCUTIFS de même clé : il faut TRIER d'abord !
releves = [("Lyon", 21), ("Nice", 26), ("Lyon", 24), ("Nice", 25)]
mauvais = [(ville, len(list(g))) for ville, g in groupby(releves, key=lambda r: r[0])]
bon = [(ville, max(t for _, t in g))
       for ville, g in groupby(sorted(releves), key=lambda r: r[0])]
print(mauvais)                                           # [('Lyon', 1), ('Nice', 1), ('Lyon', 1), ('Nice', 1)]
print(bon)                                               # [('Lyon', 24), ('Nice', 26)]
```

::: warn Le piège de `groupby`
Contrairement au `GROUP BY` de SQL ou à `df.groupby` de Pandas, `itertools.groupby` ne regroupe que les éléments
**consécutifs**. Sans tri préalable, chaque changement de clé crée un nouveau groupe. Pour un vrai regroupement,
trier par la même clé, ou utiliser un `defaultdict(list)` / `collections.Counter`.
:::

## 4. `functools` et `operator`

```python
from functools import cache, partial, reduce
from operator import itemgetter, mul

# reduce = fold
print(reduce(mul, [1, 2, 3, 4], 1))                      # 24 (factorielle de 4)
print(reduce(lambda acc, mot: acc + len(mot), ["data", "ia"], 0))   # 6

# partial = application partielle (module 1)
def convertir(montant, taux, arrondi=2):
    return round(montant * taux, arrondi)
eur_vers_usd = partial(convertir, taux=1.08)
print(eur_vers_usd(100), eur_vers_usd(19.99))            # 108.0 21.59

# cache = mémoïsation (fonction PURE uniquement)
@cache
def chemins(n, m):
    """Nombre de chemins dans une grille n × m en n'allant que vers la droite ou le bas."""
    if n == 0 or m == 0:
        return 1
    return chemins(n - 1, m) + chemins(n, m - 1)
print(chemins(16, 16))                                   # 601080390 (instantané grâce au cache)

# itemgetter : une « closure toute faite » pour trier ou extraire
villes = [("Paris", 2.10), ("Lyon", 0.52), ("Marseille", 0.87)]
print(sorted(villes, key=itemgetter(1), reverse=True)[0])   # ('Paris', 2.1)
```

::: info Pourquoi `chemins(16, 16)` est instantané avec `@cache`
Sans cache, la récursion recalcule les mêmes sous-problèmes un nombre exponentiel de fois (plus d'un milliard
d'appels). Avec le cache, chaque couple `(n, m)` n'est calculé qu'une fois : 289 calculs. C'est la
**programmation dynamique** du cours d'algorithmique, obtenue gratuitement grâce à la pureté de la fonction.
:::

## 5. Immutabilité et types somme

```python
from dataclasses import dataclass, replace
from typing import NamedTuple, assert_never

@dataclass(frozen=True)
class Commande:
    client: str
    montant: float
    payee: bool = False

c1 = Commande("Ada", 49.90)
c2 = replace(c1, payee=True)          # « modifier » = créer une copie (comme la mise à jour de struct en Rust)
print(c1.payee, c2.payee)             # False True
try:
    c1.montant = 0                     # interdit : FrozenInstanceError
except Exception as e:
    print(type(e).__name__)            # FrozenInstanceError

class Point(NamedTuple):              # tuple immuable avec des noms de champs
    x: float
    y: float

# Un TYPE SOMME : une classe par variante, réunies dans une Union
@dataclass(frozen=True)
class Cercle:
    r: float

@dataclass(frozen=True)
class Rectangle:
    l: float
    h: float

Forme = Cercle | Rectangle

def aire(f: Forme) -> float:
    match f:                                         # pattern matching (Python 3.10+)
        case Cercle(r=r):
            return 3.14159 * r * r
        case Rectangle(l=l, h=h) if l == h:
            return l * l                             # garde, comme en Rust
        case Rectangle(l=l, h=h):
            return l * h
        case _:
            assert_never(f)                          # un type checker signale toute variante oubliée

print(Point(1, 2).x, aire(Cercle(1)), aire(Rectangle(3, 4)))   # 1 3.14159 12
```

::: warn Ce que Python ne garantit pas
L'exhaustivité du `match` et le respect des types ne sont vérifiés **qu'avec un outil d'analyse** (mypy, pyright,
l'extension Python de VS Code en mode strict), pas à l'exécution. `frozen=True` empêche de réaffecter les champs,
mais pas de modifier une liste contenue dans un champ : l'immutabilité est **superficielle**. Pour une immutabilité
profonde, utiliser des tuples et des `frozenset` dans les champs.
:::

## 6. Les pièges propres à Python

```python
# 1. Closures « tardives » : la variable est lue au moment de l'APPEL, pas de la création
multiplicateurs = [lambda x: x * i for i in range(3)]
print([f(10) for f in multiplicateurs])              # [20, 20, 20] et non [0, 10, 20] !
corrects = [lambda x, i=i: x * i for i in range(3)]  # on fige i comme argument par défaut
print([f(10) for f in corrects])                     # [0, 10, 20]

# 2. Argument par défaut mutable : créé UNE fois, partagé entre les appels
def ajouter(element, liste=[]):
    liste.append(element)
    return liste
print(ajouter(1), ajouter(2))                         # [1, 2] [1, 2] : la même liste !
def ajouter_ok(element, liste=None):
    return [*(liste or []), element]                  # version pure : nouvelle liste à chaque fois
print(ajouter_ok(1), ajouter_ok(2))                   # [1] [2]

# 3. map / filter / zip renvoient des itérateurs à usage unique
paires = map(lambda x: x * 2, [1, 2, 3])
print(list(paires), list(paires))                     # [2, 4, 6] []

# 4. Flottants : l'ordre des additions compte (module 8)
import math
print((0.1 + 0.2) + 0.3 == 0.1 + (0.2 + 0.3))          # False : l'addition n'est pas associative
valeurs = [0.1] * 10
print(sum(valeurs) == 1.0, math.fsum(valeurs) == 1.0)   # True True (depuis Python 3.12, sum compense les arrondis)
```

::: py Le parallèle avec Rust
Le piège n° 1 n'existe pas en Rust : une closure capture une **variable** précise (`i` de chaque tour de boucle est
une variable différente), et `move` la copie. Le n° 2 non plus : les valeurs par défaut n'existent pas, et une
modification se voit dans la signature (`&mut`). Le n° 3 correspond au `E0382` : en Rust, réutiliser un itérateur
consommé ne **compile** pas, en Python il est simplement vide.
:::

## 7. Le style fonctionnel en Pandas et Polars

```python
import pandas as pd

df = pd.DataFrame({
    "region": ["Nord", "Sud", "Nord", "Est", "Sud"],
    "quantite": [3, 10, 1, 2, 4],
    "prix": [49.9, 19.5, 229.0, 229.0, -1.0],
})

def sans_prix_negatifs(d: pd.DataFrame) -> pd.DataFrame:
    return d[d["prix"] >= 0]

resultat = (
    df.pipe(sans_prix_negatifs)                              # une fonction PURE DataFrame → DataFrame
      .assign(ca=lambda d: d["quantite"] * d["prix"])        # nouvelle colonne, df d'origine inchangé
      .groupby("region", as_index=False)["ca"].sum()
      .sort_values("ca", ascending=False)
)
print(resultat.to_string(index=False))
print(len(df.columns))                                       # 3 : df n'a pas été modifié
```

Sortie :

```text
region    ca
   Est 458.0
  Nord 378.7
   Sud 195.0
3
```

::: tip Le chaînage de méthodes
Chaque méthode renvoie un **nouveau** DataFrame : on lit le traitement de haut en bas, comme une chaîne
d'itérateurs, sans variables intermédiaires `df2`, `df3`… et sans `inplace=True` (déconseillé). `pipe` insère ses
propres fonctions pures dans la chaîne. Polars (module 6) pousse la logique plus loin avec son API paresseuse.
:::

::: quiz Quiz 10.1
Que vaut `sum(g) + sum(g)` si `g = (x for x in range(4))` ?
- [ ] 12
- [x] 6
- [ ] 0
- [ ] Une erreur
> Le premier `sum` consomme entièrement le générateur (0 + 1 + 2 + 3 = 6). Le second le trouve épuisé et renvoie 0 : total 6. Aucune erreur n'est levée, ce qui rend le piège sournois. Pour réutiliser les valeurs, en faire une liste.
:::

::: quiz Quiz 10.2
Que produit `[(k, len(list(g))) for k, g in groupby("aabbba")]` ?
- [ ] `[('a', 3), ('b', 3)]`
- [x] `[('a', 2), ('b', 3), ('a', 1)]`
- [ ] `[('a', 2), ('b', 3)]`
- [ ] `{'a': 3, 'b': 3}`
> `groupby` regroupe les éléments **consécutifs** identiques : `aa`, `bbb`, puis `a`. C'est exactement un encodage par plages (RLE, module 8). Pour compter toutes les occurrences : `Counter("aabbba")`.
:::

::: quiz Quiz 10.3
Pourquoi `fs = [lambda: i for i in range(3)]; [f() for f in fs]` donne-t-il `[2, 2, 2]` ?
- [ ] Parce que les lambdas ne capturent rien
- [x] Parce que les lambdas lisent `i` au moment de l'appel, et à ce moment la boucle est finie avec `i = 2`
- [ ] Parce que `range(3)` s'arrête à 2
- [ ] C'est un bug de Python
> Python capture la **variable** `i` de la compréhension, pas sa valeur au moment de la création. Les trois lambdas partagent cette variable, qui vaut 2 en fin de boucle. Correction : `lambda i=i: i` ou `functools.partial`. Le comportement est documenté (*late binding*), pas un bug.
:::

::: quiz Quiz 10.4
Quel outil Python correspond au `scan` de Rust (émettre l'accumulateur après chaque élément) ?
- [ ] `functools.reduce`
- [x] `itertools.accumulate`
- [ ] `itertools.chain`
- [ ] `map`
> `accumulate([1, 2, 3])` donne `1, 3, 6` : toutes les valeurs intermédiaires. `reduce` correspond à `fold` et ne renvoie que la dernière.
:::

## 8. Exercices

::: exo Exercice 10.1 — Un pipeline paresseux de logs
Écris un générateur `lire_requetes(lignes)` qui produit des `Requete(ip, methode, chemin, statut, octets)`
(`NamedTuple`) en ignorant les lignes mal formées, puis calcule **sans liste intermédiaire** le taux d'erreur
(statut ≥ 400) et le top 2 des chemins, sur le journal du module 6.
?? Voir la solution
```python
from collections import Counter
from typing import NamedTuple

class Requete(NamedTuple):
    ip: str
    methode: str
    chemin: str
    statut: int
    octets: int

def lire_requetes(lignes):
    for ligne in lignes:
        champs = ligne.split()
        if len(champs) == 5 and champs[3].isdigit() and champs[4].isdigit():
            yield Requete(champs[0], champs[1], champs[2], int(champs[3]), int(champs[4]))

journal = """10.0.0.1 GET /index.html 200 5120
10.0.0.2 GET /produits 200 20480
10.0.0.1 GET /panier 302 512
10.0.0.3 POST /panier 500 128
10.0.0.4 GET /index.html 200 5120
ligne corrompue
10.0.0.2 GET /produits 404 256
10.0.0.5 GET /index.html 200 5120
10.0.0.6 GET /produits 200 abc""".splitlines()

total, erreurs, chemins = 0, 0, Counter()
for r in lire_requetes(journal):            # une seule passe, une requête en mémoire à la fois
    total += 1
    erreurs += r.statut >= 400               # True vaut 1, False vaut 0
    chemins[r.chemin] += 1
print(f"{total} requêtes, taux d'erreur {100 * erreurs / total:.1f} %")   # 7 requêtes, taux d'erreur 28.6 %
print(chemins.most_common(2))                                        # [('/index.html', 3), ('/produits', 2)]
```

Mêmes résultats qu'en Rust au module 6 (à l'ordre des ex æquo près : `most_common` garde l'ordre de première
apparition, d'où `/produits` avant `/panier`). Le générateur lit une ligne à la fois : le même code fonctionne sur
`open("access.log")` de plusieurs Go.
:::

::: exo Exercice 10.2 — Composer des fonctions
Écris `composer(*fonctions)` qui renvoie la fonction appliquant toutes les fonctions données **de gauche à droite**
(l'exercice C de l'examen, en Python), avec `functools.reduce`. Que renvoie `composer()` sans argument ?
?? Voir la solution
```python
from functools import reduce

def composer(*fonctions):
    return lambda x: reduce(lambda acc, f: f(acc), fonctions, x)

nettoyer = composer(str.strip, str.lower, lambda s: s.replace(" ", "_"))
print(nettoyer("  Nom Complet  "))      # nom_complet
print(composer()(42))                    # 42 : sans fonction, c'est l'identité
```

Comme en Rust, la composition d'une liste vide est l'**identité**, l'élément neutre du monoïde des fonctions. On
reconnaît le motif du `Pipeline` de scikit-learn : une liste d'étapes appliquées dans l'ordre.
:::

::: culture Culture & histoire — la PF dans Python
- **1994** : Python 1.0 reçoit `lambda`, `map`, `filter` et `reduce`, contribués par un programmeur venu de Lisp.
- **2000-2001** : les compréhensions de liste (Python 2.0, inspirées de Haskell) puis les générateurs (PEP 255).
- **2005** : Guido van Rossum publie *The fate of reduce() in Python 3000* ; `reduce` quitte les fonctions intégrées
  pour `functools` en Python 3 (2008).
- **2021** : Python 3.10 ajoute le **pattern matching structurel** (PEP 634), largement inspiré des langages ML.
- **2023** : Python 3.12 ajoute `itertools.batched`.

- [Documentation : Functional Programming HOWTO](https://docs.python.org/3/howto/functional.html)
- [Documentation d'itertools](https://docs.python.org/3/library/itertools.html)
- [PEP 636 : tutoriel du pattern matching](https://peps.python.org/pep-0636/)
:::

## 9. Synthèse

::: goal À retenir absolument
- **Générateurs** (`(… for …)`, `yield`) = itérateurs paresseux ; **à usage unique** ; parfaits pour les gros fichiers.
- `itertools` : `accumulate` (scan), `pairwise`, `batched`, `islice`, `takewhile`, `chain` ; `groupby` exige un **tri** préalable.
- `functools` : `reduce` (fold), `partial` (application partielle), `cache` (mémoïsation d'une fonction pure).
- Immutabilité : `@dataclass(frozen=True)` + `replace`, `NamedTuple`, tuples ; superficielle seulement.
- Type somme : classes + `Union` + `match` ; exhaustivité vérifiée par un **type checker** (`assert_never`).
- Pièges : closures tardives (`i=i`), arguments par défaut mutables, itérateurs épuisés, flottants non associatifs
  (`sum` compense les arrondis depuis Python 3.12, `math.fsum` est exacte).
- Pandas : chaînage de méthodes, `pipe` et `assign`, jamais `inplace`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/9-async-fonctionnel|Module 9 — L'asynchrone vu sous l'angle fonctionnel]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/11-defis|Module 11 — Défis : katas et problèmes façon Advent of Code]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Python et data** : [[Cours/python/md/module-0-python-avance|Module 0 — Python avancé & idiomatique]] · [[Cours/python/md/module-2-pandas|Module 2 — Pandas : les données tabulaires]] · [[Cours/tests/md/0-pytest|Tester avec pytest]]
