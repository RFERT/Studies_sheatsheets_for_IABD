---
title: Structures de données avancées — union-find, arbres de Fenwick et de segments, tries, caches, filtres de Bloom
subtitle: Les structures qui transforment un O(n) par requête en O(log n), voire O(1), au cœur des bases de données et des systèmes data.
domains: IA, DATA, BIG DATA
tags: union-find, compression de chemin, arbre de Fenwick, arbre de segments, trie, autocomplétion, cache LRU, filtre de Bloom, faux positifs, B-arbre
niveau: Avancé (3e année)
duree: 100 min
objectifs: Implémenter et analyser union-find avec union par rang et compression de chemin ; répondre à des requêtes de sommes ou de minimum sur intervalles avec mise à jour en \(O(\log n)\) ; construire un trie pour l'autocomplétion ; implémenter un cache LRU en \(O(1)\) ; dimensionner un filtre de Bloom ; choisir la structure adaptée à un motif de requêtes.
---

::: goal Prérequis
- **Algorithmique — Modules 1 et 2** : tables de hachage, tas, arbres binaires, complexité des structures Python.
- **Combinatoire & complexité — Module 2** : analyse amortie (union-find et caches s'analysent en amorti).
- **Module « Graphes avancés »** : Kruskal, qui utilise union-find.
- Notions de probabilités (**Mathématiques — Module 3**) pour le filtre de Bloom.
:::

## 1. Penser en motifs de requêtes

Le choix d'une structure se fait à partir des **opérations** demandées et de leur **fréquence**, pas des données :

| Motif de requêtes | Structure naïve | Structure adaptée | Gain |
| --- | --- | --- | --- |
| « x et y sont-ils connectés ? » + fusions | BFS à chaque requête, \(O(n + m)\) | **union-find** | \(\approx O(1)\) amorti |
| somme d'un intervalle + mises à jour | parcours, \(O(n)\) | **Fenwick** / **arbre de segments** | \(O(\log n)\) |
| mots commençant par un préfixe | filtrer toute la liste | **trie** | \(O(\text{longueur du préfixe})\) |
| garder les \(k\) éléments récents les plus utilisés | liste + recherche | **cache LRU** (hachage + liste doublement chaînée) | \(O(1)\) |
| « ai-je déjà vu cet élément ? » sur des milliards d'éléments | `set` (mémoire énorme) | **filtre de Bloom** | quelques bits par élément |
| recherche par clé sur disque | arbre binaire (un accès disque par niveau) | **B-arbre** | \(O(\log_B n)\) accès disque |

## 2. Union-find (ensembles disjoints)

Deux opérations sur une partition d'éléments : `trouve(x)` renvoie le **représentant** de l'ensemble de `x`, `unit(x, y)` fusionne deux ensembles. Chaque ensemble est un arbre dont la racine est le représentant.

Deux optimisations, chacune simple :

- **union par rang** : accrocher l'arbre le moins haut sous le plus haut — la hauteur reste \(O(\log n)\) ;
- **compression de chemin** : pendant `trouve`, rattacher directement à la racine tous les nœuds rencontrés.

::: theorem Tarjan (1975)
Avec les deux optimisations, une suite de \(m\) opérations sur \(n\) éléments coûte \(O(m\,\alpha(n))\), où \(\alpha\) est l'inverse de la fonction d'Ackermann. \(\alpha(n) \le 4\) pour tout \(n\) inférieur au nombre d'atomes de l'univers : c'est du \(O(1)\) amorti en pratique, mais **pas** exactement constant (et l'on a prouvé que \(\alpha(n)\) est optimal).
:::

```python
import random

class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rang = [0] * n
        self.nb_composantes = n

    def trouve(self, x):
        racine = x
        while self.parent[racine] != racine:
            racine = self.parent[racine]
        while self.parent[x] != racine:          # compression de chemin
            self.parent[x], x = racine, self.parent[x]
        return racine

    def unit(self, x, y):
        rx, ry = self.trouve(x), self.trouve(y)
        if rx == ry:
            return False
        if self.rang[rx] < self.rang[ry]:        # union par rang
            rx, ry = ry, rx
        self.parent[ry] = rx
        if self.rang[rx] == self.rang[ry]:
            self.rang[rx] += 1
        self.nb_composantes -= 1
        return True

# Vérification contre une version naïve (étiquettes recopiées à chaque fusion)
rng = random.Random(0)
n = 2000
uf, etiquette = UnionFind(n), list(range(n))
for _ in range(5000):
    a, b = rng.randrange(n), rng.randrange(n)
    if rng.random() < 0.5:
        uf.unit(a, b)
        ea, eb = etiquette[a], etiquette[b]
        etiquette = [ea if e == eb else e for e in etiquette]          # O(n) par fusion
    else:
        assert (uf.trouve(a) == uf.trouve(b)) == (etiquette[a] == etiquette[b])
print(uf.nb_composantes == len(set(etiquette)), uf.nb_composantes)   # True 197
```

**Usages data** : Kruskal ; composantes connexes d'un graphe qui **arrive en flux** (arêtes une à une, sans jamais tout stocker en graphe) ; **résolution d'entités** (« ces 3 fiches clients sont la même personne » : fusionner chaque paire jugée identique) ; détection de percolation ; clustering hiérarchique à lien simple.

::: quiz Quiz 5.1 — Ce que union-find ne sait pas faire
Quelle opération union-find **ne** supporte **pas** efficacement ?

- [ ] Fusionner deux ensembles
- [ ] Tester si deux éléments sont dans le même ensemble
- [x] Séparer un ensemble en deux (supprimer une connexion)
- [ ] Compter le nombre d'ensembles
  > Les fusions sont irréversibles : la compression de chemin a « oublié » la structure d'origine. Pour des graphes où des arêtes disparaissent (connectivité dynamique), il faut des structures bien plus complexes (arbres link-cut, Holm et al.).
:::

## 3. Requêtes sur intervalles

### 3.1 Sommes préfixes : le cas statique

Si le tableau ne change jamais, \(P[i] = a_0 + \dots + a_{i-1}\) se calcule en \(O(n)\), et la somme de \([l, r)\) vaut \(P[r] - P[l]\) en \(O(1)\). Mais **une** modification de \(a_i\) oblige à recalculer \(O(n)\) préfixes.

### 3.2 Arbre de Fenwick (Binary Indexed Tree)

Compromis : mise à jour **et** somme préfixe en \(O(\log n)\), dans un simple tableau. La case \(i\) (indices à partir de 1) stocke la somme d'un bloc de longueur `i & -i` (la plus petite puissance de 2 qui divise \(i\)) se terminant en \(i\).

```python
import random

class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)

    def ajoute(self, i, delta):           # a[i] += delta, i à partir de 0
        i += 1
        while i < len(self.t):
            self.t[i] += delta
            i += i & -i                   # remonter vers les blocs qui contiennent i

    def prefixe(self, i):                 # somme de a[0..i-1]
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i                   # retirer le bit de poids faible
        return s

    def somme(self, l, r):                # somme de a[l..r-1]
        return self.prefixe(r) - self.prefixe(l)

rng = random.Random(1)
n = 1000
a, fw = [0] * n, Fenwick(n)
ok = True
for _ in range(10_000):
    if rng.random() < 0.5:
        i, d = rng.randrange(n), rng.randint(-50, 50)
        a[i] += d
        fw.ajoute(i, d)
    else:
        l = rng.randrange(n)
        r = rng.randint(l, n)
        ok &= fw.somme(l, r) == sum(a[l:r])
print(ok)    # True : 5 000 requêtes vérifiées contre la somme naïve
```

`i & -i` isole le bit de poids faible grâce au complément à deux (`-i` inverse tous les bits puis ajoute 1). Usage typique : compter les **inversions** d'un classement (combien de paires mal ordonnées — c'est le tau de Kendall entre deux rangs), statistiques cumulées en temps réel.

### 3.3 Arbre de segments

Plus général que Fenwick : toute opération **associative** (somme, min, max, pgcd, produit de matrices). Chaque nœud stocke l'agrégat d'un intervalle ; une requête sur \([l, r)\) se décompose en \(O(\log n)\) nœuds.

```python
import random

class ArbreSegmentsMin:
    def __init__(self, valeurs):
        self.n = len(valeurs)
        self.t = [float("inf")] * (2 * self.n)
        self.t[self.n:] = valeurs                    # feuilles à droite (version itérative « bottom-up »)
        for i in range(self.n - 1, 0, -1):
            self.t[i] = min(self.t[2 * i], self.t[2 * i + 1])

    def maj(self, i, v):
        i += self.n
        self.t[i] = v
        while i > 1:
            i //= 2
            self.t[i] = min(self.t[2 * i], self.t[2 * i + 1])

    def min_intervalle(self, l, r):                  # minimum de [l, r)
        res = float("inf")
        l += self.n
        r += self.n
        while l < r:
            if l & 1:
                res = min(res, self.t[l]); l += 1
            if r & 1:
                r -= 1; res = min(res, self.t[r])
            l //= 2
            r //= 2
        return res

rng = random.Random(2)
vals = [rng.randint(0, 10**6) for _ in range(777)]
st = ArbreSegmentsMin(vals)
ok = True
for _ in range(5000):
    if rng.random() < 0.3:
        i, v = rng.randrange(777), rng.randint(0, 10**6)
        vals[i] = v
        st.maj(i, v)
    else:
        l = rng.randrange(777)
        r = rng.randint(l + 1, 777)
        ok &= st.min_intervalle(l, r) == min(vals[l:r])
print(ok)   # True
```

::: info Et les bases de données ?
Une base comme PostgreSQL répond à `SELECT SUM(montant) WHERE date BETWEEN …` avec un **index B-arbre** (parcours de la plage triée) plutôt qu'un arbre de Fenwick. Les arbres de segments et Fenwick brillent **en mémoire**, quand les mêmes agrégats sont demandés des milliers de fois par seconde avec des mises à jour : tableaux de bord temps réel, moteurs de jeu, programmation compétitive.
:::

## 4. Tries : chercher par préfixe

Un **trie** (arbre de préfixes) stocke des mots caractère par caractère ; tous les mots qui partagent un préfixe partagent un chemin. La recherche d'un préfixe de longueur \(L\) coûte \(O(L)\), **indépendamment** du nombre de mots stockés.

```python
class Trie:
    def __init__(self):
        self.racine = {}

    def ajoute(self, mot, poids=1):
        noeud = self.racine
        for c in mot:
            noeud = noeud.setdefault(c, {})
        noeud["$"] = noeud.get("$", 0) + poids        # "$" marque la fin d'un mot (+ sa fréquence)

    def complete(self, prefixe, k=3):
        noeud = self.racine
        for c in prefixe:
            if c not in noeud:
                return []
            noeud = noeud[c]
        resultats, pile = [], [(noeud, prefixe)]
        while pile:                                   # parcours du sous-arbre
            n, mot = pile.pop()
            for c, enfant in n.items():
                if c == "$":
                    resultats.append((enfant, mot))
                else:
                    pile.append((enfant, mot + c))
        return [m for _, m in sorted(resultats, key=lambda x: (-x[0], x[1]))[:k]]

t = Trie()
requetes = {"data": 50, "dataframe": 30, "database": 20, "datalake": 5, "dax": 2, "docker": 40}
for mot, freq in requetes.items():
    t.ajoute(mot, freq)
print(t.complete("dat"))   # ['data', 'dataframe', 'database'] : les plus fréquents d'abord
print(t.complete("x"))     # []
```

Usages : autocomplétion, correcteurs orthographiques (combinés à la distance d'édition), tables de routage IP (plus long préfixe commun), **tokenizers** (recherche du plus long token d'un vocabulaire BPE). Les variantes compactes (radix tree, Patricia trie) fusionnent les chaînes de nœuds à un seul enfant pour économiser la mémoire.

## 5. Cache LRU en O(1)

Un cache de capacité \(k\) qui, une fois plein, **évince** l'élément utilisé le moins récemment (*Least Recently Used*). Pour que `get` et `put` soient en \(O(1)\), on combine une **table de hachage** (clé → nœud) et une **liste doublement chaînée** ordonnée par récence. En Python, `collections.OrderedDict` fait exactement cela :

```python
import random
from collections import OrderedDict

class CacheLRU:
    def __init__(self, capacite):
        self.capacite, self.d = capacite, OrderedDict()
        self.hits = self.miss = 0

    def get(self, cle, calcul):
        if cle in self.d:
            self.d.move_to_end(cle)            # devient le plus récent : O(1)
            self.hits += 1
            return self.d[cle]
        self.miss += 1
        valeur = calcul(cle)
        self.d[cle] = valeur
        if len(self.d) > self.capacite:
            self.d.popitem(last=False)         # évince le moins récent : O(1)
        return valeur

# Charge réaliste : popularité « loi de Zipf » (quelques clés très demandées, une longue traîne)
rng = random.Random(0)
cles = list(range(10_000))
poids = [1 / (r + 1) for r in cles]
flux = rng.choices(cles, weights=poids, k=100_000)
for capacite in (10, 100, 1000):
    c = CacheLRU(capacite)
    for k in flux:
        c.get(k, lambda x: x * x)
    print(capacite, round(c.hits / len(flux), 3))
# 10 0.132
# 100 0.392
# 1000 0.672
```

Avec une popularité très inégale, un cache qui ne contient que 10 % des clés absorbe 67 % des requêtes, et 1 % des clés en absorbe déjà 39 %. C'est le principe des caches de CDN, de Redis en mode `allkeys-lru`, du *page cache* du système d'exploitation, et de `functools.lru_cache` en Python (la mémoïsation bornée).

## 6. Filtres de Bloom : l'appartenance probabiliste

Un **filtre de Bloom** répond à « \(x\) est-il dans l'ensemble ? » avec une mémoire de quelques bits par élément, en acceptant des **faux positifs** (jamais de faux négatifs). Un tableau de \(m\) bits, \(k\) fonctions de hachage : insérer \(x\) met à 1 les \(k\) bits \(h_1(x), \dots, h_k(x)\) ; tester \(x\) répond « peut-être » si les \(k\) bits valent 1, « non » sinon.

Après \(n\) insertions, la probabilité qu'un bit donné soit encore à 0 vaut \((1 - 1/m)^{kn} \approx e^{-kn/m}\), d'où le taux de faux positifs

\[ p \approx \big(1 - e^{-kn/m}\big)^k, \qquad k_{\text{opt}} = \frac{m}{n}\ln 2, \qquad \frac{m}{n} = -\frac{\ln p}{(\ln 2)^2} \approx 9{,}6 \text{ bits pour } p = 1\,\% . \]

```python
import hashlib
import math

class Bloom:
    def __init__(self, m, k):
        self.m, self.k, self.bits = m, k, bytearray(m)

    def _positions(self, x):
        h = hashlib.sha256(str(x).encode()).digest()
        h1, h2 = int.from_bytes(h[:8], "big"), int.from_bytes(h[8:16], "big")
        return [(h1 + i * h2) % self.m for i in range(self.k)]   # double hachage (Kirsch-Mitzenmacher)

    def ajoute(self, x):
        for p in self._positions(x):
            self.bits[p] = 1

    def peut_contenir(self, x):
        return all(self.bits[p] for p in self._positions(x))

n, p_cible = 10_000, 0.01
m = math.ceil(-n * math.log(p_cible) / math.log(2) ** 2)
k = round(m / n * math.log(2))
b = Bloom(m, k)
for i in range(n):
    b.ajoute(f"user{i}")
assert all(b.peut_contenir(f"user{i}") for i in range(n))       # jamais de faux négatif
fp = sum(b.peut_contenir(f"autre{i}") for i in range(100_000)) / 100_000
theorie = (1 - math.exp(-k * n / m)) ** k
print(m, k, round(m / n, 2), "bits/élément")                    # 95851 7 9.59 bits/élément
print("faux positifs mesurés", round(fp, 4), "| théorie", round(theorie, 4))   # 0.0098 | 0.01
```

::: viz bloom Filtre de Bloom interactif
m: 64
k: 3
Insère des éléments et regarde les bits se remplir. Teste ensuite un élément jamais inséré : quand tous ses bits ont été allumés par d'autres, c'est un **faux positif**. Augmente \(k\) avec peu de bits : le filtre sature et les faux positifs explosent ; c'est le compromis \(k_{\text{opt}} = \frac{m}{n}\ln 2\).
:::

Usages : éviter des lectures disque inutiles (Cassandra, HBase, RocksDB et les bases à LSM-tree interrogent un Bloom par fichier avant de le lire), filtrer les URL déjà explorées par un crawler, détecter les mots de passe compromis sans stocker la liste, jointures distribuées (Spark envoie un Bloom de la petite table pour filtrer la grande avant le shuffle).

::: quiz Quiz 5.2 — Interpréter une réponse de Bloom
Le filtre de Bloom des fichiers d'une base répond « non » pour la clé `user42`. Que fait la base ?

- [x] Elle ne lit pas ce fichier : la clé n'y est certainement pas
- [ ] Elle lit quand même le fichier, car le filtre peut se tromper
- [ ] Elle relance le test avec d'autres fonctions de hachage
- [ ] Elle supprime la clé du filtre
  > Un filtre de Bloom n'a **jamais** de faux négatif : si un seul des \(k\) bits vaut 0, l'élément n'a jamais été inséré. Seule la réponse « peut-être » oblige à lire le fichier (et peut se révéler un faux positif).
:::

::: warn Ce qu'un filtre de Bloom ne fait pas
On ne peut ni **supprimer** un élément (remettre un bit à 0 effacerait d'autres éléments ; les *counting Bloom filters* utilisent des compteurs pour cela), ni **lister** les éléments, ni éviter que le taux de faux positifs n'augmente si l'on insère plus que les \(n\) prévus. Dimensionne pour le volume **final**.
:::

## 7. Et sur disque : les B-arbres

Un arbre binaire équilibré de \(10^9\) clés a une hauteur d'environ 30 : 30 accès **disque** par recherche, chacun coûtant ~100 µs sur SSD. Un **B-arbre** stocke des centaines de clés par nœud (un nœud = une page disque de 8 ou 16 Ko) : avec un facteur de branchement de 500, \(\log_{500}(10^9) \approx 3{,}3\) niveaux, et les deux premiers tiennent en mémoire. C'est la structure des **index** de PostgreSQL, MySQL (InnoDB), SQLite et des systèmes de fichiers. Les bases optimisées pour l'écriture (Cassandra, RocksDB) utilisent plutôt des **LSM-trees** (écritures séquentielles en mémoire puis fusion de fichiers triés), qui s'appuient sur… des filtres de Bloom.

::: exo Exercice 1 — Choisir la structure
Pour chaque besoin, choisis une structure et donne le coût des opérations :
1. Un service de modération reçoit des paires « ces deux comptes sont liés » et doit répondre à tout moment « ces deux comptes appartiennent-ils au même réseau ? ».
2. Un tableau de bord affiche le chiffre d'affaires cumulé entre deux dates quelconques, avec des ventes qui arrivent en continu (corrections incluses).
3. Une barre de recherche propose les 5 requêtes les plus populaires commençant par ce qui est tapé.
4. Une API coûteuse doit être protégée par un cache de 10 000 réponses.
5. Un crawler ne doit pas re-télécharger les 5 milliards d'URL déjà vues, avec 8 Go de RAM.
?? Voir la solution
1. **Union-find** : `unit` et `trouve` en \(O(\alpha(n))\) amorti.
2. **Fenwick** indexé par jour (ou arbre de segments) : mise à jour et somme d'intervalle en \(O(\log n)\).
3. **Trie** dont chaque nœud garde en cache ses 5 meilleures complétions : réponse en \(O(L)\) ; mise à jour en \(O(L \log 5)\).
4. **Cache LRU** (hachage + liste doublement chaînée) : \(O(1)\) par accès. Ajouter une durée de vie (TTL) si les réponses peuvent devenir obsolètes.
5. **Filtre de Bloom** : avec 8 Go = \(6{,}4\cdot10^{10}\) bits, soit 12,8 bits par URL, \(p \approx e^{-12{,}8 (\ln 2)^2} \approx 0{,}2\,\%\) de faux positifs (des URL nouvelles ignorées par erreur, acceptable pour un crawler). Un `set` Python de 5 milliards de chaînes demanderait plusieurs centaines de Go.
:::

::: exo Exercice 2 — Compter les inversions avec Fenwick
Une **inversion** d'un tableau est une paire \(i < j\) avec \(a_i > a_j\). Compte-les en \(O(n\log n)\) avec un arbre de Fenwick, et vérifie contre l'algorithme quadratique. À quoi cela sert-il pour comparer deux classements ?
?? Voir la solution
On parcourt le tableau de gauche à droite ; pour chaque valeur, le nombre d'éléments **déjà vus** qui lui sont **supérieurs** s'obtient par une somme préfixe sur les rangs.

```python
import random

class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)
    def ajoute(self, i, d):
        i += 1
        while i < len(self.t):
            self.t[i] += d
            i += i & -i
    def prefixe(self, i):
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s

def inversions(a):
    rangs = {v: r for r, v in enumerate(sorted(set(a)))}   # compression des valeurs en 0..k-1
    fw, total = Fenwick(len(rangs)), 0
    for vus, v in enumerate(a):
        total += vus - fw.prefixe(rangs[v] + 1)            # déjà vus et strictement plus grands
        fw.ajoute(rangs[v], 1)
    return total

def inversions_naif(a):
    return sum(1 for i in range(len(a)) for j in range(i + 1, len(a)) if a[i] > a[j])

rng = random.Random(3)
a = [rng.randint(0, 100) for _ in range(2000)]
print(inversions(a) == inversions_naif(a), inversions([3, 1, 2]))   # True 2
```

Pour deux classements des mêmes \(n\) éléments, le nombre d'inversions de l'un exprimé dans l'ordre de l'autre est la **distance de Kendall** ; le **tau de Kendall** vaut \(1 - \frac{4\,\text{inv}}{n(n-1)}\). C'est une métrique classique pour évaluer un système de **classement** (recherche, recommandation) contre un classement de référence.
:::

::: culture Repères
- **Bernard Galler et Michael Fischer** (1964) introduisent union-find ; **Robert Tarjan** (1975) prouve la borne en \(\alpha(n)\), et Fredman et Saks (1989) montrent qu'on ne peut pas faire mieux.
- **Peter Fenwick** (1994) publie son arbre pour la compression de données (codage arithmétique).
- **Burton Bloom** (1970) conçoit son filtre pour un correcteur de césure dont le dictionnaire ne tenait pas en mémoire.
- **Rudolf Bayer et Edward McCreight** (1970, Boeing) inventent le B-arbre ; le « B » n'a jamais été expliqué officiellement (Boeing ? Bayer ? *balanced* ?).
- **Edward Fredkin** (1960) nomme le trie, d'après re*trie*val.

Ressources : [cp-algorithms — structures de données](https://cp-algorithms.com/), [documentation de collections.OrderedDict](https://docs.python.org/3/library/collections.html#collections.OrderedDict), [PostgreSQL — index B-tree](https://www.postgresql.org/docs/current/btree.html).
:::

## Synthèse

| Structure | Opérations | Coût | Usage data |
| --- | --- | --- | --- |
| Union-find | union, trouve | \(O(\alpha(n))\) amorti | composantes en flux, résolution d'entités |
| Fenwick | mise à jour, somme préfixe | \(O(\log n)\) | cumuls temps réel, inversions |
| Arbre de segments | mise à jour, agrégat associatif d'intervalle | \(O(\log n)\) | min/max glissants |
| Trie | insertion, recherche par préfixe | \(O(L)\) | autocomplétion, tokenizers, routage |
| Cache LRU | get, put | \(O(1)\) | API, CDN, mémoïsation |
| Filtre de Bloom | ajoute, peut contenir | \(O(k)\), ~10 bits/élément pour 1 % | bases LSM, crawlers, jointures |
| B-arbre | recherche, insertion | \(O(\log_B n)\) accès disque | index de bases de données |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/3-paradigmes|Paradigmes — glouton, programmation dynamique avancée, backtracking et séparation-évaluation]]
- **Suivant** : [[Cours/algo/md/5-probabiliste-flux-texte|Algorithmes probabilistes, flux de données et recherche de motifs]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Liens** : [[Cours/big-data/md/3-stockage|Big Data — stockage]] · [[Cours/combinatoire-complexite/md/1-analyse-algorithmes|Analyse amortie]]
