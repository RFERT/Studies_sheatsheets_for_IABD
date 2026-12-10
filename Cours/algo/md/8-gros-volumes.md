---
title: Algorithmique des gros volumes — hiérarchie mémoire, tri externe, jointures et MapReduce
subtitle: Quand les données ne tiennent plus en mémoire, on ne compte plus les opérations mais les lectures de blocs et les octets qui traversent le réseau.
domains: BIG DATA, DATA
tags: big data, hiérarchie mémoire, latences, localité, cache, modèle à mémoire externe, I/O, blocs, tri externe, fusion k-voies, heapq.merge, stockage en colonnes, Parquet, jointure par hachage, grace hash join, sort-merge join, broadcast join, MapReduce, shuffle, combiner, partitionnement, déséquilibre, salage, top-k distribué, Spark
niveau: Avancé (3e année)
duree: 110 min
objectifs: Raisonner avec la **hiérarchie mémoire** et le **modèle à mémoire externe** (coût en blocs \(N/B\)) ; trier des données plus grandes que la RAM par **tri externe** et calculer son nombre de passes ; comparer jointures **par hachage**, **tri-fusion** et **broadcast** ; écrire un algorithme dans le modèle **MapReduce** (map, combiner, shuffle, reduce) ; diagnostiquer et corriger un **déséquilibre** de clés (salage) ; distribuer un top-k correctement.
---

::: goal Prérequis
- **Module 1** : tri fusion, tables de hachage. **Module 2** : tas (`heapq`). **Module 6** : résumés de flux, hachage cohérent.
- **Big Data** : HDFS, MapReduce et Spark (le vocabulaire suffit : ce module explique les **algorithmes** qu'ils exécutent).
:::

## 1. Changer d'unité de coût

### 1.1 La hiérarchie mémoire

Ordres de grandeur actuels (ils varient selon le matériel, seuls les **rapports** comptent) :

| Accès | Latence typique | Rapport avec un cycle CPU |
| --- | --- | --- |
| registre, cache L1 | ~1 ns | ×1 |
| cache L3 | ~10 à 40 ns | ×10 à ×40 |
| RAM | ~100 ns | ×100 |
| SSD NVMe (lecture aléatoire) | ~20 à 100 µs | ×10⁴ à ×10⁵ |
| réseau dans un datacenter (aller-retour) | ~0,5 ms | ×5·10⁵ |
| disque dur (déplacement de la tête) | ~5 à 10 ms | ×10⁷ |

Deux leçons :

1. Une donnée lue sur disque ou à travers le réseau coûte autant que **des millions** d'opérations en mémoire : on optimise d'abord les **entrées-sorties** (I/O), pas le calcul.
2. Chaque niveau transfère des **blocs** (ligne de cache de 64 octets, page de 4 Ko, bloc HDFS de 128 Mo) : lire séquentiellement des données **contiguës** est bien plus rapide que de sauter partout. C'est la **localité**.

### 1.2 Le modèle à mémoire externe

Aggarwal et Vitter (1988) modélisent ce coût avec trois paramètres : \(N\) éléments à traiter, une mémoire rapide de \(M\) éléments, des blocs de \(B\) éléments. On compte les **transferts de blocs** :

| Opération | Coût en I/O |
| --- | --- |
| parcourir (*scan*) | \(\dfrac{N}{B}\) |
| trier | \(\dfrac{N}{B} \log_{M/B} \dfrac{N}{B}\) |
| chercher dans un B-arbre | \(\log_B N\) |
| \(N\) accès aléatoires | jusqu'à \(N\) |

La base du logarithme, \(M/B\), est énorme en pratique : trier des téraoctets ne demande que **2 ou 3 passes** sur les données. À l'inverse, un algorithme qui fait \(N\) accès aléatoires (une table de hachage plus grande que la RAM, un parcours de liste chaînée sur disque) est catastrophique.

### 1.3 Stockage en lignes ou en colonnes

Une table de \(10^8\) lignes et 50 colonnes de 8 octets. Une requête analytique n'utilise que 2 colonnes :

```python
lignes, colonnes, octets = 10**8, 50, 8
lu_lignes = lignes * colonnes * octets          # stockage en lignes : on lit tout
lu_colonnes = lignes * 2 * octets               # stockage en colonnes : seulement 2 colonnes
print(f"{lu_lignes / 1e9:.0f} Go contre {lu_colonnes / 1e9:.1f} Go (x{lu_lignes / lu_colonnes:.0f})")
# 40 Go contre 1.6 Go (x25)
```

C'est la raison d'être des formats **en colonnes** (Parquet, ORC) et des moteurs analytiques (DuckDB, ClickHouse, BigQuery, Polars) : moins d'octets lus, et des colonnes homogènes qui se **compressent** très bien (encodage par dictionnaire, par plages). Les bases transactionnelles (PostgreSQL, MySQL) restent en lignes : elles lisent et écrivent des lignes entières.

## 2. Le tri externe

**Problème** : trier un fichier de 1 To avec 16 Go de RAM. L'algorithme, dérivé du tri fusion :

1. **Formation des séquences** (*runs*) : lire des morceaux de la taille de la mémoire, les trier en RAM, les écrire sur disque.
2. **Fusion k-voies** : fusionner les \(k\) séquences en même temps avec un **tas** qui contient la tête de chaque séquence. Chaque élément sort du tas en \(O(\log k)\), et chaque séquence est lue **séquentiellement**.

```python
import heapq, os, random, tempfile

def tri_externe(chemin_entree, chemin_sortie, memoire):
    """Trie un fichier d'entiers (un par ligne) en ne gardant que `memoire` lignes en RAM."""
    dossier = tempfile.mkdtemp()
    sequences = []
    with open(chemin_entree) as f:
        while True:
            bloc = [int(l) for _, l in zip(range(memoire), f)]     # 1) lire un morceau
            if not bloc:
                break
            bloc.sort()                                            #    le trier en mémoire
            nom = os.path.join(dossier, f"run{len(sequences)}.txt")
            with open(nom, "w") as g:
                g.writelines(f"{x}\n" for x in bloc)               #    l'écrire sur disque
            sequences.append(nom)
    fichiers = [open(nom) for nom in sequences]
    with open(chemin_sortie, "w") as out:                          # 2) fusion k-voies par tas
        out.writelines(f"{x}\n" for x in heapq.merge(*((int(l) for l in f) for f in fichiers)))
    for f in fichiers:
        f.close()
    return len(sequences)

rnd = random.Random(42)
donnees = [rnd.randrange(10**9) for _ in range(200_000)]
entree = os.path.join(tempfile.mkdtemp(), "entree.txt")
with open(entree, "w") as f:
    f.writelines(f"{x}\n" for x in donnees)
sortie = entree.replace("entree", "sortie")
nb = tri_externe(entree, sortie, memoire=25_000)
with open(sortie) as f:
    resultat = [int(l) for l in f]
print(nb, "séquences ;", resultat == sorted(donnees))
# 8 séquences ; True
```

`heapq.merge` est exactement la fusion k-voies : il est **paresseux** (un générateur) et ne garde en mémoire qu'un élément par séquence.

### Combien de passes ?

Avec \(M\) octets de mémoire et des tampons d'entrée de taille \(b\), on peut fusionner jusqu'à \(k \approx M / b\) séquences d'un coup. Pour 1 To et 16 Go de RAM :

```python
from math import ceil, log
N, M, tampon = 1e12, 16e9, 64e6                 # 1 To, 16 Go, tampons de 64 Mo par séquence
sequences = ceil(N / M)                         # séquences triées produites par la passe 1
k = int(M / tampon)                             # séquences fusionnables d'un coup
passes_fusion = ceil(log(sequences, k)) if sequences > 1 else 0
print(sequences, k, passes_fusion, f"{2 * N * (1 + passes_fusion) / 1e12:.0f} To d'I/O")
# 63 250 1 4 To d'I/O
```

63 séquences, fusionnées en **une seule** passe (on peut en fusionner 250) : 2 passes au total, chacune lisant et écrivant 1 To, soit 4 To d'I/O, quelle que soit la complexité en \(O(N \log N)\) des comparaisons. C'est le schéma du tri de Hadoop et de Spark, et celui que les bases de données utilisent quand un `ORDER BY` déborde de la mémoire (le plan d'exécution PostgreSQL affiche alors `Sort Method: external merge`).

::: quiz Quiz 9.1 — Le coût qui compte
Un tri externe de 1 To, en 2 passes, sur un disque qui lit et écrit à 500 Mo/s séquentiellement. Ordre de grandeur de la durée ?
- [ ] Quelques secondes
- [ ] Une minute
- [x] Environ 2 heures
- [ ] Plusieurs jours
> 4 To d'I/O à 500 Mo/s = 8 000 s, soit environ 2 h 15. Le temps CPU des comparaisons est négligeable à côté. Pour aller plus vite, on parallélise les disques et les machines (c'est le principe des records du *Sort Benchmark*) : 100 machines diviseraient ce temps par environ 100.
:::

## 3. Les jointures

Joindre une table de commandes (\(|R|\) lignes) et une table de clients (\(|S|\) lignes) sur `client_id`. Trois algorithmes, que tout moteur SQL ou Spark choisit automatiquement selon les tailles.

```python
commandes = [(1, "A", 30), (2, "B", 12), (3, "A", 7), (4, "C", 50), (5, "D", 9)]   # (id, client, montant)
clients = [("A", "Lyon"), ("B", "Paris"), ("C", "Lille")]                         # (client, ville)

def jointure_hachage(R, S):
    """Construire une table de hachage sur la plus PETITE relation, puis sonder avec l'autre."""
    index = {}
    for c, ville in S:                              # construction : O(|S|)
        index.setdefault(c, []).append(ville)
    return [(i, c, m, v) for i, c, m in R for v in index.get(c, [])]   # sondage : O(|R|)

def jointure_tri_fusion(R, S):
    """Trier les deux relations sur la clé, puis les parcourir en parallèle (deux pointeurs)."""
    R, S = sorted(R, key=lambda r: r[1]), sorted(S)
    i = j = 0
    res = []
    while i < len(R) and j < len(S):
        if R[i][1] < S[j][0]:
            i += 1
        elif R[i][1] > S[j][0]:
            j += 1
        else:
            k = j                                   # toutes les lignes de S ayant cette clé
            while k < len(S) and S[k][0] == R[i][1]:
                res.append((*R[i], S[k][1]))
                k += 1
            i += 1
    return res

print(sorted(jointure_hachage(commandes, clients)) == sorted(jointure_tri_fusion(commandes, clients)))
print(sorted(jointure_hachage(commandes, clients)))
# True
# [(1, 'A', 30, 'Lyon'), (2, 'B', 12, 'Paris'), (3, 'A', 7, 'Lyon'), (4, 'C', 50, 'Lille')]
```

| Algorithme | Coût (en mémoire) | Quand |
| --- | --- | --- |
| **Hachage** | \(O(\lvert R\rvert + \lvert S\rvert)\) | la petite table tient en mémoire ; égalité uniquement |
| **Tri-fusion** | \(O(\lvert R\rvert\log \lvert R\rvert + \lvert S\rvert \log \lvert S\rvert)\), ou \(O(\lvert R\rvert + \lvert S\rvert)\) si déjà triées | données déjà triées, très grosses tables, jointures d'intervalles |
| **Boucles imbriquées** (+ index) | \(O(\lvert R\rvert \cdot \lvert S\rvert)\), ou \(O(\lvert R\rvert \log \lvert S\rvert)\) avec un index | petites tables, conditions quelconques (`<`, `LIKE`) |

### Quand rien ne tient en mémoire : le *grace hash join*

On **partitionne** les deux tables avec la **même** fonction de hachage sur la clé, en \(p\) fichiers chacune. Les lignes qui doivent se joindre tombent forcément dans la **même partition** : on joint ensuite chaque paire de partitions en mémoire. Coût : environ 3 passes sur les données.

### En distribué : *shuffle* ou *broadcast*

- **Shuffle hash join** (ou *sort-merge join* de Spark) : les deux tables sont repartitionnées sur le réseau par hachage de la clé. Tout transite par le réseau.
- **Broadcast join** : si une table est **petite** (quelques dizaines de Mo), on l'envoie en entier à chaque machine, et la grande table **ne bouge pas**. Spark le fait automatiquement sous le seuil `spark.sql.autoBroadcastJoinThreshold` (10 Mo par défaut), ou sur demande avec l'indice `broadcast(df)`.

::: quiz Quiz 9.2 — Choisir la stratégie
Spark doit joindre 2 To de transactions avec une table de 200 pays (20 Ko). Quelle stratégie ?
- [ ] Shuffle des deux tables par code pays
- [x] Broadcast de la table des pays
- [ ] Boucles imbriquées
- [ ] Trier les 2 To d'abord
> Diffuser 20 Ko à chaque machine ne coûte rien, et les 2 To restent en place. Un shuffle déplacerait 2 To sur le réseau, et le partitionnement par pays serait de plus très **déséquilibré** (quelques pays concentrent la majorité des transactions).
:::

## 4. Penser en MapReduce

### 4.1 Le modèle

Un calcul MapReduce (Dean et Ghemawat, Google, 2004) s'écrit avec deux fonctions **pures** :

- `map(enregistrement) → [(clé, valeur), …]`
- `reduce(clé, [valeurs]) → résultat`

Entre les deux, le système fait le **shuffle** : il regroupe toutes les valeurs d'une même clé sur le même réducteur, en partitionnant par `hash(clé) mod R`. Spark généralise le modèle (étapes en mémoire, graphe d'opérations), mais toute opération « par clé » (`groupBy`, `join`, `distinct`) y déclenche un shuffle, l'étape la plus coûteuse.

```python
from collections import defaultdict

def mapreduce(entrees, map_f, reduce_f, R=3, combine_f=None):
    """Simulateur : chaque entrée = le morceau de données d'un mappeur."""
    partitions = [defaultdict(list) for _ in range(R)]
    echanges = 0
    for morceau in entrees:                              # un mappeur par morceau
        sortie = defaultdict(list)
        for rec in morceau:
            for k, v in map_f(rec):
                sortie[k].append(v)
        for k, vs in sortie.items():
            if combine_f:                                # pré-agrégation locale
                vs = [combine_f(k, vs)]
            for v in vs:
                partitions[hash(k) % R][k].append(v)     # shuffle vers le réducteur hash(k) mod R
                echanges += 1
    resultat = {k: reduce_f(k, vs) for p in partitions for k, vs in p.items()}
    return resultat, echanges, [sum(len(vs) for vs in p.values()) for p in partitions]

morceaux = [["le chat dort", "le chien dort"], ["le chat mange", "un chat dort"]]
compter_map = lambda ligne: [(mot, 1) for mot in ligne.split()]
somme = lambda k, vs: sum(vs)
sans, e1, _ = mapreduce(morceaux, compter_map, somme)
avec, e2, _ = mapreduce(morceaux, compter_map, somme, combine_f=somme)
print(dict(sorted(sans.items())), sans == avec)
print(e1, "échanges sans combiner,", e2, "avec")
# {'chat': 3, 'chien': 1, 'dort': 3, 'le': 3, 'mange': 1, 'un': 1}
# 12 échanges sans combiner, 9 avec
```

::: why Quand a-t-on le droit d'utiliser un *combiner* ?
Le combiner applique la réduction **localement** avant le shuffle. C'est correct seulement si la réduction est **associative** et **commutative** (un **monoïde** commutatif, voir le cours de programmation fonctionnelle) : somme, max, min, comptage, union d'ensembles, fusion de sketches HyperLogLog. La **moyenne** ne l'est pas directement : on transporte le couple (somme, nombre) et on divise à la fin.
:::

### 4.2 Le déséquilibre des clés et le salage

Si une clé est très fréquente (un pays, un utilisateur « robot », la valeur `NULL`), tout son volume arrive sur **un seul** réducteur, qui travaille pendant que les autres attendent : c'est le problème des **traînards** (*stragglers*). Remède classique : le **salage** (*salting*). On ajoute un suffixe aléatoire à la clé, on agrège en deux étapes (par clé salée, puis par clé d'origine).

```python
import random

rnd = random.Random(0)
evenements = [("FR", 1)] * 9_000 + [(p, 1) for p in rnd.choices(["BE", "CH", "CA", "SN", "MA"], k=1_000)]
morceaux = [evenements[i::4] for i in range(4)]
ident = lambda rec: [rec]
_, _, charge = mapreduce(morceaux, ident, somme, R=4)
print("sans salage :", charge)

sel = 8
saler = lambda rec: [((rec[0], rnd.randrange(sel)), rec[1])]          # étape 1 : clé salée
etape1, _, charge1 = mapreduce(morceaux, saler, somme, R=4)
etape2, _, _ = mapreduce([list(etape1.items())], lambda kv: [(kv[0][0], kv[1])], somme, R=4)
print("avec salage :", charge1, "| FR =", etape2["FR"])
# Exemple de sortie (la répartition exacte varie, voir l'encart suivant) :
# sans salage : [400, 9000, 213, 387]
# avec salage : [3501, 2573, 1363, 2563] | FR = 9000
```

Sans salage, un réducteur porte 90 % du travail. Avec 8 sels, la clé « FR » est éclatée sur tous les réducteurs, et la seconde étape (qui ne traite que 8 sous-totaux par pays) reconstitue bien le total de 9 000.

::: warn `hash` et reproductibilité
En Python, `hash()` des chaînes est **aléatoire d'un lancement à l'autre** (variable `PYTHONHASHSEED`, une protection contre certaines attaques). La répartition exacte ci-dessus change donc à chaque exécution, mais pas sa forme : sans salage, un réducteur reçoit au moins les 9 000 événements « FR » sur 10 000. Les systèmes distribués utilisent des fonctions de hachage **déterministes** (Murmur3 dans Spark), pour que toutes les machines s'accordent.
:::

### 4.3 Le top-k distribué

Trouver les 10 produits les plus vendus parmi des milliards de ventes réparties sur 100 machines :

1. agréger les ventes **par produit** (shuffle par produit : un produit n'est compté que sur une machine) ;
2. chaque machine calcule son **top-10 local** avec un tas ;
3. un coordinateur fusionne les 100 × 10 candidats.

L'étape 3 est correcte : un produit du top-10 global est forcément dans le top-10 de **sa** machine (s'il était dépassé par 10 produits sur sa machine, il le serait aussi globalement). Attention, l'étape 1 est indispensable : sans elle, un produit vendu un peu partout pourrait n'être dans **aucun** top local tout en étant premier globalement.

```python
import heapq
from collections import Counter

rnd = random.Random(1)
ventes = [f"p{int(rnd.paretovariate(1.2))}" for _ in range(100_000)]
machines = defaultdict(Counter)
for v in ventes:
    machines[hash(v) % 8][v] += 1                               # 1) agrégation par produit (shuffle)
candidats = [kv for c in machines.values() for kv in heapq.nlargest(5, c.items(), key=lambda kv: kv[1])]
top = heapq.nlargest(5, candidats, key=lambda kv: kv[1])        # 3) fusion des tops locaux
print(top == Counter(ventes).most_common(5))
# True
```

::: exo Exercice 1 — Écrire un index inversé en MapReduce
Entrée : des documents `(id, texte)`. Sortie : pour chaque mot, la liste **triée** des identifiants de documents qui le contiennent. Écris `map_f` et `reduce_f` pour le simulateur ci-dessus. Peut-on utiliser un combiner ?
?? Voir la solution
```python
docs = [[(1, "le chat dort"), (2, "le chien")], [(3, "chat et chien")]]
index_map = lambda doc: [(mot, doc[0]) for mot in set(doc[1].split())]   # set : un mot compté une fois par document
index_reduce = lambda mot, ids: sorted(set(ids))
index, _, _ = mapreduce(docs, index_map, index_reduce)
print(dict(sorted(index.items())))
# {'chat': [1, 3], 'chien': [2, 3], 'dort': [1], 'et': [3], 'le': [1, 2]}
```
Oui : l'union d'ensembles est associative et commutative. Le combiner renvoie alors une liste d'identifiants, et le reduce doit **aplatir** des listes de listes, donc il faut l'adapter. C'est la structure de base de tout moteur de recherche (Lucene, Elasticsearch) : la liste des documents d'un mot s'appelle une *posting list*.
:::

::: exo Exercice 2 — Diagnostiquer un job Spark lent
Un `groupBy("user_id").agg(...)` sur 3 To tourne 2 heures. L'interface Spark montre 199 tâches finies en 4 minutes et une dernière qui tourne depuis 1 h 50. Diagnostic et deux remèdes ?
?? Voir la solution
**Diagnostic** : un déséquilibre de clé. Un `user_id` concentre une énorme part des lignes (souvent `NULL`, `0`, un compte de test ou un robot), et toute sa charge va à une seule tâche.

**Remèdes** :
1. Vérifier les fréquences (`df.groupBy("user_id").count().orderBy(desc("count"))`) et **filtrer ou traiter à part** les clés aberrantes (les `NULL`, par exemple).
2. **Saler** la clé et agréger en deux étapes, si l'agrégation est un monoïde.
3. Pour une jointure déséquilibrée, activer l'**AQE** de Spark (`spark.sql.adaptive.skewJoin.enabled`), qui découpe automatiquement les partitions trop grosses, ou diffuser (*broadcast*) la petite table.
:::

::: culture Repères historiques
- **1945** — John von Neumann décrit le tri fusion, qui deviendra le tri **externe** des bandes magnétiques ; **1973** — Donald Knuth consacre une large partie du volume 3 de *The Art of Computer Programming* au tri sur bandes.
- **1972** — Rudolf Bayer et Edward McCreight inventent les **B-arbres**, pensés pour minimiser les accès disque.
- **1988** — Alok Aggarwal et Jeffrey Vitter publient le **modèle à mémoire externe**.
- **1985** — Jim Gray lance les bancs d'essai de tri ; le *Sort Benchmark* compare toujours les records de tri de grands volumes (sortbenchmark.org).
- **2004** — Jeffrey Dean et Sanjay Ghemawat publient **MapReduce** ; **2006** — Hadoop ; **2010-2012** — Matei Zaharia crée **Spark** (RDD) à Berkeley.
- **2010** — Google décrit **Dremel**, l'ancêtre de BigQuery et l'inspiration de **Parquet** (2013).
- Ressources : [Latency numbers every programmer should know](https://colin-scott.github.io/personal_website/research/interactive_latency.html) · [Article MapReduce (OSDI 2004)](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/) · [Mining of Massive Datasets, chap. 2](http://www.mmds.org/) · [Spark : réglage des performances (AQE)](https://spark.apache.org/docs/latest/sql-performance-tuning.html)
:::

## Synthèse

::: note À retenir
- Hors mémoire, on compte les **blocs transférés** : scan \(N/B\), tri \(\frac NB \log_{M/B}\frac NB\) (2 à 3 passes en pratique) ; les accès **aléatoires** sont l'ennemi.
- **Colonnes** (Parquet) pour l'analytique : on ne lit que les colonnes utiles, et elles se compressent bien.
- **Tri externe** : séquences triées en RAM, puis fusion k-voies par tas (`heapq.merge`).
- **Jointures** : hachage (petite table en mémoire), tri-fusion (données triées, très gros volumes), *grace hash join* (partitionner d'abord), **broadcast** en distribué si une table est petite.
- **MapReduce** : map pur, shuffle par `hash(clé) mod R`, reduce ; **combiner** seulement pour un monoïde commutatif ; **salage** contre les clés déséquilibrées ; top-k distribué = agréger par clé, top-k locaux, fusion.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/7-voisins-vectoriel|Plus proches voisins et recherche vectorielle — k-d tree, LSH, HNSW, IVF et quantification]]
- **Suivant** : [[Cours/algo/md/9-optimisation-heuristiques|Optimisation et heuristiques — approximation, recherche locale, recuit simulé, algorithmes génétiques et programmation linéaire]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Big Data** : [[Cours/big-data/md/1-hadoop-mapreduce|Hadoop — HDFS, MapReduce et YARN]] · [[Cours/big-data/md/2-spark|Apache Spark et PySpark]] · [[Cours/big-data/md/3-stockage|Stocker à grande échelle — data lake, formats et NoSQL]] · [[Cours/prog-fonctionnelle/md/6-fp-data|Module 6 — La programmation fonctionnelle au service de la data]]
