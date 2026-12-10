---
title: IA responsable — biais, équité, explicabilité et AI Act
subtitle: Mesurer et réduire les biais d'un modèle, expliquer ses décisions, et situer un projet dans le règlement européen sur l'IA.
domains: IA, DATA
tags: biais, équité, parité démographique, égalité des chances, explicabilité, SHAP, LIME, importance par permutation, AI Act, haut risque, IA à usage général
niveau: Intermédiaire
duree: 75 min
objectifs: Identifier les sources de biais d'un système de ML ; calculer des métriques d'équité et comprendre leurs incompatibilités ; expliquer un modèle globalement et localement ; classer un système selon les niveaux de risque de l'AI Act et en déduire les obligations.
---

::: warn Support pédagogique
Les obligations réglementaires résumées ici évoluent (actes délégués, normes, lignes directrices). Le texte officiel du **Règlement (UE) 2024/1689**, tel que modifié en 2026, et les publications de la Commission européenne, de la CNIL et du DPO font foi.
:::

::: goal Ce que tu sauras faire à la fin
- Calculer, sur une matrice de confusion par groupe, les écarts de parité et d'égalité des chances.
- Expliquer une prédiction individuelle avec des contributions de variables.
- Dire si ton projet relève d'une pratique interdite, du haut risque, d'une obligation de transparence ou d'aucune obligation particulière.
:::

## 1. D'où viennent les biais ?

Un modèle apprend les **régularités** de ses données — y compris les injustices passées et les défauts de collecte.

| Source | Exemple |
|---|---|
| **Biais historique** | un modèle de recrutement entraîné sur dix ans d'embauches surtout masculines pénalise les CV féminins |
| **Biais de représentation** | un système de reconnaissance faciale entraîné surtout sur des peaux claires fait plus d'erreurs sur les peaux foncées |
| **Biais de mesure** | utiliser les « arrestations » comme mesure de la « criminalité » reflète aussi la répartition des contrôles policiers |
| **Variable proxy** | retirer la variable « origine » ne suffit pas si le code postal ou le prénom la reflètent |
| **Biais d'évaluation** | une seule précision globale masque un modèle très mauvais sur un petit groupe |
| **Boucle de rétroaction** | un modèle de crédit refuse un groupe, qui n'a donc jamais l'occasion de montrer qu'il rembourse |

::: warn Supprimer la variable sensible ne suffit pas
L'« équité par ignorance » échoue presque toujours à cause des **proxies**. Pire : sans la variable sensible, on ne peut plus **mesurer** les écarts. C'est pourquoi l'AI Act (article 10) autorise, sous garanties strictes, le traitement de catégories particulières de données pour **détecter et corriger** les biais des systèmes à haut risque — une possibilité que l'omnibus de 2026 visait à élargir.
:::

## 2. Mesurer l'équité

Pour une décision binaire (accorder un crédit, convoquer en entretien) et deux groupes A et B :

| Critère | Exigence | Formule |
|---|---|---|
| **Parité démographique** | même taux de décisions positives | \(P(\hat y = 1 \mid A) = P(\hat y = 1 \mid B)\) |
| **Égalité des chances** (*equal opportunity*) | même taux de vrais positifs (rappel) | \(P(\hat y = 1 \mid y = 1, A) = P(\hat y = 1 \mid y = 1, B)\) |
| **Égalité des cotes** (*equalized odds*) | mêmes taux de vrais **et** de faux positifs | TPR et FPR égaux entre groupes |
| **Calibration / parité prédictive** | même précision : un score de 0,7 signifie la même chose pour tous | \(P(y = 1 \mid \hat y = 1, A) = P(y = 1 \mid \hat y = 1, B)\) |

Une règle empirique utilisée aux États-Unis dans le recrutement, la **règle des quatre cinquièmes**, considère qu'un ratio de taux de sélection inférieur à 0,8 entre deux groupes signale un possible impact défavorable.

```python
import pandas as pd

df = pd.DataFrame({"groupe": ["A"] * 6 + ["B"] * 6,
                   "y":      [1, 1, 1, 0, 0, 0,   1, 1, 0, 0, 0, 0],
                   "pred":   [1, 1, 0, 1, 0, 0,   1, 0, 0, 0, 0, 0]})

def stats(g):
    return pd.Series({"taux_selection": g.pred.mean(),                 # parité démographique
                      "tpr": g.loc[g.y == 1, "pred"].mean(),           # égalité des chances
                      "fpr": g.loc[g.y == 0, "pred"].mean()})

s = df.groupby("groupe")[["y", "pred"]].apply(stats)
print(s)
print("ratio de sélection B/A :", round(s.loc["B", "taux_selection"] / s.loc["A", "taux_selection"], 2))
```

::: theorem On ne peut pas tout avoir
Quand les **taux de base** diffèrent entre groupes (\(P(y = 1 \mid A) \neq P(y = 1 \mid B)\)), un classifieur imparfait ne peut pas satisfaire **simultanément** la calibration et l'égalité des taux d'erreur (résultats de Kleinberg, Mullainathan et Raghavan, et de Chouldechova, 2016–2017). Choisir un critère d'équité est donc un **choix de valeurs**, à faire explicitement avec les métiers, les juristes et les personnes concernées — pas un réglage technique.
:::

::: viz seuil Un même seuil, des effets différents selon les groupes
separation: 1.2
prevalence: 0.15
Imagine ce graphique pour chaque groupe : si les distributions de scores diffèrent, un seuil unique donne des rappels et des taux de faux positifs différents. Ajuster des seuils par groupe peut égaliser certains taux… au prix d'autres critères. Fais varier la part de positifs (le « taux de base ») pour voir la précision changer à seuil fixe.
:::

### Réduire les biais

| Étape | Techniques |
|---|---|
| Données (avant) | collecter des données plus représentatives, rééchantillonner, repondérer |
| Entraînement (pendant) | contraintes d'équité dans l'optimisation (ex. bibliothèque Fairlearn) |
| Décision (après) | seuils ajustés, revue humaine des cas limites |
| Toujours | évaluer **par groupe**, documenter (*model cards*, *datasheets*), surveiller en production |

## 3. Expliquer un modèle

| Question | Portée | Outils |
|---|---|---|
| Quelles variables comptent le plus en général ? | **globale** | importance par permutation, coefficients (modèles linéaires), dépendance partielle (PDP) |
| Pourquoi **ce** dossier a-t-il été refusé ? | **locale** | **SHAP**, LIME, contrefactuels (« accepté si le revenu avait été de 2 300 € ») |

```python
from sklearn.inspection import permutation_importance
# importance d'une variable = baisse du score quand on mélange ses valeurs (sur la VALIDATION)
r = permutation_importance(model, X_val, y_val, n_repeats=10, scoring="roc_auc", random_state=0)
for nom, imp in sorted(zip(X_val.columns, r.importances_mean), key=lambda t: -t[1])[:5]:
    print(f"{nom:20s} {imp:.3f}")
```

**SHAP** (*SHapley Additive exPlanations*) répartit la prédiction d'un individu entre les variables, en s'appuyant sur les **valeurs de Shapley** de la théorie des jeux : \(\hat f(x) = \phi_0 + \sum_j \phi_j\), où \(\phi_0\) est la prédiction moyenne et \(\phi_j\) la contribution de la variable \(j\) pour cet individu.

::: warn Limites de l'explicabilité
- Une importance **n'est pas une causalité** : « le code postal compte » ne dit pas pourquoi.
- Des variables **corrélées** se partagent (ou se volent) l'importance ; l'importance par permutation crée alors des combinaisons irréalistes.
- Les importances intégrées aux forêts (impureté) favorisent les variables à nombreuses modalités ; préférer la permutation sur la validation.
- Une explication peut **rassurer à tort** : elle décrit le modèle, pas le monde, et peut être manipulée.
:::

::: quiz Quiz 2.1 — Équité
Un modèle a le même rappel (85 %) pour les deux groupes, mais le groupe B reçoit deux fois moins de décisions positives que le groupe A. Quel critère est respecté, lequel ne l'est pas ?
- [ ] La parité démographique est respectée, l'égalité des chances ne l'est pas
- [x] L'égalité des chances est respectée, la parité démographique ne l'est pas
- [ ] Les deux sont respectées
> Même rappel = même taux de vrais positifs : égalité des chances. Des taux de sélection différents violent la parité démographique — ce qui peut s'expliquer par des taux de base différents. Lequel compte le plus dépend du contexte et des valeurs défendues.
:::

## 4. Le règlement européen sur l'IA (AI Act)

Le **Règlement (UE) 2024/1689** est entré en vigueur le **1er août 2024**. Il suit une **approche par les risques** : les obligations dépendent de l'**usage** du système, pas de la technique employée.

| Niveau | Exemples | Conséquence |
|---|---|---|
| **Inacceptable** (interdit) | notation sociale, manipulation exploitant des vulnérabilités, reconnaissance des émotions au travail et à l'école, constitution de bases de visages par moissonnage non ciblé, police prédictive fondée uniquement sur le profilage, identification biométrique à distance en temps réel dans l'espace public à des fins répressives (sauf exceptions encadrées) | **interdiction** |
| **Haut risque** | IA dans des produits réglementés (dispositifs médicaux, machines, jouets…) ; usages listés à l'annexe III : biométrie, infrastructures critiques, **éducation** (admission, notation), **emploi** (tri de CV, évaluation), accès aux services essentiels (**scoring de crédit**, assurance santé et vie), répression, migrations, justice | obligations lourdes : gestion des risques, **gouvernance des données**, documentation technique, journalisation, transparence, **contrôle humain**, exactitude et robustesse, évaluation de conformité, enregistrement |
| **Transparence** | chatbots, contenus générés (texte, image, son, vidéo), hypertrucages (*deepfakes*) | informer qu'on interagit avec une IA ; **marquer** les contenus générés |
| **Minimal** | filtres anti-spam, IA dans les jeux vidéo, recommandation de playlists | pas d'obligation spécifique (codes de conduite volontaires) |

Les **modèles d'IA à usage général** (grands modèles de langage, etc.) ont leurs propres obligations : documentation technique, politique de respect du droit d'auteur, résumé des données d'entraînement ; obligations renforcées pour ceux présentant un **risque systémique** (par défaut, entraînés avec plus de \(10^{25}\) opérations en virgule flottante).

### Calendrier (après l'omnibus de 2026)

| Date | Ce qui s'applique |
|---|---|
| 2 février 2025 | pratiques **interdites** ; obligation de **maîtrise de l'IA** (*AI literacy*) du personnel |
| 2 août 2025 | obligations des **modèles à usage général** ; gouvernance et sanctions |
| 2 août 2026 | obligations de **transparence** (marquage des contenus générés : délai jusqu'au 2 décembre 2026 pour les systèmes déjà sur le marché) |
| **2 décembre 2027** | règles **haut risque** pour les systèmes autonomes (annexe III), initialement prévues en août 2026 |
| **2 août 2028** | règles **haut risque** pour les systèmes intégrés à des produits réglementés |

Sanctions maximales : jusqu'à **35 M€ ou 7 %** du chiffre d'affaires mondial pour les pratiques interdites ; 15 M€ ou 3 % pour la plupart des autres manquements.

::: info AI Act et RGPD se cumulent
Un système de tri de CV est à **haut risque** au sens de l'AI Act **et** traite des données personnelles soumises au RGPD (base légale, information, AIPD, droit de ne pas faire l'objet d'une décision uniquement automatisée). Les deux conformités se préparent ensemble.
:::

::: quiz Quiz 2.2 — Classification AI Act
Dans quelle catégorie se situe un système qui classe automatiquement les candidatures à un emploi pour présélectionner les candidats ?
- [ ] Risque minimal
- [ ] Pratique interdite
- [x] Haut risque (annexe III, emploi)
> Le recrutement et la sélection de candidats figurent explicitement parmi les usages à haut risque : gestion des risques, qualité et gouvernance des données (biais), documentation, contrôle humain et transparence envers les candidats s'imposent. Ce n'est pas interdit en soi, contrairement par exemple à la reconnaissance des émotions des candidats sur le lieu de travail.
:::

::: exo Exercice 1 — Calculer des métriques d'équité
Pour un modèle d'octroi de crédit : groupe A — 1 000 demandes, 600 bons payeurs ; le modèle accepte 540 bons payeurs et 80 mauvais. Groupe B — 1 000 demandes, 400 bons payeurs ; le modèle accepte 300 bons payeurs et 60 mauvais.
1. Calcule pour chaque groupe le taux d'acceptation, le TPR et le FPR.
2. Le ratio des quatre cinquièmes est-il respecté ? L'égalité des chances ?
?? Voir la solution
1. **A** : acceptation \((540 + 80) / 1000 = 62\,\%\) ; TPR \(= 540/600 = 90\,\%\) ; FPR \(= 80/400 = 20\,\%\). **B** : acceptation \((300 + 60)/1000 = 36\,\%\) ; TPR \(= 300/400 = 75\,\%\) ; FPR \(= 60/600 = 10\,\%\).
2. Ratio d'acceptation \(36/62 \approx 0{,}58 < 0{,}8\) : la règle des quatre cinquièmes signale un impact défavorable. L'égalité des chances n'est pas non plus respectée : les bons payeurs de B sont acceptés à 75 % contre 90 % pour A — à solvabilité égale, B est désavantagé. Une partie de l'écart d'acceptation vient des taux de base différents (60 % contre 40 % de bons payeurs), mais l'écart de TPR, lui, ne s'explique pas par les taux de base : il faut investiguer (données, variables proxies, seuil).
:::

::: exo Exercice 2 — Classer des projets
Classe selon l'AI Act : (a) un assistant conversationnel de service client ; (b) un modèle qui estime la solvabilité de particuliers pour un prêt ; (c) un détecteur de spam ; (d) un système qui déduit l'orientation politique de personnes à partir de leurs photos ; (e) un générateur d'images publicitaires.
?? Voir la solution
(a) **Transparence** : informer l'utilisateur qu'il échange avec une IA. (b) **Haut risque** (accès à des services financiers essentiels), sauf détection de fraude. (c) **Risque minimal**. (d) **Interdit** : catégorisation biométrique visant à déduire des opinions politiques. (e) **Transparence** : contenu généré à marquer comme tel (et attention au droit d'auteur et aux personnes représentées) ; le modèle sous-jacent, s'il est à usage général, a ses propres obligations côté fournisseur.
:::

::: culture Culture & histoire
- **2016** — ProPublica publie *Machine Bias* sur l'outil COMPAS d'évaluation du risque de récidive aux États-Unis : des taux de faux positifs plus élevés pour les prévenus noirs ; le débat qui suit aboutit aux théorèmes d'impossibilité de Kleinberg et al. et de Chouldechova.
- **2018** — Joy Buolamwini et Timnit Gebru publient *Gender Shades* : les systèmes commerciaux d'analyse faciale se trompent jusqu'à environ 35 % sur les femmes à la peau foncée, contre moins de 1 % sur les hommes à la peau claire. La même année, Reuters révèle qu'Amazon a abandonné un outil de tri de CV qui pénalisait les candidatures féminines.
- **2016–2017** — LIME (Ribeiro et al.) puis **SHAP** (Lundberg et Lee) rendent l'explication locale accessible ; Lloyd Shapley avait reçu le prix Nobel d'économie 2012 pour ses travaux sur les jeux coopératifs.
- **2024** — adoption de l'**AI Act**, premier cadre juridique général sur l'IA au monde ; **2026** — l'**omnibus numérique sur l'IA** (publié au Journal officiel de l'UE le 24 juillet 2026) reporte les règles haut risque à 2027–2028.
- [Texte de l'AI Act (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- [Fairlearn (outils d'équité)](https://fairlearn.org/)
- [SHAP (documentation)](https://shap.readthedocs.io/)
- [Interpretable Machine Learning (C. Molnar, livre en ligne)](https://christophm.github.io/interpretable-ml-book/)
:::

## Synthèse

::: note À retenir
- Biais historiques, de représentation, de mesure, **proxies**, boucles de rétroaction ; supprimer la variable sensible ne suffit pas.
- Métriques : parité démographique, égalité des chances (TPR), égalité des cotes (TPR et FPR), calibration ; incompatibles quand les taux de base diffèrent → **choix de valeurs**.
- Évaluer **par groupe** ; corriger avant, pendant ou après l'entraînement ; documenter.
- Explicabilité globale (permutation, PDP) et locale (SHAP, contrefactuels) ; importance ≠ causalité.
- AI Act : interdit / **haut risque** (emploi, éducation, crédit…) / transparence / minimal ; haut risque autonome au **2 décembre 2027**, intégré au **2 août 2028**.
- AI Act et RGPD se cumulent.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rgpd/Index RGPD|Index RGPD]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rgpd/md/0-rgpd-donnees-personnelles|RGPD — données personnelles, bases légales, droits et anonymisation]]
- **Évaluer les modèles** : [[Cours/machine-learning/md/4-evaluation|Évaluer et choisir un modèle]]
