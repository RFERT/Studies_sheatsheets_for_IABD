---
title: Antisèche Combinatoire & complexité
subtitle: Récurrences, séries génératrices, inclusion-exclusion, Burnside, analyse d'algorithmes, P vs NP — l'essentiel sur une page.
domains: IA, DATA, BIG DATA
tags: récurrence, fonction génératrice, Catalan, Burnside, théorème maître, amorti, NP-complet, réduction, indécidabilité
niveau: Révision express
---

Fiche de révision des trois modules : compter, analyser, classer.

## Récurrences linéaires

- Méthode : partition en cas **disjoints** + bijection avec des objets plus petits + conditions initiales.
- \(a_n = c_1a_{n-1} + c_2a_{n-2}\) → \(r^2 = c_1r + c_2\) → \(Ar_1^n + Br_2^n\) (racine double : \((A + Bn)r^n\)).
- Non homogène : solution homogène + solution particulière. Hanoï : \(T_n = 2^n - 1\).
- Fibonacci : \(F_n = (\varphi^n - \psi^n)/\sqrt5\), \(\varphi \approx 1{,}618\).

## Séries génératrices

| Ingrédient | Série |
| --- | --- |
| part \(p\) utilisable à volonté | \(\frac{1}{1-x^p}\) |
| part \(p\) au plus une fois | \(1 + x^p\) |
| \(k\) cases, répétitions (étoiles et barres) | \(\frac{1}{(1-x)^k}\) → \(\binom{n+k-1}{k-1}\) |
| Catalan | \(C = 1 + xC^2\) → \(C_n = \frac{1}{n+1}\binom{2n}{n}\) |

::: tip
Multiplier par \(\frac{1}{1-x^p}\) = boucle `t[s] += t[s-p]` en \(s\) **croissant** ; \(1 + x^p\) = même boucle en \(s\) **décroissant**.
:::

## Inclusion-exclusion & symétries

- \(|\text{aucun } A_i| = \sum_S (-1)^{|S|}|\cap_{i\in S}A_i|\).
- Surjections : \(\sum_i (-1)^i\binom{k}{i}(k-i)^n\) ; dérangements \(D_n = \text{round}(n!/e)\).
- \(\varphi(n) = n\prod_p(1 - 1/p)\).
- **Burnside** : objets à symétrie près = moyenne des points fixes. Colliers : \(\frac1n\sum_{d\mid n}\varphi(d)k^{n/d}\).

## Ordres de grandeur

- \(n! \sim \sqrt{2\pi n}(n/e)^n\) ; \(\binom{2n}{n} \sim 4^n/\sqrt{\pi n}\).
- \(\log_2 n! \approx n\log_2 n - 1{,}44n\) → tri par comparaisons : \(\Omega(n\log n)\).
- Bell \(B_{15} \approx 1{,}4 \cdot 10^9\) clusterings ; \(2^p\) sous-ensembles de variables.

## Notations asymptotiques

| | Sens | Définition |
| --- | --- | --- |
| \(O(g)\) | ≤ à constante près | \(f \le cg\) pour \(n \ge n_0\) |
| \(\Omega(g)\) | ≥ | \(g = O(f)\) |
| \(\Theta(g)\) | même ordre | \(O\) et \(\Omega\) |
| \(o(g)\) | négligeable | \(f/g \to 0\) |

\(1 \ll \log n \ll \sqrt n \ll n \ll n\log n \ll n^2 \ll 2^n \ll n!\)

## Théorème maître

\(T(n) = aT(n/b) + f(n)\), comparer \(f\) à \(n^{\log_b a}\) :

| Cas | Condition | \(T(n)\) |
| --- | --- | --- |
| 1 | \(f\) polynomialement plus petit | \(\Theta(n^{\log_b a})\) |
| 2 | \(f = \Theta(n^{\log_b a}\log^k n)\) | \(\Theta(n^{\log_b a}\log^{k+1} n)\) |
| 3 | \(f\) polynomialement plus grand + régularité | \(\Theta(f)\) |

Fusion \(2T(n/2)+n\) → \(n\log n\) · Karatsuba \(3T(n/2)+n\) → \(n^{1,585}\) · dichotomie \(T(n/2)+1\) → \(\log n\).

## Amorti, moyen, bornes inférieures

- **Amorti** = garantie pire cas sur une suite d'opérations (tableau dynamique : coût 3 par `append`, potentiel \(2\,\text{taille} - \text{cap}\)).
- **Moyen** = espérance sous une hypothèse sur les entrées. Quicksort aléatoire : \(2(n+1)H_n - 4n \approx 1{,}39\,n\log_2 n\).
- Rétrécir un tableau à **1/4** de remplissage, pas 1/2.
- Borne inférieure : arbre de décision (\(\ge \log_2 n!\)), adversaire, réduction.

## P, NP, réductions

- **P** : résoluble en temps polynomial. **NP** : « oui » vérifiable en polynomial avec un certificat.
- \(A \le_p B\) : \(B\) au moins aussi dur. Prouver \(X\) difficile : **connu** \(\le_p X\).
- **NP-complet** = dans NP + NP-difficile. SAT (Cook-Levin), 3-SAT, clique, stable, couverture, 3-coloration, sac à dos, cycle hamiltonien.
- Stable \(S\) ⟺ \(V\setminus S\) couverture ⟺ clique dans \(\bar G\).

::: warn
Somme de sous-ensemble en \(O(nS)\) n'est **pas** polynomiale : \(S\) s'écrit sur \(\log_2 S\) bits (pseudo-polynomial).
:::

## Face à un problème NP-difficile

Exact petit \(n\) (backtracking, Held-Karp \(2^n n^2\)) · solveurs SAT/ILP (OR-Tools) · approximation garantie (couverture par couplage : facteur 2) · heuristiques (glouton, recherche locale) · structure particulière. En ML : CART glouton, K-means local, Lasso au lieu du meilleur sous-ensemble.

## Indécidabilité

Arrêt (Turing 1936, diagonalisation) ; **Rice** : toute propriété non triviale du comportement d'un programme est indécidable → analyseurs statiques forcément approximatifs.

::: quiz Auto-test — réduction
Pour prouver que ORDO est NP-difficile, on montre :
- [ ] ORDO ≤p SAT
- [x] SAT ≤p ORDO
- [ ] ORDO ∈ P
> On transforme un problème connu difficile en ORDO : si ORDO était facile, SAT le serait aussi.
:::

::: culture Ressources
- [OEIS](https://oeis.org) · [Complexity Zoo](https://complexityzoo.net/) · [Clay Institute — P vs NP](https://www.claymath.org/millennium/p-vs-np/)
:::
