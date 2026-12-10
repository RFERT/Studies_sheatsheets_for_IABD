---
title: Analyse d'algorithmes — asymptotique, récurrences, amorti et bornes inférieures
subtitle: Prouver le coût d'un algorithme au lieu de le deviner, puis le confronter à la mesure.
domains: IA, DATA, BIG DATA
tags: complexité, notation O, Theta, Omega, théorème maître, diviser pour régner, analyse amortie, quicksort, borne inférieure, tri
niveau: Intermédiaire à avancé (3e année)
duree: 90 min
objectifs: Manier les notations O, Ω, Θ avec rigueur ; calculer le coût de boucles imbriquées par des sommes ; résoudre une récurrence diviser-pour-régner (arbre de récursion, théorème maître) ; mener une analyse amortie (agrégat, potentiel) ; analyser le cas moyen de quicksort ; démontrer une borne inférieure ; vérifier une analyse par comptage d'opérations.
---

::: goal Prérequis
- **Algorithmique — Module 1** : notation O intuitive, coût des structures Python, tri fusion et quicksort.
- **Module précédent** (dénombrement) : récurrences linéaires, Stirling.
- **Mathématiques — Module 7** : premières notions de Big-O. Ici, on passe de l'intuition à la **preuve**.
:::

## 1. Le modèle : que compte-t-on exactement ?

On compte des **opérations élémentaires** (comparaison, affectation, accès à une case, opération arithmétique sur des entiers de taille raisonnable), chacune de coût constant : c'est le **modèle RAM**. On exprime ce nombre en fonction de la **taille de l'entrée** \(n\) (nombre d'éléments, de bits, de sommets + arêtes…).

| Cas | Définition | Exemple : recherche linéaire |
| --- | --- | --- |
| **Pire** | maximum sur toutes les entrées de taille \(n\) | élément absent : \(n\) comparaisons |
| **Meilleur** | minimum (rarement informatif) | élément en tête : 1 comparaison |
| **Moyen** | espérance sous une **distribution** d'entrées précisée | position uniforme : \((n+1)/2\) |
| **Amorti** | coût moyen **par opération** sur une suite d'opérations, dans le pire cas | `append` sur une liste Python : O(1) |

::: warn Moyen ≠ amorti
Le cas **moyen** suppose une hypothèse probabiliste sur les entrées (« les données arrivent dans un ordre aléatoire ») ; si elle est fausse, la garantie tombe. Le coût **amorti** ne fait **aucune** hypothèse : c'est une garantie de pire cas sur une suite entière d'opérations. Confondre les deux est une erreur classique d'entretien technique.
:::

## 2. Les notations asymptotiques, rigoureusement

::: def O, Ω, Θ
Pour des fonctions positives \(f, g\) :

- \(f = O(g)\) s'il existe \(c > 0\) et \(n_0\) tels que \(f(n) \le c\,g(n)\) pour tout \(n \ge n_0\) — **majoration** à constante près ;
- \(f = \Omega(g)\) si \(g = O(f)\) — **minoration** ;
- \(f = \Theta(g)\) si les deux — **même ordre de grandeur** ;
- \(f = o(g)\) si \(f(n)/g(n) \to 0\) — **strictement négligeable**.

Critère pratique : si \(\lim f/g = L\) avec \(0 < L < \infty\), alors \(f = \Theta(g)\).
:::

**Exemple de preuve.** \(f(n) = 3n^2 + 10n + 7 = \Theta(n^2)\) : pour \(n \ge 1\), \(3n^2 \le f(n) \le 3n^2 + 10n^2 + 7n^2 = 20n^2\). Les constantes \(c = 3\) (minoration) et \(c = 20\) (majoration) avec \(n_0 = 1\) conviennent.

Hiérarchie à connaître (chaque fonction est \(o\) de la suivante) :

\[ 1 \;\ll\; \log n \;\ll\; \sqrt n \;\ll\; n \;\ll\; n\log n \;\ll\; n^2 \;\ll\; n^3 \;\ll\; 2^n \;\ll\; n! \;\ll\; n^n \]

::: warn Trois abus fréquents
1. **« O = exact »** : dire qu'un algorithme est « en O(n²) » n'interdit pas qu'il soit en O(n). Pour un ordre exact, on dit Θ.
2. **Ignorer les constantes en pratique** : un algorithme en \(100\,n\) est plus lent qu'un \(n\log_2 n\) tant que \(\log_2 n < 100\), soit pour \(n < 2^{100}\)… c'est-à-dire toujours. La notation O compare des **croissances**, pas des temps.
3. **La base du logarithme** n'a pas d'importance dans O (\(\log_a n = \log_b n / \log_b a\)), mais elle en a **dans un exposant** : \(2^{\log_2 n} = n\) alors que \(2^{\log_{4} n} = \sqrt n\).
:::

## 3. Des boucles aux sommes

Le coût de boucles imbriquées est une **somme** ; savoir la calculer suffit dans la majorité des cas.

| Somme | Valeur | Origine typique |
| --- | --- | --- |
| \(\sum_{i=1}^{n} 1\) | \(n\) | boucle simple |
| \(\sum_{i=1}^{n} i\) | \(\frac{n(n+1)}{2} = \Theta(n^2)\) | `for i … for j in range(i)` |
| \(\sum_{i=1}^{n} i^2\) | \(\frac{n(n+1)(2n+1)}{6} = \Theta(n^3)\) | trois boucles dépendantes |
| \(\sum_{i=0}^{k} 2^i\) | \(2^{k+1} - 1\) | doublements successifs |
| \(H_n = \sum_{i=1}^{n} \frac1i\) | \(\ln n + 0{,}577\ldots + o(1)\) | quicksort moyen, coupon collector |
| \(\sum_{i=1}^{n}\log i\) | \(\log n! = \Theta(n\log n)\) | insertions dans un arbre équilibré |

```python
def compte_triple(n):
    c = 0
    for i in range(n):
        for j in range(i):
            for k in range(j):
                c += 1               # exécuté C(n, 3) fois : choisir k < j < i
    return c

for n in (50, 100, 200):
    print(n, compte_triple(n))       # 19600, 161700, 1313400
print(round(compte_triple(200) / compte_triple(100), 2))   # 8.12 ≈ 2^3 : croissance cubique
```

Le nombre exact est \(\binom{n}{3} = \frac{n(n-1)(n-2)}{6}\) : choisir trois indices \(k < j < i\) — un argument de **dénombrement** plutôt qu'un calcul de somme. L'**expérience du doublement** (doubler \(n\) et regarder le rapport) révèle l'exposant : rapport ≈ \(2^d\) pour un coût en \(n^d\). Compter des opérations est plus fiable que chronométrer, qui dépend de la machine, du cache et du ramasse-miettes.

::: quiz Quiz 2.1 — Boucle à pas multiplicatif
Quel est le coût de ce code ?

```python
def f(n):
    total = 0
    i = 1
    while i < n:
        for j in range(i):
            total += 1
        i *= 2
    return total
```

- [ ] \(\Theta(n \log n)\)
- [x] \(\Theta(n)\)
- [ ] \(\Theta(\log n)\)
- [ ] \(\Theta(n^2)\)
  > La boucle intérieure fait \(1 + 2 + 4 + \dots + 2^k\) tours avec \(2^k < n\) : une somme géométrique, inférieure à \(2n\). Le réflexe « boucle externe en log n × boucle interne en n = n log n » est faux, car la boucle interne n'atteint \(n\) qu'à la dernière itération.
:::

## 4. Diviser pour régner : récurrences et théorème maître

Un algorithme qui découpe un problème de taille \(n\) en \(a\) sous-problèmes de taille \(n/b\), avec un coût \(f(n)\) pour découper et recombiner, vérifie

\[ T(n) = a\,T(n/b) + f(n) . \]

### 4.1 L'arbre de récursion

Au niveau \(i\) de l'arbre : \(a^i\) sous-problèmes de taille \(n/b^i\), soit un travail \(a^i f(n/b^i)\). La profondeur vaut \(\log_b n\) et il y a \(a^{\log_b n} = n^{\log_b a}\) feuilles. Tout se joue dans la **comparaison entre \(f(n)\) et \(n^{\log_b a}\)** :

- le travail **croît** en descendant (les feuilles dominent) ;
- il est **constant** à chaque niveau (on multiplie par le nombre de niveaux) ;
- il **décroît** (la racine domine).

::: theorem Théorème maître (version usuelle)
Soit \(T(n) = aT(n/b) + f(n)\) avec \(a \ge 1\), \(b > 1\), et \(c^\star = \log_b a\).

1. Si \(f(n) = O(n^{c})\) avec \(c < c^\star\) : \(T(n) = \Theta(n^{c^\star})\).
2. Si \(f(n) = \Theta(n^{c^\star}\log^k n)\) avec \(k \ge 0\) : \(T(n) = \Theta(n^{c^\star}\log^{k+1} n)\).
3. Si \(f(n) = \Omega(n^{c})\) avec \(c > c^\star\), et \(a\,f(n/b) \le \kappa f(n)\) pour un \(\kappa < 1\) (condition de régularité) : \(T(n) = \Theta(f(n))\).
:::

| Algorithme | Récurrence | \(\log_b a\) | Cas | Coût |
| --- | --- | --- | --- | --- |
| Recherche dichotomique | \(T(n/2) + 1\) | 0 | 2 (\(k = 0\)) | \(\Theta(\log n)\) |
| Tri fusion | \(2T(n/2) + n\) | 1 | 2 | \(\Theta(n\log n)\) |
| Parcours d'arbre équilibré | \(2T(n/2) + 1\) | 1 | 1 | \(\Theta(n)\) |
| Multiplication de Karatsuba | \(3T(n/2) + n\) | \(\log_2 3 \approx 1{,}585\) | 1 | \(\Theta(n^{1{,}585})\) |
| Produit matriciel de Strassen | \(7T(n/2) + n^2\) | \(\log_2 7 \approx 2{,}807\) | 1 | \(\Theta(n^{2{,}807})\) |
| Découpe coûteuse | \(2T(n/2) + n^2\) | 1 | 3 | \(\Theta(n^2)\) |

::: info Karatsuba : quand diminuer \(a\) change tout
Multiplier deux nombres de \(n\) chiffres « à l'école » coûte \(\Theta(n^2)\). Découpe \(x = x_1 B + x_0\), \(y = y_1 B + y_0\) : il semble falloir 4 produits (\(x_1y_1, x_1y_0, x_0y_1, x_0y_0\)), donc \(4T(n/2) + n = \Theta(n^2)\), aucun gain. Karatsuba (1960) remarque que \(x_1y_0 + x_0y_1 = (x_1+x_0)(y_1+y_0) - x_1y_1 - x_0y_0\) : **3** produits suffisent. Passer de \(a = 4\) à \(a = 3\) fait tomber l'exposant de 2 à 1,585. Python utilise d'ailleurs Karatsuba pour multiplier ses grands entiers.
:::

::: warn Quand le théorème ne s'applique pas
- \(T(n) = 2T(n/2) + n/\log n\) : \(f\) est plus petit que \(n\) mais pas d'un facteur **polynomial** → aucun des trois cas (le résultat est \(\Theta(n\log\log n)\), via l'arbre de récursion).
- \(T(n) = T(n-1) + n\) : ce n'est pas une division de la taille. On somme : \(\Theta(n^2)\) (c'est le pire cas de quicksort).
- Découpes **inégales** \(T(n) = T(n/3) + T(2n/3) + n\) : arbre de récursion (\(\Theta(n\log n)\)) ou théorème d'Akra-Bazzi.
:::

### 4.2 La méthode par substitution (prouver une intuition)

**Montrons** que \(T(n) = 2T(\lfloor n/2\rfloor) + n\) vérifie \(T(n) \le c\,n\log_2 n\) pour \(n \ge 2\). Hypothèse de récurrence sur \(n/2\) :

\[ T(n) \le 2c\frac n2\log_2\frac n2 + n = c\,n\log_2 n - c\,n + n \le c\,n\log_2 n \quad \text{dès que } c \ge 1 . \]

Il reste à vérifier les cas de base (\(n = 2, 3\)) en prenant \(c\) assez grand. Cette méthode est la seule qui **prouve** formellement ; l'arbre de récursion sert à **deviner** la bonne forme.

## 5. Analyse amortie

### 5.1 Méthode de l'agrégat : le tableau dynamique

Une liste Python ou un `Vec` Rust **double** sa capacité quand elle est pleine (en réalité un facteur ~1,125 pour CPython, 2 pour Rust ; l'analyse marche pour tout facteur constant > 1). Une insertion qui déclenche un agrandissement copie tout : \(\Theta(n)\). Mais sur \(n\) insertions, les copies totales valent \(1 + 2 + 4 + \dots + 2^k < 2n\) :

```python
def copies_totales(n):
    cap, taille, copies = 1, 0, 0
    for _ in range(n):
        if taille == cap:          # plein : on alloue le double et on recopie tout
            copies += taille
            cap *= 2
        taille += 1
    return copies

for n in (1000, 2**20, 2**20 + 1):
    print(n, copies_totales(n), round(copies_totales(n) / n, 3))
# 1000 1023 1.023
# 1048576 1048575 1.0
# 1048577 2097151 2.0
```

Le pire rapport (2) est atteint juste **après** un doublement ; il ne dépasse jamais 2. Donc \(n\) `append` coûtent \(O(n)\) au total : **O(1) amorti** par opération, même si une opération isolée peut coûter \(\Theta(n)\).

### 5.2 Méthode du potentiel

On définit une **énergie** \(\Phi \ge 0\) de la structure. Le coût amorti d'une opération est \(\hat c = c + \Delta\Phi\) : les opérations bon marché « épargnent », les coûteuses « dépensent ». Comme \(\Phi\) part de 0 et reste positive, \(\sum c \le \sum \hat c\).

Pour le tableau dynamique, \(\Phi = 2\cdot\text{taille} - \text{capacité}\) :

- `append` sans agrandissement : \(c = 1\), \(\Delta\Phi = 2\) → \(\hat c = 3\) ;
- `append` avec agrandissement de \(m\) à \(2m\) (taille \(m\)) : \(c = m + 1\), \(\Phi\) passe de \(2m - m = m\) à \(2(m+1) - 2m = 2\) → \(\hat c = m + 1 + 2 - m = 3\).

Coût amorti **exactement 3**, quelle que soit l'opération.

::: warn Piège : rétrécir trop tôt
Si l'on divise la capacité par 2 dès que le tableau est **à moitié** vide, une alternance `append`/`pop` autour du seuil provoque un redimensionnement à **chaque** opération : \(\Theta(n)\) chacune. La solution standard : rétrécir seulement quand le remplissage tombe à **un quart**. L'écart entre les seuils d'agrandissement et de rétrécissement crée l'« hystérésis » qui rend l'analyse amortie valable.
:::

::: quiz Quiz 2.2 — Compteur binaire
On incrémente un compteur binaire de 64 bits \(n\) fois en partant de 0. Une incrémentation retourne tous les 1 de poids faible puis un 0. Quel est le nombre total de bits retournés ?

- [ ] \(\Theta(n \log n)\), car une incrémentation peut retourner \(\log n\) bits
- [x] Moins de \(2n\) : le bit \(i\) change une fois toutes les \(2^i\) incrémentations
- [ ] \(64\,n\) exactement
- [ ] \(\Theta(n^2)\)
  > Le bit 0 change à chaque fois, le bit 1 une fois sur deux, le bit 2 une fois sur quatre… total \(\sum_i n/2^i < 2n\). En simulation : 199 994 retournements pour \(n = 100\,000\), soit 2 par incrémentation en amorti. La borne naïve « pire cas × n » est correcte mais pas serrée.
:::

## 6. Cas moyen : pourquoi quicksort est rapide

Quicksort avec un pivot **aléatoire** : deux éléments de rangs \(i < j\) (dans l'ordre trié) sont comparés si et seulement si l'un des deux est le **premier pivot choisi** parmi les \(j - i + 1\) éléments de rangs \(i..j\) (sinon un pivot intermédiaire les sépare avant). Probabilité : \(\frac{2}{j-i+1}\). Par **linéarité de l'espérance** :

\[ \mathbb{E}[\text{comparaisons}] = \sum_{i<j}\frac{2}{j-i+1} = 2(n+1)H_n - 4n \approx 2n\ln n \approx 1{,}39\,n\log_2 n . \]

```python
import random

def quicksort_comparaisons(t, rng):
    t, comps, pile = list(t), 0, [(0, len(t) - 1)]
    while pile:                                   # version itérative : pas de limite de récursion
        lo, hi = pile.pop()
        if lo >= hi:
            continue
        k = rng.randint(lo, hi)                   # pivot aléatoire, placé en fin
        t[k], t[hi] = t[hi], t[k]
        p, i = t[hi], lo
        for j in range(lo, hi):                   # partition de Lomuto : hi - lo comparaisons
            comps += 1
            if t[j] < p:
                t[i], t[j] = t[j], t[i]
                i += 1
        t[i], t[hi] = t[hi], t[i]
        pile += [(lo, i - 1), (i + 1, hi)]
    return comps

def theorique(n):
    return 2 * (n + 1) * sum(1 / k for k in range(1, n + 1)) - 4 * n

rng = random.Random(0)
for n in (1000, 10000):
    essais = [quicksort_comparaisons([rng.random() for _ in range(n)], rng) for _ in range(10)]
    print(n, round(sum(essais) / len(essais)), round(theorique(n)))
# 1000 10675 10986
# 10000 155145 155772
```

La moyenne sur 10 essais tombe à moins de 3 % de la formule. Avec un pivot **fixe** (le dernier élément) sur une entrée **déjà triée**, chaque partition ne retire qu'un élément : \(\sum_{k=1}^{n-1} k = \frac{n(n-1)}{2}\) comparaisons — 1 999 000 pour \(n = 2\,000\), contre environ 25 000 avec un pivot aléatoire.

::: why Pourquoi randomiser ?
Le pivot aléatoire déplace le hasard **des données vers l'algorithme** : l'espérance \(1{,}39\,n\log_2 n\) vaut alors pour **toute** entrée, y compris celles construites par un adversaire. C'est la différence entre « en moyenne sur les entrées » (fragile) et « en espérance sur les choix de l'algorithme » (robuste). La même idée protège les tables de hachage contre les attaques par collisions (graine aléatoire de SipHash en Python et en Rust).
:::

## 7. Bornes inférieures : prouver qu'on ne peut pas faire mieux

Une analyse donne une **borne supérieure** pour **un** algorithme. Une borne inférieure porte sur **tous** les algorithmes d'une classe : c'est un résultat beaucoup plus fort.

::: theorem Tri par comparaisons
Tout algorithme de tri qui n'accède aux données que par des comparaisons effectue, dans le pire cas, au moins \(\lceil\log_2 n!\rceil = \Omega(n\log n)\) comparaisons.
:::

*Preuve (arbre de décision).* Représentons l'algorithme par un arbre binaire : chaque nœud interne est une comparaison, chaque feuille un ordre de sortie. Pour trier correctement, il faut au moins une feuille par permutation possible : \(\ge n!\) feuilles. Un arbre binaire de hauteur \(h\) a au plus \(2^h\) feuilles, donc \(h \ge \log_2 n!\), et \(\log_2 n! \ge \frac n2\log_2\frac n2\) (la moitié des facteurs de \(n!\) valent au moins \(n/2\)). ∎

Pour 10 éléments : au moins \(\lceil\log_2 3\,628\,800\rceil = 22\) comparaisons. Le tri par **dénombrement** (counting sort) en \(O(n + k)\) ne contredit pas ce théorème : il n'utilise pas de comparaisons mais la **valeur** des clés comme indice (valable pour des entiers dans un petit intervalle).

D'autres techniques de borne inférieure : l'**argument d'adversaire** (trouver le maximum exige \(n - 1\) comparaisons : chaque élément sauf le gagnant doit avoir perdu au moins une fois), et les **réductions** (si un problème permettait de trier, il hérite de la borne \(\Omega(n\log n)\) ; ex. : l'enveloppe convexe).

## 8. Complexité en espace et pièges spécifiques à Python

| Opération Python | Coût | Piège |
| --- | --- | --- |
| `x in liste` | \(O(n)\) | dans une boucle → \(O(n^2)\) ; utiliser un `set` |
| `liste.insert(0, x)`, `liste.pop(0)` | \(O(n)\) | utiliser `collections.deque` |
| `liste[a:b]` | \(O(b - a)\) | une **copie** : couteux dans une récursion |
| `s += mot` dans une boucle | \(O(n^2)\) dans le pire cas | `"".join(morceaux)` |
| `sorted`, `list.sort` | \(O(n\log n)\), Timsort | \(O(n)\) sur des données presque triées |
| récursion de profondeur \(n\) | \(O(n)\) en pile | limite par défaut ≈ 1 000 appels (`RecursionError`) |

::: exo Exercice 1 — Appliquer le théorème maître
Donne l'ordre de grandeur de : (a) \(T(n) = 4T(n/2) + n\) ; (b) \(T(n) = 4T(n/2) + n^2\) ; (c) \(T(n) = 4T(n/2) + n^3\) ; (d) \(T(n) = T(n/2) + n\) ; (e) \(T(n) = 2T(n/4) + \sqrt n\).
?? Voir la solution
- (a) \(\log_2 4 = 2 > 1\) : cas 1, \(\Theta(n^2)\).
- (b) \(f = n^2 = n^{\log_b a}\) : cas 2 (\(k = 0\)), \(\Theta(n^2\log n)\).
- (c) \(3 > 2\), et \(4(n/2)^3 = n^3/2 \le \frac12 n^3\) : cas 3, \(\Theta(n^3)\).
- (d) \(\log_2 1 = 0 < 1\), régularité \(n/2 \le \frac12 n\) : cas 3, \(\Theta(n)\) (c'est le coût moyen de **quickselect** : on ne descend que d'un côté).
- (e) \(\log_4 2 = \frac12\) et \(f = \sqrt n = n^{1/2}\) : cas 2, \(\Theta(\sqrt n\log n)\).
:::

::: exo Exercice 2 — Analyse amortie d'une file à deux piles
On implémente une file FIFO avec deux piles : `entree` (où l'on empile) et `sortie` (d'où l'on dépile). Pour défiler, si `sortie` est vide, on transvase **tous** les éléments de `entree` dans `sortie`. Montre que chaque opération coûte O(1) amorti, puis vérifie par comptage.
?? Voir la solution
**Agrégat** : chaque élément est empilé une fois dans `entree`, transvasé **au plus une fois** (dépilé de `entree`, empilé dans `sortie`), puis dépilé une fois de `sortie` : au plus 4 opérations élémentaires par élément sur toute sa vie. Pour \(m\) opérations, le coût total est \(O(m)\). **Potentiel** : \(\Phi = 2\,|\text{entree}|\) ; un enfilage coûte 1 + 2 = 3 ; un transvasement de \(k\) éléments coûte \(2k\) et libère \(2k\) de potentiel.

```python
import random

class File:
    def __init__(self):
        self.entree, self.sortie, self.ops = [], [], 0
    def enfiler(self, x):
        self.entree.append(x)
        self.ops += 1
    def defiler(self):
        if not self.sortie:
            while self.entree:                       # transvasement : coûteux mais rare
                self.sortie.append(self.entree.pop())
                self.ops += 2
        self.ops += 1
        return self.sortie.pop()

f, rng, attendu = File(), random.Random(3), []
m = 100_000
for i in range(m):
    if attendu and rng.random() < 0.5:
        assert f.defiler() == attendu.pop(0)         # vérifie l'ordre FIFO
    else:
        f.enfiler(i)
        attendu.append(i)
print(f.ops / m <= 4, round(f.ops / m, 2))          # True 2.0
```

C'est la structure utilisée pour implémenter des files dans les langages purement fonctionnels (où l'on n'a que des listes chaînées) — voir le cours de programmation fonctionnelle.
:::

::: exo Exercice 3 — Trouver la faille d'une analyse
Un étudiant affirme : « Mon algorithme de recherche des doublons est en \(O(n)\) : une seule boucle sur la liste, et dedans un test `if x in deja_vus` puis `deja_vus.append(x)`. » Corrige l'analyse et l'algorithme.
?? Voir la solution
`deja_vus` est une **liste** : `x in deja_vus` coûte \(O(|deja\_vus|)\), donc au total \(\sum_{i} i = \Theta(n^2)\) dans le pire cas (aucun doublon). Une seule boucle visible ne signifie pas un coût linéaire : il faut compter le coût **de chaque instruction**. Correction : `deja_vus = set()`, `x in deja_vus` et `add` en \(O(1)\) **en moyenne** (hachage), d'où \(O(n)\) attendu. Si les éléments ne sont pas hachables, trier d'abord (\(O(n\log n)\)) puis comparer les voisins.
:::

::: culture Une brève histoire de l'analyse d'algorithmes
- **Donald Knuth** fonde l'analyse d'algorithmes comme discipline avec *The Art of Computer Programming* (1968-) et popularise les notations O, Ω, Θ dans leur sens actuel (article « Big Omicron and Big Omega and Big Theta », 1976). La notation O elle-même vient des mathématiciens **Paul Bachmann** (1894) et **Edmund Landau**.
- **Anatoli Karatsuba** (1960) réfute la conjecture de Kolmogorov selon laquelle la multiplication exigerait \(\Omega(n^2)\) opérations. En 2019, **Harvey et van der Hoeven** atteignent \(O(n\log n)\).
- **Volker Strassen** (1969) multiplie les matrices en \(O(n^{2{,}807})\) ; l'exposant record est aujourd'hui juste en dessous de 2,372 — et AlphaTensor (DeepMind, 2022) a découvert par apprentissage par renforcement de nouveaux schémas de multiplication pour de petites tailles.
- **Robert Tarjan** formalise l'analyse amortie (1985), et **Tony Hoare** invente quicksort en 1959-1961.

Ressources : [Introduction to Algorithms (CLRS), ch. 3, 4, 16 — site MIT Press](https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/), [Big-O Cheat Sheet](https://www.bigocheatsheet.com/), [TimeComplexity — wiki officiel Python](https://wiki.python.org/moin/TimeComplexity).
:::

## Synthèse

| Question | Outil |
| --- | --- |
| Boucles imbriquées | traduire en somme (ou en dénombrement) |
| \(T(n) = aT(n/b) + f(n)\) | comparer \(f(n)\) à \(n^{\log_b a}\) : théorème maître |
| Prouver une borne devinée | substitution (récurrence forte) |
| Opération parfois chère, souvent bon marché | analyse amortie (agrégat, potentiel) |
| Algorithme randomisé | espérance + linéarité (indicatrices) |
| « On ne peut pas faire mieux » | arbre de décision, adversaire, réduction |
| Vérifier | compter les opérations, expérience du doublement |

## 🔗 Voir aussi

- **Matière** : [[Cours/combinatoire-complexite/Index Combinatoire & complexité|Index Combinatoire & complexité]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/combinatoire-complexite/md/0-denombrement-avance|Dénombrement avancé]]
- **Suivant** : [[Cours/combinatoire-complexite/md/2-complexite-calculatoire|Complexité calculatoire : P, NP et au-delà]]
- **Prérequis** : [[Cours/algo/md/0-complexite-structures-tris|Algorithmique — complexité et tris]]
