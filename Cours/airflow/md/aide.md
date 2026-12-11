---
title: Antisèche Airflow
subtitle: ETL/ELT, DAG, architecture d'Airflow 3, TaskFlow, XCom, planification, date logique, idempotence, robustesse, capteurs, assets, secrets, tests et qualité — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: Airflow, orchestration, ETL, ELT, DAG, TaskFlow, airflow.sdk, opérateur, provider, XCom, scheduler, executor, triggerer, cron, date logique, catchup, backfill, idempotence, retries, capteur, deferrable, asset, connexion, secrets backend, dag.test, qualité des données
niveau: Révision express
---

Fiche de révision des deux modules : écrire des DAGs, puis les planifier et les fiabiliser.

## Pourquoi un orchestrateur ?

cron lance des commandes ; un orchestrateur gère **dépendances**, **nouvelles tentatives**, **rejeu** d'une période, **historique**, alertes et passage à l'échelle. **ETL** transforme avant le chargement, **ELT** après (dominant avec les entrepôts cloud).

## Architecture d'Airflow 3

DAG processor (lit les fichiers de DAG) · **scheduler** (décide quoi lancer) · executor et **workers** (exécutent) · **triggerer** (attentes asynchrones) · API server (interface web et API) · base de **métadonnées**.

## Un DAG avec TaskFlow

```python
import pendulum
from airflow.sdk import dag, task

@dag(schedule="@daily", start_date=pendulum.datetime(2026, 1, 1, tz="Europe/Paris"), catchup=False, tags=["ventes"])
def ventes_quotidiennes():
    @task
    def extraire(logical_date=None):       # Airflow injecte le contexte demandé par nom
        jour = logical_date.to_date_string()   # « AAAA-MM-JJ » : la période du run, pas « maintenant »
        return f"s3://brut/ventes/{jour}.parquet"

    @task
    def transformer(chemin: str):
        return chemin.replace("brut", "propre")

    @task
    def charger(chemin: str):
        print("chargement de", chemin)

    charger(transformer(extraire()))       # appels = dépendances + XCom

ventes_quotidiennes()
```

Opérateurs classiques : `from airflow.providers.standard.operators.bash import BashOperator` ; ordre explicite avec `t1 >> t2 >> [t3, t4]`.

## XCom

Pour de **petites** valeurs (chemin, compteur, identifiant). Les données restent dans le stockage (S3, entrepôt) : on passe **la référence**, pas le DataFrame.

## Planifier

- `schedule` : cron (`"0 6 * * 1-5"`), raccourcis (`@daily`, `@hourly`), `None` (manuel), ou **assets**.
- Utiliser la **date logique** (`logical_date`, ou `{{ ds }}` dans les gabarits), **jamais `now()`** : un rejeu doit retraiter la bonne période.
- Airflow 3 : `catchup=False` par défaut ; les **backfills** sont gérés par le scheduler.

## Idempotence

Relancer une tâche pour la même date doit donner **le même résultat** : remplacer la partition du jour dans une transaction, *upsert*, chemins de sortie déterministes (`.../ds=2026-03-01/`), jamais d'`INSERT` aveugle.

## Robustesse

| Problème | Paramètre |
| --- | --- |
| panne transitoire | `retries`, `retry_delay`, `retry_exponential_backoff` |
| tâche bloquée | `execution_timeout` |
| être prévenu | `on_failure_callback` |
| logique de jointure | `trigger_rule` (`all_success`, `one_failed`, `all_done`…) |
| ressource partagée | **pools** |
| runs simultanés | `max_active_runs` |

Attendre une condition externe : capteur en mode `reschedule` ou opérateur **différable** (libère le worker, le triggerer attend). Déclencher **par les données** : un DAG producteur met à jour un **asset**, le consommateur a `schedule=[asset]`.

## Secrets, tests, qualité

- **Connexions** + secrets backend (Vault, gestionnaire du cloud) ; rien en dur, aucun appel coûteux au niveau du module (le fichier est relu en permanence).
- Tests : logique métier en fonctions pures testées avec pytest, **intégrité des DAGs** en CI (import sans erreur, pas de cycle), `dag.test()` en local.
- **Contrôles de qualité** qui font échouer le run : volume attendu, unicité des clés, nulls, fraîcheur.

::: quiz Auto-test — date logique
Une tâche écrit `datetime.now().date()` dans le nom du fichier. Que se passe-t-il lors d'un rejeu du 1er mars, lancé le 10 mars ?
- [ ] Le fichier du 1er mars est correctement régénéré
- [x] Le fichier porte la date du 10 mars : le rejeu écrase ou duplique les mauvaises données
- [ ] Airflow corrige automatiquement la date
> Il faut utiliser la date logique du run (`logical_date`), qui vaut le 1er mars quel que soit le moment de l'exécution.
:::

::: culture Ressources
- [Documentation Apache Airflow](https://airflow.apache.org/docs/) · [TaskFlow](https://airflow.apache.org/docs/apache-airflow/stable/tutorial/taskflow.html) · [Bonnes pratiques](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html) · [Assets](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/asset-scheduling.html)
:::
