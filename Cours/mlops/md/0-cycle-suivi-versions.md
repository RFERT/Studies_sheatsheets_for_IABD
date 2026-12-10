---
title: Cycle de vie, suivi d'expériences et versionnement
subtitle: Rendre un projet de ML reproductible — savoir quel code, quelles données et quels hyperparamètres ont produit quel modèle.
domains: IA, DATA
tags: MLOps, cycle de vie, dette technique, reproductibilité, MLflow, tracking, registre de modèles, DVC, versionnement des données, pipeline
niveau: Intermédiaire
duree: 60 min
objectifs: Décrire le cycle de vie d'un modèle et les niveaux de maturité MLOps ; tracer des expériences avec MLflow ; gérer des versions de modèles dans un registre ; versionner données et pipelines avec DVC.
---

::: goal Ce que tu sauras faire à la fin
- Répondre à « quel modèle tourne en production, entraîné sur quelles données, avec quel code ? ».
- Comparer 30 essais d'hyperparamètres sans tableur ni noms de fichiers `modele_final_v3_vraiment.pkl`.
- Reproduire exactement un entraînement d'il y a six mois.
:::

## 1. Pourquoi le MLOps ?

Un notebook qui atteint 0,92 d'AUC n'est pas un produit. En production, un modèle doit être **réentraîné**, **déployé**, **surveillé**, **audité** et **remplacé** — souvent par d'autres personnes que celles qui l'ont créé. L'article *Hidden Technical Debt in Machine Learning Systems* (Google, 2015) montrait que le code du modèle n'est qu'une **petite case** au milieu d'une infrastructure bien plus vaste : collecte, validation des données, features, serveurs, supervision.

**MLOps** = appliquer au ML les pratiques DevOps (versionnement, automatisation, tests, CI/CD, supervision), en ajoutant ce qui est propre au ML : les **données** et les **modèles** changent aussi.

| | Logiciel classique | Système de ML |
|---|---|---|
| Ce qui est versionné | le code | le code **+ les données + le modèle + les hyperparamètres** |
| Ce qui peut se dégrader sans changement de code | rarement | **souvent** (le monde change : dérive des données) |
| Tests | unitaires, intégration | + validation des données, évaluation du modèle, équité |

## 2. Le cycle de vie d'un modèle

```text
 Problème métier → Données → Préparation & features → Entraînement & évaluation
        ↑                                                        │
        │                                                        ▼
  Réentraînement ← Surveillance ← Déploiement ← Validation & enregistrement
```

### Niveaux de maturité (d'après Google Cloud)

| Niveau | Description |
|---|---|
| **0 — manuel** | notebooks, entraînement et déploiement à la main, rares mises à jour |
| **1 — pipeline automatisé** | l'entraînement est un pipeline rejouable, déclenché automatiquement (nouvelles données, dérive) |
| **2 — CI/CD du pipeline** | le pipeline lui-même est testé et déployé automatiquement à chaque modification du code |

## 3. Suivre ses expériences avec MLflow

Sans outil, on perd la trace : quels hyperparamètres ont donné le meilleur score ? Sur quelle version des données ? **MLflow Tracking** enregistre chaque **run** : paramètres, métriques, artefacts (graphiques, modèle), version du code.

```python
import mlflow, mlflow.sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score

mlflow.set_experiment("churn")

for n_estimators in [100, 300]:
    for max_depth in [5, 10, None]:
        with mlflow.start_run():
            params = {"n_estimators": n_estimators, "max_depth": max_depth}
            mlflow.log_params(params)
            mlflow.set_tag("donnees", "churn_2025-05.parquet")   # quelle version des données
            model = RandomForestClassifier(**params, random_state=0).fit(X_train, y_train)
            auc = roc_auc_score(y_val, model.predict_proba(X_val)[:, 1])
            mlflow.log_metric("auc_val", auc)
            mlflow.sklearn.log_model(model, "model")              # le modèle devient un artefact du run
```

```bash
mlflow ui          # interface web : comparer les runs, trier par auc_val, tracer les courbes
```

::: tip Autolog
`mlflow.sklearn.autolog()` (ou `mlflow.pytorch.autolog()`…) enregistre automatiquement paramètres, métriques et modèle à chaque `fit` : un bon point de départ.
:::

## 4. Le registre de modèles

Le **registre** donne aux modèles une identité stable : un **nom** (`churn`), des **versions** (1, 2, 3…) et des **alias** (`champion`, `challenger`) qui désignent la version à utiliser.

```python
from mlflow import MlflowClient

version = mlflow.register_model(f"runs:/{run_id}/model", "churn")    # crée la version N
client = MlflowClient()
client.set_registered_model_alias("churn", "champion", version.version)

# Côté service de prédiction : toujours charger « le champion », sans connaître son numéro
model = mlflow.pyfunc.load_model("models:/churn@champion")
```

Promouvoir un nouveau modèle = **déplacer l'alias** après validation ; revenir en arrière = le remettre sur la version précédente. Le registre garde la traçabilité : run d'origine, paramètres, métriques, auteur, date.

::: quiz Quiz 1.1 — Registre
Pourquoi le service de prédiction charge-t-il `models:/churn@champion` plutôt que `models:/churn/7` ?
- [ ] Parce que les numéros de version changent à chaque redémarrage
- [x] Pour pouvoir promouvoir ou annuler un modèle en déplaçant l'alias, sans modifier ni redéployer le code du service
- [ ] Parce que les alias chargent le modèle plus vite
> Le numéro de version est stable, mais l'écrire dans le code obligerait à modifier et redéployer le service à chaque nouveau modèle. L'alias découple la décision « quel modèle utiliser » du code qui l'utilise.
:::

## 5. Versionner les données avec DVC

Git n'est pas fait pour des fichiers de plusieurs Go. **DVC** (*Data Version Control*) stocke les données dans un **stockage distant** (S3, GCS, Azure, disque partagé, SSH) et ne met dans Git qu'un petit fichier `.dvc` contenant leur **empreinte** (hash).

```bash
dvc init                                   # dans un dépôt Git
dvc add data/clients.parquet               # crée data/clients.parquet.dvc (+ l'ajoute au .gitignore)
git add data/clients.parquet.dvc data/.gitignore
git commit -m "data: clients mai 2025"
dvc remote add -d stockage s3://mon-bucket/dvc
dvc push                                   # envoie les données vers le stockage

# Sur une autre machine, ou six mois plus tard :
git checkout v1.3                          # le code ET les empreintes de données de l'époque
dvc pull                                   # récupère exactement les données correspondantes
```

### Pipelines reproductibles

```yaml
# dvc.yaml
stages:
  preparer:
    cmd: python src/preparer.py data/clients.parquet data/features.parquet
    deps: [src/preparer.py, data/clients.parquet]
    outs: [data/features.parquet]
  entrainer:
    cmd: python src/entrainer.py data/features.parquet models/model.joblib
    deps: [src/entrainer.py, data/features.parquet]
    params: [entrainement.n_estimators, entrainement.max_depth]   # lus dans params.yaml
    outs: [models/model.joblib]
    metrics: [metrics.json]
```

`dvc repro` ne réexécute que les étapes dont une **dépendance a changé** (code, données ou paramètres) — comme `make`. `dvc metrics diff` compare les métriques entre deux commits.

::: warn La reproductibilité a quatre ingrédients
1. Le **code** (commit Git) ; 2. les **données** (empreinte DVC ou chemin daté et immuable) ; 3. l'**environnement** (versions des bibliothèques épinglées, image Docker) ; 4. l'**aléa** (graines fixées). Il suffit d'en oublier un pour ne plus pouvoir reproduire un résultat.
:::

::: quiz Quiz 1.2 — DVC
Que contient le dépôt Git après `dvc add data/clients.parquet` et le commit ?
- [ ] Le fichier Parquet compressé
- [x] Un petit fichier `clients.parquet.dvc` contenant l'empreinte des données ; le fichier lui-même est ignoré par Git et envoyé au stockage distant avec `dvc push`
- [ ] Rien, DVC n'utilise pas Git
> DVC sépare les métadonnées (versionnées dans Git, légères) du contenu (stockage objet). C'est l'empreinte versionnée qui permet de retrouver, pour chaque commit, les données exactes avec dvc pull.
:::

## 6. Une organisation de projet type

```text
projet-churn/
├── data/                  # ignoré par Git, suivi par DVC
├── notebooks/             # exploration seulement (sorties nettoyées)
├── src/
│   ├── preparer.py        # code réutilisable, testé
│   ├── entrainer.py
│   └── servir.py          # API (cours FastAPI)
├── tests/                 # tests unitaires + tests de données
├── params.yaml            # hyperparamètres
├── dvc.yaml               # pipeline
├── pyproject.toml         # dépendances épinglées
├── Dockerfile
└── .github/workflows/     # CI : tests, dvc repro sur échantillon, build de l'image
```

::: exo Exercice 1 — Diagnostiquer l'irreproductibilité
Une collègue relance ton notebook d'entraînement et obtient une AUC de 0,86 au lieu de 0,91. Liste cinq causes possibles et la mesure qui évite chacune.
?? Voir la solution
1. **Données différentes** (fichier écrasé, requête SQL sur des données qui ont évolué) → versionner avec DVC ou figer un extrait daté.
2. **Aléa non fixé** (split, initialisation, forêt) → `random_state`, graines NumPy/PyTorch.
3. **Versions de bibliothèques** différentes → dépendances épinglées, image Docker.
4. **Cellules exécutées dans un autre ordre** ou état caché du notebook → transformer en scripts `src/` exécutés par un pipeline (`dvc repro`).
5. **Hyperparamètres** non notés → MLflow (paramètres et métriques de chaque run) et `params.yaml`.
:::

::: exo Exercice 2 — Concevoir le suivi
Tu compares trois familles de modèles (régression logistique, forêt, gradient boosting) avec une recherche d'hyperparamètres pour chacune. Comment organiser MLflow (expériences, runs, tags) pour retrouver en une minute le meilleur modèle de chaque famille et l'enregistrer ?
?? Voir la solution
Une **expérience** `churn` ; un **run** par combinaison d'hyperparamètres, avec un tag `famille` (logreg, rf, gbm) et un tag de version des données ; la même métrique de validation (`auc_val`) pour tous. Dans l'interface : filtrer `tags.famille = 'rf'`, trier par `auc_val`. Ou en code : `mlflow.search_runs(filter_string="tags.famille = 'rf'", order_by=["metrics.auc_val DESC"])`. On enregistre le meilleur run dans le registre (`register_model`), on lui donne l'alias `challenger`, puis `champion` après validation sur le jeu de test et revue.
:::

::: culture Culture & histoire
- **2015** — D. Sculley et al. (Google) publient *Hidden Technical Debt in Machine Learning Systems* (NeurIPS), texte fondateur des préoccupations MLOps.
- **2017** — Dmitry Petrov crée **DVC** ; **2018** — Databricks publie **MLflow** en open source.
- **2019–2020** — le terme **MLOps** se répand ; Google publie ses niveaux de maturité (0, 1, 2) ; les plateformes managées se multiplient (SageMaker, Vertex AI, Azure ML).
- Depuis l'arrivée des LLM, on parle aussi de **LLMOps** : suivi des prompts, évaluation des réponses, coûts d'inférence.
- [Documentation MLflow](https://mlflow.org/docs/latest/)
- [Documentation DVC](https://dvc.org/doc)
- [MLOps : niveaux de maturité (Google Cloud)](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning)
- [Made With ML (cours MLOps gratuit)](https://madewithml.com/)
:::

## Synthèse

::: note À retenir
- MLOps = DevOps + **données et modèles** versionnés, testés, surveillés.
- Maturité 0 (manuel) → 1 (pipeline automatisé) → 2 (CI/CD du pipeline).
- **MLflow** : runs (paramètres, métriques, artefacts), **registre** (versions, alias `champion`).
- **DVC** : empreintes dans Git, données dans un stockage distant ; `dvc.yaml` + `dvc repro`.
- Reproductibilité = code + données + environnement + graines.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/mlops/Index MLOps|Index MLOps]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/mlops/md/1-deploiement-monitoring|Déployer et surveiller un modèle]]
