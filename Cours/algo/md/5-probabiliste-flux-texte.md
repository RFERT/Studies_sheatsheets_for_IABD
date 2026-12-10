---
title: Algorithmes probabilistes, flux de données et recherche de motifs
subtitle: Quand le hasard rend un algorithme plus simple, plus rapide ou capable de traiter des données qu'on ne peut pas stocker.
domains: IA, DATA, BIG DATA
tags: algorithme randomisé, Las Vegas, Monte Carlo, quickselect, reservoir sampling, Count-Min sketch, HyperLogLog, MinHash, Jaccard, hachage cohérent, KMP, Rabin-Karp
niveau: Avancé (3e année)
duree: 100 min
objectifs: Distinguer algorithmes Las Vegas et Monte Carlo ; trouver un k-ième élément en temps linéaire attendu ; échantillonner uniformément un flux de taille inconnue ; estimer fréquences et cardinalités en mémoire constante (Count-Min, HyperLogLog) ; estimer une similarité de Jaccard par MinHash ; répartir des clés par hachage cohérent ; rechercher un motif en temps linéaire (KMP, Rabin-Karp).
---

::: goal Prérequis
- **Module précédent** : filtre de Bloom (première structure probabiliste), hachage.
- **Combinatoire & complexité — Module 2** : espérance, linéarité, analyse de quicksort.
- **Mathématiques — Module 3** : probabilités, espérance, variance, inégalités de base.
- **Big Data — Module 1** : MapReduce et partitionnement (pour le hachage cohérent).
:::

## 1. Pourquoi introduire du hasard ?

| Type | Garantie | Exemple |
| --- | --- | --- |
| **Las Vegas** | résultat **toujours exact**, temps **aléatoire** (bon en espérance) | quicksort et quickselect à pivot aléatoire |
| **Monte Carlo** | temps **borné**, résultat **probablement** exact ou approché | test de primalité de Miller-Rabin, HyperLogLog, Count-Min |

Le hasard apporte trois choses : de la **robustesse** (aucune entrée n'est systématiquement mauvaise), de la **simplicité** (un quickselect aléatoire est bien plus simple que l'algorithme déterministe « médiane des médianes »), et surtout la possibilité de **résumer** des données gigantesques dans une mémoire minuscule, au prix d'une erreur contrôlée.

## 2. Quickselect : le k-ième en temps linéaire attendu

Trouver la médiane (ou un percentile) sans trier : on partitionne autour d'un pivot aléatoire comme quicksort, mais on ne descend **que dans le côté qui contient** le rang cherché. Récurrence moyenne \(T(n) = T(n/2) + n\) en gros, soit \(\Theta(n)\) — moins de \(4n\) comparaisons en espérance.

```python
import random

def quickselect(a, k, rng=random.Random(0)):
    """k-ième plus petit (k à partir de 0). Las Vegas : toujours exact."""
    a = list(a)
    comps = 0
    lo, hi = 0, len(a) - 1
    while True:
        if lo == hi:
            return a[lo], comps
        p = rng.randint(lo, hi)
        a[p], a[hi] = a[hi], a[p]
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            comps += 1
            if a[j] < pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]
        if k == i:
            return a[i], comps
        lo, hi = (lo, i - 1) if k < i else (i + 1, hi)

rng = random.Random(1)
donnees = [rng.random() for _ in range(100_000)]
mediane, comps = quickselect(donnees, len(donnees) // 2)
print(mediane == sorted(donnees)[len(donnees) // 2], round(comps / len(donnees), 2))   # True 2.57 comparaisons par élément
```

`numpy.partition` et `numpy.median` reposent sur ce principe (introselect : quickselect avec repli garanti en cas de mauvaise chance).

## 3. Échantillonner un flux : reservoir sampling

**Problème** : tirer \(k\) éléments **uniformément** dans un flux dont on ne connaît pas la longueur à l'avance (logs, événements) et qu'on ne peut lire qu'une fois.

**Algorithme R** : garder les \(k\) premiers ; pour le \(i\)-ième élément (\(i > k\), à partir de 1), le garder avec probabilité \(k/i\), à la place d'un élément du réservoir choisi au hasard.

::: theorem Uniformité
Après \(n\) éléments, chacun est dans le réservoir avec probabilité \(k/n\). *Preuve par récurrence* : l'élément \(i\) entre avec probabilité \(k/i\) ; à l'étape \(j > i\), il est éjecté avec probabilité \(\frac{k}{j}\cdot\frac1k = \frac1j\). Il survit donc avec probabilité \(\frac{k}{i}\prod_{j=i+1}^{n}\big(1 - \frac1j\big) = \frac{k}{i}\cdot\frac{i}{n} = \frac{k}{n}\) (produit télescopique). ∎
:::

```python
import random
from collections import Counter

def reservoir(flux, k, rng):
    res = []
    for i, x in enumerate(flux, start=1):
        if i <= k:
            res.append(x)
        else:
            j = rng.randrange(i)          # uniforme dans 0..i-1
            if j < k:                     # probabilité k / i
                res[j] = x
    return res

rng = random.Random(0)
comptes = Counter()
for _ in range(20_000):
    comptes.update(reservoir(range(10), 3, rng))
print([round(comptes[x] / 20_000, 3) for x in range(10)])   # chaque valeur ≈ 3/10 = 0.3
```

## 4. Compter dans un flux : Count-Min sketch

**Problème** : estimer la fréquence de chaque élément d'un flux (requêtes, adresses IP, produits vus) sans stocker un compteur par élément distinct.

Un tableau de \(d\) lignes et \(w\) colonnes de compteurs, une fonction de hachage par ligne. Ajouter \(x\) incrémente une case par ligne ; estimer \(x\) prend le **minimum** de ses \(d\) cases. Les collisions ne peuvent qu'**ajouter** : l'estimation est toujours **≥** la vraie valeur, et avec \(w = \lceil e/\varepsilon\rceil\), \(d = \lceil\ln(1/\delta)\rceil\), elle dépasse la vraie fréquence de plus de \(\varepsilon N\) avec probabilité au plus \(\delta\) (\(N\) = taille du flux).

```python
import hashlib
import math
import random
from collections import Counter

class CountMin:
    def __init__(self, epsilon, delta):
        self.w = math.ceil(math.e / epsilon)
        self.d = math.ceil(math.log(1 / delta))
        self.t = [[0] * self.w for _ in range(self.d)]

    def _cases(self, x):
        h = hashlib.blake2b(str(x).encode(), digest_size=16).digest()
        h1, h2 = int.from_bytes(h[:8], "little"), int.from_bytes(h[8:], "little")
        return [(i, (h1 + i * h2) % self.w) for i in range(self.d)]

    def ajoute(self, x, n=1):
        for i, j in self._cases(x):
            self.t[i][j] += n

    def estime(self, x):
        return min(self.t[i][j] for i, j in self._cases(x))

rng = random.Random(0)
produits = [f"p{r}" for r in range(5000)]
flux = rng.choices(produits, weights=[1 / (r + 1) for r in range(5000)], k=200_000)   # loi de Zipf
cm, vrai = CountMin(epsilon=0.001, delta=0.01), Counter(flux)
for x in flux:
    cm.ajoute(x)
print(cm.w, cm.d, cm.w * cm.d, "compteurs pour", len(vrai), "produits distincts")
erreurs = [cm.estime(p) - vrai[p] for p in produits]
print(min(erreurs) >= 0, max(erreurs) <= 0.001 * len(flux))          # jamais sous-estimé ; borne respectée
print([(p, vrai[p], cm.estime(p)) for p in ("p0", "p1", "p2")])        # les produits stars sont estimés presque exactement
# 2719 5 13595 compteurs pour 4994 produits distincts
# True True
# [('p0', 22191, 22191), ('p1', 10891, 10891), ('p2', 7482, 7488)]
```

Ici le sketch a plus de compteurs que de produits distincts : la démonstration est volontairement petite. Le point essentiel est que sa taille **ne dépend pas** du nombre d'éléments distincts : avec des centaines de millions d'IP ou de requêtes, les mêmes 13 595 compteurs suffisent.

Count-Min excelle pour les éléments **fréquents** (*heavy hitters* : top produits, IP qui attaquent) — l'erreur absolue \(\varepsilon N\) est négligeable devant leur fréquence — et beaucoup moins pour la longue traîne. Utilisé dans Redis (`CMS.*`), les routeurs, les systèmes de détection d'anomalies.

## 5. Compter les distincts : HyperLogLog

**Problème** : combien d'**utilisateurs distincts** ont visité le site aujourd'hui ? Un `set` exact demande une mémoire proportionnelle au nombre de distincts. HyperLogLog l'estime avec **quelques kilo-octets**, pour des milliards d'éléments, avec une erreur relative typique de \(1{,}04/\sqrt m\).

**Intuition.** Hache chaque élément en une suite de bits aléatoires. La probabilité qu'un hachage commence par \(r - 1\) zéros puis un 1 vaut \(2^{-r}\) : si le **plus long préfixe de zéros** observé est \(r\), on a vu de l'ordre de \(2^r\) éléments distincts. Les doublons ne changent rien (même hachage). Une seule mesure est très bruitée ; HLL répartit les éléments dans \(m\) **registres** (selon les premiers bits du hachage) et combine les registres par une **moyenne harmonique**.

```python
import hashlib
import math
import random

class HyperLogLog:
    def __init__(self, b=12):
        self.b, self.m = b, 1 << b                       # m = 4096 registres
        self.reg = [0] * self.m
        self.alpha = 0.7213 / (1 + 1.079 / self.m)

    def ajoute(self, x):
        h = int.from_bytes(hashlib.blake2b(str(x).encode(), digest_size=8).digest(), "big")
        j = h >> (64 - self.b)                           # b premiers bits : numéro de registre
        reste = h & ((1 << (64 - self.b)) - 1)
        rang = (64 - self.b) - reste.bit_length() + 1    # position du premier 1
        self.reg[j] = max(self.reg[j], rang)

    def estime(self):
        E = self.alpha * self.m ** 2 / sum(2.0 ** -r for r in self.reg)
        vides = self.reg.count(0)
        if E <= 2.5 * self.m and vides:                  # correction pour les petites cardinalités
            E = self.m * math.log(self.m / vides)
        return E

rng = random.Random(0)
for n_distincts in (1_000, 100_000, 1_000_000):
    hll = HyperLogLog(b=12)
    for _ in range(2 * n_distincts):                     # chaque utilisateur vu deux fois en moyenne
        hll.ajoute(f"user{rng.randrange(n_distincts)}")
    vrai = n_distincts * (1 - math.exp(-2))              # nombre attendu de distincts réellement tirés
    print(n_distincts, round(hll.estime()), "≈", round(vrai), f"erreur {abs(hll.estime() / vrai - 1):.1%}")
print("mémoire : 4096 registres de 6 bits ≈ 3 Ko ; erreur type théorique", f"{1.04 / math.sqrt(4096):.1%}")
# 1000 868 ≈ 865 erreur 0.4%
# 100000 86779 ≈ 86466 erreur 0.4%
# 1000000 857900 ≈ 864665 erreur 0.8%
# mémoire : 4096 registres de 6 bits ≈ 3 Ko ; erreur type théorique 1.6%
```

Moins de 1 % d'erreur sur 860 000 distincts avec 3 Ko, là où un `set` occuperait des dizaines de mégaoctets.

Deux HLL se **fusionnent** en prenant le maximum registre par registre : on compte les distincts de chaque serveur ou de chaque jour séparément, puis l'union sans retraiter les données. C'est `APPROX_COUNT_DISTINCT` dans BigQuery, Snowflake ou Spark (`approx_count_distinct`), `PFCOUNT` dans Redis.

## 6. Similarité à grande échelle : MinHash

**Problème** : trouver les documents quasi-dupliqués parmi des millions (pages web, annonces, fiches produits). La similarité de **Jaccard** de deux ensembles \(A, B\) (par exemple leurs ensembles de mots ou de *shingles*) est \(J = |A \cap B| / |A \cup B|\).

::: theorem Propriété de MinHash
Pour une fonction de hachage aléatoire \(h\), \(\Pr\big[\min_{a\in A}h(a) = \min_{b\in B}h(b)\big] = J(A, B)\). Le plus petit hachage de \(A \cup B\) est uniformément réparti sur ses éléments, et les deux minima coïncident exactement quand cet élément est dans \(A \cap B\).
:::

Avec \(k\) fonctions de hachage, la proportion de minima égaux estime \(J\) avec une erreur type \(\approx\sqrt{J(1-J)/k}\). Chaque document est résumé par une **signature** de \(k\) entiers, quelle que soit sa taille.

```python
import hashlib

def shingles(texte, q=3):
    mots = texte.lower().split()
    return {" ".join(mots[i:i + q]) for i in range(len(mots) - q + 1)}

def signature(ensemble, k=200):
    return [min(int.from_bytes(hashlib.blake2b(f"{i}|{s}".encode(), digest_size=8).digest(), "big")
                for s in ensemble) for i in range(k)]

def jaccard(a, b):
    return len(a & b) / len(a | b)

d1 = "le modèle de régression logistique prédit la probabilité de résiliation des clients à partir de leur historique"
d2 = "le modèle de régression logistique prédit la probabilité de résiliation des abonnés à partir de leur historique"
d3 = "le pipeline airflow charge les données chaque nuit dans le data lake puis lance les contrôles qualité"
A, B, C = shingles(d1), shingles(d2), shingles(d3)
sA, sB, sC = signature(A), signature(B), signature(C)
estime = lambda s, t: sum(x == y for x, y in zip(s, t)) / len(s)
print(round(jaccard(A, B), 3), round(estime(sA, sB), 3))   # 0.667 0.695 : estimation à moins de 0,03
print(round(jaccard(A, C), 3), round(estime(sA, sC), 3))   # 0.0 0.0
```

Pour éviter de comparer toutes les paires de signatures (\(O(N^2)\)), le **LSH** (*locality-sensitive hashing*) découpe les signatures en bandes et ne compare que les documents qui partagent une bande identique. Usages : déduplication des corpus d'entraînement des LLM, détection de plagiat, recommandation (« clients similaires »).

## 7. Répartir des clés : le hachage cohérent

Répartir des clés sur \(N\) serveurs par `hash(cle) % N` est simple… jusqu'à l'ajout ou le retrait d'un serveur : presque **toutes** les clés changent de serveur (environ une fraction \(1 - 1/(N+1)\)), ce qui vide les caches d'un coup. Le **hachage cohérent** place serveurs et clés sur un **anneau** ; chaque clé va au premier serveur rencontré dans le sens horaire. Ajouter un serveur ne déplace que les clés de l'arc qu'il récupère : environ \(1/(N+1)\) des clés. Des **nœuds virtuels** (chaque serveur placé plusieurs fois sur l'anneau) équilibrent la charge.

::: viz hachage Modulo, hachage cohérent et nœuds virtuels
methode: coherent
noeuds: 4
cles: 40
Ajoute ou retire un serveur et compare le nombre de clés déplacées avec la méthode **modulo** (presque toutes) et la méthode **cohérente** (seulement celles d'un arc). Active ensuite les nœuds virtuels pour lisser la répartition.
:::

Usages : Amazon Dynamo et Cassandra (partitionnement), Memcached côté client, équilibreurs de charge, CDN.

::: quiz Quiz 6.1 — Las Vegas ou Monte Carlo ?
HyperLogLog renvoie en temps fixe une estimation du nombre de distincts, avec une erreur relative typique de 1,6 %. Quel type d'algorithme est-ce ?

- [ ] Las Vegas : le résultat est toujours exact
- [x] Monte Carlo : le temps est borné, le résultat est approché
- [ ] Déterministe, car le hachage est déterministe
- [ ] Aucun des deux, c'est une heuristique sans garantie
  > Le résultat est une **estimation** avec une erreur contrôlée en probabilité (sur le choix de la fonction de hachage), en temps et mémoire fixés : c'est du Monte Carlo. Quickselect est l'exemple Las Vegas : toujours exact, temps aléatoire.
:::

::: quiz Quiz 6.2 — Sens de l'erreur
Un Count-Min estime à 1 250 le nombre de visites d'une page. Que peut-on affirmer avec certitude ?

- [ ] Il y a eu exactement 1 250 visites
- [x] Il y a eu **au plus** 1 250 visites
- [ ] Il y a eu **au moins** 1 250 visites
- [ ] Rien, l'estimation peut être fausse dans les deux sens
  > Les collisions ne font qu'ajouter des comptes étrangers ; le minimum sur les lignes est donc toujours ≥ la vraie valeur. C'est l'inverse du filtre de Bloom dans l'esprit : un sens d'erreur interdit, l'autre contrôlé en probabilité.
:::

## 8. Rechercher un motif dans un texte

Chercher un motif de longueur \(m\) dans un texte de longueur \(n\) : l'algorithme naïf compare le motif à chaque position, \(O(nm)\) dans le pire cas (texte `aaaa…a`, motif `aa…ab`).

### 8.1 KMP : ne jamais relire le texte

**Knuth-Morris-Pratt** pré-calcule, pour chaque préfixe du motif, la longueur du plus long **bord** (préfixe propre qui est aussi suffixe). Après un échec, on sait de combien décaler le motif sans recomparer les caractères déjà lus : \(O(n + m)\) au total.

### 8.2 Rabin-Karp : comparer des empreintes

On compare des **hachages** de fenêtres de longueur \(m\), mis à jour en \(O(1)\) quand la fenêtre glisse (*rolling hash*), et on ne vérifie caractère par caractère qu'en cas d'égalité d'empreinte. \(O(n + m)\) en espérance ; idéal pour chercher **plusieurs motifs** à la fois ou des sous-chaînes communes (détection de plagiat).

```python
def naif(texte, motif):
    comps, res = 0, []
    for i in range(len(texte) - len(motif) + 1):
        j = 0
        while j < len(motif):
            comps += 1
            if texte[i + j] != motif[j]:
                break
            j += 1
        if j == len(motif):
            res.append(i)
    return res, comps

def bords(motif):
    b = [0] * len(motif)                      # b[i] = plus long bord de motif[:i+1]
    k = 0
    for i in range(1, len(motif)):
        while k and motif[i] != motif[k]:
            k = b[k - 1]
        if motif[i] == motif[k]:
            k += 1
        b[i] = k
    return b

def kmp(texte, motif):
    b, k, comps, res = bords(motif), 0, 0, []
    for i, c in enumerate(texte):
        while k and c != motif[k]:
            comps += 1
            k = b[k - 1]                      # on décale le motif, jamais le texte
        comps += 1
        if c == motif[k]:
            k += 1
        if k == len(motif):
            res.append(i - k + 1)
            k = b[k - 1]
    return res, comps

def rabin_karp(texte, motif, base=256, mod=(1 << 61) - 1):
    m, n = len(motif), len(texte)
    if m > n:
        return []
    puissance = pow(base, m - 1, mod)
    hm = ht = 0
    for i in range(m):
        hm = (hm * base + ord(motif[i])) % mod
        ht = (ht * base + ord(texte[i])) % mod
    res = []
    for i in range(n - m + 1):
        if ht == hm and texte[i:i + m] == motif:          # vérification en cas d'empreinte égale
            res.append(i)
        if i + m < n:                                     # glissement : retirer texte[i], ajouter texte[i+m]
            ht = ((ht - ord(texte[i]) * puissance) * base + ord(texte[i + m])) % mod
    return res

texte, motif = "a" * 20_000 + "b", "a" * 50 + "b"
r1, c1 = naif(texte, motif)
r2, c2 = kmp(texte, motif)
print(r1 == r2 == rabin_karp(texte, motif), r2)   # True [19950]
print(c1, c2)                                     # 1017501 39951 : naïf ≈ n·m, KMP < 2n
print(bords("abacabab"))                          # [0, 0, 1, 0, 1, 2, 3, 2]
```

::: info Et en pratique ?
L'opérateur `in` de Python et `str.find` utilisent un algorithme hybride optimisé en C (inspiré de Boyer-Moore-Horspool, avec l'algorithme « two-way » pour les longs motifs depuis Python 3.10) : sur du texte réel, il saute souvent des blocs entiers. Les moteurs de recherche plein texte (Elasticsearch, Lucene) ne cherchent pas de motifs à la volée : ils construisent un **index inversé** (mot → liste des documents). KMP et Rabin-Karp restent la base des outils de bio-informatique, des antivirus (signatures) et de la recherche de doublons.
:::

::: exo Exercice 1 — Dimensionner les résumés de flux
Une plateforme reçoit \(N = 10^9\) événements par jour, avec environ 50 millions d'utilisateurs distincts.
1. Combien de mémoire pour compter exactement les distincts avec un `set` de chaînes de ~40 octets ? Et avec un HyperLogLog à \(m = 2^{14}\) registres ? Quelle erreur type ?
2. On veut les fréquences des pages à \(\pm 0{,}01\,\% \) de \(N\) près avec 99 % de confiance : dimensionne un Count-Min.
3. Peut-on fusionner les résumés de 24 serveurs ? Comment ?
?? Voir la solution
1. `set` : \(5\cdot10^7\) chaînes × ~(40 octets + ~50 octets de surcoût objet et table) ≈ **4 à 5 Go**. HLL : \(2^{14}\) registres de 6 bits ≈ **12 Ko**, erreur type \(1{,}04/\sqrt{16384} \approx 0{,}81\,\%\) (environ ± 400 000 utilisateurs).
2. \(\varepsilon = 10^{-4}\) : \(w = \lceil e / 10^{-4}\rceil = 27\,183\) ; \(\delta = 0{,}01\) : \(d = \lceil\ln 100\rceil = 5\). Soit 135 915 compteurs de 8 octets ≈ **1,1 Mo**, avec une erreur absolue ≤ \(10^5\) événements par page.
3. Oui pour les deux : HLL par **maximum** registre à registre, Count-Min par **somme** case à case (à condition d'utiliser les mêmes fonctions de hachage et les mêmes dimensions). C'est cette **fusionnabilité** qui en fait des agrégats MapReduce idéaux.
:::

::: exo Exercice 2 — Déboguer un échantillonnage
Un collègue échantillonne un flux ainsi : « je garde chaque élément avec probabilité 1 %, et si j'en ai déjà 1 000, j'arrête ». Quels biais introduit-il, et que proposer ?
?? Voir la solution
Deux biais : (1) si le flux contient plus de 100 000 éléments, l'échantillon ne contient que le **début** du flux (les éléments tardifs ont une probabilité nulle) — grave si le flux est ordonné dans le temps (on ne verrait que la nuit, par exemple) ; (2) si le flux est plus court, l'échantillon n'a pas la taille voulue. Le **reservoir sampling** garantit exactement \(k\) éléments, chacun avec la probabilité \(k/n\), sans connaître \(n\). Si l'on veut des éléments **pondérés** (par exemple par le montant d'une transaction), l'algorithme A-Res d'Efraimidis et Spirakis utilise des clés \(u^{1/w}\) et un tas.
:::

::: culture Une histoire des résumés probabilistes
- **Michael Rabin** (1976) et **Gary Miller** donnent le test de primalité probabiliste qui sécurise encore la génération des clés RSA ; Rabin et **Richard Karp** publient leur recherche de motifs en 1987.
- **Donald Knuth, James Morris et Vaughan Pratt** publient KMP en 1977 (Morris l'avait implémenté dès 1970 pour un éditeur de texte).
- **Philippe Flajolet et G. Nigel Martin** (1985) inventent le comptage probabiliste ; HyperLogLog (Flajolet, Fusy, Gandouet, Meunier, 2007) en est l'aboutissement.
- **Andrei Broder** (1997) invente MinHash pour dédoublonner le web d'AltaVista ; **Graham Cormode et S. Muthukrishnan** publient Count-Min en 2005 ; **David Karger et al.** (1997) le hachage cohérent, à l'origine d'Akamai.
- **Jeffrey Vitter** (1985) analyse le reservoir sampling (algorithme R, attribué à Alan Waterman).

Ressources : [Redis — structures probabilistes (HyperLogLog, Count-Min, Bloom)](https://redis.io/docs/latest/develop/data-types/probabilistic/), [Mining of Massive Datasets — Leskovec, Rajaraman, Ullman (livre libre)](http://www.mmds.org/), [Apache DataSketches](https://datasketches.apache.org/).
:::

## Synthèse

| Problème | Algorithme | Mémoire | Garantie |
| --- | --- | --- | --- |
| k-ième élément, médiane | quickselect | \(O(1)\) en plus | exact, \(O(n)\) attendu |
| échantillon uniforme d'un flux | reservoir sampling | \(O(k)\) | probabilité exacte \(k/n\) |
| fréquences | Count-Min | \(O(\frac1\varepsilon\ln\frac1\delta)\) | surestime d'au plus \(\varepsilon N\) avec prob. \(1-\delta\) |
| nombre de distincts | HyperLogLog | \(m\) registres (Ko) | erreur ≈ \(1{,}04/\sqrt m\) |
| similarité de Jaccard | MinHash (+ LSH) | \(k\) entiers par document | erreur ≈ \(\sqrt{J(1-J)/k}\) |
| répartition stable | hachage cohérent | anneau | ≈ \(1/(N+1)\) clés déplacées |
| recherche de motif | KMP, Rabin-Karp | \(O(m)\) | \(O(n + m)\) |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/4-structures-avancees|Structures de données avancées — union-find, arbres de Fenwick et de segments, tries, caches, filtres de Bloom]]
- **Suivant** : [[Cours/algo/md/6-graphes-data|Graphes pour la data — PageRank, centralités, communautés et triangles]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Liens** : [[Cours/big-data/md/4-streaming|Big Data — streaming]] · [[Cours/mathematiques/md/module-3-probabilites|Mathématiques — Probabilités]]
