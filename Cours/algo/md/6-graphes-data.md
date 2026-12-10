---
title: Graphes pour la data — PageRank, centralités, communautés et triangles
subtitle: Les algorithmes qui classent le web, repèrent les influenceurs, détectent la fraude et préparent les réseaux de neurones sur graphes.
domains: DATA, BIG DATA, IA
tags: graphes, analyse de réseaux, PageRank, marche aléatoire, itération de la puissance, PageRank personnalisé, centralité de degré, centralité d'intermédiarité, Brandes, centralité de proximité, communautés, modularité, propagation de labels, Louvain, Leiden, triangles, coefficient de clustering, Pregel, GraphX, NetworkX, GNN
niveau: Avancé (3e année)
duree: 110 min
objectifs: Calculer le **PageRank** par itération de la puissance et expliquer son lien avec une chaîne de Markov ; mesurer l'importance d'un sommet (degré, **intermédiarité** de Brandes, proximité) ; détecter des **communautés** (propagation de labels) et juger une partition avec la **modularité** ; compter les **triangles** efficacement ; savoir comment ces calculs passent à l'échelle (Pregel, GraphX) et en quoi ils annoncent les réseaux de neurones sur graphes.
---

::: goal Prérequis
- **Module 2** : listes d'adjacence, BFS, Dijkstra. **Module 3** : composantes, flots.
- **Mathématiques** : matrices et vecteurs propres (module algèbre linéaire), probabilités (chaînes de Markov : une intuition suffit).
:::

## 1. Pourquoi des graphes en data ?

Dès qu'une donnée parle de **relations**, un tableau ne suffit plus : qui suit qui, quelle page cite quelle page, quel compte a viré de l'argent à quel autre, quel produit est acheté avec quel autre. Les questions deviennent alors :

| Question métier | Notion de graphe | Algorithme |
| --- | --- | --- |
| Quelles pages, quels comptes sont **importants** ? | centralité | PageRank, degré, intermédiarité |
| Qui fait le **pont** entre deux groupes ? | intermédiarité | Brandes |
| Quels **groupes** se forment ? | communautés | propagation de labels, Louvain / Leiden |
| Ce réseau est-il **soudé** ? | triangles, clustering | comptage de triangles |
| Que **recommander** à cet utilisateur ? | marche aléatoire biaisée | PageRank personnalisé |
| Ces comptes forment-ils un **anneau de fraude** ? | cycles, communautés denses | CFC (module 3), communautés |

On note \(n\) le nombre de sommets, \(m\) le nombre d'arêtes. Les graphes réels sont **creux** (\(m \ll n^2\)) et leurs degrés suivent souvent une loi à **queue lourde** : quelques « hubs » très connectés, une majorité de sommets peu connectés. Conséquence pratique : un algorithme en \(O(\sum_v \deg(v)^2)\) peut exploser à cause de quelques hubs, même si \(m\) reste raisonnable.

## 2. PageRank : l'importance par la marche aléatoire

### 2.1 L'intuition du surfeur aléatoire

Un surfeur part d'une page au hasard. À chaque clic, il suit un lien sortant choisi uniformément (probabilité \(d\), le **facteur d'amortissement**, typiquement 0,85) ou se **téléporte** sur une page quelconque (probabilité \(1 - d\)). Le PageRank d'une page est la **proportion du temps** que le surfeur y passe à long terme.

Une page est importante si des pages **importantes** pointent vers elle, et un lien vaut d'autant plus que la page source a **peu** de liens sortants (elle « partage » son importance entre eux).

### 2.2 La formule

\[
PR(v) = \frac{1-d}{n} + d \left( \sum_{u \to v} \frac{PR(u)}{\deg^+(u)} + \sum_{u \text{ pendant}} \frac{PR(u)}{n} \right)
\]

Un sommet **pendant** (*dangling node*) n'a aucun lien sortant : son importance est redistribuée uniformément, sinon elle « fuirait » et la somme des PageRank ne vaudrait plus 1.

### 2.3 L'itération de la puissance

On part de \(PR = 1/n\) partout et on applique la formule jusqu'à stabilisation. Chaque itération coûte \(O(n + m)\).

```python
def pagerank(liens, d=0.85, tol=1e-10, max_iter=100):
    """liens : dict sommet -> liste des sommets pointés. Renvoie (PR, nb d'itérations)."""
    noeuds = list(liens)
    n = len(noeuds)
    pr = {v: 1 / n for v in noeuds}
    for it in range(1, max_iter + 1):
        pendants = sum(pr[u] for u in noeuds if not liens[u])        # masse sans lien sortant
        nouveau = {v: (1 - d) / n + d * pendants / n for v in noeuds}
        for u in noeuds:
            for v in liens[u]:
                nouveau[v] += d * pr[u] / len(liens[u])              # u partage son rang
        ecart = sum(abs(nouveau[v] - pr[v]) for v in noeuds)        # norme L1
        pr = nouveau
        if ecart < tol:
            break
    return pr, it

liens = {"A": ["B", "C"], "B": ["C"], "C": ["A"], "D": ["C"], "E": []}
pr, it = pagerank(liens)
print({v: round(x, 3) for v, x in pr.items()}, it)
# {'A': 0.359, 'B': 0.189, 'C': 0.38, 'D': 0.036, 'E': 0.036} 45
```

C reçoit trois liens et arrive en tête. Plus surprenant : **A** (un seul lien entrant) dépasse largement **B**, parce que son unique lien vient de C, la page la plus importante, qui lui donne **tout** son rang. D et E, que personne ne cite, n'ont que la part de téléportation et de redistribution. Ces valeurs sont identiques à celles de `networkx.pagerank`.

### 2.4 Le point de vue de l'algèbre linéaire

Notons \(M\) la matrice de transition « Google » : \(M_{vu}\) est la probabilité d'aller de \(u\) à \(v\) en un clic. Elle est **stochastique** par colonnes (chaque colonne somme à 1) et, grâce à la téléportation, **strictement positive**. Le théorème de **Perron-Frobenius** garantit alors l'existence d'un unique vecteur \(PR\) positif, de somme 1, tel que :

\[
M \cdot PR = PR
\]

PageRank est donc le **vecteur propre** associé à la valeur propre 1 : c'est la loi **stationnaire** de la chaîne de Markov du surfeur. L'itération de la puissance converge à la vitesse \(d^k\) : l'erreur est divisée par environ \(1/0{,}85\) à chaque itération, d'où quelques dizaines d'itérations quelle que soit la taille du graphe.

```python
import numpy as np

noeuds = list(liens)
idx = {v: i for i, v in enumerate(noeuds)}
n, d = len(noeuds), 0.85
M = np.zeros((n, n))
for u, sortants in liens.items():
    for v in sortants or noeuds:                  # sommet pendant : vers tout le monde
        M[idx[v], idx[u]] += 1 / len(sortants or noeuds)
G = d * M + (1 - d) / n                           # matrice « Google »
valeurs, vecteurs = np.linalg.eig(G)
k = np.argmin(abs(valeurs - 1))                   # valeur propre 1
p = np.real(vecteurs[:, k])
p = p / p.sum()
print(np.round(p, 3))                             # [0.359 0.189 0.38  0.036 0.036]
```

::: why Pourquoi la téléportation est indispensable
Sans elle (\(d = 1\)), un groupe de pages qui ne pointent qu'entre elles (un « piège à araignée ») aspirerait tout le rang, et un graphe non connexe aurait **plusieurs** lois stationnaires. La téléportation rend la chaîne irréductible et apériodique : la solution est unique et l'itération converge.
:::

### 2.5 PageRank personnalisé : recommander

Si la téléportation ne renvoie pas vers une page quelconque mais **toujours vers les mêmes sommets** (les produits achetés par un client, les comptes suivis), le PageRank mesure la proximité « par marche aléatoire » à ce point de départ. C'est la base de recommandations historiques (Pinterest Pixie, Twitter « Who to Follow ») et une excellente *baseline* avant un modèle de *deep learning*.

```python
def pagerank_perso(liens, sources, d=0.85, iters=100):
    noeuds = list(liens)
    tele = {v: (1 / len(sources) if v in sources else 0) for v in noeuds}   # vecteur de téléportation
    pr = dict(tele)
    for _ in range(iters):
        pendants = sum(pr[u] for u in noeuds if not liens[u])
        nouveau = {v: (1 - d) * tele[v] + d * pendants * tele[v] for v in noeuds}
        for u in noeuds:
            for v in liens[u]:
                nouveau[v] += d * pr[u] / len(liens[u])
        pr = nouveau
    return pr

pp = pagerank_perso(liens, sources={"D"})
print({v: round(x, 3) for v, x in pp.items()})
# {'A': 0.327, 'B': 0.139, 'C': 0.384, 'D': 0.15, 'E': 0.0}
```

Vu depuis D, E n'a plus **aucune** importance : il est inaccessible depuis D.

::: quiz Quiz 7.1 — Lire un PageRank
Une page reçoit 1 000 liens provenant de pages créées automatiquement, que personne ne cite et qui contiennent chacune 500 liens. Une autre reçoit un seul lien, depuis une page très citée qui n'a que 2 liens sortants. Laquelle profite le plus de ses liens entrants ?
- [ ] La première, car 1 000 liens valent toujours plus qu'un seul
- [x] Probablement la seconde : chaque lien transmet \(PR(u)/\deg^+(u)\), et les pages automatiques ont un rang minimal divisé par 500
- [ ] Aucune, car PageRank ignore les liens entrants
- [ ] Elles sont à égalité, car la téléportation efface tout
> Chaque page automatique ne possède que le rang « plancher » \((1-d)/n\) environ, et le partage entre 500 liens. La page très citée transmet la moitié d'un rang élevé. C'est précisément ce qui rend PageRank plus robuste que le simple comptage de liens (même si les fermes de liens ont longtemps été un vrai problème pour Google).
:::

## 3. Centralités : qui est important, et pour quoi ?

« Important » n'a pas de sens absolu : cela dépend de la question. Prenons un petit réseau social non orienté, formé de deux groupes reliés par une seule amitié :

```python
from collections import defaultdict, deque

aretes = [("Ana", "Bob"), ("Ana", "Cleo"), ("Bob", "Cleo"), ("Cleo", "Dan"),
          ("Dan", "Eve"), ("Dan", "Fay"), ("Eve", "Fay"), ("Eve", "Gus"), ("Fay", "Gus")]
adj = defaultdict(set)
for u, v in aretes:
    adj[u].add(v)
    adj[v].add(u)
sommets = sorted(adj)
print({v: len(adj[v]) for v in sommets})
# {'Ana': 2, 'Bob': 2, 'Cleo': 3, 'Dan': 3, 'Eve': 3, 'Fay': 3, 'Gus': 2}
```

| Centralité | Question | Définition | Coût |
| --- | --- | --- | --- |
| **Degré** | qui a le plus de contacts directs ? | \(\deg(v)\) | \(O(n + m)\) |
| **Proximité** (*closeness*) | qui atteint vite tout le monde ? | \(\dfrac{n - 1}{\sum_u d(v, u)}\) | \(O(n(n + m))\) |
| **Intermédiarité** (*betweenness*) | qui contrôle les flux ? | part des plus courts chemins qui passent par \(v\) | \(O(nm)\) (Brandes) |
| **Vecteur propre** / PageRank | qui est relié à des gens importants ? | vecteur propre | \(O(k(n + m))\) |

Ici, le degré place Cleo à égalité avec Dan, Eve et Fay. Pourtant **Cleo et Dan** sont les seuls ponts entre les deux groupes : s'ils disparaissent, l'information ne circule plus. C'est ce que mesure l'intermédiarité.

### 3.1 L'intermédiarité et l'algorithme de Brandes

\[
C_B(v) = \sum_{s \ne v \ne t} \frac{\sigma_{st}(v)}{\sigma_{st}}
\]

où \(\sigma_{st}\) est le nombre de plus courts chemins de \(s\) à \(t\), et \(\sigma_{st}(v)\) le nombre de ceux qui passent par \(v\). Calculer naïvement tous les chemins pour toutes les paires coûte \(O(n^3)\) ou pire. **Brandes (2001)** fait un BFS par source, puis **remonte** les sommets du plus loin au plus proche en accumulant les « dépendances » :

\[
\delta_s(v) = \sum_{w \,:\, v \in \text{pred}(w)} \frac{\sigma_{sv}}{\sigma_{sw}} \bigl(1 + \delta_s(w)\bigr)
\]

```python
def intermediarite(adj):
    """Brandes, graphe non orienté non pondéré : O(n·m)."""
    cb = dict.fromkeys(adj, 0.0)
    for s in adj:
        pile, pred = [], {v: [] for v in adj}
        sigma = dict.fromkeys(adj, 0); sigma[s] = 1       # nombre de plus courts chemins
        dist = dict.fromkeys(adj, -1); dist[s] = 0
        file = deque([s])
        while file:                                        # 1) BFS en comptant les chemins
            v = file.popleft()
            pile.append(v)
            for w in adj[v]:
                if dist[w] < 0:
                    dist[w] = dist[v] + 1
                    file.append(w)
                if dist[w] == dist[v] + 1:
                    sigma[w] += sigma[v]
                    pred[w].append(v)
        delta = dict.fromkeys(adj, 0.0)
        while pile:                                        # 2) remontée, du plus loin au plus proche
            w = pile.pop()
            for v in pred[w]:
                delta[v] += sigma[v] / sigma[w] * (1 + delta[w])
            if w != s:
                cb[w] += delta[w]
    return {v: c / 2 for v, c in cb.items()}               # non orienté : chaque paire comptée 2 fois

print({v: c for v, c in sorted(intermediarite(adj).items())})
# {'Ana': 0.0, 'Bob': 0.0, 'Cleo': 8.0, 'Dan': 9.0, 'Eve': 2.0, 'Fay': 2.0, 'Gus': 0.0}
```

Dan est sur **tous** les plus courts chemins entre {Ana, Bob, Cleo} et {Eve, Fay, Gus} : 3 × 3 = 9 paires. Cleo couvre {Ana, Bob} × {Dan, Eve, Fay, Gus} = 8 paires. Eve n'obtient que des **fractions** : entre Dan et Gus, il existe deux plus courts chemins (par Eve ou par Fay), Eve en reçoit la moitié ; idem pour Ana, Bob et Cleo vers Gus, soit 4 × 0,5 = 2. Les valeurs coïncident avec `networkx.betweenness_centrality(G, normalized=False)`.

::: tip Usages concrets de l'intermédiarité
Repérer les **goulots** d'un réseau logistique ou informatique, les **courtiers** d'information dans une organisation, les **comptes mules** qui relient des groupes en lutte anti-blanchiment. L'algorithme de **Girvan-Newman** détecte des communautés en retirant, une par une, les arêtes de plus forte intermédiarité.
:::

### 3.2 La proximité

```python
def proximite(adj):
    res = {}
    for s in adj:
        dist, file = {s: 0}, deque([s])
        while file:
            v = file.popleft()
            for w in adj[v]:
                if w not in dist:
                    dist[w] = dist[v] + 1
                    file.append(w)
        res[s] = (len(dist) - 1) / sum(dist.values())     # suppose le graphe connexe
    return res

print({v: round(c, 3) for v, c in sorted(proximite(adj).items())})
# {'Ana': 0.429, 'Bob': 0.429, 'Cleo': 0.6, 'Dan': 0.667, 'Eve': 0.545, 'Fay': 0.545, 'Gus': 0.4}
```

::: quiz Quiz 7.2 — Choisir la centralité
Une banque veut repérer les comptes qui servent d'**intermédiaires** entre des groupes de comptes sans autre lien entre eux. Quelle mesure regarder en priorité ?
- [ ] Le degré
- [x] L'intermédiarité
- [ ] La proximité
- [ ] Le coefficient de clustering
> Un compte intermédiaire n'a pas forcément beaucoup de contacts (degré) : ce qui le caractérise, c'est d'être sur les chemins entre groupes, exactement ce que compte \(C_B\). Un clustering **faible** est d'ailleurs typique d'un pont : ses voisins ne se connaissent pas entre eux.
:::

## 4. Communautés

Une **communauté** est un groupe de sommets plus connectés entre eux qu'avec le reste du graphe. Il n'existe pas de définition unique : on choisit un **critère de qualité** et un **algorithme** pour l'optimiser.

### 4.1 La modularité

La modularité compare la proportion d'arêtes **internes** aux communautés avec ce qu'on attendrait **au hasard** à degrés égaux :

\[
Q = \sum_{c} \left[ \frac{L_c}{m} - \left( \frac{D_c}{2m} \right)^2 \right]
\]

où \(L_c\) est le nombre d'arêtes internes à la communauté \(c\) et \(D_c\) la somme des degrés de ses sommets. \(Q\) vaut 0 pour une partition sans structure et dépasse souvent 0,3 pour une structure nette.

```python
def modularite(aretes, communaute):
    m = len(aretes)
    internes, degres = defaultdict(int), defaultdict(int)
    for u, v in aretes:
        degres[communaute[u]] += 1
        degres[communaute[v]] += 1
        if communaute[u] == communaute[v]:
            internes[communaute[u]] += 1
    return sum(internes[c] / m - (degres[c] / (2 * m)) ** 2 for c in degres)

bonne = {"Ana": 0, "Bob": 0, "Cleo": 0, "Dan": 1, "Eve": 1, "Fay": 1, "Gus": 1}
mauvaise = {"Ana": 0, "Bob": 1, "Cleo": 0, "Dan": 1, "Eve": 0, "Fay": 1, "Gus": 0}
print(round(modularite(aretes, bonne), 3), round(modularite(aretes, mauvaise), 3))   # 0.364 -0.173
```

### 4.2 La propagation de labels

Algorithme simple, presque linéaire, et facile à distribuer : chaque sommet commence avec son propre label, puis adopte **le label le plus fréquent parmi ses voisins** (en gardant le sien s'il fait partie des plus fréquents), jusqu'à ce que plus rien ne change. Les sommets sont visités dans un **ordre aléatoire**, redéfini à chaque tour. Les groupes denses convergent vers un label commun.

```python
import random
from collections import Counter

def propagation_labels(adj, graine, max_tours=20):
    rng = random.Random(graine)
    label = {v: v for v in adj}
    for _ in range(max_tours):
        ordre = sorted(adj)
        rng.shuffle(ordre)                                   # ordre aléatoire à chaque tour
        change = False
        for v in ordre:
            freq = Counter(label[w] for w in adj[v])
            meilleur = max(freq.values())
            candidats = [l for l, c in freq.items() if c == meilleur]
            if label[v] not in candidats:                    # on ne change que si c'est utile
                label[v], change = rng.choice(sorted(candidats)), True
        if not change:
            break
    groupes = defaultdict(list)
    for v, l in label.items():
        groupes[l].append(v)
    return sorted(sorted(g) for g in groupes.values())

print(propagation_labels(adj, graine=1))
# [['Ana', 'Bob', 'Cleo'], ['Dan', 'Eve', 'Fay', 'Gus']]
resultats = Counter(str(propagation_labels(adj, graine=g)) for g in range(200))
for partition, nb in resultats.most_common():
    print(nb, partition)
# 198 [['Ana', 'Bob', 'Cleo'], ['Dan', 'Eve', 'Fay', 'Gus']]
# 2 [['Ana', 'Bob', 'Cleo', 'Dan', 'Eve', 'Fay', 'Gus']]
```

Sur 200 graines, l'algorithme retrouve les deux groupes 198 fois, mais **fusionne tout** 2 fois : un label s'est propagé à travers le pont avant que le second groupe ne se stabilise. Avec un ordre **fixe** (alphabétique) à chaque tour, on tombe même systématiquement sur la partition en un seul bloc. D'où la pratique : lancer plusieurs fois et garder la partition de **meilleure modularité**.

::: warn Limites à connaître
La propagation de labels dépend de l'**ordre** de visite et du **départage** des égalités : deux exécutions peuvent donner des partitions différentes, et elle peut même tout fusionner (ci-dessus). La modularité a aussi une **limite de résolution** : elle peut fusionner de petites communautés pourtant bien séparées. **Louvain** (2008) optimise la modularité par fusions gloutonnes successives ; **Leiden** (2019) corrige ses communautés parfois mal connectées. Ce sont les choix par défaut des bibliothèques actuelles.
:::

## 5. Triangles et coefficient de clustering

Un **triangle** (trois sommets deux à deux reliés) signale une relation « l'ami de mon ami est mon ami ». Le **coefficient de clustering local** d'un sommet est la proportion de paires de voisins qui sont reliées :

\[
C(v) = \frac{2\, T(v)}{\deg(v)\,(\deg(v) - 1)}
\]

Compter les triangles naïvement (tous les triplets) coûte \(O(n^3)\). L'astuce classique : **orienter** chaque arête du sommet de plus petit degré vers le plus grand, puis intersecter les voisinages orientés. Chaque triangle est compté **une seule fois**, en \(O(m^{3/2})\) au pire, ce qui évite le piège des hubs.

```python
def triangles(adj):
    rang = {v: (len(adj[v]), v) for v in adj}                       # ordre total : degré puis nom
    plus = {v: {w for w in adj[v] if rang[w] > rang[v]} for v in adj}
    total, par_sommet = 0, dict.fromkeys(adj, 0)
    for v in adj:
        for w in plus[v]:
            for x in plus[v] & plus[w]:                              # v < w < x : triangle unique
                total += 1
                for s in (v, w, x):
                    par_sommet[s] += 1
    return total, par_sommet

total, t = triangles(adj)
clustering = {v: (2 * t[v] / (len(adj[v]) * (len(adj[v]) - 1)) if len(adj[v]) > 1 else 0) for v in sommets}
print(total, {v: round(c, 2) for v, c in clustering.items()})
# 3 {'Ana': 1.0, 'Bob': 1.0, 'Cleo': 0.33, 'Dan': 0.33, 'Eve': 0.67, 'Fay': 0.67, 'Gus': 1.0}
```

Les ponts Cleo et Dan ont un clustering faible : leurs voisins appartiennent à des groupes différents.

## 6. Passer à l'échelle : penser « comme un sommet »

Un graphe de milliards d'arêtes ne tient pas dans une machine. Le modèle **Pregel** (Google, 2010), repris par **Spark GraphX / GraphFrames**, Apache Giraph et les bases orientées graphes, découpe le calcul en **super-étapes** synchrones :

1. chaque sommet lit les **messages** reçus à l'étape précédente ;
2. met à jour son état ;
3. envoie des messages à ses voisins.

PageRank s'y écrit naturellement : chaque sommet envoie \(PR(u)/\deg^+(u)\) à ses voisins, puis additionne ce qu'il reçoit. La propagation de labels aussi (on envoie son label, on garde le plus fréquent). Le comptage de triangles et l'intermédiarité exacte sont bien plus coûteux à distribuer : on utilise alors des **approximations** (échantillonnage de sources pour Brandes, comptage approché de triangles).

```python
def super_etape_pagerank(liens, pr, d=0.85):
    """Une super-étape façon Pregel : envoi de messages, puis agrégation par sommet."""
    n = len(liens)
    boites = defaultdict(float)
    pendants = 0.0
    for u, sortants in liens.items():                 # phase « envoi » (parallèle par sommet)
        if not sortants:
            pendants += pr[u]
        for v in sortants:
            boites[v] += pr[u] / len(sortants)
    return {v: (1 - d) / n + d * (boites[v] + pendants / n) for v in liens}   # phase « calcul »

etat = {v: 1 / len(liens) for v in liens}
for _ in range(60):
    etat = super_etape_pagerank(liens, etat)
print({v: round(x, 3) for v, x in etat.items()})
# {'A': 0.359, 'B': 0.189, 'C': 0.38, 'D': 0.036, 'E': 0.036}
```

::: info Vers les réseaux de neurones sur graphes
Un **GNN** (*Graph Neural Network*) suit exactement ce schéma de **passage de messages** : à chaque couche, un sommet agrège les vecteurs de ses voisins (somme, moyenne…) et applique une transformation apprise. Un GCN à une couche ressemble à une itération de PageRank dont les poids seraient appris. Les embeddings de sommets (DeepWalk, node2vec) s'appuient, eux, sur des **marches aléatoires**, comme le surfeur de PageRank.
:::

::: quiz Quiz 7.3 — Coût sur un gros graphe
Sur un graphe de \(n = 10^8\) sommets et \(m = 10^9\) arêtes, quel calcul est raisonnable sur un cluster ?
- [x] 50 itérations de PageRank
- [ ] L'intermédiarité exacte de Brandes
- [ ] Floyd-Warshall pour toutes les paires de distances
- [ ] La modularité de toutes les partitions possibles
> 50 itérations coûtent environ \(50 \times (n + m)\), soit quelques \(10^{10}\) opérations élémentaires, réparties sur le cluster. Brandes coûte \(n \cdot m = 10^{17}\) : on l'approche par échantillonnage de sources. Floyd-Warshall (\(n^3\)) et l'énumération des partitions sont hors de portée.
:::

::: exo Exercice 1 — PageRank à la main
Graphe : A → B, B → A, B → C, C → A ; \(d = 0{,}85\), départ uniforme \(1/3\). Calcule le PageRank après **une** itération, puis indique quel sommet finira en tête et pourquoi.
?? Voir la solution
Pas de sommet pendant. Téléportation : \((1 - 0{,}85)/3 = 0{,}05\) pour chacun.
- A reçoit tout le rang de C et la moitié de celui de B : \(0{,}05 + 0{,}85 \times (1/3 + 1/6) = 0{,}475\).
- B reçoit tout le rang de A : \(0{,}05 + 0{,}85 \times 1/3 \approx 0{,}333\).
- C reçoit la moitié de B : \(0{,}05 + 0{,}85 \times 1/6 \approx 0{,}192\).

La somme vaut bien 1. A reste en tête : il reçoit deux liens, dont un lien « entier » de C. À convergence, on obtient environ A = 0,397, B = 0,388 et C = 0,215. B remonte presque au niveau de A, car A lui transmet **tout** son rang élevé ; C reste dernier, car il ne reçoit que la moitié du rang de B.
```python
pr, _ = pagerank({"A": ["B"], "B": ["A", "C"], "C": ["A"]})
print({v: round(x, 3) for v, x in pr.items()})   # {'A': 0.397, 'B': 0.388, 'C': 0.215}
```
:::

::: exo Exercice 2 — Recommander des produits
Tu disposes d'un graphe biparti clients–produits (une arête = un achat). Propose une méthode, fondée sur ce module, pour recommander 5 produits à la cliente Léa, et cite deux pièges.
?? Voir la solution
**Méthode** : un PageRank personnalisé dont la téléportation renvoie toujours vers Léa (ou vers ses produits achetés). La marche aléatoire va de Léa à ses produits, puis aux autres clients qui les ont achetés, puis à leurs produits. On classe les produits **non encore achetés** par score et on garde les 5 premiers.

**Pièges** :
1. Les produits très populaires (hubs) dominent les scores. On normalise par la popularité ou on pénalise les hubs (c'est ce que fait Pinterest Pixie).
2. Les arêtes anciennes pèsent autant que les récentes. On pondère les arêtes par la récence ou la fréquence d'achat.

Une évaluation **hors ligne** est indispensable : retirer les derniers achats et mesurer s'ils sont retrouvés (précision@5, rappel@5).
:::

::: culture Repères historiques
- **1998** — Sergey Brin et Larry Page publient *The Anatomy of a Large-Scale Hypertextual Web Search Engine* : PageRank fonde Google. La même année, Jon Kleinberg propose **HITS** (pivots et autorités).
- **1906–1913** — Andreï Markov étudie les chaînes qui portent son nom, en analysant la succession des voyelles et consonnes dans *Eugène Onéguine* de Pouchkine.
- **2001** — Ulrik Brandes publie son algorithme d'intermédiarité en \(O(nm)\), qui rend la mesure de Linton Freeman (**1977**) calculable sur de vrais réseaux.
- **2002–2004** — Michelle Girvan et Mark Newman popularisent la détection de communautés et la **modularité** ; **2008** — méthode de **Louvain** (Blondel et al.) ; **2019** — **Leiden** (Traag, Waltman, van Eck).
- **2010** — Google présente **Pregel** ; **2017** — Kipf et Welling popularisent les **GCN**.
- Ressources : [Documentation NetworkX — algorithmes](https://networkx.org/documentation/stable/reference/algorithms/index.html) · [Network Science, A.-L. Barabási (livre en ligne gratuit)](https://networksciencebook.com/) · [Mining of Massive Datasets, chap. 5 (PageRank)](http://www.mmds.org/) · [Spark GraphFrames](https://graphframes.github.io/graphframes/docs/_site/index.html)
:::

## Synthèse

::: note À retenir
- **PageRank** = loi stationnaire du surfeur aléatoire = vecteur propre de valeur propre 1 de la matrice Google. Itération de la puissance en \(O(n + m)\) par tour ; téléportation \(1 - d\) et redistribution des sommets pendants obligatoires.
- **PageRank personnalisé** : téléportation vers des sources choisies → recommandation.
- **Centralités** : degré (contacts), proximité (rapidité d'accès), **intermédiarité** (ponts, Brandes en \(O(nm)\)), vecteur propre / PageRank (prestige).
- **Communautés** : modularité \(Q = \sum_c [L_c/m - (D_c/2m)^2]\) ; propagation de labels rapide mais instable ; Louvain / Leiden en pratique.
- **Triangles** : orienter les arêtes par degré croissant, compter chaque triangle une fois en \(O(m^{3/2})\) ; clustering \(2T(v)/(\deg(v)(\deg(v)-1))\).
- À l'échelle : modèle **Pregel** (super-étapes de messages), qui préfigure les **GNN**.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/algo/Index Algorithmique|Index Algorithmique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/algo/md/5-probabiliste-flux-texte|Algorithmes probabilistes, flux de données et recherche de motifs]]
- **Suivant** : [[Cours/algo/md/7-voisins-vectoriel|Plus proches voisins et recherche vectorielle — k-d tree, LSH, HNSW, IVF et quantification]]
- **Antisèche** : [[Cours/algo/md/aide|Antisèche Algorithmique]]
- **Mathématiques et data** : [[Cours/mathematiques/md/module-6-graphes|Module 6 — Théorie des graphes]] · [[Cours/mathematiques/md/module-2-algebre-lineaire|Module 2 — Algèbre linéaire]] · [[Cours/big-data/md/2-spark|Apache Spark et PySpark]]
