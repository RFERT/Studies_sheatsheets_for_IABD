---
title: Antisèche Algorithmique
subtitle: Des fondamentaux aux algorithmes de la data — quoi utiliser, quand, à quel coût. Les 10 modules sur une fiche.
domains: IA, DATA, BIG DATA
tags: complexité, invariant, tris, dichotomie, tas, AVL, BFS, Dijkstra, Bellman-Ford, Floyd-Warshall, A*, Kruskal, flot, glouton, programmation dynamique, union-find, Fenwick, trie, LRU, Bloom, HyperLogLog, Count-Min, MinHash, KMP
niveau: Révision express
---

Fiche de révision des 10 modules. \(n\) sommets / éléments, \(m\) arêtes.

## Complexités Python

| Opération | `list` | `deque` | `set` / `dict` | `heapq` |
| --- | --- | --- | --- | --- |
| accès `v[i]` | \(O(1)\) | \(O(n)\) | — | — |
| ajout / retrait en fin | \(O(1)\) amorti | \(O(1)\) | — | — |
| ajout / retrait en début | \(O(n)\) | \(O(1)\) | — | — |
| `x in …` | \(O(n)\) | \(O(n)\) | \(O(1)\) moyen | \(O(n)\) |
| min / insertion | \(O(n)\) | — | — | \(O(1)\) / \(O(\log n)\) |

\(10^8\) opérations simples ≈ 1 s en C, bien plus en Python pur → vectoriser (NumPy) ou changer d'algorithme.

## Tris et recherche

- Comparaisons : borne \(\log_2 n! \approx n\log_2 n\). Fusion (stable, \(O(n)\) mémoire), rapide (\(O(n^2)\) au pire), `sorted` = Timsort stable.
- Sans comparaison : comptage \(O(n + k)\), base \(O(d(n + b))\) avec passes **stables**.
- Dichotomie `while g <= d`, `g = m + 1` / `d = m - 1` ; `bisect` ; « dichotomie sur la réponse » pour un test monotone.
- Preuve : **invariant** (init., conservation, terminaison) + **variant** qui décroît.
- Techniques : hachage, deux pointeurs, fenêtre glissante, **préfixes cumulés** (+ dict si négatifs).
→ [Module 1](cours.html?c=ALGO&m=complexite)

## Arbres, tas, graphes de base, DP

- ABR \(O(h)\) ; **AVL** : rotations, \(h \le 1{,}44\log_2 n\). Parcours : préfixe, infixe (trié), suffixe (évaluer), largeur.
- Tas : top-k en \(O(n\log k)\) avec un tas **min** de taille \(k\).
- BFS (non pondéré, file), DFS (cycles, tri topologique), Dijkstra (poids ≥ 0, tas) \(O((n+m)\log n)\).
- DP : état (toute l'info utile) → transition → base → ordre → reconstruction. LIS en \(O(n\log n)\) par `bisect`.
→ [Module 2](cours.html?c=ALGO&m=graphes-dp)

## Plus courts chemins

| Cas | Algo | Coût |
| --- | --- | --- |
| poids ≥ 0 | Dijkstra | \(O((n+m)\log n)\) |
| poids < 0, détecter cycle négatif | Bellman-Ford | \(O(nm)\) |
| DAG | relaxation en ordre topologique | \(O(n+m)\) |
| toutes paires, dense | Floyd-Warshall (\(k\) à l'extérieur) | \(O(n^3)\) |
| une cible + heuristique admissible | A\* (\(f = g + h\)) | ≤ Dijkstra |

::: tip
Arbitrage de devises = cycle négatif avec les poids \(-\log(\text{taux})\).
:::

## Arbres couvrants, CFC, flots

- **ACM** : Kruskal (tri + union-find) ou Prim (tas), \(O(m\log n)\) ; correction par la **propriété de coupe**.
- **CFC** : Kosaraju = DFS (ordre de fin) puis DFS sur le transposé, \(O(n+m)\). Usage : dépendances circulaires, 2-SAT.
- **Flot max = coupe min** ; Edmonds-Karp (BFS dans le résiduel, arcs inverses), \(O(nm^2)\). Couplage biparti = flot de capacités 1.

## Glouton

- Correct seulement avec une **preuve** (échange) ; sinon chercher un contre-exemple.
- Optimal : activités par **fin** au plus tôt, Huffman, Kruskal/Prim, sac à dos **fractionnaire**, tâches courtes d'abord.
- Faux : pièces {1, 3, 4} pour 6, sac à dos 0/1 par ratio, couverture d'ensemble (seulement \(\ln n\)-approché).

## Programmation dynamique

1. état 2. transition 3. base 4. ordre 5. reconstruction. Coût = états × transition.

| Problème | État | Coût |
| --- | --- | --- |
| LCS | \(L[i][j]\) préfixes | \(O(nm)\) |
| Levenshtein | \(D[i][j]\), min(+1, +1, +[≠]) | \(O(nm)\), mémoire \(O(m)\) |
| Sac à dos 0/1 | \(V[i][c]\) | \(O(nC)\) pseudo-poly |
| TSP Held-Karp | \((S, j)\) en masque de bits | \(O(2^n n^2)\) |

## Backtracking & branch and bound

- Construire pas à pas, revenir dès qu'un choix partiel est invalide ; tests de conflit en \(O(1)\) (ensembles). 8 reines : 2 057 nœuds au lieu de \(8^8\).
- B&B : élaguer si la **borne optimiste** (relaxation fractionnaire/continue) ≤ meilleure solution connue.

## Structures avancées

| Structure | Opération | Coût |
| --- | --- | --- |
| Union-find (rang + compression) | union, trouve | \(O(\alpha(n))\) amorti |
| Fenwick (`i & -i`) | maj, somme préfixe | \(O(\log n)\) |
| Arbre de segments | maj, agrégat associatif | \(O(\log n)\) |
| Trie | préfixe | \(O(L)\) |
| LRU (hachage + liste doublement chaînée) | get/put | \(O(1)\) |
| B-arbre | recherche disque | \(O(\log_B n)\) |

## Filtre de Bloom

\(p \approx (1 - e^{-kn/m})^k\), \(k_{\text{opt}} = \frac mn\ln 2\), \(\frac mn \approx 9{,}6\) bits pour 1 %. Jamais de faux négatif ; pas de suppression.

## Résumés de flux

| Besoin | Outil | Garantie |
| --- | --- | --- |
| k-ième / médiane | quickselect | exact, \(O(n)\) attendu |
| échantillon uniforme | reservoir (garder le \(i\)-ème avec prob. \(k/i\)) | \(k/n\) exactement |
| fréquences | Count-Min (\(w = e/\varepsilon\), \(d = \ln\frac1\delta\)) | surestime ≤ \(\varepsilon N\) |
| distincts | HyperLogLog | erreur ≈ \(1{,}04/\sqrt m\), fusion par max |
| Jaccard | MinHash (+ LSH) | \(\Pr[\min h(A) = \min h(B)] = J\) |
| répartir des clés | hachage cohérent | ≈ \(1/(N+1)\) clés déplacées |

## Graphes pour la data

- **PageRank** : \(PR(v) = \frac{1-d}{n} + d(\sum_{u\to v} PR(u)/\deg^+ u + \text{pendants}/n)\), \(d = 0{,}85\) ; vecteur propre de valeur 1 ; itération de la puissance \(O(n+m)\) par tour. Personnalisé : téléporter vers des sources → recommandation.
- Centralités : degré, proximité \(\frac{n-1}{\sum d}\), **intermédiarité** (Brandes \(O(nm)\), ponts), PageRank (prestige).
- Communautés : modularité \(Q = \sum_c [L_c/m - (D_c/2m)^2]\) ; propagation de labels (instable, plusieurs graines) ; Louvain / Leiden.
- Triangles : orienter par degré, \(O(m^{3/2})\) ; clustering \(2T/(k(k-1))\). Échelle : Pregel / GraphX → GNN.
→ [Module 7](cours.html?c=ALGO&m=graphes-data)

## Recherche vectorielle

| Situation | Index |
| --- | --- |
| \(n \le 10^5\) | force brute + `argpartition` |
| \(d \le 10\) | k-d tree, R-tree |
| RAM suffisante | **HNSW** (`M`, `efSearch`) |
| milliard, mémoire contrainte | **IVF-PQ** (`nprobe`) |

Normalisés : \(\lVert x-q\rVert^2 = 2 - 2\cos\). LSH hyperplans : \(\Pr = 1 - \theta/\pi\). Toujours mesurer **rappel@k** contre la force brute.
→ [Module 8](cours.html?c=ALGO&m=voisins)

## Gros volumes

- I/O : scan \(N/B\), tri \(\frac NB\log_{M/B}\frac NB\) (2-3 passes). Colonnes (Parquet) pour l'analytique.
- Tri externe : séquences triées en RAM + fusion k-voies (`heapq.merge`).
- Jointures : hachage (petite table en RAM), tri-fusion, *grace hash join*, **broadcast** si une table est petite.
- MapReduce : combiner seulement pour un **monoïde** commutatif (moyenne → (somme, nombre)) ; **salage** contre le déséquilibre ; top-k = agréger par clé, tops locaux, fusion.
→ [Module 9](cours.html?c=ALGO&m=gros-volumes)

## Optimisation

- Approximation : couverture par sommets ×2 (deux extrémités), TSP métrique ×2 (ACM + préfixe ; Christofides ×1,5), couverture d'ensembles \(\ln n + 1\) (glouton).
- Recherche locale 2-opt → optimum **local** ; recuit : accepter \(\Delta > 0\) avec \(e^{-\Delta/T}\), \(T\) décroissante, garder le meilleur.
- Génétique : sélection (tournoi), croisement, mutation, élitisme ; comparer à une référence, plusieurs graines.
- PL : `linprog` ; PLNE : `milp` ; relaxation = borne ; *gap* = distance à l'optimum.
→ [Module 10](cours.html?c=ALGO&m=optimisation) · [Examen](cours.html?c=ALGO&m=examen)

## Recherche de motifs

Naïf \(O(nm)\) · **KMP** (table des bords) \(O(n+m)\) · **Rabin-Karp** (empreinte glissante) \(O(n+m)\) attendu, multi-motifs.

::: quiz Auto-test — choisir
Compter les visiteurs distincts de 24 serveurs avec quelques Ko chacun, puis l'union :
- [ ] Count-Min
- [x] HyperLogLog, fusionné par maximum registre à registre
- [ ] Filtre de Bloom
> HLL estime une cardinalité et se fusionne sans retraiter les données ; Count-Min estime des fréquences.
:::

::: culture Ressources
- [cp-algorithms](https://cp-algorithms.com/) · [Mining of Massive Datasets](http://www.mmds.org/) · [Algorithms — J. Erickson](https://jeffe.cs.illinois.edu/teaching/algorithms/)
:::
