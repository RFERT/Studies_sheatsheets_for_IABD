---
title: Évaluer et choisir un modèle
subtitle: Relier les scores aux erreurs réelles et éviter de sélectionner un modèle sur le test.
domains: IA, DATA
tags: métriques, matrice de confusion, précision, rappel, F1, validation croisée, seuil, ROC-AUC
niveau: Intermédiaire
duree: 90 min
objectifs: Lire une matrice de confusion ; choisir des métriques selon les coûts d'erreur ; interpréter ROC-AUC et aire précision-rappel ; fixer un seuil par les coûts ; vérifier la calibration ; comparer des modèles sans contaminer le test final (validation imbriquée).
---

## 1. Une métrique répond à une question

Un score résume un aspect du comportement du modèle. Il faut commencer par demander : **quelle erreur coûte le plus cher ?** Une fraude manquée et une transaction légitime bloquée n'ont pas le même coût.

En classification binaire, la matrice de confusion distingue :

|              | Prédit positif    | Prédit négatif    |
| ------------ | ----------------- | ----------------- |
| Réel positif | Vrai positif (VP) | Faux négatif (FN) |
| Réel négatif | Faux positif (FP) | Vrai négatif (VN) |

L'**accuracy** est la proportion de prédictions correctes. Elle peut être trompeuse si une classe est très rare : avec 99 % de transactions légitimes, prédire toujours « légitime » donne 99 % d'accuracy tout en ratant chaque fraude.

## 2. Précision, rappel et F1

\[ \text{Précision} = \frac{VP}{VP+FP} \qquad \text{Rappel} = \frac{VP}{VP+FN} \]

- La **précision** répond à : parmi les cas prédits positifs, quelle part l'est réellement ?
- Le **rappel** répond à : parmi les vrais positifs, quelle part a été détectée ?
- Le **F1-score** est leur moyenne harmonique : \(2PR/(P+R)\). Il est faible si l'une des deux composantes est faible.

Si manquer une maladie est particulièrement grave, on cherche souvent un rappel élevé ; si une alerte injustifiée est très coûteuse, on peut privilégier la précision. Le contexte métier fixe le compromis acceptable.

::: quiz Quiz 5.1 — Classe rare
Un système de dépistage doit éviter de manquer des cas positifs. Quelle métrique surveiller en priorité ?

- [ ] La précision seule
- [x] Le rappel
- [ ] Le nombre de variables du modèle
  > Le rappel mesure la proportion des positifs réels détectés. La précision reste utile pour quantifier les fausses alertes, mais elle répond à une autre question.
:::

::: quiz Quiz 5.2 — Faux positifs
Parmi les transactions signalées comme suspectes, une grande proportion est légitime. Quel indicateur est directement faible ?

- [x] La précision
- [ ] Le rappel
- [ ] Le nombre de plis de validation
  > Les transactions légitimes signalées sont des faux positifs. La précision diminue lorsque les prédictions positives contiennent beaucoup de faux positifs.
:::

## 3. Seuil de décision et courbes

Un classifieur probabiliste donne un score ou une probabilité ; un **seuil** transforme cette sortie en décision. Baisser le seuil détecte généralement plus de positifs (rappel plus haut), au prix de davantage de faux positifs. Le seuil se choisit sur des données de validation selon les coûts et capacités opérationnelles.

La **ROC-AUC** résume la capacité à classer un positif au-dessus d'un négatif pour différents seuils. En présence d'une classe très rare, une courbe précision-rappel et son aire peuvent être plus informatives ; aucune aire ne remplace l'examen des erreurs au seuil réellement utilisé.

::: warn Probabilité et calibration
Un score de 0,8 ne signifie « environ 80 % de chances » que si les probabilités sont raisonnablement calibrées dans le contexte concerné. Un bon classement des exemples n'assure pas une bonne calibration.
:::

::: viz seuil Seuil de décision, matrice de confusion et ROC
separation: 1.6
prevalence: 0.1
Le modèle produit un **score** ; le seuil le convertit en classe. Déplace le seuil : précision et rappel s'échangent, la matrice de confusion se recompose, le point rouge glisse sur la courbe ROC. Réduis la séparation à 0 : AUC = 0,5, le modèle ne vaut pas mieux qu'une pièce.
:::

## 4. Métriques de régression

| Métrique | Interprétation                                                   | Point d'attention                           |
| -------- | ---------------------------------------------------------------- | ------------------------------------------- |
| **MAE**  | Erreur absolue moyenne, dans l'unité de la cible                 | Moins sensible aux grosses erreurs que RMSE |
| **RMSE** | Racine de l'erreur quadratique moyenne, dans l'unité de la cible | Pénalise fortement les grandes erreurs      |
| **R²**   | Comparaison à une prédiction constante égale à la moyenne        | Peut être négatif sur des données évaluées  |

Un RMSE de 10 n'a pas le même sens si l'on prédit des euros ou des milliers d'euros. Il faut comparer les erreurs à une baseline, aux exigences métier et à la distribution de la cible.

::: quiz Quiz 5.3 — Erreurs extrêmes
Une très grosse erreur isolée doit peser davantage dans le score. Quelle métrique de régression est généralement la plus sensible ?

- [ ] MAE
- [x] RMSE
- [ ] Accuracy
  > RMSE met les erreurs au carré avant d'en prendre la moyenne et la racine ; les grosses erreurs ont donc un poids accru. La MAE est moins sensible aux extrêmes.
:::

## 5. Validation et test final

Un seul découpage peut être chanceux. La **validation croisée** répète entraînement et évaluation sur plusieurs partitions ; on examine la moyenne et la variabilité des scores. Les données temporelles ou groupées demandent des stratégies adaptées, pas un `KFold` aléatoire aveugle.

La sélection des hyperparamètres (profondeur, pénalité, nombre d'arbres…) doit se faire dans la boucle d'entraînement/validation. Le jeu de test reste de côté jusqu'à la décision finale. Si l'on choisit à répétition en fonction de son score de test, le test finit lui aussi par influencer le modèle : il n'est plus une estimation neutre.

Le module Python & Data Science « scikit-learn & workflow ML » montre les API `train_test_split`, `cross_val_score`, `Pipeline` et `GridSearchCV`. Ici, le point central est la logique d'évaluation : comparer les mêmes modèles sur le même protocole et garder le test final intact.

::: quiz Quiz 5.4 — Test final
Tu essaies 30 modèles et ajustes leur seuil en fonction des résultats sur le jeu de test, puis tu annonces le meilleur score de test. Quel est le problème ?

- [x] Le test a servi à la sélection ; le score final est optimiste
- [ ] Il faut calculer la moyenne des 30 scores de test
- [ ] Il faut augmenter le seuil pour obtenir un score plus stable
  > Chaque décision guidée par le test l'intègre indirectement au développement. Il faut sélectionner avec validation et ne consulter le test qu'à la fin.
:::

## 6. Exercice — Choisir une métrique et un seuil

::: exo Exercice — Choisir une métrique et un seuil
Un modèle de détection de fraude renvoie un score entre 0 et 1. L'équipe enquête manuellement sur au plus 100 alertes par jour. Explique pourquoi l'accuracy seule ne suffit pas et décris comment choisir le seuil.
?? Voir la solution
Si les fraudes sont rares, un modèle qui prédit toujours « légitime » peut avoir une excellente accuracy et ne détecter aucune fraude. Il faut examiner au minimum précision, rappel et volume d'alertes. Sur des données de validation représentatives, on compare les seuils et on choisit un compromis respectant la capacité de 100 enquêtes, en tenant compte du coût d'une fraude manquée et d'une fausse alerte. Le test final sert ensuite à évaluer une seule fois le protocole retenu.
:::

::: exo Exercice — Comparer deux modèles
Sur la même validation, le modèle A a précision 0,90 et rappel 0,40 ; le modèle B a précision 0,70 et rappel 0,75. Lequel choisir pour un premier tri médical où manquer un patient atteint est très coûteux ? Quelle vérification reste indispensable ?
?? Voir la solution
Le modèle B est un meilleur candidat si l'objectif prioritaire est de réduire les faux négatifs, car son rappel est supérieur. Il faut cependant examiner le nombre de faux positifs, la qualité des données, les performances par sous-population et le protocole de validation. La décision finale dépend du contexte clinique et ne se réduit pas à un score unique.
:::

## 7. Approfondissement — évaluer comme un professionnel

### Une démonstration complète en classe rare

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split

X, y = make_classification(n_samples=20000, n_features=10, n_informative=5, weights=[0.98],
                           class_sep=1.0, random_state=0)          # environ 2,6 % de positifs
Xtr, Xte, ytr, yte = train_test_split(X, y, stratify=y, test_size=0.5, random_state=0)
s = LogisticRegression(max_iter=1000).fit(Xtr, ytr).predict_proba(Xte)[:, 1]

pos, neg = s[yte == 1], s[yte == 0]
print("ROC-AUC     :", round(roc_auc_score(yte, s), 4))
print("P(s+ > s-)  :", round(float(np.mean(pos[:, None] > neg[None, :])), 4))   # même valeur !
print("AP (aire PR):", round(average_precision_score(yte, s), 3))
for seuil in (0.5, 0.2, 0.05):
    tn, fp, fn, tp = confusion_matrix(yte, (s >= seuil).astype(int)).ravel()
    print(f"seuil {seuil}: VP={tp} FP={fp} FN={fn} précision={tp / (tp + fp):.2f} rappel={tp / (tp + fn):.2f}")
```

| Seuil | VP | FP | FN | Précision | Rappel |
| --- | --- | --- | --- | --- | --- |
| 0,5 | 108 | 3 | 148 | 0,97 | 0,42 |
| 0,2 | 144 | 53 | 112 | 0,73 | 0,56 |
| 0,05 | 178 | 598 | 78 | 0,23 | 0,70 |

Le **même** modèle, avec les **mêmes** probabilités, peut être « très précis » ou « très sensible » : le seuil est une décision, pas une propriété du modèle. L'accuracy au seuil 0,5 serait de 98,5 %… à peine mieux que les 97,4 % du « toujours négatif ».

::: def Ce que mesure vraiment l'AUC
La ROC-AUC est égale à la **probabilité qu'un positif tiré au hasard reçoive un score plus élevé qu'un négatif tiré au hasard** (statistique de Mann-Whitney). Le code le vérifie : 0,8539 dans les deux calculs. Conséquences : l'AUC ne dépend **pas** du seuil, ni de la calibration (toute transformation croissante des scores la laisse inchangée), ni directement de la prévalence. C'est une mesure de **classement**.
:::

### ROC ou précision-rappel ?

Ici, ROC-AUC = 0,85 mais **AP** (*average precision*, l'aire sous la courbe précision-rappel) = 0,64. Les deux ne mesurent pas la même chose :

- La courbe ROC utilise le **taux de faux positifs** \(FP/(FP+VN)\). Avec 9 744 négatifs, 598 faux positifs ne font que 6 % : la courbe reste flatteuse.
- La courbe PR utilise la **précision** \(VP/(VP+FP)\) : ces mêmes 598 faux positifs noient les 178 vrais positifs (précision 0,23). C'est ce que vit l'équipe qui traite les alertes.

Une AP « aléatoire » vaut la **prévalence** (0,026 ici), alors qu'une ROC-AUC aléatoire vaut 0,5. Pour une classe rare où l'on agit sur les positifs prédits (fraude, maladie rare, recherche d'information), la courbe précision-rappel est plus parlante.

### Choisir le seuil par les coûts

Si un faux négatif coûte \(c_{FN}\) et un faux positif \(c_{FP}\), il vaut mieux prédire « positif » dès que le coût attendu est plus faible : \(p\,c_{FN} > (1-p)\,c_{FP}\), soit

\[ p > t^\star = \frac{c_{FP}}{c_{FP} + c_{FN}} \]

… **à condition que les probabilités soient calibrées**. Avec \(c_{FN} = 10\) et \(c_{FP} = 1\), \(t^\star = 1/11 \approx 0{,}09\). En pratique, on choisit le seuil qui minimise le coût sur un jeu de **validation** :

```python
import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

X, y = make_classification(n_samples=20000, n_features=10, n_informative=5, weights=[0.98],
                           class_sep=1.0, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(X, y, stratify=y, test_size=0.5, random_state=0)
Xa, Xv, ya, yv = train_test_split(Xtr, ytr, stratify=ytr, random_state=1)   # train / validation

def cout(scores, verite, t, c_fn=10, c_fp=1):
    fn = np.sum((scores < t) & (verite == 1))
    fp = np.sum((scores >= t) & (verite == 0))
    return c_fn * fn + c_fp * fp

m = LogisticRegression(max_iter=1000).fit(Xa, ya)
sv = m.predict_proba(Xv)[:, 1]
seuils = np.round(np.arange(0.01, 1.0, 0.01), 2)
t_choisi = seuils[np.argmin([cout(sv, yv, t) for t in seuils])]   # choisi sur la VALIDATION
st = m.predict_proba(Xte)[:, 1]
print("seuil choisi :", t_choisi)                                       # 0.11 (théorie : 0.091)
print("coût test à 0.5 :", cout(st, yte, 0.5), "| au seuil choisi :", cout(st, yte, t_choisi))   # 1453 | 1116
```

Le seuil appris (0,11) est proche du seuil théorique (0,09), et le coût sur le **test** baisse de 23 %. Depuis scikit-learn 1.5, `TunedThresholdClassifierCV` automatise cette recherche par validation croisée, avec une métrique de ton choix.

### Calibration : une probabilité tient-elle sa promesse ?

Un modèle est **calibré** si, parmi les cas auxquels il attribue 0,8, environ 80 % sont réellement positifs. Le **score de Brier** \(\frac{1}{n}\sum_i (p_i - y_i)^2\) mesure à la fois la discrimination et la calibration (plus bas = mieux). Sur les données précédentes, en regardant les cas où le modèle annonce plus de 0,8 :

| Modèle | Brier | ROC-AUC | Probabilité moyenne annoncée (p > 0,8) | Taux réel de positifs |
| --- | --- | --- | --- | --- |
| Régression logistique | 0,0134 | 0,854 | 0,92 | 1,00 |
| Bayes naïf gaussien | 0,0200 | 0,826 | 0,94 | 0,88 |

Le Bayes naïf est **trop sûr de lui** (son hypothèse d'indépendance des variables multiplie des évidences corrélées). La régression logistique, qui optimise directement la log-loss, est en général mieux calibrée — ici même légèrement prudente pour les scores élevés. Outils : `calibration_curve` (diagramme de fiabilité) et `CalibratedClassifierCV` (calibration *sigmoid* de Platt ou *isotonic*, apprise sur des plis séparés).

::: warn Rééquilibrer les classes casse la calibration
Sur-échantillonner les positifs (SMOTE) ou utiliser `class_weight="balanced"` change la prévalence vue par le modèle : ses probabilités ne correspondent plus à la réalité (elles sont gonflées). Ce n'est pas grave si l'on ne regarde que le classement (AUC) ou si l'on ajuste le seuil sur validation ; c'est un vrai problème si l'on utilise \(p\) comme une probabilité (calcul de coûts attendus, tarification). Souvent, garder les données d'origine et **déplacer le seuil** est plus simple et plus sain.
:::

### Validation croisée imbriquée : le coût caché du réglage

Le `best_score_` d'un `GridSearchCV` est le **maximum** de plusieurs scores bruités : il est optimiste. Démonstration sur des étiquettes **aléatoires**, où aucune configuration ne peut faire mieux que 50 % :

```python
import numpy as np
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_score
from sklearn.svm import SVC

rng = np.random.default_rng(2)
X = rng.normal(size=(200, 20))
y = rng.integers(0, 2, 200)                              # aucune information à apprendre
grille = {"C": [0.01, 0.1, 1, 10, 100, 1000], "gamma": [0.0001, 0.001, 0.01, 0.1, 1, 10]}
interne = StratifiedKFold(5, shuffle=True, random_state=0)
externe = StratifiedKFold(5, shuffle=True, random_state=1)

gs = GridSearchCV(SVC(), grille, cv=interne).fit(X, y)
imbrique = cross_val_score(GridSearchCV(SVC(), grille, cv=interne), X, y, cv=externe)
print("best_score_ :", round(gs.best_score_, 3), "| validation imbriquée :", round(imbrique.mean(), 3))
# best_score_ : 0.585 | validation imbriquée : 0.5
```

En choisissant la meilleure de 36 configurations, on obtient 58,5 % sur du bruit pur. La **validation imbriquée** répète toute la recherche d'hyperparamètres à l'intérieur de chaque pli externe : le pli externe n'a jamais servi à choisir, son score (50 %) est honnête. Plus la grille est grande et le jeu petit, plus l'écart est important. Le schéma « train/validation pour régler, test final consulté une fois » réalise la même idée.

### L'incertitude d'un score

Un score n'est qu'une **estimation**. Sur 256 positifs de test, un rappel de 0,56 a un intervalle de confiance à 95 % d'environ ± 0,06 (approximation binomiale \(\pm 1{,}96\sqrt{p(1-p)/n}\)). Avant de conclure qu'un modèle à 0,57 bat un modèle à 0,55 :

- regarder l'**écart-type** des scores entre plis de validation croisée (`cross_val_score(...).std()`) ;
- comparer les modèles sur les **mêmes plis** (différences appariées), ou par bootstrap du jeu de test ;
- se demander si l'écart a une **valeur métier**.

### Classification multiclasse : quelle moyenne ?

| Moyenne | Calcul | Usage |
| --- | --- | --- |
| `micro` | compte VP, FP, FN sur toutes les classes ensemble | = accuracy en monolabel ; dominée par les grandes classes |
| `macro` | moyenne simple des scores par classe | chaque classe compte autant : révèle les classes rares mal traitées |
| `weighted` | moyenne pondérée par l'effectif de chaque classe | intermédiaire |

`classification_report(y_true, y_pred)` affiche les trois, ainsi que précision, rappel et F1 par classe : c'est le premier réflexe en multiclasse.

::: quiz Quiz 5.5 — Lire une AUC
Un modèle a une ROC-AUC de 0,85. Quelle interprétation est correcte ?

- [ ] Il classe correctement 85 % des exemples
- [x] Un positif tiré au hasard a 85 % de chances d'avoir un score plus élevé qu'un négatif tiré au hasard
- [ ] Sa précision vaut 0,85 au seuil 0,5
- [ ] Ses probabilités sont exactes à 85 %
  > L'AUC est une mesure de **classement**, indépendante du seuil et de la calibration. Le même modèle peut avoir une précision de 0,97 ou de 0,23 selon le seuil choisi.
:::

::: quiz Quiz 5.6 — Seuil optimal
Un faux négatif coûte 20 €, un faux positif 2 €. Avec des probabilités bien calibrées, à partir de quelle probabilité faut-il prédire « positif » ?

- [ ] 0,5
- [ ] 0,1 exactement parce que 2/20 = 0,1
- [x] \(2/(2+20) \approx 0{,}09\)
- [ ] 0,91
  > On prédit positif quand le coût attendu de l'ignorer, \(20p\), dépasse celui d'une fausse alerte, \(2(1-p)\), soit \(p > 2/22\). La formule exige des probabilités calibrées ; sinon, on choisit le seuil empiriquement sur validation.
:::

::: exo Exercice — De la matrice aux métriques
Sur 1 000 dossiers dont 50 frauduleux, un modèle produit VP = 40, FN = 10, FP = 60.
1. Calcule VN, l'accuracy, la précision, le rappel et le F1.
2. Quelle est l'accuracy du modèle « jamais de fraude » ?
3. Le coût d'une fraude manquée est 500 €, celui d'une enquête inutile 20 €. Compare le coût total des deux modèles.
?? Voir la solution
1. VN \(= 950 - 60 = 890\). Accuracy \(= (40 + 890)/1000 = 0{,}93\). Précision \(= 40/(40+60) = 0{,}40\). Rappel \(= 40/50 = 0{,}80\). F1 \(= 2 \times 0{,}4 \times 0{,}8/(0{,}4 + 0{,}8) \approx 0{,}53\).
2. « Jamais de fraude » : \(950/1000 = 0{,}95\) — **meilleure** accuracy que le modèle !
3. Modèle : \(10 \times 500 + 60 \times 20 = 5\,000 + 1\,200 = 6\,200\) €. « Jamais de fraude » : \(50 \times 500 = 25\,000\) €. Le modèle à l'accuracy la plus faible économise 18 800 € : l'accuracy mesurait la mauvaise chose. (Pour être complet, on ajouterait le coût des 40 enquêtes justifiées, \(40 \times 20 = 800\) €, ce qui ne change pas la conclusion.)
:::

::: exo Exercice — Trouver la faille du protocole
Une data scientist annonce : « Après avoir testé 200 combinaisons d'hyperparamètres avec `GridSearchCV(cv=5)` sur mes 300 lignes, mon meilleur modèle atteint 0,91 de F1. J'ai ensuite rééquilibré les classes avec SMOTE sur l'ensemble des données puis refait la recherche : 0,94. » Relève les problèmes et propose un protocole correct.
?? Voir la solution
- **Optimisme de sélection** : 0,91 est le maximum de 200 estimations bruitées sur un petit jeu ; ce n'est pas une estimation de la performance future.
- **Fuite** : SMOTE appliqué **avant** la validation croisée crée des exemples synthétiques interpolés entre des points qui se retrouvent ensuite dans les plis de validation. Les plis de validation contiennent des quasi-copies de l'entraînement : 0,94 est gonflé.
- Pas de test final indépendant.

Protocole : mettre à part un test (ou utiliser une validation **imbriquée**, vu la petite taille) ; placer le rééquilibrage **dans** le pipeline (`imblearn.pipeline.Pipeline`, pour qu'il ne s'applique qu'aux plis d'entraînement), ou plutôt ne pas rééquilibrer et ajuster le **seuil** ; réduire la grille ; rapporter moyenne **et** écart-type des scores, comparés à une baseline.
:::

::: culture La mesure fait partie du modèle
Les métriques de classification encodent des choix de décision. Le seuil, la population évaluée et le coût relatif des erreurs peuvent changer le modèle préféré, même si ses probabilités restent identiques. Dans un système réel, les distributions peuvent aussi évoluer : une surveillance après déploiement est donc nécessaire.

- [Guide scikit-learn : métriques et scoring](https://scikit-learn.org/stable/modules/model_evaluation.html)
- [Guide scikit-learn : calibration des probabilités](https://scikit-learn.org/stable/modules/calibration.html)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/machine-learning/Index Machine Learning|Index Machine Learning]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/machine-learning/md/3-non-supervise|Apprentissage non supervisé]]
- **Antisèche** : [[Cours/machine-learning/md/aide|Antisèche Machine Learning]]
- **Probabilités & statistiques** : [[Cours/mathematiques/md/module-3-probabilites|Module 3 — Probabilités]] · [[Cours/mathematiques/md/module-4-statistiques|Module 4 — Statistiques]] · [[Cours/mathematiques/fiches/fiche-3-probabilites|📝 Fiche de révision — Module 3 : Probabilités]] · [[Cours/mathematiques/fiches/fiche-4-statistiques|📝 Fiche de révision — Module 4 : Statistiques]] · [[Cours/machine-learning/md/0-fondations|Fondations du Machine Learning]]
