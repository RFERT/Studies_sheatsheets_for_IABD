---
title: Orchestration — planification, idempotence, dépendances, tests et supervision
subtitle: Ce qui distingue un pipeline qui tourne d'un pipeline sur lequel on peut compter.
domains: DATA, BIG DATA, IA
tags: Airflow, planification, cron, date logique, intervalle de données, catchup, backfill, idempotence, rejouabilité, retries, capteur, deferrable, asset, trigger rule, pool, connexion, tests, qualité des données, supervision
niveau: Intermédiaire à avancé
duree: 80 min
objectifs: Maîtriser la planification et la date logique d'une exécution (et le changement de comportement d'Airflow 3) ; rendre une tâche idempotente et rejouable ; configurer nouvelles tentatives et délais ; attendre une condition externe sans bloquer de worker ; déclencher un DAG par la mise à jour d'un asset ; gérer connexions et secrets ; tester un DAG et sa logique ; superviser et contrôler la qualité des données.
---

::: goal Prérequis
- **Module précédent** : DAG, tâches TaskFlow, opérateurs, XCom.
- **SQL** : `INSERT`, `DELETE`, `MERGE`/upsert (cours SQL). **Tests** : pytest (cours Tests logiciels).
:::

## 1. Planifier : expressions et date logique

Le paramètre `schedule` d'un DAG accepte une expression **cron** (`"0 6 * * *"`), un raccourci (`"@daily"`, `"@hourly"`), une durée (`timedelta(hours=4)`), `None` (déclenchement manuel ou externe seulement) ou une liste d'**assets** (section 5).

Chaque exécution (*DAG run*) porte une **date logique** (`logical_date`) disponible dans les tâches et les gabarits (`{{ ds }}` = `AAAA-MM-JJ`, `{{ ds_nodash }}`). C'est **elle**, et non l'heure réelle, qu'il faut utiliser pour savoir quelles données traiter : une exécution relancée trois semaines plus tard doit traiter **les mêmes** données.

::: warn Airflow 2 vs Airflow 3 : la sémantique d'un cron a changé
- **Airflow 2** : un `schedule="@daily"` raisonnait en **intervalles de données** : l'exécution datée du 14 janvier couvrait l'intervalle [14 janv., 15 janv.) et **démarrait** le 15 à minuit, une fois l'intervalle terminé. Source de confusion légendaire (« pourquoi mon run du 14 tourne le 15 ? »).
- **Airflow 3** : par défaut, un cron crée des exécutions **déclenchées à l'heure dite**, sans intervalle de données (la date logique est l'instant de déclenchement ; `data_interval_start` et `data_interval_end` y sont égaux). Pour traiter « les données d'hier », on le calcule explicitement à partir de la date logique, ou l'on choisit un *timetable* à intervalles (`CronDataIntervalTimetable`).

Lis toujours la version d'Airflow d'un tutoriel avant d'en copier la logique de dates.
:::

```python
import pendulum
from airflow.sdk import dag, task


@dag(schedule="0 6 * * *", start_date=pendulum.datetime(2026, 1, 1, tz="Europe/Paris"), catchup=False)
def agregats_journaliers():

    @task
    def agreger(logical_date=None):                       # Airflow injecte le contexte demandé par nom
        jour_a_traiter = logical_date.subtract(days=1).to_date_string()   # « hier » par rapport au run, pas à maintenant
        print(f"agrégation des ventes du {jour_a_traiter}")
        return jour_a_traiter

    agreger()


agregats_journaliers()
```

### Catchup et backfill

- `catchup=True` : à l'activation, Airflow crée une exécution pour **chaque** échéance passée depuis `start_date`. Utile pour remplir un historique, dangereux par surprise (365 exécutions qui démarrent d'un coup). Le défaut est `False` en Airflow 3.
- **Backfill** : rejouer volontairement une plage de dates, par exemple après la correction d'un bug : `airflow backfill create --dag-id agregats_journaliers --from-date 2026-03-01 --to-date 2026-03-31`. En Airflow 3, les backfills sont exécutés par le scheduler et visibles dans l'interface.
- `max_active_runs` limite le nombre d'exécutions simultanées d'un DAG (pour ne pas écraser une base source avec 30 extractions parallèles).

## 2. Idempotence : la propriété la plus importante

::: def Tâche idempotente
Une tâche est **idempotente** si l'exécuter **une ou plusieurs fois** avec les mêmes paramètres produit **le même état final**. C'est ce qui rend sûres les nouvelles tentatives automatiques et les backfills : en orchestration, une tâche **sera** relancée un jour (panne de worker, timeout, correction de bug).
:::

```python
import sqlite3

def nouvelle_base():
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE ventes_jour (jour TEXT, magasin TEXT, total REAL)")
    return db

LIGNES = [("2026-03-14", "Paris", 1200.0), ("2026-03-14", "Lyon", 800.0)]

def charger_naif(db, jour):
    db.executemany("INSERT INTO ventes_jour VALUES (?, ?, ?)", LIGNES)             # ❌ ajoute à chaque exécution

def charger_idempotent(db, jour):
    with db:                                                                        # une transaction : tout ou rien
        db.execute("DELETE FROM ventes_jour WHERE jour = ?", (jour,))               # on remplace la partition du jour…
        db.executemany("INSERT INTO ventes_jour VALUES (?, ?, ?)", LIGNES)          # … par son contenu recalculé

for charger in (charger_naif, charger_idempotent):
    db = nouvelle_base()
    for _ in range(3):                                                              # trois exécutions (tentatives, backfill…)
        charger(db, "2026-03-14")
    total = db.execute("SELECT SUM(total) FROM ventes_jour").fetchone()[0]
    print(charger.__name__, total)
# charger_naif 6000.0          ← chiffre d'affaires triplé
# charger_idempotent 2000.0    ← correct quel que soit le nombre d'exécutions
```

**Recettes d'idempotence**

| Situation | Technique |
| --- | --- |
| Chargement par période | **remplacer la partition** (`DELETE … WHERE jour = :jour` + `INSERT` dans une transaction, ou `INSERT OVERWRITE PARTITION`) |
| Lignes identifiées par une clé | **upsert** : `MERGE` / `INSERT … ON CONFLICT (cle) DO UPDATE` |
| Fichiers dans le data lake | chemin **déterministe** dérivé de la date logique (`ventes/jour=2026-03-14/part.parquet`), écrasé à chaque exécution |
| Appel externe à effet de bord (e-mail, paiement) | clé d'idempotence côté API, ou tâche séparée non relancée automatiquement |

À proscrire : `datetime.now()` pour choisir les données (le résultat dépend du moment d'exécution), les `INSERT` sans déduplication, les noms de fichiers aléatoires.

## 3. Échecs, nouvelles tentatives et délais

```python
import pendulum
from airflow.sdk import dag, task


def alerter(context):                                       # callback appelé en cas d'échec définitif
    ti = context["ti"]
    print(f"ÉCHEC {ti.dag_id}.{ti.task_id} — envoyer un message à l'équipe d'astreinte")


@dag(
    schedule="@daily",
    start_date=pendulum.datetime(2026, 1, 1, tz="UTC"),
    catchup=False,
    default_args={
        "retries": 3,
        "retry_delay": pendulum.duration(minutes=2),
        "retry_exponential_backoff": True,                  # 2, 4, 8 minutes : laisse le temps à une API de revenir
        "execution_timeout": pendulum.duration(hours=1),    # tuer une tâche bloquée
        "on_failure_callback": alerter,
    },
    max_active_runs=1,
)
def pipeline_robuste():
    @task
    def appeler_api():
        ...

    appeler_api()


pipeline_robuste()
```

Les **trigger rules** décident quand une tâche démarre selon l'état de ses amont : `all_success` (défaut), `all_done` (toujours, par exemple pour nettoyer des fichiers temporaires), `one_failed` (tâche d'alerte), `none_failed` (ignorer les tâches sautées). Les **pools** limitent le nombre de tâches simultanées qui accèdent à une ressource partagée (« au plus 4 requêtes en parallèle vers l'API du partenaire »).

## 4. Attendre une condition externe : capteurs et tâches différées

Un **capteur** (*sensor*) attend qu'une condition soit vraie : un fichier déposé, une partition disponible, un autre DAG terminé.

- En mode `poke`, il **occupe un worker** pendant toute l'attente : 50 capteurs qui attendent 6 heures bloquent 50 emplacements.
- En mode `reschedule`, il libère le worker entre deux vérifications.
- Les opérateurs **différables** (*deferrable*) vont plus loin : ils confient l'attente au **triggerer**, qui gère des milliers d'attentes asynchrones avec très peu de ressources.

```python
import pendulum
from airflow.sdk import PokeReturnValue, dag, task


@dag(schedule="@daily", start_date=pendulum.datetime(2026, 1, 1, tz="UTC"), catchup=False)
def attendre_export():

    @task.sensor(poke_interval=300, timeout=6 * 3600, mode="reschedule")
    def export_disponible() -> PokeReturnValue:
        present = False                                     # ex. : tester l'existence de l'objet du jour dans le bucket
        return PokeReturnValue(is_done=present)

    @task
    def traiter():
        ...

    export_disponible() >> traiter()


attendre_export()
```

## 5. Planifier par les données : les assets

Plutôt que « le DAG B tourne à 7 h en espérant que A ait fini à 6 h 30 », on déclare que A **produit** un asset et que B **se déclenche** quand cet asset est mis à jour.

```python
import pendulum
from airflow.sdk import Asset, dag, task

ventes_propres = Asset("s3://lac/propre/ventes")


@dag(schedule="0 5 * * *", start_date=pendulum.datetime(2026, 1, 1, tz="UTC"), catchup=False)
def producteur():
    @task(outlets=[ventes_propres])                         # le succès de cette tâche « met à jour » l'asset
    def nettoyer():
        ...

    nettoyer()


@dag(schedule=[ventes_propres], start_date=pendulum.datetime(2026, 1, 1, tz="UTC"), catchup=False)
def consommateur():                                          # se déclenche après chaque mise à jour de l'asset
    @task
    def reentrainer_modele():
        ...

    reentrainer_modele()


producteur()
consommateur()
```

C'est le passage d'une orchestration **par horaires** à une orchestration **par données**, avec un lignage visible dans l'interface. (En Airflow 2, ce mécanisme s'appelait *datasets*.)

## 6. Connexions, variables et secrets

Les identifiants des systèmes externes (bases, API, buckets) sont déclarés comme **connexions** Airflow (`conn_id="entrepot"`), utilisées par les *hooks* et opérateurs des providers ; les paramètres non secrets comme **variables**. Ni l'un ni l'autre ne doit être écrit en dur dans le code. En production, on branche un **secrets backend** (Vault, AWS Secrets Manager, GCP Secret Manager) : Airflow y lit les connexions au moment de l'exécution. Ne pas lire de variable au niveau du module d'un fichier de DAG (même problème que dans le module précédent : relecture toutes les 30 s).

## 7. Tester un pipeline

1. **La logique métier hors d'Airflow** : les fonctions de transformation sont de simples fonctions Python, testées avec pytest sur de petits jeux de données. C'est là que se trouvent 90 % des bugs.
2. **L'intégrité des DAGs** en CI : chaque fichier s'importe sans erreur, sans cycle, avec les tags et propriétaires requis.
3. **Une exécution locale** complète avec `dag.test()` (exécute toutes les tâches dans un seul processus, sans scheduler) ou `airflow dags test <dag_id> 2026-03-14`.

```python
# test_dags.py — test d'intégrité lancé en CI (nécessite Airflow installé)
from airflow.models import DagBag


def test_aucune_erreur_d_import():
    dagbag = DagBag(dag_folder="dags/", include_examples=False)
    assert dagbag.import_errors == {}, dagbag.import_errors


def test_chaque_dag_a_des_tentatives_et_un_tag():
    dagbag = DagBag(dag_folder="dags/", include_examples=False)
    for dag_id, dag in dagbag.dags.items():
        assert dag.tags, f"{dag_id} sans tag"
        assert all(t.retries >= 1 for t in dag.tasks), f"{dag_id} : tâche sans nouvelle tentative"
```

```python
# La logique métier, testable sans Airflow
def nettoyer_montants(lignes):
    """Convertit '12,50' en 12.5, ignore les montants absents ou négatifs."""
    propres = []
    for l in lignes:
        if l.get("montant") in (None, ""):
            continue
        m = float(str(l["montant"]).replace(",", "."))
        if m >= 0:
            propres.append({**l, "montant": m})
    return propres


def test_nettoyer_montants():
    entree = [{"id": 1, "montant": "12,50"}, {"id": 2, "montant": None}, {"id": 3, "montant": "-4"}]
    assert nettoyer_montants(entree) == [{"id": 1, "montant": 12.5}]


test_nettoyer_montants()
print("test OK")
```

## 8. Superviser et contrôler la qualité

- **Interface** : vue grille (exécutions × tâches), graphe, durées (une tâche qui passe de 5 à 50 minutes annonce un problème), logs de chaque tentative.
- **Alertes** : callbacks d'échec vers Slack/Teams/e-mail, et alertes de **dépassement** quand un pipeline n'a pas fini à l'heure attendue (les SLA d'Airflow 2 ont été retirés en Airflow 3.0 ; les *Deadline Alerts*, introduites ensuite, les remplacent et se déclenchent dès l'échéance dépassée, sans attendre la fin du run).
- **Métriques** : Airflow exporte ses métriques (StatsD, OpenTelemetry) vers Prometheus/Grafana.
- **Qualité des données** : un pipeline peut « réussir » en chargeant des données fausses. On ajoute des **contrôles** comme tâches à part entière, qui font **échouer** le run : volume dans une fourchette attendue, unicité des clés, absence de valeurs nulles sur les colonnes obligatoires, fraîcheur, cohérence avec la veille (opérateurs SQL de contrôle, Great Expectations, Soda, tests dbt).

::: quiz Quiz 2.1 — Pourquoi l'idempotence ?
Une tâche de chargement échoue à 95 % puis est relancée automatiquement (`retries=3`). Elle fait des `INSERT` simples. Que risque-t-on ?

- [ ] Rien, Airflow annule automatiquement les écritures de la tentative échouée
- [x] Des doublons : les lignes écrites avant l'échec sont réinsérées à la tentative suivante
- [ ] Une perte de données
- [ ] Une erreur de syntaxe SQL
  > Airflow relance la tâche, il ne connaît pas ses effets de bord. Seule une écriture idempotente (remplacement de partition dans une transaction, upsert) garantit le même résultat après une ou plusieurs tentatives.
:::

::: quiz Quiz 2.2 — Attendre un fichier
Cinquante DAGs doivent chacun attendre jusqu'à 8 heures le dépôt d'un fichier par un partenaire. Que choisir ?

- [ ] Des capteurs en mode `poke`
- [x] Des capteurs en mode `reschedule` ou, mieux, des opérateurs différables
- [ ] Une tâche Python avec `time.sleep(28800)`
- [ ] Un cron toutes les minutes
  > En mode `poke` ou avec `sleep`, chaque attente immobilise un worker pendant des heures. `reschedule` libère le worker entre deux vérifications ; un opérateur différable confie l'attente au triggerer, qui en gère des milliers.
:::

::: exo Exercice 1 — Revue d'un DAG
Relève au moins cinq problèmes dans ce DAG et propose une correction.

```python
from datetime import datetime
import pandas as pd
from airflow.sdk import dag, task

ventes = pd.read_csv("https://exemple.fr/ventes_du_jour.csv")


@dag(schedule="@daily", start_date=datetime(2020, 1, 1), catchup=True)
def mauvais_dag():
    @task
    def charger():
        jour = datetime.now().strftime("%Y-%m-%d")
        df = ventes[ventes["date"] == jour]
        df.to_sql("ventes", "postgresql://admin:motdepasse@prod-db/ventes", if_exists="append")
        return df

    charger()


mauvais_dag()
```

?? Voir la solution
1. **Lecture de données au niveau du module** : le CSV est téléchargé à chaque analyse du fichier (toutes les 30 s), pas au moment du run.
2. **`datetime.now()`** : un backfill ou une nouvelle tentative traite la mauvaise journée. Utiliser la date logique.
3. **`if_exists="append"`** : non idempotent ; chaque tentative duplique les lignes. Remplacer la partition du jour.
4. **Identifiants en clair** dans le code : utiliser une **connexion** Airflow et un secrets backend.
5. **`return df`** : le DataFrame transite par XCom. Renvoyer un nombre de lignes ou un chemin.
6. **`catchup=True` depuis 2020** : à l'activation, plus de 2 000 exécutions démarrent ; et la source ne fournit que « le fichier du jour », donc les runs passés liraient tous le même fichier. Pas de `retries`, pas de date avec fuseau horaire.

```python
import pendulum
from airflow.sdk import dag, task


@dag(schedule="0 6 * * *", start_date=pendulum.datetime(2026, 1, 1, tz="Europe/Paris"),
     catchup=False, default_args={"retries": 2}, max_active_runs=1, tags=["ventes"])
def ventes_quotidiennes():
    @task
    def charger(logical_date=None) -> int:
        import pandas as pd
        from airflow.providers.postgres.hooks.postgres import PostgresHook

        jour = logical_date.subtract(days=1).to_date_string()
        df = pd.read_csv(f"https://exemple.fr/ventes/{jour}.csv")            # source datée, donc rejouable
        hook = PostgresHook(postgres_conn_id="entrepot")                       # identifiants dans la connexion
        with hook.get_conn() as conn, conn.cursor() as cur:
            cur.execute("DELETE FROM ventes WHERE date = %s", (jour,))          # idempotent : on remplace le jour
            cur.executemany("INSERT INTO ventes (date, magasin, total) VALUES (%s, %s, %s)",
                            df[["date", "magasin", "total"]].itertuples(index=False, name=None))
        return len(df)                                                          # petit XCom

    charger()


ventes_quotidiennes()
```
:::

::: exo Exercice 2 — Choisir le déclenchement
Pour chaque besoin, choisis : cron, `schedule=None` + déclenchement API, asset, ou capteur.
1. Réentraîner un modèle dès que la table de features a été rafraîchie par un autre DAG.
2. Produire le rapport financier chaque premier lundi du mois à 8 h.
3. Lancer un traitement quand une application web dépose une demande d'export.
4. Traiter le fichier qu'un partenaire dépose « dans la matinée », sans heure précise.
?? Voir la solution
1. **Asset** : le DAG des features déclare l'asset en `outlets`, le DAG d'entraînement l'a en `schedule`. Pas d'horaire supposé, lignage visible.
2. **Cron**, mais attention au piège : en cron standard (et avec `croniter`, utilisé par Airflow), quand on précise **à la fois** le jour du mois et le jour de la semaine, ils se combinent par un **OU** : `"0 8 1-7 * 1"` se déclencherait les jours 1 à 7 **et** tous les lundis. Solution : `"0 8 * * 1"` (chaque lundi) plus une première tâche qui **court-circuite** le run si `logical_date.day > 7` (`@task.short_circuit`), ou un *timetable* personnalisé. Toujours vérifier les prochaines échéances affichées dans l'interface.
3. **`schedule=None`** et déclenchement par l'**API REST** d'Airflow, avec les paramètres de la demande dans la configuration du run.
4. **Capteur différable** (ou en mode `reschedule`) dans un DAG quotidien, avec un `timeout` et une alerte si le fichier n'est pas arrivé à midi.
:::

::: culture Repères
- La notion d'**idempotence** vient des mathématiques (\(f(f(x)) = f(x)\)) et a été popularisée en ingénierie des données par Maxime Beauchemin dans son article *Functional Data Engineering* (2018), qui prône des tâches pures, des partitions immuables et des rechargements complets de partitions.
- **dbt** (2016) a fait du « T » de l'ELT du SQL versionné et testé ; il est très souvent orchestré par Airflow.
- Les contrôles de qualité de données comme tâches de pipeline ont été popularisés par **Great Expectations** (2017) et par les tests dbt.

Ressources : [Airflow — bonnes pratiques](https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html), [Airflow — assets et planification par les données](https://airflow.apache.org/docs/apache-airflow/stable/authoring-and-scheduling/assets.html), [Functional Data Engineering — M. Beauchemin](https://maximebeauchemin.medium.com/functional-data-engineering-a-modern-paradigm-for-batch-data-processing-2327ec32c42a).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| Planification | cron, raccourcis, `None`, assets ; utiliser la **date logique**, jamais `now()` |
| Airflow 3 | cron = déclenchement sans intervalle par défaut ; `catchup=False` par défaut ; backfills par le scheduler |
| Idempotence | remplacer une partition dans une transaction, upsert, chemins déterministes |
| Robustesse | `retries` + backoff, `execution_timeout`, callbacks d'échec, trigger rules, pools, `max_active_runs` |
| Attentes | capteurs `reschedule` ou opérateurs différables (triggerer) |
| Données | assets : déclencher par la mise à jour d'un jeu de données |
| Secrets | connexions + secrets backend, rien en dur ni au niveau du module |
| Tests | logique métier avec pytest, intégrité des DAGs en CI, `dag.test()` |
| Qualité | contrôles qui font échouer le run (volume, unicité, nulls, fraîcheur) |

## 🔗 Voir aussi

- **Matière** : [[Cours/airflow/Index Airflow|Index Airflow]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/airflow/md/0-pipelines-dags-taches|Pipelines de données, DAGs et tâches]]
- **Liens** : [[Cours/tests/md/0-pytest|Tests — pytest]] · [[Cours/sql/Index SQL|SQL]] · [[Cours/kubernetes/md/1-configuration-reseau-scaling|Kubernetes — Jobs et CronJobs]]
