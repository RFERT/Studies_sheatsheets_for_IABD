---
title: Antisèche Algorithmique avancée
subtitle: Graphes avancés, paradigmes, structures avancées et algorithmes probabilistes — quoi utiliser, quand, à quel coût.
domains: IA, DATA, BIG DATA
tags: Bellman-Ford, Floyd-Warshall, A*, Kruskal, flot, glouton, programmation dynamique, union-find, Fenwick, trie, LRU, Bloom, HyperLogLog, Count-Min, MinHash, KMP
niveau: Révision express
---

Fiche de révision des quatre modules. \(n\) sommets / éléments, \(m\) arêtes.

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
