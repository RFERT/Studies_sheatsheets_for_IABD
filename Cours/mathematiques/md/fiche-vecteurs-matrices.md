---
title: Fiche express — Vecteurs, matrices et déterminants
subtitle: Tout l'essentiel de l'algèbre linéaire de base sur une page : opérations, produit scalaire, produit matriciel, inverse, systèmes, déterminant et valeurs propres, avec les pièges classiques et l'équivalent NumPy.
domains: DATA, IA
tags: vecteur, produit scalaire, norme, cosinus, produit vectoriel, base, rang, matrice, produit matriciel, transposée, inverse, système linéaire, pivot de Gauss, déterminant, Sarrus, cofacteurs, valeurs propres, NumPy
niveau: Révision express
duree: 15 min
---

À relire la veille d'un contrôle. Chaque carte tient en quelques lignes ; tous les exemples chiffrés ont été vérifiés avec NumPy. Pour les démonstrations, les exercices et les visualisations, va au **[module 2 Algèbre linéaire](matieres/mathematiques/modules/module-2-algebre-lineaire.html)** du cours de maths. Exemples fils rouges : \(u = (1, 2, -1)\), \(v = (3, 0, 2)\), \(A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\).

## Vecteurs : opérations

- Un vecteur de \(\mathbb R^n\) est une liste de \(n\) nombres : \(u = (u_1, \dots, u_n)\), qu'on écrit souvent **en colonne**.
- **Somme** et **multiplication par un scalaire**, composante par composante : \(u + v = (4, 2, 1)\), \(2u - v = (-1, 4, -4)\).
- **Combinaison linéaire** : \(\lambda_1 v_1 + \dots + \lambda_k v_k\). C'est l'opération de base de toute l'algèbre linéaire.
- On n'additionne que des vecteurs de **même dimension**.

## Produit scalaire et norme

\[ u \cdot v = \sum_{i=1}^n u_i v_i = \lVert u\rVert\,\lVert v\rVert \cos\theta \qquad \lVert u\rVert = \sqrt{u \cdot u} \]

- Exemple : \(u \cdot v = 3 + 0 - 2 = 1\) ; \(\lVert u\rVert = \sqrt 6\), \(\lVert v\rVert = \sqrt{13}\) ; \(\cos\theta = 1/\sqrt{78} \approx 0{,}113\), soit \(\theta \approx 83{,}5°\).
- **Orthogonaux** \(\iff u \cdot v = 0\). **Normaliser** : \(u / \lVert u\rVert\) (norme 1).
- Signe du produit scalaire : \(> 0\) angle aigu, \(< 0\) angle obtus.
- **Cauchy-Schwarz** : \(\lvert u \cdot v\rvert \le \lVert u\rVert\,\lVert v\rVert\). **Inégalité triangulaire** : \(\lVert u + v\rVert \le \lVert u\rVert + \lVert v\rVert\).
- **Projection** de \(u\) sur \(v\) : \(\dfrac{u \cdot v}{\lVert v\rVert^2}\, v\).
- Normes en ML : \(\lVert u\rVert_1 = \sum \lvert u_i\rvert = 4\) (Lasso), \(\lVert u\rVert_2 = \sqrt 6\) (Ridge), \(\lVert u\rVert_\infty = \max \lvert u_i\rvert = 2\).

## Produit vectoriel (dans ℝ³ seulement)

\[ u \times v = (u_2 v_3 - u_3 v_2,\; u_3 v_1 - u_1 v_3,\; u_1 v_2 - u_2 v_1) \]

- Exemple : \(u \times v = (4, -5, -6)\). Vérification : \(u \cdot (u \times v) = 4 - 10 + 6 = 0\).
- \(u \times v\) est **orthogonal** à \(u\) et à \(v\) ; sa norme vaut l'**aire du parallélogramme** construit sur \(u, v\) (ici \(\sqrt{77} \approx 8{,}77\)).
- Anticommutatif : \(v \times u = -(u \times v)\). \(u \times v = 0 \iff u\) et \(v\) colinéaires.

## Indépendance, base, rang

- **Libre** (linéairement indépendante) : \(\lambda_1 v_1 + \dots + \lambda_k v_k = 0 \Rightarrow\) tous les \(\lambda_i = 0\). Sinon **liée** : un vecteur est combinaison des autres.
- **Base** de \(\mathbb R^n\) = famille **libre** et **génératrice** ; elle a toujours \(n\) vecteurs (la **dimension**).
- Dans \(\mathbb R^n\), plus de \(n\) vecteurs sont forcément liés.
- **Rang** d'une matrice = nombre maximal de colonnes (ou de lignes) indépendantes.
- **Théorème du rang** (matrice \(n \times p\)) : \(p = \operatorname{rg}(A) + \dim\ker(A)\).
- \(n\) vecteurs de \(\mathbb R^n\) forment une base \(\iff\) le déterminant de la matrice de leurs colonnes est \(\ne 0\).

## Matrices : vocabulaire

- \(A \in \mathcal M_{n,p}\) : \(n\) **lignes**, \(p\) **colonnes** ; \(a_{ij}\) = ligne \(i\), colonne \(j\).
- **Transposée** : \((A^\top)_{ij} = a_{ji}\) (les lignes deviennent les colonnes).
- Matrices **carrées** particulières :
  - identité \(I_n\) ;
  - diagonale ;
  - triangulaire (supérieure ou inférieure) ;
  - **symétrique** (\(A^\top = A\)), par exemple une matrice de covariance ;
  - **orthogonale** (\(Q^\top Q = I\)), par exemple les rotations.
- \(A + B\) et \(\lambda A\) : terme à terme, mêmes dimensions obligatoires.

## Produit matriciel

\[ (AB)_{ij} = \sum_{k} a_{ik}\, b_{kj} = \text{ligne } i \text{ de } A \cdot \text{colonne } j \text{ de } B \]

- **Dimensions** : \((n \times p)\cdot(p \times q) = n \times q\). Il faut que les dimensions intérieures \(p\) **soient égales**. Coût \(O(npq)\).
- Exemple, avec \(B = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\) : \(AB = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}\) (colonnes échangées), mais \(BA = \begin{pmatrix} 3 & 4 \\ 1 & 2 \end{pmatrix}\) (lignes échangées). En général, **\(AB \ne BA\)**.
- Associatif \((AB)C = A(BC)\), distributif, \(AI = IA = A\).
- \((AB)^\top = B^\top A^\top\) (l'ordre **s'inverse**).
- Une matrice \(A\) est une **application linéaire** : ses colonnes sont les images des vecteurs de base, et \(AB\) correspond à « appliquer \(B\) puis \(A\) ».

## Inverse

- \(A\) (carrée) est **inversible** s'il existe \(A^{-1}\) avec \(AA^{-1} = A^{-1}A = I\).
- Toutes ces conditions sont équivalentes :
  - \(\det A \ne 0\) ;
  - \(\operatorname{rg} A = n\) ;
  - les colonnes forment une base ;
  - \(Ax = 0 \Rightarrow x = 0\).

\[ \begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad-bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix} \]

- Exemple : \(\det A = -2\), donc \(A^{-1} = \begin{pmatrix} -2 & 1 \\ 1{,}5 & -0{,}5 \end{pmatrix}\). Vérifie toujours en calculant \(AA^{-1} = I\).
- \((AB)^{-1} = B^{-1}A^{-1}\) (ordre inversé), \((A^\top)^{-1} = (A^{-1})^\top\), \((\lambda A)^{-1} = \frac1\lambda A^{-1}\).

## Systèmes linéaires

- \(Ax = b\). Si \(A\) est inversible : solution **unique** \(x = A^{-1}b\).
- Exemple : \(\begin{cases} x + 2y = 5 \\ 3x + 4y = 6 \end{cases}\) donne \(x = -4\), \(y = 4{,}5\).
- **Pivot de Gauss** : on échelonne avec trois opérations qui ne changent pas les solutions :
  - échanger deux lignes ;
  - multiplier une ligne par \(\lambda \ne 0\) ;
  - \(L_i \leftarrow L_i + \lambda L_j\).
- Coût du pivot : \(O(n^3)\).
- Trois cas possibles : **une** solution (\(\det \ne 0\)), **aucune** ou une **infinité** (\(\det = 0\)).
- **Cramer** (2×2) : \(x = \dfrac{\det A_x}{\det A}\), où \(A_x\) est \(A\) dont la colonne de \(x\) est remplacée par \(b\). Ici \(x = \dfrac{5\cdot4 - 2\cdot6}{-2} = -4\).

## Déterminant : calculer

- **2×2** : \(\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc\).
- **Développement selon une ligne ou une colonne** (cofacteurs), avec \(M_{ij}\) le déterminant obtenu en supprimant la ligne \(i\) et la colonne \(j\) : \(\det A = \sum_j (-1)^{i+j} a_{ij} M_{ij}\). Choisis la ligne qui a **le plus de zéros**. Signes en damier : \(\begin{smallmatrix} + & - & + \\ - & + & - \\ + & - & + \end{smallmatrix}\).
- Exemple : \(M = \begin{pmatrix} 2 & 1 & 3 \\ 0 & -1 & 4 \\ 1 & 2 & 0 \end{pmatrix}\). En développant selon la ligne 1 : \(2(0 - 8) - 1(0 - 4) + 3(0 + 1) = -16 + 4 + 3 = -9\).
- **Sarrus** : on recopie les deux premières colonnes, puis on fait \(\sum\) diagonales descendantes \(- \sum\) montantes. Valable **uniquement en 3×3**.
- **Triangulaire** (ou diagonale) : produit des termes diagonaux. Astuce : on échelonne par Gauss, puis on multiplie les pivots, en tenant compte des échanges de lignes.

## Déterminant : propriétés

| Opération | Effet sur \(\det\) |
| --- | --- |
| échanger deux lignes | change le **signe** |
| multiplier **une** ligne par \(\lambda\) | \(\times \lambda\) |
| \(L_i \leftarrow L_i + \lambda L_j\) | **inchangé** |
| ligne nulle, ou deux lignes proportionnelles | \(= 0\) |

- \(\det(AB) = \det A \cdot \det B\) ; \(\det(A^\top) = \det A\) ; \(\det(A^{-1}) = 1/\det A\).
- ⚠️ \(\det(\lambda A) = \lambda^{n}\det A\) pour une matrice \(n\times n\) : \(\det(2M) = 2^3 \times (-9) = -72\).
- ⚠️ \(\det(A + B) \ne \det A + \det B\) en général.

## Déterminant : le sens géométrique

- \(\lvert\det A\rvert\) = facteur par lequel \(A\) **multiplie les aires** (en 2D) ou les **volumes** (en 3D). Par exemple, \(\begin{pmatrix} 3 & 0 \\ 0 & 2 \end{pmatrix}\) multiplie les aires par 6.
- **Signe** : \(> 0\), l'orientation est conservée ; \(< 0\), elle est retournée (effet miroir).
- \(\det A = 0\) : l'espace est **écrasé** dans une dimension inférieure (un plan sur une droite). Des points différents ont alors la même image, donc la transformation n'est **pas inversible**.
- En IA : le déterminant du **jacobien** corrige les densités lors d'un changement de variables (*normalizing flows*), et \(\det\) de la covariance apparaît dans la densité d'une gaussienne multivariée.

::: viz matrice Une matrice 2×2 déforme le plan
preset: etirement
Choisis un préréglage ou modifie les coefficients : le carré unité devient un parallélogramme dont l'aire vaut \(\lvert\det\rvert\). Le préréglage « Singulière » écrase tout sur une droite (\(\det = 0\)).
:::

## Valeurs propres (aperçu)

- \(Av = \lambda v\) avec \(v \ne 0\) : \(v\) est une direction que \(A\) se contente d'**étirer** d'un facteur \(\lambda\).
- On trouve les \(\lambda\) avec \(\det(A - \lambda I) = 0\). En 2×2, cela donne \(\lambda^2 - \operatorname{tr}(A)\,\lambda + \det A = 0\).
- \(\operatorname{tr} A = \sum \lambda_i\) et \(\det A = \prod \lambda_i\). Donc \(A\) est inversible \(\iff\) 0 n'est pas valeur propre.
- Exemple : \(\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}\) a pour valeurs propres \(\lambda = 3\) (vecteur \((1, 1)\)) et \(\lambda = 1\) (vecteur \((1, -1)\)).
- Matrice symétrique réelle : valeurs propres réelles et vecteurs propres orthogonaux. C'est la base de l'**ACP** (PCA).

## En NumPy

```python
import numpy as np
u, v = np.array([1, 2, -1]), np.array([3, 0, 2])
A = np.array([[1, 2], [3, 4]])
print(u @ v, np.linalg.norm(u), np.cross(u, v))   # 1 2.449489742783178 [ 4 -5 -6]
print(A @ A.T)                 # [[ 5 11] [11 25]] : produit matriciel (@), PAS A * A.T (terme à terme)
print(np.linalg.det(A))        # -2.0000000000000004 : calcul en flottants !
print(np.linalg.solve(A, [5, 6]))                  # [-4.   4.5]   (mieux que inv(A) @ b)
print(np.linalg.matrix_rank(np.array([[1, 2], [2, 4]])))   # 1
valeurs, vecteurs = np.linalg.eigh(np.array([[2, 1], [1, 2]]))   # eigh : matrice SYMÉTRIQUE
print(valeurs)                 # [1. 3.] ; les vecteurs propres sont les COLONNES de `vecteurs`
```

- Pour savoir si une matrice est inversible, ne teste pas `det == 0` : regarde `matrix_rank` ou le conditionnement `np.linalg.cond`.
- Pour résoudre un système, `solve` est plus rapide et plus précis que `inv(A) @ b`.
- Matrice symétrique (covariance) : `eigh` donne des valeurs propres réelles et triées ; `eig` (cas général) peut renvoyer des complexes (`3.+0.j`).

## Où ça sert en IA et en data

| Notion | Usage |
| --- | --- |
| produit scalaire, cosinus | similarité d'**embeddings** (RAG, recommandation) |
| \(y = Wx + b\) | une couche **dense** d'un réseau de neurones |
| \(XW\) | traiter tout un **batch** d'exemples en un seul produit |
| \(QK^\top\) | scores d'**attention** des Transformers |
| \(\hat\beta = (X^\top X)^{-1}X^\top y\) | **régression linéaire** : il faut des colonnes indépendantes |
| valeurs propres de la covariance | **ACP** (PCA), réduction de dimension |
| \(\operatorname{rg}\), \(\det = 0\) | variables **colinéaires**, modèle mal posé |

## Pièges classiques

- \(AB \ne BA\) ; \((AB)^\top = B^\top A^\top\) ; \((AB)^{-1} = B^{-1}A^{-1}\).
- \(AB = 0\) n'implique **pas** \(A = 0\) ou \(B = 0\).
- \(\det(\lambda A) = \lambda^n \det A\), et non \(\lambda \det A\).
- La règle de Sarrus ne marche **qu'en 3×3**.
- Seule une matrice **carrée** a un déterminant et peut avoir un inverse.
- En NumPy, `*` multiplie terme à terme et `@` fait le produit matriciel.
- Un vecteur 1D NumPy n'est ni ligne ni colonne : `v.T` ne change rien. Utilise `v.reshape(-1, 1)` si besoin.

## Auto-test

::: quiz Dimensions
\(A\) est \(3 \times 2\) et \(B\) est \(2 \times 4\). Quel produit est défini, et de quelle taille ?
- [x] \(AB\), de taille \(3 \times 4\)
- [ ] \(BA\), de taille \(2 \times 2\)
- [ ] Les deux, de taille \(3 \times 4\)
- [ ] Aucun
> \((3 \times \mathbf 2)(\mathbf 2 \times 4)\) : les dimensions intérieures coïncident, et le résultat prend les dimensions extérieures. \(BA\) demanderait \((2 \times \mathbf 4)(\mathbf 3 \times 2)\), impossible.
:::

::: quiz Déterminant d'un multiple
\(A\) est \(3 \times 3\) avec \(\det A = 5\). Que vaut \(\det(-2A)\) ?
- [ ] \(-10\)
- [ ] \(10\)
- [x] \(-40\)
- [ ] \(40\)
> Chacune des 3 lignes est multipliée par \(-2\) : \(\det(-2A) = (-2)^3 \times 5 = -40\).
:::

::: quiz Inversibilité
Les vecteurs \((1, 2, 3)\), \((4, 5, 6)\) et \((7, 8, 9)\) forment-ils une base de \(\mathbb R^3\) ?
- [ ] Oui, ils sont tous différents
- [x] Non : \((7,8,9) = 2\,(4,5,6) - (1,2,3)\), le déterminant est nul (rang 2)
- [ ] Oui, car il y en a 3
- [ ] Impossible à dire sans calculer un inverse
> Trois vecteurs de \(\mathbb R^3\) forment une base seulement s'ils sont libres. Ici, l'un est combinaison des deux autres, donc \(\det = 0\) et le rang vaut 2.
:::

::: quiz Orthogonalité
Pour quelle valeur de \(k\) les vecteurs \((2, k, 1)\) et \((1, 3, -5)\) sont-ils orthogonaux ?
- [ ] \(k = 0\)
- [x] \(k = 1\)
- [ ] \(k = -1\)
- [ ] \(k = 3\)
> \(2 \times 1 + 3k - 5 = 0 \iff k = 1\).
:::
