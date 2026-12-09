---
title: Fondations du Machine Learning
subtitle: Comprendre ce qu'un modèle apprend, sur quelles données et dans quel but.
domains: IA, DATA
tags: machine learning, apprentissage supervisé, non supervisé, généralisation, fuite de données
niveau: Débutant à intermédiaire
duree: 80 min
objectifs: Distinguer les grands cadres d'apprentissage ; définir observations, variables et cible ; expliquer la généralisation (risque réel, biais–variance) ; repérer et démontrer les principales fuites de données ; choisir un découpage adapté.
---

## 1. Pourquoi utiliser le Machine Learning ?

En programmation classique, on écrit les règles qui transforment une entrée en résultat. En **Machine Learning (ML)**, on fournit des exemples et un objectif ; un algorithme ajuste un modèle pour produire une règle utile sur de nouveaux cas.

Exemple : au lieu d'écrire toutes les règles d'un filtre anti-spam, on donne des messages étiquetés « spam » ou « légitime ». Le modèle apprend des régularités dans les mots, les liens et les métadonnées.

::: def Modèle et apprentissage
Un **modèle** est une fonction paramétrée qui transforme une entrée en prédiction. L'**apprentissage** consiste à choisir ses paramètres à partir de données, en minimisant une mesure d'erreur appelée **fonction de perte**.
:::

Le ML est utile lorsque les règles sont difficiles à écrire à la main, que des exemples sont disponibles et que les régularités observées ont des chances de se maintenir. Il ne remplace pas la qualité des données ni la compréhension du problème métier.

## 2. Les données : observations, variables et cible

Un jeu de données tabulaire peut se représenter par une matrice \(X\) et, en apprentissage supervisé, une cible \(y\).

- Une **observation** (ligne) décrit un individu, un événement ou un objet.
- Une **variable** ou _feature_ (colonne de \(X\)) décrit une propriété disponible pour la prédiction.
- La **cible** \(y\) est la valeur que le modèle doit apprendre à prédire.

Pour prédire le départ d'un client, une ligne peut contenir ancienneté, formule et nombre d'incidents. La cible est « parti » ou « resté ». Il faut vérifier que chaque variable serait réellement connue au moment où la prédiction est faite.

::: info Notation
On note souvent les données d'entraînement \(\{(x_i, y_i)\}_{i=1}^{n}\). Le modèle \(f_\theta\), défini par des paramètres \(\theta\), produit \(\hat{y}_i = f_\theta(x_i)\). L'objectif est d'obtenir de bonnes prédictions sur des observations qui n'ont pas servi à ajuster \(\theta\).
:::

## 3. Trois grands cadres d'apprentissage

| Cadre                | Données disponibles                       | Exemple de tâche                               |
| -------------------- | ----------------------------------------- | ---------------------------------------------- |
| **Supervisé**        | Entrées \(X\) et réponses attendues \(y\) | Prédire un prix ou détecter une fraude         |
| **Non supervisé**    | Entrées \(X\), sans cible fournie         | Regrouper des clients ou résumer des variables |
| **Par renforcement** | Actions, récompenses et environnement     | Apprendre une stratégie de contrôle            |

En supervisé, la **régression** prédit une quantité numérique (un prix) et la **classification** prédit une catégorie (fraude ou non). Le non supervisé n'a pas de « bonne réponse » connue pour chaque ligne : il faut interpréter les structures découvertes et vérifier qu'elles sont utiles.

::: quiz Quiz 1.1 — Identifier la tâche
Une équipe veut estimer le délai de livraison en heures à partir de commandes passées contenant le délai réel. Quelle est la tâche ?

- [ ] Classification non supervisée
- [x] Régression supervisée
- [ ] Apprentissage par renforcement
  > La cible est un nombre réel connu dans les exemples : c'est une régression supervisée. Des classes comme « rapide / lent » changeraient la tâche en classification.
:::

::: quiz Quiz 1.2 — Cible et variables
Pour entraîner un modèle qui prédit si une transaction est frauduleuse, quelle colonne joue le rôle de cible ?

- [ ] Le montant, nécessairement
- [ ] L'identifiant de la transaction
- [x] L'étiquette fraude / non-fraude
  > La cible est la réponse à prédire. Le montant peut être une variable d'entrée, tandis que l'identifiant n'est généralement pas une caractéristique porteuse de sens.
:::

## 4. Apprendre n'est pas mémoriser

Un modèle est entraîné sur un échantillon, mais sa valeur dépend de sa capacité à **généraliser** à des données futures. Un modèle trop simple peut manquer les régularités utiles (**sous-apprentissage**). Un modèle trop complexe peut mémoriser les particularités du jeu d'entraînement (**sur-apprentissage**).

::: def Généralisation
La **généralisation** est la capacité d'un modèle appris sur un échantillon à rester performant sur des observations nouvelles, issues du contexte où il sera utilisé.
:::

On sépare habituellement les données en entraînement, validation et test :

- **Entraînement** : ajuster les paramètres du modèle.
- **Validation** : comparer les choix de modèles et d'hyperparamètres.
- **Test** : estimer une dernière fois la performance, après les décisions de conception.

Un découpage aléatoire n'est pas toujours valable. Pour prévoir le futur, on entraîne sur le passé et on évalue sur une période ultérieure. Pour plusieurs lignes provenant d'une même personne, on évite de placer des lignes de cette personne à la fois dans l'entraînement et le test.

## 5. Fuite de données : le faux raccourci

Une **fuite de données** (_data leakage_) survient lorsque l'apprentissage ou l'évaluation exploite une information qui ne serait pas disponible au moment réel de la prédiction. Le score semble alors excellent, mais ne reflète pas la performance en production.

Exemples fréquents :

- inclure une colonne calculée après l'événement à prédire ;
- ajuster un scaler, un imputer ou une sélection de variables sur tout le jeu avant le découpage ;
- séparer au hasard des mesures du même patient ou du même utilisateur entre train et test ;
- réutiliser le jeu de test pour essayer de nombreux modèles, puis annoncer le meilleur score comme estimation neutre.

Le prétraitement doit être **appris uniquement sur les données d'entraînement** de chaque validation. En pratique, les `Pipeline` de scikit-learn automatisent cette discipline ; le module Python & Data Science sur scikit-learn montre leur usage.

::: warn Un score n'est pas une preuve
Un score parfait doit déclencher une enquête : cherche une variable qui révèle indirectement la réponse, un doublon entre les partitions ou un prétraitement effectué avant le découpage.
:::

::: quiz Quiz 1.3 — Repérer une fuite
Une colonne « date de clôture du dossier » est renseignée après qu'un client a résilié. Elle prédit très bien la résiliation. Quel est le problème ?

- [ ] Le modèle est forcément trop simple
- [x] La colonne contient une information indisponible au moment de la prédiction
- [ ] Il faut seulement augmenter le nombre de lignes
  > Cette information arrive après l'événement. Le modèle ne pourrait pas l'utiliser honnêtement pour anticiper une résiliation.
:::

## 6. Un premier workflow raisonné

Avant de choisir un algorithme :

1. Définir la décision à prendre, la population visée et le moment de la prédiction.
2. Construire une cible cohérente avec cette décision et vérifier sa qualité.
3. Établir une référence simple (_baseline_) : prédire la moyenne, la classe majoritaire ou une règle métier.
4. Choisir un découpage qui respecte le temps, les groupes et le contexte de collecte.
5. Comparer des modèles avec une métrique liée au coût des erreurs.
6. Vérifier les erreurs, les limites et le comportement sur les sous-populations pertinentes.

::: exo Exercice — Détecter une fuite
Une banque veut prédire le défaut de paiement dans les 30 prochains jours. Le tableau contient `date_impaye` (date du premier impayé), `solde_actuel`, `anciennete_client` et `defaut_30j` (la cible). Quelle colonne est suspecte ? Donne aussi une règle de découpage prudente si les clients ont plusieurs lignes mensuelles.
?? Voir la solution
`date_impaye` est suspecte : si elle désigne le premier impayé du défaut étudié, elle révèle la cible ou arrive après le moment de décision. Il faut définir précisément la date de prédiction et ne garder que les informations connues à cette date. Pour éviter qu'un même client apparaisse dans train et test, on sépare par client ; si le modèle doit prédire dans le futur, on respecte aussi l'ordre temporel.
:::

## 7. Approfondissement — la théorie qui justifie la méthode

### Risque réel et risque empirique

Formalisons ce que « bien prédire » veut dire. On suppose que les couples \((X, Y)\) sont tirés d'une **distribution** inconnue \(\mathcal{D}\), et on choisit une **perte** \(\ell(\hat{y}, y)\) (erreur quadratique, erreur 0-1…).

\[ R(f) = \mathbb{E}_{(X,Y)\sim\mathcal{D}}\big[\ell(f(X), Y)\big] \qquad \hat{R}_n(f) = \frac{1}{n}\sum_{i=1}^{n} \ell(f(x_i), y_i) \]

- \(R(f)\) est le **risque réel** : l'erreur moyenne sur toutes les données futures. C'est ce qui nous intéresse, mais on ne peut pas le calculer.
- \(\hat{R}_n(f)\) est le **risque empirique** : l'erreur moyenne sur l'échantillon. L'apprentissage choisit \(\hat{f}\) qui le minimise (*Empirical Risk Minimization*, ERM).

::: def Écart de généralisation
L'écart \(R(\hat{f}) - \hat{R}_n(\hat{f})\) est **positif en moyenne** : \(\hat{f}\) a été choisi *parce qu'il* va bien sur ces données-là, donc son erreur d'entraînement est optimiste. Un jeu de **test indépendant** fournit une estimation non biaisée de \(R(\hat{f})\)… à condition qu'il n'ait influencé **aucun** choix. Toute la discipline train/validation/test découle de cette inégalité.
:::

L'hypothèse cachée est que les données sont **i.i.d.** (indépendantes et identiquement distribuées) et que la production suit la **même** distribution \(\mathcal{D}\). Séries temporelles, mesures répétées d'un même patient, changement de clientèle (*dataset shift*) violent cette hypothèse : c'est pourquoi le découpage doit imiter la situation réelle.

### La décomposition biais–variance

Pour la perte quadratique, si \(y = f(x) + \varepsilon\) avec un bruit de variance \(\sigma^2\), l'erreur attendue d'un modèle \(\hat{f}\) appris sur un échantillon aléatoire se décompose en un point \(x\) :

\[ \mathbb{E}\big[(y - \hat{f}(x))^2\big] = \underbrace{\big(f(x) - \mathbb{E}[\hat{f}(x)]\big)^2}_{\text{biais}^2} + \underbrace{\operatorname{Var}\big[\hat{f}(x)\big]}_{\text{variance}} + \underbrace{\sigma^2}_{\text{bruit irréductible}} \]

*Idée de la preuve :* on écrit \(y - \hat{f} = (f - \mathbb{E}\hat{f}) + (\mathbb{E}\hat{f} - \hat{f}) + \varepsilon\), on développe le carré, et les doubles produits ont une espérance nulle (le bruit est indépendant de l'échantillon d'entraînement, et \(\mathbb{E}[\mathbb{E}\hat{f} - \hat{f}] = 0\)).

- **Biais** : erreur systématique, le modèle est trop rigide pour représenter \(f\) (sous-apprentissage).
- **Variance** : sensibilité à l'échantillon, le modèle change beaucoup d'un jeu à l'autre (sur-apprentissage).
- **Bruit** : plancher qu'aucun modèle ne franchit avec ces variables.

On peut **mesurer** ces termes par simulation : on tire 500 jeux d'entraînement, on ajuste un polynôme sur chacun, et on regarde la moyenne et la dispersion des prédictions.

```python
import warnings
import numpy as np

warnings.simplefilter("ignore")          # polyfit avertit pour les degrés élevés
rng = np.random.default_rng(0)

def f_vraie(x):
    return np.sin(2 * np.pi * x)

x_test = np.linspace(0.05, 0.95, 50)
for degre in (1, 4, 10):
    preds = []
    for _ in range(500):                                  # 500 échantillons indépendants
        x = rng.uniform(0, 1, 30)
        y_b = f_vraie(x) + rng.normal(0, 0.3, 30)         # bruit : sigma² = 0,09
        preds.append(np.polyval(np.polyfit(x, y_b, degre), x_test))
    preds = np.array(preds)
    biais2 = np.mean((preds.mean(axis=0) - f_vraie(x_test)) ** 2)
    variance = np.mean(preds.var(axis=0))
    print(f"degré {degre:2d} : biais² = {biais2:.3f}   variance = {variance:.3f}")
```

| Degré | Biais² | Variance | Erreur attendue (+ 0,09 de bruit) | Diagnostic |
| --- | --- | --- | --- | --- |
| 1 | 0,155 | 0,022 | 0,267 | sous-apprentissage : une droite ne suit pas un sinus |
| 4 | 0,002 | 0,020 | **0,113** | bon compromis |
| 10 | 0,003 | 7,515 | 7,608 | sur-apprentissage : prédictions instables |

::: viz regression Biais et variance en un coup d'œil
degre: 1
Augmente le degré du polynôme : à degré 1, la courbe rate la forme des données (**biais**) ; vers le degré 4, elle suit la tendance ; au-delà, elle se contorsionne pour passer par chaque point (**variance**) — l'erreur d'entraînement baisse toujours, l'erreur sur de nouveaux points remonte. C'est la simulation du tableau ci-dessus, vue sur un seul échantillon.
:::

::: tip Que faire selon le diagnostic ?
**Biais élevé** (train et validation mauvais, proches) : modèle plus riche, meilleures variables, moins de régularisation. **Variance élevée** (train excellent, validation nettement moins bonne) : **plus de données**, régularisation, modèle plus simple, ensembles (bagging, module 2). Ajouter des données ne sert presque à rien contre le biais.
:::

### Courbes d'apprentissage

Une **courbe d'apprentissage** trace les scores d'entraînement et de validation en fonction de la taille du jeu d'entraînement. Elle dit si collecter des données vaut la peine.

```python
from sklearn.model_selection import learning_curve

tailles, sc_train, sc_val = learning_curve(
    model, X, y, cv=5, train_sizes=[0.1, 0.25, 0.5, 0.75, 1.0], scoring="accuracy"
)
print(sc_train.mean(axis=1), sc_val.mean(axis=1))
```

- Les deux courbes convergent vers un score **bas** : biais → plus de données n'aidera pas.
- Grand écart qui se **réduit** quand \(n\) augmente : variance → plus de données aidera.

### Une baseline, toujours

```python
from sklearn.dummy import DummyClassifier, DummyRegressor

base_clf = DummyClassifier(strategy="most_frequent")   # prédit la classe majoritaire
base_reg = DummyRegressor(strategy="median")           # prédit la médiane d'entraînement
```

Un modèle n'a de valeur que **par rapport** à une référence. Avec 95 % de non-fraudes, 95 % d'accuracy est le score… de `DummyClassifier`. Si ton modèle ne bat pas nettement la baseline, il n'apprend rien d'utile — ou ta métrique est mal choisie (module 4).

### La fuite de données, démontrée

Expérience classique : des variables de **pur bruit** et des étiquettes **aléatoires**. Il n'y a rien à apprendre, l'accuracy honnête doit donc être d'environ 50 %.

```python
import numpy as np
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline

rng = np.random.default_rng(0)
X = rng.normal(size=(100, 10_000))      # 10 000 variables de bruit
y = rng.integers(0, 2, size=100)        # étiquettes aléatoires

# MAUVAIS : on choisit les 20 variables les plus corrélées à y sur TOUT le jeu, puis on valide
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
fuite = cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=5).mean()

# BON : la sélection est une étape du pipeline, refaite sur le seul train de chaque pli
pipe = make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression(max_iter=1000))
honnete = cross_val_score(pipe, X, y, cv=5).mean()
print(f"avec fuite : {fuite:.2f}   sans fuite : {honnete:.2f}")   # avec fuite : 0.87   sans fuite : 0.48
```

Avec 10 000 variables aléatoires, certaines sont **par hasard** corrélées aux étiquettes de ces 100 lignes — y compris celles des futurs plis de validation. Les sélectionner avant le découpage revient à regarder les réponses : 87 % d'« accuracy » sur un problème impossible. C'est l'erreur décrite par Hastie, Tibshirani et Friedman (*The Elements of Statistical Learning*, § 7.10.2, « the wrong and right way to do cross-validation »), et elle a réellement faussé des publications en génomique, où l'on a des milliers de gènes pour quelques dizaines de patients.

::: warn Tout ce qui « apprend » des données va dans le pipeline
Mise à l'échelle, imputation, sélection de variables, encodage de cible (*target encoding*), rééquilibrage (SMOTE), réduction de dimension (PCA) : chacune de ces étapes estime quelque chose sur les données. Elles doivent être ajustées **dans** chaque pli, uniquement sur sa partie entraînement. La règle mécanique : si une étape a une méthode `fit`, elle entre dans le `Pipeline`.
:::

### Découper selon la structure des données

```python
import numpy as np
from sklearn.model_selection import GroupKFold, TimeSeriesSplit

X = np.arange(12).reshape(-1, 1)
patients = np.array([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4])   # 3 mesures par patient

for train, test in GroupKFold(n_splits=4).split(X, groups=patients):
    print("test : patients", np.unique(patients[test]))     # un patient n'est jamais des deux côtés

for train, test in TimeSeriesSplit(n_splits=3).split(X):
    print("train", train.min(), "→", train.max(), "| test", test.min(), "→", test.max())
# train 0 → 2 | test 3 → 5
# train 0 → 5 | test 6 → 8
# train 0 → 8 | test 9 → 11
```

`GroupKFold` garantit qu'un même groupe (patient, client, magasin) n'apparaît jamais à la fois en entraînement et en test. `TimeSeriesSplit` entraîne toujours sur le **passé** et teste sur le **futur** : la fenêtre d'entraînement s'agrandit à chaque pli.

### La malédiction de la dimension

En grande dimension, l'intuition géométrique s'effondre : les distances entre points aléatoires deviennent **presque toutes égales**.

```python
import numpy as np

rng = np.random.default_rng(0)
for d in (2, 10, 100, 1000):
    P = rng.uniform(size=(500, d))                     # 500 points uniformes dans [0, 1]^d
    dist = np.linalg.norm(P[1:] - P[0], axis=1)        # distances au premier point
    print(f"d = {d:4d} : distance max / min = {dist.max() / dist.min():.2f}")
# d =    2 : distance max / min = 67.13
# d =   10 : distance max / min = 3.32
# d =  100 : distance max / min = 1.36
# d = 1000 : distance max / min = 1.11
```

Le rapport entre le plus lointain et le plus proche voisin passe de plusieurs dizaines en dimension 2 à environ 1,1 en dimension 1000. Conséquences : les méthodes fondées sur les distances (k plus proches voisins, K-means, module 3) perdent leur pouvoir discriminant, et il faut **exponentiellement** plus de données pour couvrir l'espace. D'où l'intérêt de la sélection de variables, de la réduction de dimension et des modèles qui exploitent une structure (arbres, réseaux).

::: info Pas de repas gratuit
Le théorème *No Free Lunch* (Wolpert, 1996) dit, informellement, qu'**aucun** algorithme n'est meilleur que les autres en moyenne sur **tous** les problèmes possibles. Un algorithme marche bien parce que ses hypothèses (linéarité, régularité, localité…) correspondent à la structure des données réelles. C'est pourquoi on compare toujours plusieurs familles de modèles sur **ses** données, avec un protocole honnête.
:::

::: quiz Quiz 1.4 — Lire un diagnostic
Un modèle obtient 0,99 d'accuracy en entraînement et 0,71 en validation croisée. Quelle action a le plus de chances d'aider ?

- [ ] Utiliser un modèle plus complexe
- [ ] Réduire la régularisation
- [x] Ajouter des données ou régulariser davantage
- [ ] Évaluer sur le jeu d'entraînement pour confirmer
  > Le grand écart entre entraînement et validation signale une **variance** élevée (sur-apprentissage). Plus de données, plus de régularisation ou un modèle plus simple réduisent la variance. Complexifier ou dé-régulariser aggraverait le problème.
:::

::: quiz Quiz 1.5 — Où placer l'étape ?
Tu veux imputer les valeurs manquantes par la médiane avant une régression. Quelle pratique est correcte en validation croisée ?

- [ ] Calculer la médiane sur tout le jeu de données, puis lancer `cross_val_score`
- [x] Mettre un `SimpleImputer(strategy="median")` dans un `Pipeline` passé à `cross_val_score`
- [ ] Calculer la médiane sur le jeu de test pour être plus précis
  > La médiane est un paramètre **appris** : elle doit être calculée sur la seule partie entraînement de chaque pli. Le `Pipeline` garantit ce comportement automatiquement.
:::

::: exo Exercice — Diagnostiquer et corriger
Pour chaque situation, identifie le problème dominant (biais, variance, fuite ou découpage inadapté) et propose une action :
1. Train RMSE = 12,1 ; validation RMSE = 12,8 ; la baseline (moyenne) fait 13,0.
2. Train accuracy = 1,00 ; validation = 0,64, avec un arbre sans limite de profondeur.
3. Prévision des ventes : validation croisée `KFold(shuffle=True)` à 0,95 de R², mais 0,40 le mois suivant en production.
4. Un `StandardScaler().fit(X)` est appelé sur toutes les données, puis `train_test_split`.
?? Voir la solution
1. **Biais** : le modèle fait à peine mieux que la baseline et l'écart train/validation est faible. Il faut des variables plus informatives (feature engineering), un modèle plus flexible ou moins de régularisation.
2. **Variance** : l'arbre mémorise l'entraînement. Limiter `max_depth` / augmenter `min_samples_leaf`, ou passer à une forêt aléatoire (module 2).
3. **Découpage inadapté** : le mélange aléatoire place des jours futurs dans l'entraînement et des jours passés en validation ; le modèle « voit l'avenir » (et les jours voisins se ressemblent). Utiliser `TimeSeriesSplit` ou une validation sur la période la plus récente.
4. **Fuite** (souvent légère pour un scaler, mais réelle) : la moyenne et l'écart-type intègrent le test. Découper d'abord, puis mettre le scaler dans un `Pipeline`. Avec une étape plus « apprenante » (sélection de variables, target encoding), la même erreur peut fabriquer un score totalement illusoire, comme le montre la démonstration ci-dessus.
:::

::: culture Quelques repères
Le terme _Machine Learning_ s'est popularisé avec **Arthur Samuel** dans les années 1950, autour de programmes qui amélioraient leurs performances à partir de l'expérience. Les progrès récents viennent autant des données et de la puissance de calcul que des algorithmes.

- [Guide scikit-learn : apprentissage supervisé](https://scikit-learn.org/stable/supervised_learning.html)
- [Guide scikit-learn : sélection de modèles](https://scikit-learn.org/stable/model_selection.html)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/machine-learning/Index Machine Learning|Index Machine Learning]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/machine-learning/md/1-modeles-lineaires|Modèles linéaires]]
- **Antisèche** : [[Cours/machine-learning/md/aide|Antisèche Machine Learning]]
- **Probabilités & statistiques** : [[Cours/mathematiques/md/module-3-probabilites|Module 3 — Probabilités]] · [[Cours/mathematiques/md/module-4-statistiques|Module 4 — Statistiques]] · [[Cours/mathematiques/fiches/fiche-3-probabilites|📝 Fiche de révision — Module 3 : Probabilités]] · [[Cours/mathematiques/fiches/fiche-4-statistiques|📝 Fiche de révision — Module 4 : Statistiques]] · [[Cours/machine-learning/md/4-evaluation|Évaluer et choisir un modèle]]
- **Pipeline data en Python** : [[Cours/python/md/module-1-numpy|Module 1 — NumPy : le calcul vectoriel]] · [[Cours/python/md/module-2-pandas|Module 2 — Pandas : les données tabulaires]] · [[Cours/python/md/module-3-visualisation|Module 3 — Visualisation de données]] · [[Cours/python/md/module-4-nettoyage-features|Module 4 — Nettoyage & feature engineering]] · [[Cours/python/md/module-5-scikit-learn|Module 5 — scikit-learn & workflow ML]]
