---
title: Examen final — Algorithmique
subtitle: 24 questions et 3 exercices de synthèse sur les 10 modules, avec un diagnostic pour savoir quoi réviser.
domains: DATA, BIG DATA, IA
tags: examen, révision, complexité, tris, invariants, arbres, graphes, Dijkstra, Bellman-Ford, arbre couvrant, programmation dynamique, glouton, union-find, Bloom, HyperLogLog, PageRank, intermédiarité, recherche vectorielle, HNSW, tri externe, MapReduce, approximation, recuit simulé, programmation linéaire
niveau: Avancé (3e année)
duree: 90 min
objectifs: Vérifier la maîtrise de l'ensemble du cours, des fondamentaux (complexité, preuves, structures, graphes, DP) aux algorithmes de la data à grande échelle (graphes de réseaux, recherche vectorielle, gros volumes, optimisation). Objectif : **au moins 18/24** avant de passer à la suite.
---

## Mode d'emploi

Réponds aux 24 questions **sans regarder le cours**, en notant tes réponses, puis corrige-toi avec les explications. Fais ensuite les 3 exercices de synthèse, qui mélangent plusieurs modules. Le tableau final t'indique quels modules relire selon tes erreurs.

## Partie 1 — Questions

Code de la question 1 :

```python
def paires(v):
    n = 0
    for i in range(len(v)):
        for j in range(i + 1, len(v)):
            n += v[i] == v[j]
    return n
```

::: quiz Question 1
Quelle est la complexité de `paires(v)`, avec \(n\) = `len(v)` ?
- [ ] \(O(n)\)
- [ ] \(O(n \log n)\)
- [x] \(O(n^2)\)
- [ ] \(O(2^n)\)
> La boucle interne fait \(n - 1, n - 2, \dots, 0\) tours : \(n(n-1)/2\) au total, soit \(O(n^2)\). Avec un `Counter`, on compterait les paires égales en \(O(n)\) : \(\sum_x \binom{c_x}{2}\) (module 1).
:::

::: quiz Question 2
Dans une dichotomie sur l'intervalle fermé `[g, d]`, que se passe-t-il si on écrit `g = m` au lieu de `g = m + 1` ?
- [ ] Rien, c'est équivalent
- [ ] On rate le premier élément
- [x] La boucle peut ne jamais s'arrêter : le variant \(d - g + 1\) ne diminue plus quand \(d = g + 1\)
- [ ] La complexité devient \(O(n)\)
> Quand \(d = g + 1\), \(m = g\), et `g = m` ne change rien : boucle infinie. Le **variant** doit diminuer strictement à chaque tour (module 1).
:::

::: quiz Question 3
Pourquoi le tri par base (radix) exige-t-il un tri **stable** pour chaque chiffre ?
- [ ] Pour économiser de la mémoire
- [x] Pour que l'ordre obtenu sur les chiffres de poids faible survive quand deux nombres ont le même chiffre de poids fort
- [ ] Parce que Python l'impose
- [ ] Pour atteindre \(O(n \log n)\)
> On trie du chiffre le moins significatif au plus significatif. Une passe instable mélangerait 24 et 21 lorsqu'elle traite les dizaines, et détruirait le travail de la passe des unités (module 1).
:::

::: quiz Question 4
Garder les 100 plus grandes valeurs d'un flux de \(n = 10^9\) nombres avec un tas min de taille 100 coûte :
- [ ] \(O(n \log n)\) en temps et \(O(n)\) en mémoire
- [x] \(O(n \log 100)\) en temps et \(O(100)\) en mémoire
- [ ] \(O(n)\) en temps et \(O(n)\) en mémoire
- [ ] \(O(100 \log n)\) en temps
> Chaque élément est comparé à la racine (le plus petit des 100 meilleurs) et, au besoin, la remplace en \(O(\log 100)\). Le flux n'est jamais stocké (module 2).
:::

::: quiz Question 5
Pour **évaluer** un arbre d'expression arithmétique, quel parcours utiliser ?
- [ ] Préfixe
- [ ] Infixe
- [x] Suffixe
- [ ] En largeur
> Il faut connaître la valeur des deux opérandes **avant** d'appliquer l'opérateur : gauche, droite, puis nœud. Le parcours infixe sert à lire un ABR dans l'ordre trié (module 2).
:::

::: quiz Question 6
Un graphe orienté contient des arêtes de poids négatif mais aucun cycle. Quel algorithme donne les plus courts chemins depuis une source le plus efficacement ?
- [ ] Dijkstra
- [ ] Bellman-Ford
- [x] Une relaxation des arêtes dans l'ordre topologique, en \(O(n + m)\)
- [ ] Floyd-Warshall
> Sans cycle, l'ordre topologique garantit qu'un sommet est traité après tous ses prédécesseurs : une seule relaxation par arête suffit, même avec des poids négatifs. Bellman-Ford marcherait aussi, mais en \(O(nm)\) ; Dijkstra peut se tromper avec des poids négatifs (module 3).
:::

::: quiz Question 7
Dans l'algorithme de Kruskal, à quoi sert la structure union-find ?
- [ ] À trier les arêtes
- [x] À tester en temps quasi constant si une arête relierait deux sommets déjà connectés (et créerait donc un cycle)
- [ ] À calculer les distances
- [ ] À stocker l'arbre final
> Kruskal ajoute les arêtes par poids croissant et refuse celles qui ferment un cycle. `trouve(u) == trouve(v)` répond à cette question en \(O(\alpha(n))\) amorti (modules 3 et 5).
:::

::: quiz Question 8
Avec les pièces {1, 3, 4}, combien de pièces rend l'algorithme glouton pour 6, et combien en faut-il au minimum ?
- [ ] 2 et 2
- [x] 3 et 2
- [ ] 3 et 3
- [ ] 2 et 3
> Le glouton prend 4, puis 1, puis 1 : 3 pièces. L'optimum est 3 + 3 : 2 pièces. Sans **preuve** (par échange), un glouton n'est pas fiable ; la DP donne l'optimum (modules 2 et 4).
:::

::: quiz Question 9
Le sac à dos 0/1 se résout en \(O(n \cdot C)\) par programmation dynamique. Pourquoi ne contredit-il pas sa NP-difficulté ?
- [ ] Parce que la DP est approchée
- [x] Parce que \(C\) est une **valeur** : sa taille en bits est \(\log C\), donc \(O(nC)\) est exponentiel en la taille de l'entrée (pseudo-polynomial)
- [ ] Parce que \(n\) est petit en pratique
- [ ] Parce que la DP ne marche que pour des poids entiers
> Avec une capacité de \(2^{60}\), la DP est inutilisable alors que l'entrée ne fait que quelques centaines de bits. C'est ce qu'on appelle un algorithme **pseudo-polynomial** (module 4 et cours Combinatoire & complexité).
:::

::: quiz Question 10
Un filtre de Bloom répond « absent » pour un identifiant. Que peut-on conclure ?
- [x] L'identifiant n'a **jamais** été inséré
- [ ] Il est absent avec une probabilité d'environ 99 %
- [ ] Il a peut-être été supprimé
- [ ] Rien
> Un élément inséré a mis tous ses bits à 1 : si un seul est à 0, il n'a pas été inséré. Pas de faux négatif, mais des faux positifs possibles (et pas de suppression) (module 5).
:::

::: quiz Question 11
Tu dois répondre à des millions de requêtes « somme des ventes entre les jours \(a\) et \(b\) », alors que les ventes d'un jour sont régulièrement corrigées. Quelle structure ?
- [ ] Un tableau de préfixes cumulés recalculé à chaque correction
- [x] Un arbre de Fenwick (ou de segments) : mise à jour et somme en \(O(\log n)\)
- [ ] Un filtre de Bloom
- [ ] Un trie
> Les préfixes cumulés répondent en \(O(1)\), mais chaque correction coûte \(O(n)\). Fenwick équilibre les deux opérations en \(O(\log n)\) (module 5).
:::

::: quiz Question 12
24 serveurs ont chacun un HyperLogLog des visiteurs du jour. Comment obtenir le nombre de visiteurs **distincts** de l'ensemble ?
- [ ] Additionner les 24 estimations
- [x] Fusionner les sketches en prenant le maximum registre par registre, puis estimer
- [ ] Prendre la plus grande des 24 estimations
- [ ] C'est impossible sans les données brutes
> Additionner compterait plusieurs fois un visiteur venu sur plusieurs serveurs. Le maximum registre à registre donne exactement le sketch de l'union : c'est ce qui rend HLL si pratique en distribué (module 6).
:::

::: quiz Question 13
Reservoir sampling avec \(k = 10\) sur un flux de \(n = 1\,000\) éléments. Quelle est la probabilité que le 500ᵉ élément soit dans l'échantillon final ?
- [ ] \(10/500\)
- [x] \(10/1\,000\)
- [ ] \(1/2\)
- [ ] Elle dépend des éléments
> À son arrivée, il entre avec probabilité \(k/i = 10/500\), puis survit à chaque arrivée suivante avec probabilité \(1 - 1/j\) ; le produit télescopique donne \(k/n\). Chaque élément a la même chance : l'échantillon est uniforme (module 6).
:::

::: quiz Question 14
Pourquoi le PageRank inclut-il une téléportation de probabilité \(1 - d\) ?
- [ ] Pour accélérer le calcul
- [ ] Pour favoriser les pages récentes
- [x] Pour garantir une loi stationnaire **unique** et la convergence, même avec des pièges et des parties non connectées
- [ ] Pour que la somme dépasse 1
> Sans téléportation, un groupe de pages qui ne pointent qu'entre elles aspirerait tout le rang, et un graphe non connexe aurait plusieurs solutions. La téléportation rend la chaîne de Markov irréductible et apériodique (module 7).
:::

::: quiz Question 15
Dans un réseau de comptes bancaires, un compte a seulement 3 contacts, mais il relie deux groupes qui n'ont aucun autre lien. Quelle mesure le fait ressortir ?
- [ ] Le degré
- [x] L'intermédiarité (Brandes)
- [ ] Le coefficient de clustering (élevé)
- [ ] Le nombre de triangles
> Tous les plus courts chemins entre les deux groupes passent par lui : son intermédiarité est très élevée malgré un faible degré. Son clustering est au contraire **faible** (ses voisins ne se connaissent pas) (module 7).
:::

::: quiz Question 16
Les embeddings sont normalisés (\(\lVert x \rVert = 1\)). Le plus proche voisin au sens euclidien et le plus similaire au sens du cosinus sont :
- [x] Toujours le même vecteur, car \(\lVert x - q \rVert^2 = 2 - 2\cos(x, q)\)
- [ ] Différents en général
- [ ] Le même seulement en dimension 2
- [ ] Le même seulement si \(q\) est dans l'index
> Pour des vecteurs unitaires, la distance euclidienne est une fonction **décroissante** du cosinus : minimiser l'une revient à maximiser l'autre (module 8).
:::

::: quiz Question 17
Une recherche gloutonne dans un graphe des 12 plus proches voisins retrouve moins de 5 % des vrais voisins, sur des données en amas. Quelle est la cause la plus probable ?
- [ ] `ef` est trop grand
- [x] Le graphe est découpé en îlots (un par amas) : il manque des liens longs, ce que NSW et HNSW apportent
- [ ] Les vecteurs ne sont pas triés
- [ ] La dimension est trop faible
> Les voisins d'un point sont presque tous dans son amas : la marche ne peut pas quitter l'amas du point d'entrée. NSW crée des liens longs par insertion incrémentale ; HNSW ajoute des couches hiérarchiques (module 8).
:::

::: quiz Question 18
Trier 2 To avec 32 Go de RAM par tri externe, en fusionnant jusqu'à 250 séquences à la fois. Combien de passes complètes sur les données ?
- [ ] 1
- [x] 2 : une passe pour créer environ 63 séquences triées, une passe de fusion
- [ ] \(\log_2 63 \approx 6\)
- [ ] 63
> \(2\,000 / 32 \approx 63\) séquences, toutes fusionnables d'un coup (\(63 \le 250\)). La base du logarithme, \(M/B\), est si grande que 2 ou 3 passes suffisent presque toujours (module 9).
:::

::: quiz Question 19
On veut la **moyenne** des montants par client en MapReduce, avec un combiner pour réduire le shuffle. Que doit émettre le combiner ?
- [ ] La moyenne locale
- [x] Le couple (somme, nombre), que le reduce additionne avant de diviser
- [ ] La liste complète des montants
- [ ] Rien : un combiner est interdit pour une moyenne
> La moyenne des moyennes est fausse si les groupes n'ont pas la même taille. Le couple (somme, nombre) forme un **monoïde** commutatif : on peut le combiner localement en toute sécurité (module 9).
:::

::: quiz Question 20
Spark joint 5 To de logs avec une table de 3 000 produits (300 Ko). Quelle stratégie ?
- [ ] Shuffle des deux tables par identifiant de produit
- [x] Broadcast de la table des produits
- [ ] Trier les 5 To d'abord
- [ ] Boucles imbriquées
> On envoie 300 Ko à chaque machine et les 5 To restent en place. Un shuffle déplacerait 5 To sur le réseau, avec en plus un risque de déséquilibre sur les produits populaires (module 9).
:::

::: quiz Question 21
L'algorithme « prendre les deux extrémités d'une arête non couverte » produit une couverture par sommets de taille 14. Que sait-on de l'optimum \(OPT\) ?
- [ ] \(OPT = 14\)
- [x] \(7 \le OPT \le 14\)
- [ ] \(OPT \le 7\)
- [ ] \(OPT \ge 28\)
> L'algorithme a choisi 7 arêtes disjointes ; toute couverture contient au moins une extrémité de chacune : \(OPT \ge 7\). Et la solution trouvée est réalisable : \(OPT \le 14\) (module 10).
:::

::: quiz Question 22
Recuit simulé : un mouvement dégrade le coût de \(\Delta = 2\) alors que la température vaut \(T = 1\). Avec quelle probabilité est-il accepté ?
- [ ] 0
- [x] \(e^{-2} \approx 0{,}135\)
- [ ] \(1/2\)
- [ ] 1
> Le critère de Metropolis accepte une dégradation avec probabilité \(e^{-\Delta/T}\). Plus \(T\) baisse, plus cette probabilité tend vers 0 : l'algorithme finit en pure descente (module 10).
:::

::: quiz Question 23
Un PLNE de **minimisation** de coûts a une relaxation continue de valeur 820 ; le solveur a trouvé une solution entière de coût 850. Quel est l'écart relatif maximal (*gap*) à l'optimum ?
- [ ] 0 %
- [x] Environ 3,5 % : \(820 \le OPT \le 850\)
- [ ] 30 %
- [ ] On ne peut rien dire
> En minimisation, la relaxation est une borne **inférieure** et toute solution entière une borne supérieure : \((850 - 820)/850 \approx 3{,}5\) % (module 10).
:::

::: quiz Question 24
Tu dois repérer les **quasi-doublons** parmi 50 millions de descriptions de produits (similarité de Jaccard sur des ensembles de mots). Quelle approche ?
- [ ] Comparer toutes les paires
- [ ] Trier les descriptions
- [x] MinHash pour résumer chaque description, puis LSH par bandes pour ne comparer que les candidats
- [ ] Un filtre de Bloom
> Comparer toutes les paires coûte \(\approx 1{,}25 \cdot 10^{15}\) comparaisons. MinHash estime le Jaccard, et la LSH ne fait se rencontrer que les paires probablement similaires (modules 6 et 8).
:::

## Partie 2 — Exercices de synthèse

::: exo Synthèse 1 — Recommander des articles similaires
Un site de presse possède 5 millions d'articles, chacun représenté par un embedding de dimension 768. Pour chaque article lu, il faut afficher 5 articles proches **en moins de 20 ms**, et le site publie 20 000 nouveaux articles par jour. Propose une architecture algorithmique, chiffre la mémoire, et indique comment tu mesures la qualité.
?? Voir la solution
**Mémoire** : \(5 \cdot 10^6 \times 768 \times 4\) octets \(\approx 15{,}4\) Go en `float32` : cela tient en RAM sur un serveur correct, ou environ 3,8 Go en `int8`.
```python
print(round(5e6 * 768 * 4 / 1e9, 1), round(5e6 * 768 / 1e9, 1))   # 15.4 3.8
```
**Index** : un **HNSW** (vecteurs normalisés, produit scalaire), car il gère bien les **insertions** continues de nouveaux articles, contrairement à un IVF qu'il faudrait réentraîner. On règle `efSearch` pour tenir la latence.

**Qualité** : rappel@5 mesuré contre la **force brute** sur un échantillon de requêtes réelles, tracé en fonction de la latence. On ajoute ensuite une évaluation métier (taux de clic), car un bon rappel sur de mauvais embeddings ne sert à rien.

**Détails** : exclure l'article lui-même et ses quasi-doublons (dépêches reprises, détectées par MinHash), et éventuellement filtrer par date ou par langue.
:::

::: exo Synthèse 2 — Composantes et fusion de comptes
Des événements « le compte \(a\) et le compte \(b\) appartiennent à la même personne » arrivent en flux (même téléphone, même carte…). Écris une structure qui maintient le **nombre de personnes distinctes** après chaque événement, et donne sa complexité. Vérifie-la sur `[(1, 2), (3, 4), (2, 3), (5, 6), (1, 4)]` avec 6 comptes.
?? Voir la solution
Un **union-find** avec compression de chemins et union par rang : chaque union réussie diminue le nombre de composantes de 1. Coût \(O(\alpha(n))\) amorti par événement, quasi constant.
```python
class UnionFind:
    def __init__(self, n):
        self.parent, self.rang, self.composantes = list(range(n)), [0] * n, n

    def trouve(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # compression (par moitiés)
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.trouve(a), self.trouve(b)
        if ra == rb:
            return False                                   # déjà la même personne
        if self.rang[ra] < self.rang[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.rang[ra] += self.rang[ra] == self.rang[rb]
        self.composantes -= 1
        return True

uf = UnionFind(7)                                         # comptes 1 à 6 (l'indice 0 reste seul)
evolution = []
for a, b in [(1, 2), (3, 4), (2, 3), (5, 6), (1, 4)]:
    uf.union(a, b)
    evolution.append(uf.composantes - 1)                  # on retire l'indice 0 inutilisé
print(evolution)   # [5, 4, 3, 2, 2]
```
Le dernier événement \((1, 4)\) ne change rien : 1 et 4 sont déjà reliés par 1-2-3-4. Un BFS recalculé à chaque événement coûterait \(O(n + m)\) par événement. En batch sur un graphe énorme, on calculerait les composantes connexes avec Spark GraphFrames (propagation du plus petit identifiant, façon Pregel).
:::

::: exo Synthèse 3 — Tournées de livraison
Une PME livre 60 clients par jour avec un seul camion, au départ de l'entrepôt. Le gérant veut « la meilleure tournée ». (a) Peut-on garantir l'optimum ? (b) Propose une méthode en plusieurs étapes avec une **borne** de qualité. (c) Comment intégrer des créneaux horaires imposés par certains clients ?
?? Voir la solution
(a) Le TSP est NP-difficile, mais 60 villes reste à la portée de solveurs exacts spécialisés (Concorde résout des instances bien plus grandes) ou d'un PLNE bien formulé. En pratique, une heuristique de très bonne qualité suffit et prend quelques millisecondes.

(b) La méthode :
1. une construction rapide (plus proche voisin, ou parcours de l'arbre couvrant minimal, qui garantit un facteur 2) ;
2. une amélioration par 2-opt, puis un recuit simulé ou des redémarrages multiples ;
3. une **borne inférieure** : le poids de l'arbre couvrant minimal (ou mieux, la borne de Held-Karp). On affiche l'écart « tournée / borne » pour savoir à quel point on est proche de l'optimum.

(c) Les créneaux horaires transforment le problème en **VRPTW** (tournées avec fenêtres de temps). Le recuit gère les contraintes par **pénalités** dans le coût, mais le plus simple est d'utiliser un solveur dédié comme OR-Tools (module de routage), qui combine construction, recherche locale guidée et contraintes. Comme toujours : mesurer sur des journées réelles, comparer à la tournée actuelle du chauffeur.
:::

## Diagnostic : quoi réviser

| Questions ratées | Notions | Module à revoir |
| --- | --- | --- |
| 1, 2, 3 | complexité, invariants, tris | [Module 1 — Complexité, structures, tris](cours.html?c=ALGO&m=complexite) |
| 4, 5 | tas, parcours d'arbres | [Module 2 — Arbres, graphes, DP](cours.html?c=ALGO&m=graphes-dp) |
| 6, 7 | plus courts chemins, arbres couvrants | [Module 3 — Graphes avancés](cours.html?c=ALGO&m=graphes) |
| 8, 9 | glouton, DP, pseudo-polynomial | [Module 4 — Paradigmes](cours.html?c=ALGO&m=paradigmes) |
| 10, 11 | Bloom, Fenwick | [Module 5 — Structures avancées](cours.html?c=ALGO&m=structures) |
| 12, 13, 24 | HyperLogLog, reservoir, MinHash | [Module 6 — Probabiliste et flux](cours.html?c=ALGO&m=probabiliste) |
| 14, 15 | PageRank, centralités | [Module 7 — Graphes pour la data](cours.html?c=ALGO&m=graphes-data) |
| 16, 17 | recherche vectorielle | [Module 8 — Plus proches voisins](cours.html?c=ALGO&m=voisins) |
| 18, 19, 20 | tri externe, MapReduce, jointures | [Module 9 — Gros volumes](cours.html?c=ALGO&m=gros-volumes) |
| 21, 22, 23 | approximation, recuit, PLNE | [Module 10 — Optimisation](cours.html?c=ALGO&m=optimisation) |

::: tip Et ensuite ?
- La théorie derrière les coûts : le cours **Combinatoire & complexité** (récurrences, théorème maître, NP-complétude).
- La version fonctionnelle de beaucoup de ces idées (récursion, plis, monoïdes pour MapReduce) : le cours **Programmation fonctionnelle (Rust)**.
- S'entraîner : [France-IOI](https://www.france-ioi.org/), [Advent of Code](https://adventofcode.com/), [Codeforces](https://codeforces.com/).
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/9-optimisation-heuristiques|Optimisation et heuristiques — approximation, recherche locale, recuit simulé, algorithmes génétiques et programmation linéaire]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Aller plus loin** : [[Cours/combinatoire-complexite/md/1-analyse-algorithmes|Analyse d'algorithmes — asymptotique, récurrences, amorti et bornes inférieures]] · [[Cours/prog-fonctionnelle/md/11-defis|Module 11 — Défis : katas et problèmes façon Advent of Code]]
