---
title: Modèles linéaires
subtitle: Prédire une valeur ou une classe à partir d'une combinaison pondérée des variables.
domains: IA, DATA
tags: régression linéaire, régression logistique, descente de gradient, fonction de perte, régularisation
niveau: Intermédiaire
duree: 90 min
objectifs: Écrire une régression linéaire et une régression logistique ; dériver les équations normales et le gradient de la log-loss ; relier fonction de perte et maximum de vraisemblance ; interpréter un odds ratio ; expliquer le rôle de la régularisation et de la standardisation.
---

## 1. L'idée d'un modèle linéaire

Un modèle linéaire combine les variables avec des poids appris :

\[ \hat{y} = w_0 + w_1 x_1 + \cdots + w_p x_p = w_0 + \mathbf{w}^{\mathsf T}\mathbf{x} \]

Le poids \(w_j\) indique comment la prédiction varie quand \(x_j\) augmente d'une unité, **à variables restantes constantes**. Cette lecture dépend des unités, des transformations et des relations entre variables ; elle ne prouve pas une causalité.

L'apprentissage choisit les poids pour réduire une **fonction de perte** sur les exemples. Minimiser l'erreur d'entraînement ne suffit pas : il faut évaluer sur des données séparées pour vérifier la généralisation.

## 2. Régression linéaire : prédire une quantité

Pour une cible numérique, la régression linéaire minimise souvent l'erreur quadratique moyenne :

\[ \operatorname{MSE}(y,\hat{y}) = \frac{1}{n}\sum_{i=1}^{n}(y_i-\hat{y}_i)^2 \]

Le carré pénalise fortement les grosses erreurs et la perte est sensible aux valeurs extrêmes. Une relation réelle courbe peut être représentée en transformant les variables (par exemple ajouter \(x^2\)) ; le modèle reste alors linéaire par rapport aux poids.

```python
from sklearn.linear_model import LinearRegression

model = LinearRegression()
model.fit(X_train, y_train)
predictions = model.predict(X_test)
```

`X_train` doit être une matrice à deux dimensions, même avec une seule variable. `fit` estime les coefficients ; `predict` applique ensuite le modèle à de nouvelles lignes.

::: quiz Quiz 2.1 — Lire un coefficient
Dans un modèle de prix de logement, le coefficient de la surface est positif. Quelle conclusion est la plus rigoureuse ?

- [ ] Augmenter la surface cause toujours une hausse de prix
- [x] À autres variables du modèle constantes, une surface plus grande augmente la prédiction
- [ ] Le modèle sera précis sur n'importe quelle ville
  > Le coefficient décrit une association conditionnelle dans le modèle, pas une causalité. La qualité dépend aussi des données, de la forme du modèle et du contexte d'utilisation.
:::

## 3. Descente de gradient : ajuster les poids

Quand la solution exacte n'est pas pratique, la **descente de gradient** améliore les poids dans la direction qui fait diminuer la perte :

\[ \mathbf{w}_{t+1} = \mathbf{w}_t - \eta\,\nabla_{\mathbf{w}} L(\mathbf{w}_t) \]

Le taux d'apprentissage \(\eta\) règle la taille du pas. Trop grand, il peut dépasser le minimum ; trop petit, l'apprentissage est lent. Les algorithmes modernes utilisent plusieurs variantes de cette idée.

::: info Une fonction de perte est un choix de modélisation
La perte formalise ce que l'algorithme considère comme une erreur. Une erreur quadratique, une erreur absolue et une perte logistique ne punissent pas les prédictions de la même manière.
:::

::: viz gradient La descente de gradient en direct
fonction: convexe
lr: 0.1
Sur une perte convexe comme la MSE, la descente converge vers l'unique minimum si le pas η est raisonnable. Monte η au-delà de 1 pour voir la divergence ; passe à la fonction non convexe pour voir l'effet de l'initialisation.
:::

## 4. Régression logistique : prédire une probabilité

Malgré son nom, la **régression logistique** sert à la classification. Elle calcule d'abord un score linéaire \(z = w_0 + \mathbf{w}^{\mathsf T}\mathbf{x}\), puis le transforme en probabilité avec la fonction sigmoïde :

\[ \sigma(z) = \frac{1}{1+e^{-z}} \]

La probabilité estimée appartient à \([0,1]\). Un seuil, souvent 0,5 par défaut mais pas obligatoirement optimal, transforme cette probabilité en classe. L'apprentissage minimise généralement la **log-loss** (entropie croisée), qui pénalise les prédictions confiantes mais fausses.

```python
from sklearn.linear_model import LogisticRegression

model = LogisticRegression(max_iter=1000)
model.fit(X_train, y_train)
probabilites = model.predict_proba(X_test)[:, 1]
classes = model.predict(X_test)
```

La première colonne de `predict_proba` correspond à une classe et la seconde à l'autre ; vérifie l'ordre avec `model.classes_` plutôt que de le supposer aveuglément.

::: quiz Quiz 2.2 — Probabilité et décision
Un classifieur logistique estime une probabilité de fraude de 0,35. Le seuil de décision est 0,20. Quelle classe prédit-il ?

- [ ] Non-fraude, car la probabilité est sous 0,5
- [x] Fraude, car la probabilité dépasse le seuil choisi
- [ ] Il est impossible de produire une classe
  > La classe dépend du seuil appliqué, ici 0,20. Le seuil par défaut n'est pas une règle universelle : il se choisit selon les coûts des faux positifs et faux négatifs.
:::

## 5. Régulariser pour limiter le sur-apprentissage

Une régularisation ajoute une pénalité sur les poids à la perte d'entraînement. Elle décourage les modèles trop sensibles aux données.

- **L2** (_Ridge_) pénalise la somme des carrés des poids ; les coefficients sont rapprochés de zéro.
- **L1** (_Lasso_) pénalise la somme des valeurs absolues ; certains poids peuvent devenir exactement nuls.

\[ L_{\text{régularisée}} = L_{\text{données}} + \lambda\,\Omega(\mathbf{w}) \]

Le paramètre \(\lambda\) règle la force de la pénalité. Il se choisit à l'aide des données d'entraînement et de validation, jamais en optimisant directement sur le test final.

::: warn Échelles des variables
La régularisation pénalise les coefficients. Si une variable est mesurée en euros et une autre en milliers d'euros, leurs coefficients ne sont pas directement comparables. Une standardisation est souvent utile ; elle doit être ajustée seulement sur les données d'entraînement, idéalement dans un `Pipeline`.
:::

::: quiz Quiz 2.3 — L1 ou L2 ?
Tu veux obtenir un modèle plus parcimonieux où certaines variables peuvent avoir un coefficient exactement nul. Quelle pénalité est associée à cet effet ?

- [x] L1
- [ ] L2 uniquement
- [ ] La fonction sigmoïde
  > L1 peut annuler certains coefficients et effectuer une forme de sélection de variables. L2 les réduit généralement sans les annuler exactement.
:::

::: viz regression Complexité du modèle et surapprentissage
degre: 1
Un polynôme de degré d est encore un **modèle linéaire** (en ses coefficients) appliqué aux features x, x², …, xᵈ. Monte le degré : l'erreur d'entraînement baisse toujours, mais la courbe se met à osciller entre les points — c'est exactement ce que la régularisation (Ridge, Lasso) pénalise.
:::

## 6. Exercice — Prix et probabilité

::: exo Exercice — Prix et probabilité
Tu dois construire deux modèles : l'un estime le prix d'un appartement ; l'autre estime la probabilité qu'un client résilie. Choisis un modèle linéaire adapté à chaque cible et décris la sortie attendue.
?? Voir la solution
Pour le prix, on peut commencer par `LinearRegression` : la sortie est une quantité numérique. Pour la résiliation, on peut commencer par `LogisticRegression` : la sortie de `predict_proba` est une probabilité de classe, puis un seuil permet de décider. Dans les deux cas, il faut comparer à une baseline et évaluer sur des données jamais utilisées pour ajuster le modèle.
:::

## 7. Approfondissement — des formules au code

### Les équations normales

Écrivons les données sous forme matricielle : \(X\) de taille \(n \times (p+1)\) (avec une colonne de 1 pour l'intercept), \(\mathbf{y}\) de taille \(n\). La perte des moindres carrés est \(L(\mathbf{w}) = \|X\mathbf{w} - \mathbf{y}\|^2\). Son gradient :

\[ \nabla_{\mathbf{w}} L = 2X^{\mathsf T}(X\mathbf{w} - \mathbf{y}) \]

Comme \(L\) est convexe, le minimum est atteint là où le gradient s'annule :

\[ X^{\mathsf T}X\,\mathbf{w}^\star = X^{\mathsf T}\mathbf{y} \quad\Longrightarrow\quad \mathbf{w}^\star = (X^{\mathsf T}X)^{-1}X^{\mathsf T}\mathbf{y} \quad \text{(si } X^{\mathsf T}X \text{ est inversible)} \]

```python
import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(42)
n = 200
surface = rng.uniform(20, 120, n)
pieces = rng.integers(1, 6, n).astype(float)
X = np.column_stack([surface, pieces])
y = 3000 * surface + 15000 * pieces + 20000 + rng.normal(0, 10000, n)   # vrais poids : 20000, 3000, 15000

Xb = np.column_stack([np.ones(n), X])           # ajoute la colonne de 1 (intercept w0)
w = np.linalg.solve(Xb.T @ Xb, Xb.T @ y)        # résout le système, sans inverser explicitement
sk = LinearRegression().fit(X, y)
print(np.round(w, 1))                           # [21103.9  2983.2 15123.6]
print(np.round([sk.intercept_, *sk.coef_], 1))  # identique
```

::: warn Ne jamais calculer l'inverse explicitement
`np.linalg.inv(X.T @ X) @ X.T @ y` est numériquement fragile : former \(X^{\mathsf T}X\) **élève au carré** le conditionnement du problème. On préfère `np.linalg.solve`, ou mieux `np.linalg.lstsq` (décomposition QR/SVD), qui est ce qu'utilise scikit-learn. Si deux variables sont (presque) colinéaires — surface en m² **et** en pieds² —, \(X^{\mathsf T}X\) est (presque) singulière : les coefficients deviennent instables et ininterprétables. La régularisation Ridge résout exactement ce problème (voir plus bas).
:::

### Pourquoi la MSE et la log-loss ? Le maximum de vraisemblance

Les pertes ne tombent pas du ciel : elles découlent d'une **hypothèse sur le bruit**.

- **Régression** : si \(y = \mathbf{w}^{\mathsf T}\mathbf{x} + \varepsilon\) avec \(\varepsilon \sim \mathcal{N}(0, \sigma^2)\), la log-vraisemblance vaut \(-\frac{1}{2\sigma^2}\sum_i (y_i - \mathbf{w}^{\mathsf T}\mathbf{x}_i)^2 + \text{cste}\). La **maximiser**, c'est **minimiser la MSE**.
- **Classification** : si \(y \sim \text{Bernoulli}(p)\) avec \(p = \sigma(\mathbf{w}^{\mathsf T}\mathbf{x})\), la vraisemblance d'un exemple est \(p^{y}(1-p)^{1-y}\). La log-vraisemblance négative moyenne est exactement la **log-loss** :

\[ \mathcal{L}(\mathbf{w}) = -\frac{1}{n}\sum_{i=1}^{n}\Big[y_i \log p_i + (1-y_i)\log(1-p_i)\Big], \qquad p_i = \sigma(\mathbf{w}^{\mathsf T}\mathbf{x}_i) \]

Conséquence pratique : si le bruit a des **valeurs extrêmes** fréquentes (distribution à queues lourdes), l'hypothèse gaussienne est fausse et la MSE sur-réagit ; une perte absolue ou de Huber (`HuberRegressor`) est alors plus adaptée.

### Le gradient de la log-loss

Avec \(\sigma'(z) = \sigma(z)\,(1-\sigma(z))\), la dérivation se simplifie remarquablement :

\[ \nabla_{\mathbf{w}}\mathcal{L} = \frac{1}{n} X^{\mathsf T}\big(\sigma(X\mathbf{w}) - \mathbf{y}\big) \]

C'est **la même forme** que pour la régression linéaire (« erreur de prédiction × entrée »). Il n'y a pas de solution fermée : on optimise itérativement.

```python
import numpy as np
from sklearn.linear_model import LogisticRegression

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

rng = np.random.default_rng(7)
m = 500
x1 = rng.normal(size=m)
y = (rng.uniform(size=m) < sigmoid(-1 + 2 * x1)).astype(float)   # vrais poids : w0 = -1, w1 = 2

Xl = np.column_stack([np.ones(m), x1])
w = np.zeros(2)
for _ in range(5000):
    w -= 0.5 * Xl.T @ (sigmoid(Xl @ w) - y) / m    # pas de gradient sur la log-loss

ref = LogisticRegression(C=np.inf).fit(x1.reshape(-1, 1), y)   # C = inf : aucune régularisation
print(np.round(w, 3), np.round([ref.intercept_[0], ref.coef_[0, 0]], 3))   # [-0.956  2.184] deux fois
print("odds ratio :", round(float(np.exp(w[1])), 2))                       # odds ratio : 8.88
```

Les deux estimations coïncident et sont proches des vrais poids. Les écarts aux valeurs \(-1\) et \(2\) viennent de l'échantillon fini (500 lignes) : c'est la **variance** de l'estimateur.

::: info Interpréter un coefficient logistique : l'odds ratio
Le modèle est linéaire sur le **log-odds** : \(\log\frac{p}{1-p} = w_0 + w_1 x_1\). Augmenter \(x_1\) d'une unité **multiplie** la cote \(\frac{p}{1-p}\) par \(e^{w_1}\). Avec \(w_1 \approx 2{,}18\) estimé ici, la cote est multipliée par environ 8,9 — mais la **probabilité**, elle, n'augmente pas d'un facteur constant : l'effet sur \(p\) dépend du point de départ (fort près de 0,5, faible près de 0 ou 1).
:::

### Pourquoi standardiser avant une descente de gradient

```python
import numpy as np

rng = np.random.default_rng(42)
n = 200
X = np.column_stack([rng.uniform(20, 120, n), rng.integers(1, 6, n).astype(float)])
Xb = np.column_stack([np.ones(n), X])
H = 2 / n * Xb.T @ Xb                             # hessienne de la MSE
vp = np.linalg.eigvalsh(H)
print(f"brut : conditionnement = {vp.max() / vp.min():.0f}, pas max = {2 / vp.max():.1e}")

Xs = (X - X.mean(axis=0)) / X.std(axis=0)
Hs = 2 / n * np.column_stack([np.ones(n), Xs]).T @ np.column_stack([np.ones(n), Xs])
vps = np.linalg.eigvalsh(Hs)
print(f"standardisé : conditionnement = {vps.max() / vps.min():.2f}")
# brut : conditionnement = 66529, pas max = 1.8e-04
# standardisé : conditionnement = 1.11
```

Sur ces données, le **conditionnement** (rapport entre plus grande et plus petite courbure) vaut environ 66 500 sans standardisation, contre 1,1 après. Géométriquement, les courbes de niveau de la perte sont des ellipses extrêmement allongées : un pas assez petit pour ne pas diverger dans la direction raide (\(\eta < 2/\lambda_{\max} \approx 1{,}8\cdot 10^{-4}\)) est ridiculement petit dans la direction plate. Concrètement : avec \(\eta = 10^{-3}\) la descente **diverge** (les poids deviennent `nan`), avec \(\eta = 10^{-4}\) elle est encore très loin de la solution après 500 itérations, alors qu'après standardisation \(\eta = 0{,}1\) converge en 500 itérations à \(10^{-4}\) près.

### Ridge en forme fermée et réglages scikit-learn

Ajouter \(\lambda\|\mathbf{w}\|^2\) à la perte change les équations normales en :

\[ \mathbf{w}^\star_{\text{ridge}} = (X^{\mathsf T}X + \lambda I)^{-1}X^{\mathsf T}\mathbf{y} \]

\(X^{\mathsf T}X + \lambda I\) est **toujours inversible** pour \(\lambda > 0\) : Ridge stabilise les problèmes colinéaires. L'intercept n'est pas pénalisé (on centre \(X\) et \(\mathbf{y}\) avant de résoudre).

```python
import numpy as np
from sklearn.linear_model import Ridge

rng = np.random.default_rng(42)
n = 200
surface = rng.uniform(20, 120, n)
pieces = rng.integers(1, 6, n).astype(float)
X = np.column_stack([surface, pieces])
y = 3000 * surface + 15000 * pieces + 20000 + rng.normal(0, 10000, n)

lam = 50.0
Xc, yc = X - X.mean(axis=0), y - y.mean()                 # centrage : l'intercept échappe à la pénalité
w_ridge = np.linalg.solve(Xc.T @ Xc + lam * np.eye(2), Xc.T @ yc)
print(np.round(w_ridge, 1), np.round(Ridge(alpha=lam).fit(X, y).coef_, 1))   # [ 2978.2 13615.3] deux fois
```

Le coefficient des pièces passe de 15 124 à 13 615 : la pénalité tire vers 0 surtout les coefficients des variables de **faible variance** (le nombre de pièces varie de 1 à 5, la surface de 20 à 120) — encore une raison de standardiser avant de régulariser.

| Classe scikit-learn | Paramètre de régularisation | Sens |
| --- | --- | --- |
| `Ridge`, `Lasso`, `ElasticNet` | `alpha` (= \(\lambda\)) | plus grand = **plus** de régularisation |
| `LogisticRegression` | `C` (= \(1/\lambda\)) | plus grand = **moins** de régularisation ; `C=np.inf` = aucune |
| `LogisticRegression` (≥ 1.8) | `l1_ratio` | 0 = L2, 1 = L1, entre les deux = elastic-net |

::: warn Changement d'API récent
Depuis **scikit-learn 1.8**, le paramètre `penalty` de `LogisticRegression` est **déprécié** (suppression prévue en 1.10) : on écrit `l1_ratio=1` au lieu de `penalty="l1"` (avec un solveur compatible, `solver="saga"` ou `"liblinear"`), et `C=np.inf` au lieu de `penalty=None`. Beaucoup de tutoriels utilisent encore l'ancienne syntaxe ; elle fonctionne mais émet un `FutureWarning`. Vérifie ta version avec `sklearn.__version__`.
:::

### Au-delà de deux classes : softmax

Pour \(K\) classes, on calcule un score par classe \(z_k = \mathbf{w}_k^{\mathsf T}\mathbf{x}\) et on les normalise :

\[ P(y = k \mid \mathbf{x}) = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}} \]

C'est la **régression logistique multinomiale** (`LogisticRegression` la fait automatiquement quand `y` a plus de deux classes), et c'est exactement la dernière couche d'un réseau de neurones de classification (cours de Deep Learning).

### Mesurer l'ajustement : le R²

\[ R^2 = 1 - \frac{\sum_i (y_i - \hat{y}_i)^2}{\sum_i (y_i - \bar{y})^2} \]

\(R^2 = 1\) : prédiction parfaite ; \(R^2 = 0\) : pas mieux que prédire la moyenne ; \(R^2 < 0\) (possible sur un jeu de test) : **pire** que la moyenne. `model.score(X, y)` renvoie le R² pour les régresseurs scikit-learn.

::: quiz Quiz 2.4 — Coefficient logistique
Dans une régression logistique de la résiliation, la variable « nombre d'incidents » a un coefficient \(w = 0{,}7\). Que signifie-t-il ?

- [ ] Chaque incident augmente la probabilité de résiliation de 0,7
- [ ] Chaque incident augmente la probabilité de résiliation de 70 %
- [x] Chaque incident multiplie la cote de résiliation par \(e^{0{,}7} \approx 2\), toutes autres variables égales
- [ ] Le modèle est mal entraîné car un coefficient doit être inférieur à 0,5
  > Le modèle est linéaire sur le log-odds. L'effet sur la probabilité elle-même n'est pas constant : il dépend du niveau de départ. Doubler une cote de 1 % (cote ≈ 0,0101) donne environ 2 % ; doubler une cote de 50 % (cote = 1) donne environ 67 %.
:::

::: quiz Quiz 2.5 — Régulariser dans scikit-learn
Une `LogisticRegression` sur-apprend nettement. Quel réglage aide ?

- [x] Diminuer `C`
- [ ] Augmenter `C`
- [ ] Mettre `C=np.inf`
- [ ] Supprimer la standardisation
  > `C` est l'**inverse** de la force de régularisation : le diminuer renforce la pénalité et réduit la variance. `C=np.inf` supprime toute régularisation. Piège classique, car pour `Ridge` le paramètre `alpha` fonctionne dans l'autre sens.
:::

::: exo Exercice — Régression à la main
Trois observations : \((x, y) = (1, 2), (2, 3), (3, 5)\). Calcule à la main la droite des moindres carrés \(\hat{y} = w_0 + w_1 x\), puis la MSE et le \(R^2\). Indication : \(w_1 = \frac{\sum(x_i-\bar{x})(y_i-\bar{y})}{\sum(x_i-\bar{x})^2}\) et \(w_0 = \bar{y} - w_1\bar{x}\).
?? Voir la solution
\(\bar{x} = 2\), \(\bar{y} = 10/3 \approx 3{,}333\).

- Numérateur : \((-1)(2 - 3{,}333) + 0 + (1)(5 - 3{,}333) = 1{,}333 + 1{,}667 = 3\).
- Dénominateur : \(1 + 0 + 1 = 2\), donc \(w_1 = 1{,}5\) et \(w_0 = 3{,}333 - 1{,}5 \times 2 = 0{,}333\).
- Prédictions : \(1{,}833 ; 3{,}333 ; 4{,}833\). Résidus : \(0{,}167 ; -0{,}333 ; 0{,}167\).
- MSE \(= (0{,}0278 + 0{,}1111 + 0{,}0278)/3 \approx 0{,}056\).
- \(\sum(y_i - \bar{y})^2 = 1{,}778 + 0{,}111 + 2{,}778 = 4{,}667\) et \(\sum \text{résidus}^2 = 0{,}167\), donc \(R^2 = 1 - 0{,}167/4{,}667 \approx 0{,}964\).

Vérification : `np.polyfit([1, 2, 3], [2, 3, 5], 1)` renvoie `[1.5, 0.333…]`. Les formules utilisées sont les équations normales dans le cas d'une seule variable.
:::

::: exo Exercice — Deux pas de descente de gradient
Données \((1, 2)\) et \((2, 4)\), modèle sans intercept \(\hat{y} = wx\), perte MSE, \(w_0 = 0\), pas \(\eta = 0{,}1\). Calcule \(w\) après deux itérations. Vers quelle valeur la suite converge-t-elle ? Que se passe-t-il avec \(\eta = 0{,}5\) ?
?? Voir la solution
Le gradient de la MSE est \(\frac{2}{n}\sum_i x_i(wx_i - y_i)\), ici \(\sum_i x_i(wx_i - y_i)\) puisque \(n = 2\).

- Itération 1 : gradient \(= 1(0-2) + 2(0-4) = -10\), donc \(w_1 = 0 - 0{,}1 \times (-10) = 1\).
- Itération 2 : gradient \(= 1(1-2) + 2(2-4) = -5\), donc \(w_2 = 1 + 0{,}5 = 1{,}5\).

Le gradient vaut \(5w - 10\) : chaque pas fait \(w \leftarrow w - 0{,}1(5w - 10) = 0{,}5w + 1\), qui converge vers \(w^\star = 2\) (l'erreur est divisée par 2 à chaque pas). Avec \(\eta = 0{,}5\) : \(w \leftarrow w - 0{,}5(5w - 10) = -1{,}5w + 5\) ; l'erreur est multipliée par \(-1{,}5\), elle **oscille en grandissant** : divergence. Le seuil est \(\eta < 2/5 = 0{,}4\), soit \(2/\lambda_{\max}\) avec la courbure \(\lambda = 5\).
:::

::: culture Origines et limites
La régression linéaire s'inscrit dans une longue histoire de l'ajustement statistique, notamment les travaux de **Legendre** et **Gauss** sur les moindres carrés au début du XIXe siècle. La régression logistique, développée au XXe siècle, relie un score linéaire à une probabilité.

Les modèles linéaires restent utiles parce qu'ils sont rapides, interprétables sous certaines hypothèses et constituent d'excellentes baselines. Leur simplicité est aussi une limite lorsque les relations sont fortement non linéaires ou comportent des interactions non représentées.

- [Guide scikit-learn : modèles linéaires](https://scikit-learn.org/stable/modules/linear_model.html)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/machine-learning/Index Machine Learning|Index Machine Learning]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/machine-learning/md/0-fondations|Fondations du Machine Learning]]
- **Suivant** : [[Cours/machine-learning/md/2-arbres-ensembles|Arbres de décision et méthodes d'ensemble]]
- **Antisèche** : [[Cours/machine-learning/md/aide|Antisèche Machine Learning]]
- **Optimisation & gradient** : [[Cours/mathematiques/md/module-5-optimisation|Module 5 — Analyse & Optimisation]] · [[Cours/mathematiques/fiches/fiche-5-optimisation|📝 Fiche de révision — Module 5 : Analyse & Optimisation]] · [[Cours/deep-learning/md/1-entrainement|Entraîner un réseau — pertes, rétropropagation et optimiseurs]] · [[Cours/deep-learning/md/0-neurone|Du neurone au perceptron multicouche]]
- **Deep learning** : [[Cours/deep-learning/md/2-regularisation|Généraliser — régularisation et normalisation]] · [[Cours/deep-learning/md/4-cnn|Réseaux convolutifs (CNN)]] · [[Cours/deep-learning/md/5-sequences|Séquences — RNN, LSTM, GRU et embeddings]] · [[Cours/deep-learning/md/6-transformers|Attention et Transformers]]
