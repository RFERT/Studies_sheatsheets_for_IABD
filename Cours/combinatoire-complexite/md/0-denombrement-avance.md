---
title: Dénombrement avancé — récurrences, fonctions génératrices et symétries
subtitle: Compter ce qu'on ne peut pas énumérer : mettre un problème en équation, le résoudre, et vérifier par la machine.
domains: IA, DATA
tags: combinatoire, récurrence, Fibonacci, fonction génératrice, Catalan, inclusion-exclusion, surjections, Burnside, Bell, Stirling
niveau: Intermédiaire à avancé (3e année)
duree: 90 min
objectifs: Modéliser un dénombrement par une récurrence et la résoudre ; utiliser une fonction génératrice pour compter des décompositions ; appliquer l'inclusion-exclusion et le lemme de Burnside ; estimer l'ordre de grandeur d'un dénombrement (Stirling) ; valider chaque formule par une énumération exhaustive.
---

::: goal Prérequis
Ce module suppose acquis le **Module 10 — Combinatoire** de Mathématiques (les 4 modèles de tirage, \(\binom{n}{k}\), étoiles et barres, inclusion-exclusion de base, Catalan/Stirling/Bell en culture) et le **Module 7** (principes de dénombrement). Côté code, il faut savoir écrire une boucle et une fonction Python. Si « combien de mains de 5 cartes contiennent exactement deux paires ? » te pose problème, reprends d'abord le Module 10.
:::

## 1. Pourquoi aller plus loin que les formules de base ?

Les formules \(n!\), \(\binom{n}{k}\), \(n^k\) traitent des situations **où les objets se choisissent indépendamment**. Dès qu'une **contrainte** relie les choix (« pas deux 1 consécutifs », « la somme vaut 100 », « deux colliers identiques à rotation près »), il n'y a plus de formule directe. Trois outils prennent le relais :

| Outil | Idée | Exemple typique |
| --- | --- | --- |
| **Récurrence** | exprimer le nombre de solutions de taille \(n\) à partir des tailles plus petites | chaînes sans motif interdit, pavages |
| **Fonction génératrice** | encoder toute une suite dans une série et laisser l'algèbre compter | rendu de monnaie, partitions d'entiers |
| **Symétrie (Burnside)** | compter des objets « à transformation près » | colliers, graphes non étiquetés, molécules |

En Data/IA, ces comptes mesurent la **taille d'un espace de recherche** : nombre de sous-ensembles de variables (\(2^p\)), de clusterings possibles (nombres de Bell), d'arbres syntaxiques d'une phrase (Catalan), de configurations d'une grille d'hyperparamètres. Savoir que cet espace explose dit **quand** une recherche exhaustive est impossible — c'est le pont vers le module 3 (complexité).

::: tip Méthode de travail pour tout ce module
1. Calcule à la main les **petits cas** (\(n = 1, 2, 3, 4\)).
2. Propose une formule ou une récurrence.
3. **Vérifie par force brute** en Python sur \(n \le 10\) : l'ordinateur ne se trompe pas en énumérant.
4. Seulement ensuite, fais confiance à la formule pour les grands \(n\).
:::

## 2. Récurrences : mettre un comptage en équation

### 2.1 Le raisonnement « par le dernier choix »

**Problème.** Combien de chaînes binaires de longueur \(n\) ne contiennent pas deux 1 consécutifs ? Notons \(a_n\) ce nombre.

On regarde **le dernier caractère** :

- s'il vaut 0, les \(n-1\) premiers forment n'importe quelle chaîne valide : \(a_{n-1}\) possibilités ;
- s'il vaut 1, l'avant-dernier vaut forcément 0, et les \(n-2\) premiers forment une chaîne valide : \(a_{n-2}\) possibilités.

Les deux cas sont **disjoints** et **couvrent tout** : \(a_n = a_{n-1} + a_{n-2}\), avec \(a_1 = 2\) (« 0 », « 1 ») et \(a_2 = 3\) (« 00 », « 01 », « 10 »). C'est la suite de Fibonacci décalée : \(a_n = F_{n+2}\).

```python
from itertools import product

def brute(n):
    return sum(1 for s in product("01", repeat=n) if "11" not in "".join(s))

def recurrence(n):
    a, b = 2, 3                      # a_1, a_2
    if n == 1:
        return a
    for _ in range(n - 2):
        a, b = b, a + b
    return b

print([brute(n) for n in range(1, 11)])        # [2, 3, 5, 8, 13, 21, 34, 55, 89, 144]
print([recurrence(n) for n in range(1, 11)])   # identique
```

::: def Les trois ingrédients d'une récurrence correcte
1. Une **partition** des objets de taille \(n\) en cas **disjoints** (sinon on compte deux fois).
2. Une **bijection** entre chaque cas et des objets plus petits (sinon le nombre de cas est faux).
3. Des **conditions initiales** en nombre suffisant (autant que l'ordre de la récurrence).
:::

### 2.2 Résoudre une récurrence linéaire

Une récurrence **linéaire homogène à coefficients constants** d'ordre 2 s'écrit \(a_n = c_1 a_{n-1} + c_2 a_{n-2}\). On cherche des solutions de la forme \(a_n = r^n\) : en divisant par \(r^{n-2}\), on obtient l'**équation caractéristique**

\[ r^2 = c_1 r + c_2 . \]

- Deux racines distinctes \(r_1 \neq r_2\) : \(a_n = A\,r_1^n + B\,r_2^n\).
- Une racine double \(r\) : \(a_n = (A + Bn)\,r^n\).

Les constantes \(A, B\) se fixent avec les conditions initiales.

**Fibonacci** (\(F_0 = 0, F_1 = 1\)) : \(r^2 = r + 1\) donne \(\varphi = \frac{1+\sqrt5}{2} \approx 1{,}618\) et \(\psi = \frac{1-\sqrt5}{2} \approx -0{,}618\). Avec \(F_0 = A + B = 0\) et \(F_1 = A\varphi + B\psi = 1\) :

\[ F_n = \frac{\varphi^n - \psi^n}{\sqrt5} \qquad \text{(formule de Binet)} \]

Comme \(|\psi| < 1\), \(\psi^n \to 0\) : \(F_n\) est l'entier le plus proche de \(\varphi^n/\sqrt5\) (ex. \(F_{30} = 832\,040\)). **Conséquence pour l'algorithmique** : la récursion naïve `fib(n-1) + fib(n-2)` fait un nombre d'appels qui croît comme \(\varphi^n\) — exponentiel. La même récurrence compte les solutions **et** mesure le coût de l'algorithme naïf.

### 2.3 Récurrences non homogènes : les tours de Hanoï

Déplacer \(n\) disques : déplacer les \(n-1\) du dessus (\(T_{n-1}\)), le grand (1), puis les \(n-1\) par-dessus (\(T_{n-1}\)) :

\[ T_n = 2T_{n-1} + 1, \quad T_1 = 1 . \]

Astuce : poser \(U_n = T_n + 1\) donne \(U_n = 2U_{n-1}\), donc \(U_n = 2^n\) et \(T_n = 2^n - 1\). Avec 64 disques, à un déplacement par seconde : environ 585 milliards d'années.

::: info Méthode générale
Solution = solution générale de l'équation **homogène** + **une** solution particulière. Pour un second membre constant, on essaie une constante ; pour un polynôme, un polynôme de même degré ; pour \(k^n\), un multiple de \(k^n\) (ou \(n\,k^n\) si \(k\) est racine caractéristique).
:::

::: quiz Quiz 1.1 — Pavages
On pave un rectangle \(2 \times n\) avec des dominos \(1 \times 2\) (debout ou couchés). En regardant le bord droit, quelle récurrence obtient-on pour le nombre \(p_n\) de pavages ?

- [ ] \(p_n = 2p_{n-1}\)
- [x] \(p_n = p_{n-1} + p_{n-2}\)
- [ ] \(p_n = p_{n-1} + 2p_{n-2}\)
- [ ] \(p_n = n\,p_{n-1}\)
  > Soit la dernière colonne est un domino **debout** (reste un \(2 \times (n-1)\)), soit les deux dernières colonnes sont couvertes par **deux dominos couchés** empilés (reste un \(2 \times (n-2)\)) — un seul domino couché laisserait un trou impossible à combler. Avec \(p_1 = 1\), \(p_2 = 2\) : \(p_n = F_{n+1}\).
:::

## 3. Fonctions génératrices : l'algèbre qui compte à ta place

### 3.1 L'idée

À une suite \((a_n)\) on associe la **série génératrice ordinaire** \(A(x) = \sum_{n \ge 0} a_n x^n\). On ne cherche pas à évaluer \(x\) : la variable sert d'**étiquette**, et l'exposant porte la taille.

::: def Le produit compte les combinaisons
Si \(A(x)\) compte les façons de produire une quantité avec la ressource A et \(B(x)\) avec la ressource B, alors le coefficient de \(x^n\) dans \(A(x)B(x)\) est \(\sum_{k} a_k\,b_{n-k}\) : le nombre de façons de produire **au total** \(n\) en combinant A et B. Multiplier les séries, c'est **combiner indépendamment** les choix.
:::

### 3.2 Rendu de monnaie

Avec des pièces de 1, 2 et 5 € en quantité illimitée, combien de façons de payer \(n\) € ? Utiliser \(k\) pièces de 2 € produit \(2k\) € : la série « pièces de 2 » est \(1 + x^2 + x^4 + \dots = \frac{1}{1-x^2}\). Donc

\[ \sum_n c_n x^n = \frac{1}{(1-x)(1-x^2)(1-x^5)} . \]

Développer ce produit **est** un algorithme : multiplier par \(\frac{1}{1-x^p}\) revient à faire `t[s] += t[s - p]` pour \(s\) croissant. C'est exactement la programmation dynamique du rendu de monnaie.

```python
def nb_facons(n, pieces):
    t = [1] + [0] * n                  # coefficients de la série ; au départ : 1 (rien payé)
    for p in pieces:                   # multiplication par 1 / (1 - x^p)
        for s in range(p, n + 1):
            t[s] += t[s - p]
    return t[n]

print(nb_facons(10, [1, 2, 5]))                  # 10
print(nb_facons(100, [1, 2, 5, 10, 20, 50]))     # 4562
```

::: warn Combinaisons, pas arrangements
L'ordre des boucles (pièces à l'extérieur, montants à l'intérieur) compte chaque **multiensemble** de pièces une seule fois : {2, 2, 1} et {1, 2, 2} sont la même façon de payer. Inverser les boucles compterait les **suites** ordonnées (2+2+1, 2+1+2, 1+2+2…), un autre problème. C'est la distinction combinaison/arrangement, en habit algorithmique.
:::

### 3.3 Un théorème qu'on démontre en une ligne : Euler

Une **partition** de \(n\) est une écriture de \(n\) comme somme d'entiers positifs sans tenir compte de l'ordre. Euler (1748) : *le nombre de partitions de \(n\) en parts **distinctes** est égal au nombre de partitions en parts **impaires**.* Exemple \(n = 6\) : distinctes {6, 5+1, 4+2, 3+2+1} ; impaires {5+1, 3+3, 3+1+1+1, 1+1+1+1+1+1} — 4 chacune.

*Preuve par séries.* Parts distinctes : chaque entier \(k\) est utilisé 0 ou 1 fois, d'où \(\prod_{k \ge 1}(1 + x^k)\). Or \(1 + x^k = \frac{1 - x^{2k}}{1 - x^k}\), donc

\[ \prod_{k\ge1}(1+x^k) = \prod_{k\ge1}\frac{1-x^{2k}}{1-x^k} = \prod_{k \text{ impair}} \frac{1}{1-x^k}, \]

car les facteurs pairs du dénominateur se simplifient avec le numérateur. Le membre de droite est la série des partitions en parts impaires. ∎

```python
def partitions(n, parts, distinctes):
    t = [1] + [0] * n
    for p in parts:
        # parts distinctes : s décroissant (chaque part au plus une fois, comme le sac à dos 0/1)
        plage = range(n, p - 1, -1) if distinctes else range(p, n + 1)
        for s in plage:
            t[s] += t[s - p]
    return t[n]

print([partitions(n, range(1, n + 1), True) for n in range(1, 16)])
print([partitions(n, range(1, n + 1, 2), False) for n in range(1, 16)])
# les deux : [1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22, 27]
```

Remarque le parallèle code/maths : parcourir \(s\) en **décroissant** interdit de réutiliser une part (facteur \(1 + x^p\)), en **croissant** l'autorise (facteur \(\frac{1}{1-x^p}\)). C'est la différence entre le sac à dos 0/1 et le sac à dos non borné du cours d'algorithmique avancée.

### 3.4 Catalan par la série génératrice

Un **arbre binaire** à \(n\) nœuds est soit vide, soit une racine avec un sous-arbre gauche à \(k\) nœuds et un droit à \(n-1-k\) :

\[ C_0 = 1, \qquad C_n = \sum_{k=0}^{n-1} C_k\,C_{n-1-k} . \]

En série : \(C(x) = 1 + x\,C(x)^2\). C'est une équation du second degré en \(C(x)\) ; la racine qui reste finie en \(x = 0\) est

\[ C(x) = \frac{1 - \sqrt{1-4x}}{2x} \quad\Longrightarrow\quad C_n = \frac{1}{n+1}\binom{2n}{n} \]

(en développant \(\sqrt{1-4x}\) par la formule du binôme généralisée). Suite : 1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862, 16796.

Les mêmes nombres comptent les **parenthésages** valides, les **chemins de Dyck**, les **triangulations** d'un polygone à \(n+2\) côtés, et les **arbres syntaxiques binaires** d'une suite de \(n+1\) mots : une phrase de 11 mots admet jusqu'à \(C_{10} = 16\,796\) analyses binaires, d'où les algorithmes de parsing en programmation dynamique (CYK) plutôt qu'une énumération.

::: quiz Quiz 1.2 — Lire une série
Quelle série génératrice compte les façons d'obtenir une somme \(n\) en lançant **trois dés** à 6 faces (dés distinguables) ?

- [ ] \(\frac{1}{(1-x)^3}\)
- [x] \((x + x^2 + x^3 + x^4 + x^5 + x^6)^3\)
- [ ] \(3(x + x^2 + \dots + x^6)\)
- [ ] \(\frac{1}{(1-x)(1-x^2)\cdots(1-x^6)}\)
  > Chaque dé contribue \(x^1\) à \(x^6\), une fois exactement ; trois dés indépendants = produit de trois facteurs. Le coefficient de \(x^{10}\) vaut 27 (sur \(6^3 = 216\) issues). La dernière proposition compterait les partitions de \(n\) en parts ≤ 6, un tout autre problème.
:::

## 4. Inclusion-exclusion : compter en corrigeant ses excès

::: def Formule générale
Pour des ensembles \(A_1, \dots, A_m\) inclus dans un univers \(\Omega\), le nombre d'éléments qui ne sont dans **aucun** \(A_i\) vaut

\[ \Big|\,\Omega \setminus \bigcup_i A_i\Big| = \sum_{S \subseteq \{1..m\}} (-1)^{|S|}\,\Big|\bigcap_{i \in S} A_i\Big| \]

(le terme \(S = \varnothing\) vaut \(|\Omega|\)). Utile quand les **intersections** sont faciles à compter alors que l'union ne l'est pas.
:::

### 4.1 Surjections

Combien de fonctions de \(\{1..n\}\) vers \(\{1..k\}\) atteignent **toutes** les valeurs ? Soit \(A_j\) = « la valeur \(j\) n'est jamais atteinte ». Une intersection de \(i\) tels ensembles compte les fonctions vers \(k - i\) valeurs : \((k-i)^n\). D'où

\[ \operatorname{Surj}(n,k) = \sum_{i=0}^{k} (-1)^i \binom{k}{i}(k-i)^n . \]

Exemple : \(\operatorname{Surj}(5, 3) = 3^5 - 3\cdot2^5 + 3\cdot1^5 - 0 = 243 - 96 + 3 = 150\). Interprétation data : répartir 5 tâches sur 3 workers **sans en laisser un inactif**. Et \(\operatorname{Surj}(n,k) = k!\,S(n,k)\), où \(S(n,k)\) (Stirling de 2e espèce) compte les partitions en \(k\) groupes **non étiquetés** — c'est-à-dire les **clusterings** en exactement \(k\) clusters.

### 4.2 Dérangements

Une permutation sans point fixe (personne ne récupère son propre chapeau) : avec \(A_i\) = « \(i\) est fixe », \(|A_{i_1} \cap \dots \cap A_{i_j}| = (n-j)!\), d'où

\[ D_n = \sum_{j=0}^{n}(-1)^j\binom{n}{j}(n-j)! = n!\sum_{j=0}^{n}\frac{(-1)^j}{j!} \approx \frac{n!}{e} . \]

En fait \(D_n\) est **exactement** l'entier le plus proche de \(n!/e\) pour \(n \ge 1\) : 0, 1, 2, 9, 44, 265, 1854, 14833. La probabilité qu'une permutation aléatoire n'ait aucun point fixe tend vers \(1/e \approx 36{,}8\,\%\) — étonnamment indépendante de \(n\).

### 4.3 L'indicatrice d'Euler

\(\varphi(n)\) = nombre d'entiers de \(\{1..n\}\) premiers avec \(n\). Si \(n = p_1^{a_1}\cdots p_r^{a_r}\), en excluant les multiples de chaque \(p_i\) :

\[ \varphi(n) = n\prod_{i=1}^{r}\Big(1 - \frac{1}{p_i}\Big) . \]

Ex. \(\varphi(12) = 12 \cdot \frac12 \cdot \frac23 = 4\) (1, 5, 7, 11). C'est la fonction au cœur de RSA (cours de cryptographie) et du lemme de Burnside ci-dessous.

```python
from itertools import permutations, product
from math import comb, e, factorial

def surj(n, k):
    return sum((-1) ** i * comb(k, i) * (k - i) ** n for i in range(k + 1))

def surj_brute(n, k):
    return sum(1 for f in product(range(k), repeat=n) if len(set(f)) == k)

def derangements_brute(n):
    return sum(1 for p in permutations(range(n)) if all(p[i] != i for i in range(n)))

print(surj(5, 3), surj_brute(5, 3))                          # 150 150
print([derangements_brute(n) for n in range(1, 9)])          # [0, 1, 2, 9, 44, 265, 1854, 14833]
print([round(factorial(n) / e) for n in range(1, 9)])        # identique
```

## 5. Compter à symétrie près : le lemme de Burnside

Combien de **colliers** de 6 perles noires ou blanches, si deux colliers qui se déduisent l'un de l'autre par **rotation** sont identiques ? Diviser \(2^6 = 64\) par 6 ne marche pas : 64/6 n'est même pas entier, car certains colliers (tout noir) sont invariants par plusieurs rotations.

::: theorem Lemme de Burnside
Si un groupe fini \(G\) de transformations agit sur un ensemble \(X\), le nombre d'**orbites** (objets distincts à transformation près) est la **moyenne** du nombre de points fixes :

\[ |X/G| = \frac{1}{|G|}\sum_{g \in G}|\operatorname{Fix}(g)| . \]
:::

Pour les rotations d'un collier de \(n\) perles à \(k\) couleurs, la rotation de \(r\) crans fixe exactement \(k^{\gcd(r,n)}\) colliers (ceux qui sont périodiques de période \(\gcd(r,n)\)). En regroupant par \(d = n/\gcd(r,n)\) :

\[ N(n,k) = \frac{1}{n}\sum_{d \mid n}\varphi(d)\,k^{n/d} . \]

Pour \(n = 6, k = 2\) : \(\frac16\big(\varphi(1)2^6 + \varphi(2)2^3 + \varphi(3)2^2 + \varphi(6)2^1\big) = \frac{64 + 8 + 8 + 4}{6} = 14\).

```python
from itertools import product
from math import gcd

def phi(n):
    return sum(1 for k in range(1, n + 1) if gcd(k, n) == 1)

def colliers(n, k):
    return sum(phi(d) * k ** (n // d) for d in range(1, n + 1) if n % d == 0) // n

def colliers_brute(n, k):
    # représentant canonique d'un collier : la plus petite de ses rotations
    return len({min(c[i:] + c[:i] for i in range(n)) for c in product(range(k), repeat=n)})

print(colliers(6, 2), colliers_brute(6, 2))   # 14 14
print(colliers(8, 3), colliers_brute(8, 3))   # 834 834
```

La technique du **représentant canonique** (`min` des rotations) est elle-même un outil algorithmique : on l'utilise pour dédoublonner des molécules (SMILES canonique), des graphes (forme canonique pour l'isomorphisme) ou des états symétriques d'un jeu pour réduire l'espace de recherche.

## 6. Ordres de grandeur : Stirling et ses conséquences

::: viz pascal Le triangle de Pascal, réservoir de coefficients
lignes: 12
Les coefficients \(\binom{2n}{n}\) sont au centre des lignes paires ; Catalan vaut \(\binom{2n}{n}/(n+1)\). Observe la croissance du coefficient central (≈ \(4^n/\sqrt{\pi n}\)), puis passe en mode parité : la figure fractale de Sierpiński apparaît (théorème de Lucas).
:::

Les dénombrements exacts deviennent vite astronomiques ; on raisonne alors **asymptotiquement**.

\[ n! \sim \sqrt{2\pi n}\,\Big(\frac{n}{e}\Big)^n, \qquad \binom{2n}{n} \sim \frac{4^n}{\sqrt{\pi n}}, \qquad C_n \sim \frac{4^n}{n^{3/2}\sqrt{\pi}} . \]

Le rapport \(n!/\text{Stirling}\) vaut 1,017 pour \(n = 5\), 1,008 pour \(n = 10\), 1,002 pour \(n = 50\) : l'approximation est excellente même pour de petits \(n\) (l'erreur relative est d'environ \(\frac{1}{12n}\)).

::: info Une conséquence majeure : aucun tri par comparaisons ne bat \(n \log n\)
Un tri par comparaisons doit distinguer les \(n!\) ordres possibles de l'entrée. Chaque comparaison donne une réponse binaire, donc \(c\) comparaisons distinguent au plus \(2^c\) cas : il faut \(c \ge \log_2(n!)\). Par Stirling, \(\log_2(n!) = n\log_2 n - n\log_2 e + O(\log n)\). Pour \(n = 10^6\) : \(\log_2(n!) \approx 1{,}85\cdot10^7\) comparaisons au minimum, contre \(n\log_2 n \approx 1{,}99\cdot10^7\). Le tri fusion est donc **optimal** à une constante près. Cet argument de **théorie de l'information** est repris au module 2.
:::

| Objet | Nombre pour \(n = 10\) | Pour \(n = 20\) | Ce que ça dit |
| --- | --- | --- | --- |
| Sous-ensembles de variables \(2^n\) | 1 024 | ≈ 10⁶ | sélection exhaustive impossible au-delà de ~30 variables |
| Clusterings (Bell \(B_n\)) | 115 975 | ≈ 5,2 · 10¹³ | on ne teste pas toutes les partitions : on optimise (K-means…) |
| Ordres (\(n!\)) | 3 628 800 | ≈ 2,4 · 10¹⁸ | voyageur de commerce par force brute : hors de portée |
| Arbres binaires (\(C_n\)) | 16 796 | ≈ 6,6 · 10⁹ | les arbres de décision sont construits gloutonnement |

::: exo Exercice 1 — Codes sous contrainte
Un code de longueur \(n\) utilise les chiffres 0–9 et ne doit **jamais** contenir deux chiffres identiques consécutifs. Établis la formule ; puis compte les codes de longueur \(n\) contenant **au moins une fois** chacun des chiffres 0, 1 et 2 (sans la contrainte de consécutivité). Vérifie les deux par force brute pour \(n = 4\).
?? Voir la solution
**Première question.** Le premier chiffre a 10 choix, chaque suivant 9 (tout sauf le précédent) : \(10 \cdot 9^{n-1}\) ; pour \(n = 4\), \(7\,290\).

**Deuxième question** (inclusion-exclusion). \(A_d\) = « le chiffre \(d\) n'apparaît pas », pour \(d \in \{0, 1, 2\}\). Codes hors de tous les \(A_d\) :

\[ 10^n - 3\cdot9^n + 3\cdot8^n - 7^n . \]

Pour \(n = 4\) : \(10\,000 - 19\,683 + 12\,288 - 2\,401 = 204\).

```python
from itertools import product

n = 4
codes = list(product(range(10), repeat=n))
q1 = sum(1 for c in codes if all(c[i] != c[i + 1] for i in range(n - 1)))
q2 = sum(1 for c in codes if {0, 1, 2} <= set(c))
print(q1, 10 * 9 ** (n - 1))                    # 7290 7290
print(q2, 10**n - 3 * 9**n + 3 * 8**n - 7**n)   # 204 204
```

Piège évité : compter « choisir les positions de 0, 1, 2 puis remplir le reste » donnerait \(4\cdot3\cdot2\cdot10 = 240\), car un code comme 0120 serait compté deux fois (le 0 « imposé » peut être l'un ou l'autre). L'inclusion-exclusion corrige précisément ces doublons.
:::

::: exo Exercice 2 — Escaliers et récurrence d'ordre 3
On monte un escalier de \(n\) marches par pas de 1, 2 ou 3 marches. Donne la récurrence du nombre \(e_n\) de façons, ses conditions initiales, \(e_{10}\), puis l'ordre de grandeur de la croissance.
?? Voir la solution
Dernier pas de 1, 2 ou 3 marches : \(e_n = e_{n-1} + e_{n-2} + e_{n-3}\), avec \(e_0 = 1\) (ne rien faire), \(e_1 = 1\), \(e_2 = 2\). D'où 1, 1, 2, 4, 7, 13, 24, 44, 81, 149, **274** pour \(e_{10}\) (« tribonacci »).

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def e(n):
    if n < 0:
        return 0
    if n == 0:
        return 1
    return e(n - 1) + e(n - 2) + e(n - 3)

def brute(n):
    # énumération explicite des suites de pas, sans cache
    if n == 0:
        return 1
    return sum(brute(n - p) for p in (1, 2, 3) if p <= n)

print([e(n) for n in range(11)])   # [1, 1, 2, 4, 7, 13, 24, 44, 81, 149, 274]
print(brute(10))                   # 274
print(round(e(40) / e(39), 6))     # 1.839287 : racine réelle de r^3 = r^2 + r + 1
```

L'équation caractéristique \(r^3 = r^2 + r + 1\) a une racine réelle \(\approx 1{,}8393\) et deux racines complexes de module < 1 : \(e_n\) croît comme \(1{,}8393^n\). Le `lru_cache` transforme l'appel récursif exponentiel en calcul linéaire — c'est la mémoïsation du cours d'algorithmique.
:::

::: exo Exercice 3 — Bracelets et symétrie
Combien de colliers de 5 perles à 3 couleurs (rotations seulement) ? Si l'on autorise aussi le **retournement** (bracelets), le groupe a 10 éléments : 5 rotations et 5 réflexions. Pour \(n = 5\) impair, chaque réflexion fixe \(k^3\) colorations (l'axe passe par une perle, les 4 autres forment 2 paires). Calcule le nombre de bracelets.
?? Voir la solution
Colliers : \(\frac15\big(\varphi(1)3^5 + \varphi(5)3^1\big) = \frac{243 + 4\cdot3}{5} = 51\).

Bracelets : \(\frac{1}{10}\big(3^5 + 4\cdot3 + 5\cdot3^3\big) = \frac{255 + 135}{10} = 39\).

```python
from itertools import product

def canon_bracelet(c):
    rots = [c[i:] + c[:i] for i in range(len(c))]
    return min(rots + [r[::-1] for r in rots])

def canon_collier(c):
    return min(c[i:] + c[:i] for i in range(len(c)))

tous = list(product(range(3), repeat=5))
print(len({canon_collier(c) for c in tous}), len({canon_bracelet(c) for c in tous}))   # 51 39
```

Moins de bracelets que de colliers : plus le groupe de symétries est grand, plus d'objets sont identifiés entre eux.
:::

::: quiz Quiz 1.3 — Nombre de clusterings
Tu veux tester **toutes** les façons de regrouper 15 clients en groupes (nombre de groupes libre). Combien y en a-t-il ?

- [ ] \(2^{15} = 32\,768\)
- [ ] \(15! \approx 1{,}3\cdot10^{12}\)
- [x] Le nombre de Bell \(B_{15} = 1\,382\,958\,545\)
- [ ] \(\binom{15}{2} = 105\)
  > Une partition d'un ensemble en blocs non étiquetés est comptée par \(B_n = \sum_k S(n,k)\). Déjà 1,4 milliard pour 15 points : voilà pourquoi le clustering procède par optimisation locale (K-means, agglomératif) et non par énumération.
:::

::: culture Grandes figures du dénombrement
- **Leonhard Euler** (1707-1783) introduit les séries génératrices pour les partitions d'entiers et démontre le théorème « distinctes = impaires » en 1748. Il étudie aussi les dérangements et l'indicatrice \(\varphi\).
- **Eugène Catalan** (1814-1894) donne son nom aux nombres qui comptent les parenthésages, déjà rencontrés par Ming Antu en Chine dans les années 1730.
- **William Burnside** publie en 1897 le lemme qui porte son nom en l'attribuant à Frobenius ; il était connu de Cauchy. **George Pólya** (1937) le généralise en une théorie du dénombrement des isomères chimiques.
- **G. H. Hardy** et **Srinivasa Ramanujan** (1918) trouvent l'asymptotique du nombre de partitions \(p(n) \sim \frac{1}{4n\sqrt3}e^{\pi\sqrt{2n/3}}\) — un des grands triomphes de l'analyse appliquée au discret.
- **Philippe Flajolet** (INRIA, 1948-2011) et Robert Sedgewick ont unifié l'analyse d'algorithmes et la combinatoire analytique (*Analytic Combinatorics*, 2009) ; HyperLogLog en est un produit direct.

Pour aller plus loin : [OEIS, l'encyclopédie des suites d'entiers](https://oeis.org) (tape 1, 1, 2, 5, 14, 42 pour retrouver Catalan), [Analytic Combinatorics — Flajolet & Sedgewick (PDF)](https://algo.inria.fr/flajolet/Publications/book.pdf), [generatingfunctionology — H. Wilf (PDF libre)](https://www2.math.upenn.edu/~wilf/gfology2.pdf).
:::

## Synthèse

| Situation | Outil | Réflexe |
| --- | --- | --- |
| choix successifs contraints par les précédents | récurrence par le dernier choix | cas disjoints + bijection + conditions initiales |
| récurrence linéaire | équation caractéristique | \(A r_1^n + B r_2^n\) ; racine double : \((A + Bn)r^n\) |
| sommes de parts, monnaie, dés | série génératrice | produit = combinaison ; \(\frac{1}{1-x^p}\) = part illimitée |
| « au moins un de chaque », « aucun fixe » | inclusion-exclusion | somme alternée des intersections |
| objets à symétrie près | Burnside | moyenne des points fixes |
| ordre de grandeur | Stirling | \(\log_2 n! \approx n\log_2 n - 1{,}44\,n\) |

## 🔗 Voir aussi

- **Matière** : [[Cours/combinatoire-complexite/Index Combinatoire & complexité|Index Combinatoire & complexité]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/combinatoire-complexite/md/1-analyse-algorithmes|Analyse d'algorithmes]]
- **Prérequis** : [[Cours/mathematiques/md/module-10-combinatoire|Mathématiques — Module 10 Combinatoire]] · [[Cours/mathematiques/md/module-7-discret-complexite|Module 7 Discret & complexité]]
- **Applications** : [[Cours/algo/md/1-arbres-graphes-dp|Algorithmique — programmation dynamique]]
