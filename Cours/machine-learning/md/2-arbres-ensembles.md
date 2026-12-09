---
title: Arbres de décision et méthodes d'ensemble
subtitle: Construire des règles lisibles, puis combiner des modèles pour gagner en robustesse.
domains: IA, DATA
tags: arbre de décision, entropie, indice de Gini, random forest, bagging, boosting
niveau: Intermédiaire
duree: 80 min
objectifs: Expliquer un arbre de décision et calculer un gain d'impureté ; comparer bagging et boosting (et justifier par la variance) ; écrire un gradient boosting ; utiliser une forêt aléatoire et son score OOB ; connaître les limites des importances de variables.
---

## 1. Un arbre apprend des questions

Un **arbre de décision** partitionne les données en posant des questions successives : « la surface est-elle supérieure à 70 m² ? », puis « le quartier est-il central ? ». Chaque feuille contient une prédiction ou une distribution de classes.

À chaque nœud, l'algorithme cherche une séparation qui rend les groupes obtenus plus homogènes pour la cible. En classification, il peut utiliser l'indice de Gini :

\[ G = 1 - \sum_{k=1}^{K} p_k^2 \]

où \(p_k\) est la proportion de la classe \(k\) dans le nœud. Gini vaut 0 quand toutes les observations sont de la même classe. Une séparation est intéressante si elle réduit suffisamment l'impureté pondérée des enfants.

::: info Un exemple de Gini
Dans un nœud composé pour moitié de positifs et pour moitié de négatifs, \(G = 1 - 0{,}5^2 - 0{,}5^2 = 0{,}5\). Un nœud contenant une seule classe a un Gini égal à 0.
:::

::: viz entropie Impureté d'un nœud : entropie et Gini
k: 2
poids: 70 30
Un arbre cherche la question qui produit des enfants les plus **purs** possible. Règle les proportions d'un nœud : 50/50 est le plus impur (H = 1 bit, Gini = 0,5), 100/0 est pur (H = 0). Le gain d'information d'une coupure = impureté du parent − moyenne pondérée des impuretés des enfants.
:::

## 2. Profondeur et sur-apprentissage

Un arbre très profond peut isoler presque chaque ligne : il apprend alors le bruit de l'entraînement. On limite sa complexité avec `max_depth`, `min_samples_leaf` ou une procédure d'élagage. Ces choix sont des **hyperparamètres** à comparer sur validation.

```python
from sklearn.tree import DecisionTreeClassifier

tree = DecisionTreeClassifier(max_depth=4, min_samples_leaf=10, random_state=42)
tree.fit(X_train, y_train)
predictions = tree.predict(X_test)
```

Les arbres gèrent les relations non linéaires et les interactions sans normalisation obligatoire des variables. Selon l'implémentation et le traitement des données, il faut toutefois préparer les catégories manquantes ou non numériques.

::: quiz Quiz 3.1 — Impureté
Un nœud ne contient que des exemples d'une classe. Quelle est son impureté de Gini ?

- [ ] 1
- [x] 0
- [ ] Elle ne peut pas être calculée
  > Si une classe a une proportion de 1, alors Gini vaut \(1 - 1^2 = 0\) : le nœud est parfaitement pur.
:::

## 3. Bagging et forêts aléatoires

Le **bagging** entraîne plusieurs modèles sur des échantillons bootstrap, tirés avec remise, puis agrège leurs prédictions. Cette diversité réduit souvent la variance d'un modèle instable comme un arbre.

Une **Random Forest** ajoute une sélection aléatoire de variables candidates à chaque séparation. Les arbres sont ainsi moins semblables : leurs erreurs se compensent mieux lorsqu'on agrège les votes ou les moyennes.

```python
from sklearn.ensemble import RandomForestClassifier

forest = RandomForestClassifier(
    n_estimators=300,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1,
)
forest.fit(X_train, y_train)
predictions = forest.predict(X_test)
```

Une forêt est souvent une bonne baseline tabulaire, mais elle est moins lisible qu'un arbre seul et peut être volumineuse. `feature_importances_` peut favoriser des variables avec beaucoup de valeurs possibles ; une importance n'indique ni une causalité ni le sens de l'effet.

::: quiz Quiz 3.2 — Pourquoi plusieurs arbres ?
Quel est l'objectif principal du bagging dans une forêt aléatoire ?

- [ ] Forcer tous les arbres à apprendre exactement les mêmes erreurs
- [x] Combiner des arbres variés pour réduire l'instabilité des prédictions
- [ ] Remplacer les données d'entraînement par des données synthétiques
  > Le bagging crée des échantillons bootstrap et agrège leurs modèles. La diversité des arbres aide à réduire la variance de l'ensemble.
:::

## 4. Boosting : corriger progressivement

Le **boosting** construit une suite de modèles. Chaque nouvel apprenant contribue à corriger les erreurs ou les résidus de l'ensemble déjà construit. Des arbres peu profonds servent souvent de base ; leur combinaison peut être très performante sur des données tabulaires.

- Le **gradient boosting** optimise une perte en ajoutant des apprenants successifs.
- **HistGradientBoosting** de scikit-learn accélère le calcul sur des jeux tabulaires en regroupant les valeurs en histogrammes.
- XGBoost, LightGBM et CatBoost sont des bibliothèques populaires, avec des compromis et fonctionnalités propres.

Le boosting peut sur-apprendre si le nombre d'itérations ou la complexité des arbres est trop élevé. Le taux d'apprentissage et la validation sont importants. Contrairement à une forêt, les arbres ne sont pas indépendants : leur ordre compte.

::: quiz Quiz 3.3 — Comparer les ensembles
Quelle description correspond le mieux au boosting ?

- [ ] Entraîner des arbres indépendants puis faire une moyenne sans ordre particulier
- [x] Ajouter les apprenants successivement pour améliorer l'ensemble courant
- [ ] Retirer la cible avant l'entraînement
  > Le boosting construit le modèle par étapes, chaque étape dépendant de l'ensemble déjà appris. L'agrégation d'arbres indépendants caractérise plutôt le bagging.
:::

## 5. Choisir entre arbre, forêt et boosting

| Modèle            | Atout courant                            | Limite courante                       |
| ----------------- | ---------------------------------------- | ------------------------------------- |
| Arbre seul        | Règles visualisables, non-linéarités     | Instable et vite sur-appris           |
| Random Forest     | Robuste, peu de réglages au départ       | Modèle moins compact et moins lisible |
| Gradient Boosting | Très performant sur beaucoup de tableaux | Réglages et validation plus exigeants |

Les performances dépendent du jeu de données. Il faut comparer ces modèles avec le même découpage, la même cible et une métrique justifiée. Un modèle complexe n'est pas automatiquement meilleur pour le besoin métier.

::: exo Exercice — Règle ou ensemble ?
Un analyste doit expliquer en réunion une décision de crédit individuelle. Il propose une Random Forest avec 1000 arbres et dit que l'importance de la variable « revenu » prouve que le revenu cause le refus. Identifie deux limites de son argument et propose une première approche plus défendable.
?? Voir la solution
Une forêt de 1000 arbres n'offre pas une règle individuelle simple à expliquer, et l'importance de variable ne prouve pas une causalité. On peut commencer par un arbre peu profond comme support de discussion, puis comparer sa performance à des ensembles. Pour une décision à fort impact, il faut aussi documenter les erreurs, les biais, les explications locales et les contraintes réglementaires ; une importance globale seule ne suffit pas.
:::

## 6. Approfondissement — comment ça marche vraiment

### L'algorithme CART : une recherche gloutonne

Pour construire un arbre (algorithme **CART**, utilisé par scikit-learn), on répète récursivement :

1. Pour **chaque** variable \(j\) et **chaque** seuil \(s\) candidat (les valeurs observées triées), on évalue la coupure « \(x_j \le s\) ».
2. On calcule le **gain** = impureté du parent − moyenne des impuretés des enfants **pondérée par leurs effectifs**.
3. On garde la meilleure coupure, et on recommence dans chaque enfant, jusqu'à un critère d'arrêt (`max_depth`, `min_samples_leaf`, nœud pur).

Pour la **régression**, l'impureté d'un nœud est la **variance** de la cible (critère `squared_error`) et la feuille prédit la moyenne. En classification, on utilise Gini ou l'**entropie** \(H = -\sum_k p_k \log_2 p_k\).

::: info Exemple de calcul de gain
Un nœud de 10 exemples : 6 positifs, 4 négatifs. \(G_{\text{parent}} = 1 - 0{,}6^2 - 0{,}4^2 = 0{,}48\).

- Coupure A : gauche (5+, 0−) → \(G = 0\) ; droite (1+, 4−) → \(G = 1 - 0{,}2^2 - 0{,}8^2 = 0{,}32\). Moyenne pondérée : \(0{,}5 \times 0 + 0{,}5 \times 0{,}32 = 0{,}16\). **Gain = 0,32.**
- Coupure B : gauche (3+, 1−) → \(G = 0{,}375\) ; droite (3+, 3−) → \(G = 0{,}5\). Moyenne : \(0{,}4 \times 0{,}375 + 0{,}6 \times 0{,}5 = 0{,}45\). **Gain = 0,03.**

L'arbre choisit A. La recherche est **gloutonne** : la meilleure coupure locale, sans retour en arrière. Trouver l'arbre globalement optimal est un problème NP-difficile.
:::

### Pourquoi un arbre seul est instable

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

X, y = make_classification(n_samples=600, n_features=10, n_informative=4, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(X, y, random_state=0)
rng = np.random.default_rng(0)
preds_arbre, preds_foret = [], []
for b in range(2):                                   # deux échantillons bootstrap du même train
    idx = rng.integers(0, len(ytr), len(ytr))
    preds_arbre.append(DecisionTreeClassifier(random_state=b).fit(Xtr[idx], ytr[idx]).predict(Xte))
    preds_foret.append(RandomForestClassifier(n_estimators=200, random_state=b).fit(Xtr[idx], ytr[idx]).predict(Xte))
print("désaccord entre 2 arbres :", np.mean(preds_arbre[0] != preds_arbre[1]))   # 0.1267
print("désaccord entre 2 forêts :", np.mean(preds_foret[0] != preds_foret[1]))   # 0.02
```

Deux arbres appris sur deux échantillons du **même** jeu ne sont pas d'accord sur 12,7 % des cas de test : un petit changement des données en haut de l'arbre modifie toute la suite des coupures. C'est la définition d'un modèle à **forte variance**. Deux forêts, elles, ne divergent que sur 2 % des cas.

### Pourquoi moyenner réduit la variance — et pourquoi décorréler

Si l'on moyenne \(B\) modèles de variance \(\sigma^2\) dont les prédictions ont une corrélation deux à deux \(\rho\) :

\[ \operatorname{Var}\Big(\frac{1}{B}\sum_{b=1}^{B} T_b\Big) = \rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2 \]

Augmenter \(B\) fait disparaître le second terme, mais **pas le premier** : des arbres trop semblables (\(\rho\) proche de 1) ne gagnent presque rien à être moyennés. D'où l'idée clé de la Random Forest : ne proposer à chaque coupure qu'un **sous-ensemble aléatoire** de variables (`max_features`, par défaut \(\sqrt{p}\) en classification). Les arbres deviennent plus différents, \(\rho\) baisse, et la moyenne est plus efficace — même si chaque arbre est individuellement un peu moins bon.

::: tip `n_estimators` ne fait pas sur-apprendre une forêt
Ajouter des arbres à une forêt ne fait que réduire le terme \((1-\rho)\sigma^2/B\) : le score se stabilise, il ne se dégrade pas. Le coût est seulement le temps et la mémoire. C'est très différent du boosting, où chaque itération supplémentaire peut sur-apprendre.
:::

### L'estimation out-of-bag (OOB)

Un échantillon bootstrap de taille \(n\) tiré avec remise laisse de côté chaque ligne avec probabilité \((1 - 1/n)^n \to e^{-1} \approx 0{,}368\). Chaque arbre ignore donc environ **37 %** des données, qui peuvent servir à l'évaluer. En agrégeant, pour chaque ligne, uniquement les arbres qui ne l'ont pas vue, on obtient une estimation de généralisation **gratuite**, sans jeu de validation séparé.

```python
from sklearn.datasets import make_classification
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

X, y = make_classification(n_samples=600, n_features=10, n_informative=4, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(X, y, random_state=0)
arbre = DecisionTreeClassifier(random_state=0).fit(Xtr, ytr)
foret = RandomForestClassifier(n_estimators=300, oob_score=True, random_state=0).fit(Xtr, ytr)
print("arbre : train", arbre.score(Xtr, ytr), "test", round(arbre.score(Xte, yte), 3))
print("forêt : train", foret.score(Xtr, ytr), "test", round(foret.score(Xte, yte), 3), "OOB", round(foret.oob_score_, 3))
# arbre : train 1.0 test 0.887
# forêt : train 1.0 test 0.967 OOB 0.958
```

Les deux modèles ont 100 % en entraînement (ce chiffre n'apprend rien), mais la forêt généralise nettement mieux, et son score OOB (0,958) est une bonne estimation du score de test (0,967).

### Le gradient boosting, écrit à la main

Pour la perte quadratique \(L = \frac{1}{2}(y - F)^2\), le **gradient négatif** par rapport à la prédiction est \(y - F\) : le **résidu**. Le gradient boosting fait une descente de gradient… dans l'espace des fonctions :

1. \(F_0(x) = \bar{y}\) (constante).
2. Pour \(m = 1 \dots M\) : calculer les résidus \(r_i = y_i - F_{m-1}(x_i)\), ajuster un **petit** arbre \(h_m\) sur \((x_i, r_i)\), puis \(F_m = F_{m-1} + \nu\,h_m\).

Le **taux d'apprentissage** \(\nu\) (*shrinkage*) rend chaque correction prudente. Pour d'autres pertes (log-loss, perte absolue), on remplace le résidu par le gradient négatif correspondant (« pseudo-résidu »).

```python
import numpy as np
from sklearn.datasets import make_regression
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

X, y = make_regression(n_samples=400, n_features=5, noise=10, random_state=1)
Xa, Xb, ya, yb = train_test_split(X, y, random_state=1)
F = np.full(len(ya), ya.mean())          # F0 sur le train
Fb = np.full(len(yb), ya.mean())         # même modèle appliqué au test
nu = 0.1
for m in range(200):
    residus = ya - F                                         # gradient négatif de la perte quadratique
    h = DecisionTreeRegressor(max_depth=3, random_state=0).fit(Xa, residus)
    F += nu * h.predict(Xa)
    Fb += nu * h.predict(Xb)
    if m + 1 in (1, 10, 50, 200):
        rmse_tr = mean_squared_error(ya, F) ** 0.5
        rmse_te = mean_squared_error(yb, Fb) ** 0.5
        print(f"m={m + 1:3d}  RMSE train={rmse_tr:7.2f}  test={rmse_te:7.2f}")
ref = GradientBoostingRegressor(n_estimators=200, learning_rate=0.1, max_depth=3, random_state=0).fit(Xa, ya)
print("scikit-learn, test RMSE :", round(mean_squared_error(yb, ref.predict(Xb)) ** 0.5, 2))
# m=  1  RMSE train= 136.62  test= 141.19
# m= 10  RMSE train=  78.86  test=  89.07
# m= 50  RMSE train=  17.69  test=  36.56
# m=200  RMSE train=   5.78  test=  29.72
# scikit-learn, test RMSE : 28.97
```

Quinze lignes suffisent pour retrouver la performance de l'implémentation de référence. Observe l'écart train/test qui se creuse : l'erreur d'entraînement tend vers 0 alors que l'erreur de test plafonne. Avec beaucoup plus d'itérations, elle finirait par **remonter** : d'où l'**arrêt précoce** (`early_stopping` de `HistGradientBoostingClassifier/Regressor`, ou `n_iter_no_change`), qui surveille un jeu de validation interne.

::: info Les hyperparamètres du boosting interagissent
`learning_rate` × `n_estimators` ≈ constante : diviser le pas par 10 demande environ 10 fois plus d'arbres, pour un résultat souvent un peu meilleur. `max_depth` (3 à 8 en pratique) contrôle l'ordre des **interactions** que chaque arbre peut capturer. Le sous-échantillonnage des lignes (`subsample < 1`, « stochastic gradient boosting ») ajoute de la diversité, comme le bagging.
:::

### Importance des variables : un piège mesurable

L'importance par défaut (`feature_importances_`, « diminution moyenne d'impureté ») est calculée **sur l'entraînement** et favorise les variables qui offrent beaucoup de seuils possibles. Comparons-la à l'**importance par permutation**, calculée sur des données de test : on mélange une colonne et on mesure la baisse du score.

```python
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
n = 1000
x_utile = rng.normal(size=n)
x_identifiant = rng.permutation(n).astype(float)     # un identifiant : AUCUNE information
x_bruit_binaire = rng.integers(0, 2, n).astype(float)
y = (x_utile + 0.5 * rng.normal(size=n) > 0).astype(int)
X = np.column_stack([x_utile, x_identifiant, x_bruit_binaire])
Xtr, Xte, ytr, yte = train_test_split(X, y, random_state=0)

rf = RandomForestClassifier(n_estimators=200, random_state=0).fit(Xtr, ytr)
print("impureté    :", np.round(rf.feature_importances_, 3))       # [0.764 0.231 0.005]
pi = permutation_importance(rf, Xte, yte, n_repeats=20, random_state=0)
print("permutation :", np.round(pi.importances_mean, 3))           # [0.321 0.023 0.01 ]
```

L'identifiant, qui ne contient **aucune** information, reçoit 23 % de l'importance par impureté : avec 1 000 valeurs distinctes, les arbres trouvent toujours une coupure qui sépare quelques lignes d'entraînement par hasard. La permutation sur le test le ramène presque à zéro. Règle : pour **interpréter**, préférer `permutation_importance` sur des données non vues (et se méfier des variables corrélées, qui se partagent l'importance).

### Les arbres n'extrapolent pas

```python
import numpy as np
from sklearn.ensemble import RandomForestRegressor

x = np.linspace(0, 10, 50).reshape(-1, 1)
y = 2 * x.ravel()                                    # relation parfaitement linéaire
rf = RandomForestRegressor(random_state=0).fit(x, y)
print(rf.predict([[20.0]]))                          # [19.75…] au lieu de 40
```

Une feuille prédit une **moyenne de valeurs vues** : hors du domaine d'entraînement, la prédiction reste bloquée au niveau de la feuille la plus proche (ici ≈ 20, la plus grande valeur vue). Pour une tendance (prix qui augmentent avec le temps, croissance), un modèle linéaire ou une modélisation de la tendance avant le boosting est nécessaire.

::: quiz Quiz 3.4 — Variance d'un ensemble
Tu moyennes 1 000 arbres dont les prédictions sont corrélées à \(\rho = 0{,}9\). Que vaut à peu près la variance de la moyenne, en fraction de la variance \(\sigma^2\) d'un arbre ?

- [ ] \(\sigma^2 / 1000\)
- [x] Environ \(0{,}9\,\sigma^2\)
- [ ] 0
- [ ] \(\sigma^2 / \sqrt{1000}\)
  > La formule donne \(\rho\sigma^2 + (1-\rho)\sigma^2/B = 0{,}9\sigma^2 + 0{,}0001\sigma^2\). Avec des arbres très corrélés, multiplier les arbres ne sert presque à rien : il faut les **décorréler** (sous-échantillonnage de variables avec `max_features`).
:::

::: quiz Quiz 3.5 — Boosting et sur-apprentissage
En gradient boosting, l'erreur de validation remonte après 300 itérations alors que l'erreur d'entraînement continue de baisser. Que faire ?

- [ ] Augmenter `learning_rate` pour converger plus vite
- [x] Arrêter plus tôt (early stopping) ou réduire la complexité des arbres
- [ ] Ajouter des arbres jusqu'à 5 000
- [ ] Rien, c'est le comportement normal d'une forêt aléatoire
  > Chaque itération ajuste davantage le bruit de l'entraînement. L'arrêt précoce sur un jeu de validation, un `learning_rate` plus faible, des arbres moins profonds ou `subsample < 1` limitent ce sur-apprentissage. Contrairement aux forêts, le nombre d'itérations est un vrai hyperparamètre du boosting.
:::

::: exo Exercice — Deux itérations de boosting à la main
Données : \(x = (1, 2, 3)\), \(y = (1, 3, 8)\). Perte quadratique, \(\nu = 0{,}5\), apprenants faibles = souches (une seule coupure) qui prédisent la moyenne des résidus de chaque côté. On impose la coupure \(x \le 2\). Calcule \(F_0\), les résidus, \(F_1\), et la MSE avant et après.
?? Voir la solution
- \(F_0 = \bar{y} = 4\) pour tous. Résidus : \((1-4, 3-4, 8-4) = (-3, -1, 4)\). MSE \(= (9 + 1 + 16)/3 \approx 8{,}67\).
- Souche : à gauche (\(x \le 2\)) moyenne des résidus \((-3-1)/2 = -2\) ; à droite \(4\).
- \(F_1 = F_0 + 0{,}5\,h_1 = (4 - 1, 4 - 1, 4 + 2) = (3, 3, 6)\).
- Nouveaux résidus \((-2, 0, 2)\), MSE \(= (4 + 0 + 4)/3 \approx 2{,}67\).

La deuxième souche s'attaquera aux résidus restants (par exemple une coupure \(x \le 1\)). Avec \(\nu = 1\), on aurait directement \(F_1 = (2, 2, 8)\) : plus rapide, mais une correction plus agressive généralise souvent moins bien.
:::

::: exo Exercice — Choisir et justifier
Pour chaque situation, propose un modèle (arbre, forêt, gradient boosting, modèle linéaire) et un réglage clé :
1. 2 000 lignes, 30 variables tabulaires, tu veux une baseline solide en 10 minutes.
2. Une compétition où chaque dixième de point compte, 500 000 lignes.
3. Prévoir le chiffre d'affaires de l'an prochain, en forte croissance depuis 5 ans.
4. Expliquer une politique d'octroi à un comité, sur une page.
?? Voir la solution
1. **Forêt aléatoire** avec les réglages par défaut (`n_estimators` ≥ 300) : robuste, peu sensible aux hyperparamètres, `oob_score=True` donne une estimation gratuite.
2. **Gradient boosting** sur histogrammes (`HistGradientBoostingClassifier`, ou LightGBM/XGBoost/CatBoost) avec **early stopping**, puis réglage de `learning_rate`, `max_depth`/`max_leaf_nodes`, régularisation, avec une validation croisée soignée.
3. Les arbres **n'extrapolent pas** : une valeur jamais vue (plus haute que l'historique) serait plafonnée. Modéliser la tendance (modèle linéaire ou modèle de série temporelle), éventuellement boosting sur les **résidus** ou sur des variables relatives (taux de croissance).
4. Un **arbre peu profond** (`max_depth=3`) ou un modèle linéaire régularisé : lisibles d'un bloc. Comparer leur performance à un ensemble pour **chiffrer** le coût de la lisibilité.
:::

::: culture Des arbres aux ensembles
Les arbres de décision existent depuis plusieurs décennies en statistique et en intelligence artificielle. Le bagging a été formalisé par **Leo Breiman** en 1996 ; son article sur les forêts aléatoires date de 2001. Le boosting, dont AdaBoost est une méthode historique importante, combine lui aussi des apprenants faibles mais par une construction séquentielle.

- [Guide scikit-learn : arbres de décision](https://scikit-learn.org/stable/modules/tree.html)
- [Guide scikit-learn : méthodes d'ensemble](https://scikit-learn.org/stable/modules/ensemble.html)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/machine-learning/Index Machine Learning|Index Machine Learning]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/machine-learning/md/1-modeles-lineaires|Modèles linéaires]]
- **Suivant** : [[Cours/machine-learning/md/3-non-supervise|Apprentissage non supervisé]]
- **Antisèche** : [[Cours/machine-learning/md/aide|Antisèche Machine Learning]]
- **Information & entropie** : [[Cours/mathematiques/md/module-8-information|Module 8 — Théorie de l'information]] · [[Cours/mathematiques/fiches/fiche-8-information|📝 Fiche de révision — Module 8 : Théorie de l'information]] · [[Cours/deep-learning/md/1-entrainement|Entraîner un réseau — pertes, rétropropagation et optimiseurs]]
