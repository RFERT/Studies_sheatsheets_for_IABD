---
title: Fiche express — Suites et séries (Séance 4) + tous les prérequis
subtitle: Le contenu de la séance 4 de « Mathématiques pour l'informatique » (suites, convergence, arithmético-géométriques, diagramme en escalier, séries, série géométrique, critère grossier, séries entières, algorithmes itératifs), précédé de tout ce qu'il faut maîtriser avant.
domains: IA, DATA
tags: suite, suite récurrente, limite, convergence, divergence, monotone, bornée, suite arithmétique, suite géométrique, arithmético-géométrique, point fixe, diagramme en escalier, série, somme partielle, série géométrique, critère grossier, série harmonique, série entière, exponentielle, descente de gradient, taux d'apprentissage, prérequis, puissances, sigma, logarithme, croissances comparées
niveau: Révision express
duree: 25 min
---

Fiche de la **Séance 4 — Suites et séries** (3ᵉ année IABD). Elle se lit dans l'ordre :

- 🧱 les **prérequis**, à vérifier en premier : si l'un d'eux coince, le cours ne passera pas ;
- 📘 le **cours** de la séance, notion par notion ;
- 🎯 les **méthodes**, les pièges et un auto-test.

Les exemples chiffrés (tous vérifiés en Python) sont **différents** de ceux de ta fiche d'exercices : tu peux la faire ensuite sans t'être gâché les réponses.

## 🧱 1. La notation Σ (séance 2)

- \(\displaystyle\sum_{n=0}^{N} u_n = u_0 + u_1 + \dots + u_N\) : il y a **\(N + 1\) termes** (et non \(N\)).
- **Linéarité** : \(\sum (a\,u_n + b\,v_n) = a\sum u_n + b\sum v_n\).
- Somme d'une constante : \(\sum_{n=0}^{N} c = (N+1)\,c\).
- Somme des entiers : \(\sum_{n=0}^{N} n = \frac{N(N+1)}{2}\), par exemple \(0 + 1 + \dots + 100 = 5\,050\).
- **Changement d'indice** : \(\sum_{n=1}^{N} u_n = \sum_{k=0}^{N-1} u_{k+1}\).
- Une somme \(\Sigma\) correspond à une boucle `for` qui accumule (`total += u(n)`), ou à un `SUM()` en SQL.

## 🧱 2. Les puissances et le comportement de \(q^n\)

- Règles : \(q^0 = 1\) ; \(q^{n+1} = q \cdot q^n\) ; \(q^{a+b} = q^a q^b\) ; \((q^a)^b = q^{ab}\) ; \(\left(\frac12\right)^n = \frac{1}{2^n}\).
- \((-1)^n\) vaut \(1\) si \(n\) est pair, \(-1\) s'il est impair.

C'est **le** prérequis clé de la séance :

| \(q\) | \(q^n\) quand \(n \to +\infty\) |
| --- | --- |
| \(q > 1\) | \(+\infty\) |
| \(q = 1\) | reste égal à \(1\) |
| \(-1 < q < 1\) | \(0\) |
| \(q = -1\) | alterne \(1, -1, 1, \dots\) : pas de limite |
| \(q < -1\) | alterne en explosant : pas de limite |

## 🧱 3. Valeur absolue et inégalités

- \(\lvert x\rvert\) est la distance de \(x\) à 0. \(\lvert x\rvert < 1 \iff -1 < x < 1\). \(\lvert a - b\rvert\) est la **distance** entre \(a\) et \(b\).
- \(\lvert ab\rvert = \lvert a\rvert\,\lvert b\rvert\), donc \(\lvert q^n\rvert = \lvert q\rvert^n\).
- Multiplier ou diviser une inégalité par un nombre **négatif** en **inverse le sens**.
- \(\lvert u_n - \ell\rvert\) est « l'écart à la limite » : converger, c'est rendre cet écart aussi petit qu'on veut.

## 🧱 4. Limites de référence

- \(\frac1n \to 0\), \(\frac{1}{n^k} \to 0\) (\(k > 0\)), \(\sqrt n \to +\infty\), \(n^k \to +\infty\).
- Fraction de polynômes en \(n\) : on garde les **termes de plus haut degré**. Exemples : \(\frac{n}{n+1} \to 1\), \(\frac{2n^2+1}{n^2-3} \to 2\), \(\frac{n+1}{n^2} \to 0\).
- Sommes, produits et quotients de limites finies se calculent normalement : \(3 + \frac2n \to 3\).
- **Formes indéterminées** : \(\infty - \infty\), \(0 \times \infty\), \(\frac\infty\infty\), \(\frac00\). Dans ce cas, on factorise par le terme dominant.

## 🧱 5. exp, ln et croissances comparées (séance 3)

- \(\ln(ab) = \ln a + \ln b\) ; \(\ln(q^n) = n\ln q\) ; \(e^{\ln x} = x\).
- \(\ln q < 0\) si \(0 < q < 1\).
- **Croissances comparées** : \(\ln n \ll n^a \ll q^n\ (q>1) \ll n!\). Par conséquent \(n^k q^n \to 0\) si \(\lvert q\rvert < 1\).
- **Combien d'itérations ?** On veut \(q^n < \varepsilon\), avec \(0 < q < 1\) :
  - on écrit \(n \ln q < \ln\varepsilon\) ;
  - on divise par \(\ln q < 0\), donc le sens **s'inverse** : \(n > \dfrac{\ln\varepsilon}{\ln q}\).
- Exemple : \(0{,}5^n < 10^{-6}\) dès que \(n > 19{,}93\), soit \(n = 20\).

## 🧱 6. Point fixe, équation du 1er degré, factorielle

- Résoudre \(\ell = a\ell + b\) : on écrit \(\ell - a\ell = b\), donc \(\ell(1-a) = b\), donc \(\ell = \frac{b}{1-a}\), **à condition que \(a \ne 1\)**.
- \(n! = 1 \times 2 \times \dots \times n\), avec \(0! = 1\) et \((n+1)! = (n+1)\,n!\). Exemples : \(3! = 6\), \(4! = 24\).
- Une **fonction** \(f\) transforme une valeur : \(u_{n+1} = f(u_n)\) se lit « on applique \(f\) à la valeur précédente ».

## 🧱 7. Monotonie et bornes

- **Croissante** : \(u_{n+1} \ge u_n\) pour tout \(n\). Pour le montrer, on étudie le **signe** de \(u_{n+1} - u_n\). Si les termes sont positifs, on peut aussi comparer \(\frac{u_{n+1}}{u_n}\) à 1.
- **Majorée** : il existe \(M\) tel que \(u_n \le M\) pour tout \(n\). **Minorée** : il existe \(m\) tel que \(u_n \ge m\) pour tout \(n\). **Bornée** = les deux.
- Un majorant n'est **pas** forcément la limite : \(u_n = 1 - \frac1n\) est majorée par 1, mais aussi par 2.

## 🧱 8. Bonus : la vraie définition de la limite

Le cours utilise une définition intuitive. Pour info, voici la définition formelle, avec les quantificateurs de la séance 2 :

\[ u_n \to \ell \iff \forall \varepsilon > 0,\ \exists N \in \mathbb N,\ \forall n \ge N,\ \lvert u_n - \ell\rvert < \varepsilon \]

- Elle se lit : « pour toute tolérance \(\varepsilon\), la suite finit par rester à moins de \(\varepsilon\) de \(\ell\) ».
- L'ordre \(\forall\varepsilon\,\exists N\) compte : le rang \(N\) **dépend** de \(\varepsilon\).
- Exemple : pour \(\frac1n\), il suffit de prendre \(N > \frac1\varepsilon\).
- C'est exactement le **critère d'arrêt** d'un algorithme : on s'arrête quand l'écart passe sous une tolérance.

## 📘 1. Qu'est-ce qu'une suite ?

- Une **suite** \((u_n)_{n\in\mathbb N}\) est une liste ordonnée de nombres, indexée par \(n\).
- Elle peut être **explicite**, \(u_n = f(n)\) (par exemple \(u_n = \frac1n\)), ou **récurrente**, \(u_{n+1} = f(u_n)\) à partir de \(u_0\).
- Une suite récurrente, c'est **une boucle** : à chaque tour, on met à jour une valeur à partir de la précédente.

```python
def iterer(f, u0, tol=1e-9, max_iter=1000):
    """u_{n+1} = f(u_n) jusqu'à stabilisation : la boucle d'un algorithme itératif."""
    u = u0
    for n in range(1, max_iter + 1):
        suivant = f(u)
        if abs(suivant - u) < tol:      # critère d'arrêt : la suite ne bouge presque plus
            return suivant, n
        u = suivant
    return u, max_iter                  # pas de stabilisation : divergence (ou convergence trop lente)

print(iterer(lambda u: 0.5 * u + 3, 0))              # (5.999999999301508, 33) → converge vers 6
print(iterer(lambda u: 1.5 * u + 1, 0, max_iter=50)) # (1275242998.4280992, 50) → diverge
```

## 📘 2. Convergence et divergence

- \((u_n)\) **converge** vers \(\ell\) si \(u_n\) se rapproche d'aussi près qu'on veut de \(\ell\) quand \(n\) grandit. On note \(\lim_{n\to+\infty} u_n = \ell\). La limite est **unique**.
- Sinon la suite **diverge**, de deux façons possibles :
  - vers \(\pm\infty\) : \(u_n = 2n + 1\) ;
  - en **oscillant** sans se stabiliser : \((-1)^n\).
- Exemples : \(\frac1n \to 0\) ; \(3 + \frac2n \to 3\) ; \(0{,}5^n \to 0\).

## 📘 3. Monotone + bornée ⇒ convergente

- **Théorème (admis)** : si \((u_n)\) est **croissante et majorée**, elle converge. De même, si elle est **décroissante et minorée**.
- Exemple : \(u_n = 3 - \frac{2}{n+2}\) vaut \(2\), \(2{,}33\), \(2{,}5\), \(2{,}6\)…
  - elle est croissante, car \(u_{n+1} - u_n = \frac{2}{n+2} - \frac{2}{n+3} > 0\) ;
  - elle est majorée par 3 ;
  - elle converge donc (ici vers 3).
- L'intérêt : on prouve qu'un algorithme **se stabilise** sans connaître la limite exacte.
- ⚠️ Les deux conditions sont nécessaires : \((-1)^n\) est bornée mais pas monotone, \(n\) est monotone mais pas bornée. Aucune des deux ne converge.

## 📘 4. Suites arithmétiques et géométriques

| | Arithmétique | Géométrique |
| --- | --- | --- |
| Récurrence | \(u_{n+1} = u_n + r\) | \(u_{n+1} = q\,u_n\) |
| Formule explicite | \(u_n = u_0 + nr\) | \(u_n = u_0\,q^n\) |
| Limite | diverge si \(r \ne 0\) | \(\to 0\) si \(\lvert q\rvert < 1\) ; diverge si \(\lvert q\rvert > 1\) (avec \(u_0 \ne 0\)) |
| Idée | on **ajoute** la même quantité | on **multiplie** par le même facteur |

- En IABD : \(u_{n+1} = q\,u_n\) avec \(\lvert q\rvert < 1\) modélise une quantité qui **s'amortit**, comme un taux d'apprentissage qui décroît à chaque époque (*learning rate decay*).

## 📘 5. Arithmético-géométriques : la méthode

On étudie \(u_{n+1} = a\,u_n + b\), avec \(a \ne 1\), en trois étapes **à connaître** :

1. **Point fixe** : on résout \(\ell = a\ell + b\), d'où \(\ell = \frac{b}{1-a}\).
2. On pose \(v_n = u_n - \ell\). Elle est **géométrique de raison \(a\)**, car \(v_{n+1} = (a u_n + b) - (a\ell + b) = a(u_n - \ell) = a\,v_n\).
3. On en déduit \(u_n = \ell + (u_0 - \ell)\,a^n\).

- Exemple du cours : \(u_{n+1} = 0{,}5\,u_n + 3\), \(u_0 = 0\). Alors \(\ell = 6\) et \(u_n = 6 - 6\cdot 0{,}5^n \to 6\).
- Autre exemple : \(u_{n+1} = 0{,}8\,u_n + 2\), \(u_0 = 0\). Alors \(\ell = 10\) et \(u_n = 10 - 10 \cdot 0{,}8^n\), soit \(0, 2, 3{,}6, 4{,}88\)… \(\to 10\).

| \(a\) | Comportement (si \(u_0 \ne \ell\)) |
| --- | --- |
| \(0 < a < 1\) | converge vers \(\ell\) de façon **monotone** |
| \(-1 < a < 0\) | converge vers \(\ell\) en **alternant** de part et d'autre |
| \(a = -1\) | oscille entre deux valeurs |
| \(\lvert a\rvert > 1\) | **diverge** (l'écart à \(\ell\) est multiplié par \(\lvert a\rvert\) à chaque pas) |
| \(a = 1\) | suite arithmétique : pas de point fixe si \(b \ne 0\) |

## 📘 6. Le diagramme en escalier

- Pour \(u_{n+1} = f(u_n)\), on trace \(y = f(x)\) et la droite \(y = x\). Leur intersection est le **point fixe** \((\ell, \ell)\).
- Méthode : on part de \(u_0\) sur l'axe. On monte (ou descend) **verticalement** jusqu'à la courbe : on lit \(u_{n+1}\). On va ensuite **horizontalement** jusqu'à \(y = x\), ce qui reporte \(u_{n+1}\) en abscisse. Puis on recommence.
- Forme du dessin pour \(f(x) = ax + b\) :
  - \(0 < a < 1\) : un **escalier** qui monte (ou descend) vers \(\ell\) ;
  - \(-1 < a < 0\) : une **spirale** qui rentre ;
  - \(\lvert a\rvert > 1\) : le dessin **s'éloigne**.
- Bonus, valable pour toute fonction \(f\) dérivable : le point fixe attire la suite si \(\lvert f'(\ell)\rvert < 1\).

::: viz escalier Diagramme en escalier interactif
a: 0.5
b: 3
u0: 0
Bouge \(a\) : entre 0 et 1, un escalier ; entre −1 et 0, une spirale ; au-delà de 1 en valeur absolue, ça diverge. Essaie aussi les fonctions non linéaires \(\cos x\) et \(\sqrt{2+x}\).
:::

## 📘 7. Séries : sommer une suite

- La **série** de terme général \(u_n\) est la suite des **sommes partielles** \(S_N = \sum_{n=0}^{N} u_n\).
- Elle **converge** si \((S_N)\) a une limite finie. On note alors cette limite \(\sum_{n=0}^{+\infty} u_n\).
- Ne pas confondre la **suite** \((u_n)\) et la **série** \((S_N)\). Par exemple, \(u_n = 1\) converge vers 1, mais \(S_N = N + 1 \to +\infty\).
- En IABD : un coût cumulé, un nombre total de requêtes, une perte accumulée sur plusieurs itérations sont des sommes partielles.

## 📘 8. La série géométrique (formule à connaître)

\[ \sum_{n=0}^{N} q^n = \frac{1 - q^{N+1}}{1 - q} \quad (q \ne 1) \qquad \sum_{n=0}^{+\infty} q^n = \frac{1}{1-q} \quad \text{si } \lvert q\rvert < 1 \]

- Si \(\lvert q\rvert \ge 1\), la série **diverge**.
- Exemples :
  - \(\sum_{n=0}^{4} \left(\frac13\right)^n = \frac{1 - (1/3)^5}{2/3} = \frac{121}{81} \approx 1{,}494\) ;
  - \(\sum_{n=0}^{+\infty} \left(\frac13\right)^n = \frac32\) ;
  - \(\sum_{n=0}^{9} 2^n = 2^{10} - 1 = 1\,023\).
- Avec un premier terme \(u_0\) : \(\sum_{n=0}^{+\infty} u_0 q^n = \frac{u_0}{1-q}\). En commençant à \(n = 1\) : \(\sum_{n=1}^{N} q^n = q\,\frac{1-q^N}{1-q}\).
- Formule mnémotechnique : « premier terme × \(\frac{1 - q^{\text{nombre de termes}}}{1 - q}\) ».

## 📘 9. Le critère grossier

- **Si \(u_n \not\to 0\), alors \(\sum u_n\) diverge.** Exemple : \(\sum \frac{n}{n+1}\) diverge, car \(\frac{n}{n+1} \to 1 \ne 0\). Inutile de calculer la moindre somme.
- ⚠️ **La réciproque est fausse** : si \(u_n \to 0\), on **ne peut rien conclure**.
- Contre-exemple célèbre (aperçu de la suite du cours) : la **série harmonique** \(\sum \frac1n\) diverge, alors que \(\frac1n \to 0\). Elle grandit très lentement, comme \(\ln N\) : \(S_{10} \approx 2{,}93\), \(S_{1000} \approx 7{,}49\), \(S_{10^6} \approx 14{,}39\).

## 📘 10. Séries entières : l'exemple de \(e^x\)

- Une **série entière** a la forme \(\sum a_n x^n\) : c'est un « polynôme infini ». Elle converge pour les \(x\) assez proches de 0. La frontière s'appelle le **rayon de convergence** (notion admise).
- Exemple : \(\frac{1}{1-x} = \sum x^n\) pour \(\lvert x\rvert < 1\). C'est la série géométrique, de rayon 1.

\[ e^x = \sum_{n=0}^{+\infty} \frac{x^n}{n!} = 1 + x + \frac{x^2}{2} + \frac{x^3}{6} + \dots \quad \text{pour tout } x \in \mathbb R \]

- Avec \(x = 0{,}5\) et 4 termes : \(1 + 0{,}5 + 0{,}125 + 0{,}0208 \approx 1{,}6458\), alors que \(e^{0{,}5} \approx 1{,}6487\). Chaque terme ajouté est positif et de plus en plus petit (\(n!\) écrase \(x^n\)) : les sommes partielles **croissent** vers la vraie valeur.
- C'est ainsi que les calculatrices et les bibliothèques calculent \(e^x\) (avec des astuces en plus).

## 📘 11. Convergence d'un algorithme itératif

- Beaucoup d'algorithmes de ML mettent à jour un paramètre par une règle \(\theta_{n+1} = f(\theta_n)\) : descente de gradient, méthode de Newton, point fixe…
- Si la suite converge, l'algorithme se stabilise sur une solution \(\theta^\star\). Si elle diverge ou oscille, il faut **régler** l'algorithme.
- Descente de gradient : \(\theta_{n+1} = \theta_n - \eta\,g(\theta_n)\), où \(\eta\) est le taux d'apprentissage.
- Cas modèle : on minimise \(\frac\lambda2\theta^2\), dont le gradient vaut \(\lambda\theta\). Alors \(\theta_{n+1} = (1 - \eta\lambda)\,\theta_n\) : c'est une **suite géométrique de raison \(1-\eta\lambda\)**.
  - Elle converge \(\iff \lvert 1 - \eta\lambda\rvert < 1 \iff 0 < \eta < \frac2\lambda\).
  - Avec \(\lambda = 4\) et \(\theta_0 = 5\) :

| \(\eta\) | raison | \(\theta_0, \theta_1, \theta_2, \dots\) | verdict |
| --- | --- | --- | --- |
| 0,1 | 0,6 | 5 ; 3 ; 1,8 ; 1,08 | converge, monotone |
| 0,4 | −0,6 | 5 ; −3 ; 1,8 ; −1,08 | converge en oscillant |
| 0,6 | −1,4 | 5 ; −7 ; 9,8 ; −13,72 | **diverge** : \(\eta\) trop grand |

::: viz gradient Descente de gradient : trouver le bon η
fonction: convexe
Augmente progressivement le taux \(\eta\) : convergence, puis oscillation, puis divergence. C'est exactement le tableau ci-dessus.
:::

## 📘 Ce qu'il faut retenir

- Une suite convergente se stabilise vers une **limite unique**.
- Monotone **et** bornée ⇒ convergente.
- Arithmético-géométrique : point fixe \(\ell = \frac{b}{1-a}\), puis \(v_n = u_n - \ell\) est géométrique de raison \(a\).
- Diagramme en escalier : visualiser la convergence vers le point fixe.
- Série = suite des **sommes partielles**. La série géométrique converge \(\iff \lvert q\rvert < 1\), vers \(\frac{1}{1-q}\).
- Critère grossier : \(u_n \not\to 0 \Rightarrow\) divergence. La réciproque est fausse.
- Série entière = polynôme infini, par exemple \(e^x = \sum \frac{x^n}{n!}\).
- En IABD : convergence d'une suite = **stabilisation** d'un algorithme itératif.

## 🎯 Méthodes express

| Question | Réflexe |
| --- | --- |
| \(u_n = f(n)\) converge ? | limites de référence, termes dominants |
| \(u_{n+1} = a u_n + b\) | \(\ell = \frac{b}{1-a}\), puis \(u_n = \ell + (u_0 - \ell)a^n\), puis regarder \(\lvert a\rvert\) |
| Prouver la convergence sans connaître la limite | monotone (signe de \(u_{n+1} - u_n\)) **et** bornée |
| Calculer \(\sum_{n=0}^{N} q^n\) | \(\frac{1-q^{N+1}}{1-q}\), en comptant bien \(N+1\) termes |
| \(\sum_{n=0}^{\infty} q^n\) | si \(\lvert q\rvert < 1\), \(\frac{1}{1-q}\) ; sinon diverge |
| \(\sum u_n\) diverge ? | si \(u_n \not\to 0\), oui. Si \(u_n \to 0\), on ne peut pas conclure |
| Condition sur \(\eta\) | écrire \(\theta_{n+1} = q\,\theta_n\), puis exiger \(\lvert q\rvert < 1\) |
| Combien d'itérations ? | résoudre \(\lvert q\rvert^n < \varepsilon\) avec \(\ln\), en inversant le sens |
| Lire un escalier | escalier si \(a > 0\), spirale si \(a < 0\), qui rentre si \(\lvert a\rvert < 1\) |

## 🎯 Pièges classiques

- Confondre la **suite** \(u_n\) et la **série** \(\sum u_n\).
- \(\sum_{n=0}^{N}\) a \(N + 1\) termes, d'où l'exposant \(N+1\) dans la formule.
- \(u_n \to 0\) ne suffit **pas** pour que \(\sum u_n\) converge (série harmonique).
- Un point fixe existe même quand la suite diverge. Exemple : avec \(u_{n+1} = 1{,}5u_n + 1\), on trouve \(\ell = -2\), mais en partant de 0 la suite explose. Le point fixe est la **seule limite possible**, pas une preuve de convergence.
- \(\ln q < 0\) quand \(q < 1\) : en divisant, on **inverse** l'inégalité.
- \((-1)^n\) n'a **pas** de limite. Elle ne « converge pas vers 0 ou 1 ».
- \(\ell = \frac{b}{1-a}\) n'a pas de sens si \(a = 1\).

## 🎯 Auto-test

::: quiz Point fixe
\(u_{n+1} = 0{,}2\,u_n + 4\), avec \(u_0 = 0\). Vers quoi converge \((u_n)\) ?
- [ ] 4
- [x] 5
- [ ] 20
- [ ] Elle diverge
> \(\ell = \frac{4}{1 - 0{,}2} = 5\), et \(\lvert 0{,}2\rvert < 1\) donc \(u_n = 5 - 5 \cdot 0{,}2^n \to 5\).
:::

::: quiz Série géométrique
Que vaut \(\displaystyle\sum_{n=0}^{+\infty} \left(\frac25\right)^n\) ?
- [ ] \(\frac25\)
- [ ] \(\frac35\)
- [x] \(\frac53\)
- [ ] Elle diverge
> \(\lvert q\rvert = 0{,}4 < 1\), donc la somme vaut \(\frac{1}{1 - 0{,}4} = \frac{1}{0{,}6} = \frac53\).
:::

::: quiz Critère grossier
La série \(\displaystyle\sum \frac{2n+1}{n+3}\) :
- [x] diverge, car son terme général tend vers 2
- [ ] converge, car son terme général est borné
- [ ] converge vers 2
- [ ] on ne peut pas conclure
> \(\frac{2n+1}{n+3} \to 2 \ne 0\) : le critère grossier conclut directement à la divergence.
:::

::: quiz Réciproque fausse
Que dit le critère grossier de \(\displaystyle\sum \frac{1}{n^2}\) ?
- [ ] Elle diverge, car \(\frac1{n^2} \to 0\)
- [x] Rien : \(\frac1{n^2} \to 0\), donc le critère ne permet pas de conclure
- [ ] Elle converge, car \(\frac1{n^2} \to 0\)
- [ ] Elle diverge, comme la série harmonique
> Le critère grossier ne sert qu'à prouver une **divergence** (quand le terme ne tend pas vers 0). Ici, il faut un outil plus fin. Pour info, cette série converge vers \(\frac{\pi^2}{6} \approx 1{,}645\) (problème de Bâle, Euler, 1734), alors que \(\sum\frac1n\) diverge.
:::

::: quiz Taux d'apprentissage
Une descente de gradient s'écrit \(\theta_{n+1} = (1 - 3\eta)\,\theta_n\). Pour quelles valeurs de \(\eta > 0\) converge-t-elle vers 0 ?
- [ ] \(0 < \eta < \frac13\) seulement
- [x] \(0 < \eta < \frac23\)
- [ ] \(0 < \eta < 3\)
- [ ] Pour tout \(\eta > 0\)
> On veut \(\lvert 1 - 3\eta\rvert < 1\), c'est-à-dire \(-1 < 1 - 3\eta < 1\), donc \(0 < \eta < \frac23\). Entre \(\frac13\) et \(\frac23\), la raison est négative : ça converge **en oscillant**.
:::

::: quiz Lire un escalier
Pour \(u_{n+1} = -0{,}8\,u_n + 9\), à quoi ressemble le diagramme en escalier ?
- [ ] Un escalier monotone qui converge
- [x] Une spirale qui se resserre autour du point fixe \(\ell = 5\)
- [ ] Une spirale qui s'élargit
- [ ] Un escalier qui part à l'infini
> \(a = -0{,}8\) : négatif, donc la suite alterne autour de \(\ell\) (spirale), et \(\lvert a\rvert < 1\), donc l'écart se resserre. \(\ell = \frac{9}{1{,}8} = 5\).
:::

## 🔗 Pour aller plus loin

- Descente de gradient et taux d'apprentissage : [module 5 Optimisation](matieres/mathematiques/modules/module-5-optimisation.html).
- Quantificateurs et récurrence : [module 0 Fondations](matieres/mathematiques/modules/module-0-fondations.html).
- Complexité et croissance des fonctions : [module 7 Discret & complexité](matieres/mathematiques/modules/module-7-discret-complexite.html).
- Ressources externes : [Khan Academy — Suites et séries](https://fr.khanacademy.org/math/integral-calculus/ic-series) · [Exo7 — chapitre « Suites » (PDF)](https://exo7.emath.fr/cours/ch_suites.pdf).
