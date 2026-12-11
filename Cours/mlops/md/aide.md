---
title: Antisèche MLOps
subtitle: Cycle de vie, MLflow, registre, DVC, modes de service, déploiement progressif, dérives et PSI, monitoring et réentraînement — l'essentiel sur une page.
domains: DATA, IA
tags: MLOps, cycle de vie, maturité, MLflow, run, registre de modèles, alias, DVC, reproductibilité, batch, API, streaming, shadow, canary, blue-green, A/B, dérive, PSI, monitoring, réentraînement
niveau: Révision express
---

Fiche de révision des deux modules : suivre et versionner, puis déployer et surveiller.

## MLOps = DevOps + données + modèles

Code, **données** et **modèles** sont versionnés, testés, déployés et surveillés.

| Maturité (d'après Google Cloud) | Description |
| --- | --- |
| 0 | tout est manuel (notebooks, déploiement à la main) |
| 1 | **pipeline d'entraînement automatisé**, entraînement continu |
| 2 | **CI/CD du pipeline** lui-même |

Reproductibilité = **code + données + environnement + graines**.

## MLflow

```python
import mlflow
with mlflow.start_run(run_name="gbm-v3"):
    mlflow.log_params({"max_depth": 6, "learning_rate": 0.05})
    mlflow.log_metric("mae_validation", 0.41)
    mlflow.sklearn.log_model(modele, "modele")         # artefact versionné
```

- **Run** : paramètres, métriques, artefacts, version du code.
- **Registre** : versions numérotées d'un modèle nommé, **alias** (`champion`, `challenger`) pour savoir lequel servir.

## DVC

- Git stocke de petites **empreintes** (`.dvc`), les données vont dans un stockage distant (S3, disque…).
- `dvc add data/brut.csv` · `dvc push` / `dvc pull` · pipeline `dvc.yaml` + `dvc repro` (ne relance que les étapes dont les entrées ont changé).

## Servir des prédictions

| Mode | Latence | Exemple |
| --- | --- | --- |
| **batch** | heures | scores de churn chaque nuit (le plus simple) |
| API temps réel | ms à s | prix affiché à la demande |
| streaming | secondes | détection de fraude sur flux |
| embarqué | local | modèle sur téléphone |

## Déployer progressivement

- **Shadow** : le nouveau modèle reçoit le trafic mais ses réponses ne sont pas utilisées.
- **Canary** : petite part du trafic, puis généralisation si tout va bien.
- **Blue-green** : deux environnements, bascule et **retour arrière** instantanés.
- **A/B** : décider sur une **métrique métier** avec un test statistique.

## Dérives

| Dérive | Ce qui change | Détectable sans étiquettes ? |
| --- | --- | --- |
| des données (*covariate*) | \(P(X)\) | oui |
| **conceptuelle** | \(P(y \mid X)\) | **non** |
| des prédictions | \(P(\hat y)\) | oui |
| de qualité | valeurs manquantes, schéma | oui |

## PSI

\[ \text{PSI} = \sum_i (a_i - r_i)\,\ln\frac{a_i}{r_i} \]

\(r_i\), \(a_i\) : proportions par intervalle dans la référence et l'actuel.

```python
import numpy as np
def psi(reference, actuel, bins=10):
    bornes = np.quantile(reference, np.linspace(0, 1, bins + 1))
    bornes[0], bornes[-1] = -np.inf, np.inf
    r = np.histogram(reference, bornes)[0] / len(reference)
    a = np.histogram(actuel, bornes)[0] / len(actuel)
    r, a = np.clip(r, 1e-6, None), np.clip(a, 1e-6, None)
    return float(np.sum((a - r) * np.log(a / r)))
rng = np.random.default_rng(0)
ref = rng.normal(0, 1, 10_000)
print(round(psi(ref, rng.normal(0, 1, 10_000)), 3), round(psi(ref, rng.normal(0.5, 1, 10_000)), 3))
```

< 0,1 stable · 0,1 à 0,25 à surveiller · > 0,25 dérive importante.

## Surveiller et réentraîner

- Service (latence, erreurs), entrées, sorties, performance (quand les étiquettes arrivent), **métier**, équité.
- Journaliser la **version du modèle** avec chaque prédiction.
- Réentraîner périodiquement ou sur alerte, toujours avec validation et déploiement progressif.

::: warn
**Boucle de rétroaction** : un modèle qui influence les données futures (recommandation, crédit) biaise son propre réentraînement.
:::

::: quiz Auto-test — dérive
Les fraudeurs changent de technique, mais la distribution des montants reste identique. Quelle dérive ?
- [ ] Dérive des données
- [x] Dérive conceptuelle
- [ ] Dérive de qualité
> La relation entre \(X\) et \(y\) change alors que \(P(X)\) est stable : seule la performance mesurée avec les étiquettes le révèle.
:::

::: culture Ressources
- [MLflow](https://mlflow.org/docs/latest/) · [DVC](https://dvc.org/doc) · [Google Cloud : MLOps, niveaux de maturité](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning) · [Hidden Technical Debt in ML Systems (2015)](https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems)
:::
