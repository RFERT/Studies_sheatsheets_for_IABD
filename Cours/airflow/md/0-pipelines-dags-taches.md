---
title: Orchestration — pipelines de données, DAGs et tâches avec Airflow
subtitle: Passer de scripts lancés à la main (ou par cron) à des pipelines planifiés, observables et rejouables.
domains: DATA, BIG DATA, IA
tags: Airflow, orchestration, ETL, ELT, pipeline, DAG, tâche, opérateur, TaskFlow, XCom, scheduler, executor, Airflow 3
niveau: Intermédiaire
duree: 75 min
objectifs: Distinguer ETL et ELT ; expliquer ce qu'un orchestrateur apporte par rapport à cron ; décrire l'architecture d'Airflow 3 ; écrire un DAG avec l'API TaskFlow (décorateurs @dag et @task) et des opérateurs ; exprimer des dépendances ; transmettre de petites données par XCom ; savoir ce qui ne doit pas transiter par Airflow.
---

::: goal Prérequis
- **Python** : fonctions, décorateurs (savoir les lire), modules.
- **SQL** et notions d'entrepôt de données (cours SQL, cours Big Data).
- **Graphes** : un DAG est un graphe orienté acyclique, ordonné par tri topologique (cours Algorithmique, module 2).
- **Docker** (conseillé) pour installer Airflow localement.
:::

## 1. Pipelines de données : ETL et ELT

Un **pipeline de données** déplace et transforme des données d'une source (API, base de production, fichiers) vers une destination (entrepôt, data lake, feature store) de façon **répétée** et **fiable**.

| | **ETL** | **ELT** |
| --- | --- | --- |
| Ordre | Extraire → **Transformer** → Charger | Extraire → **Charger** brut → Transformer **dans** l'entrepôt |
| Où se transforme la donnée | un serveur intermédiaire (Python, Spark) | l'entrepôt lui-même (SQL sur BigQuery, Snowflake, Databricks) |
| Avantages | données nettoyées avant stockage, volumes réduits | brut conservé (on peut retransformer), puissance de l'entrepôt, SQL accessible aux analystes |
| Outils typiques | scripts Python, Spark | Fivetran/Airbyte (E+L), **dbt** (T en SQL) |

L'ELT domine aujourd'hui avec les entrepôts cloud ; l'ETL reste pertinent pour anonymiser **avant** de stocker (RGPD) ou pour des transformations lourdes en Python. Dans les deux cas, il faut **orchestrer** : lancer les étapes dans le bon ordre, au bon moment, et gérer les échecs.

## 2. Pourquoi un orchestrateur plutôt que cron ?

Un `crontab` lance des commandes à heure fixe. Dès qu'un pipeline grossit, ses limites apparaissent :

| Besoin | cron | Orchestrateur (Airflow, Dagster, Prefect) |
| --- | --- | --- |
| Dépendances (« B après A ») | horaires décalés « en espérant » | graphe explicite |
| Échec d'une étape | silencieux, la suite tourne sur des données incomplètes | arrêt de l'aval, nouvelles tentatives, alertes |
| Rejouer le 3 mars | à la main, avec ses paramètres | relancer l'exécution de cette date (*backfill*) |
| Historique, durée, logs | fichiers épars | interface : chaque exécution, chaque tâche, ses logs |
| Passage à l'échelle | une machine | exécution distribuée (Celery, Kubernetes) |

::: def DAG
Un **DAG** (*Directed Acyclic Graph*) décrit un pipeline : les **nœuds** sont des **tâches**, les **arcs** des **dépendances**. *Acyclique* : impossible de revenir sur une tâche déjà passée, ce qui garantit qu'un ordre d'exécution existe (un **tri topologique**). Les tâches sans dépendance entre elles peuvent s'exécuter **en parallèle**.
:::

```python
# Ce que fait un ordonnanceur, en miniature : tri topologique + parallélisme par niveaux
from graphlib import TopologicalSorter

dependances = {                         # tâche : ensemble de ses prérequis
    "extraire_ventes": set(),
    "extraire_clients": set(),
    "nettoyer_ventes": {"extraire_ventes"},
    "joindre": {"nettoyer_ventes", "extraire_clients"},
    "charger_entrepot": {"joindre"},
    "rapport_qualite": {"joindre"},
}
ts = TopologicalSorter(dependances)
ts.prepare()
vague = 1
while ts.is_active():
    pretes = sorted(ts.get_ready())     # tâches dont tous les prérequis sont terminés
    print(f"vague {vague} (en parallèle) : {pretes}")
    ts.done(*pretes)
    vague += 1
# vague 1 (en parallèle) : ['extraire_clients', 'extraire_ventes']
# vague 2 (en parallèle) : ['nettoyer_ventes']
# vague 3 (en parallèle) : ['joindre']
# vague 4 (en parallèle) : ['charger_entrepot', 'rapport_qualite']
```

## 3. L'architecture d'Airflow 3

**Apache Airflow** (créé chez Airbnb en 2014, projet Apache depuis 2016-2019) est l'orchestrateur de pipelines le plus répandu. Les DAGs sont écrits **en Python** (*workflows as code*), donc versionnés dans Git, testés et revus comme du code. La version **3** (avril 2025) a profondément remanié l'architecture et l'API publique.

| Composant | Rôle |
| --- | --- |
| **DAG processor** | lit les fichiers Python du dossier des DAGs et en extrait la structure |
| **Scheduler** | décide quelles exécutions et quelles tâches lancer (horaires, dépendances, nouvelles tentatives) |
| **Executor** + **workers** | exécutent réellement les tâches : localement, via Celery, ou une tâche = un pod Kubernetes |
| **Triggerer** | gère les attentes asynchrones (tâches « différées ») sans bloquer de worker |
| **API server** | interface web et API REST ; en Airflow 3, les tâches passent par lui (Task Execution API) plutôt que d'accéder directement à la base |
| **Base de métadonnées** | PostgreSQL ou MySQL : état de toutes les exécutions |

::: warn Le fichier de DAG est relu en permanence
Le DAG processor **réexécute** le code de haut niveau des fichiers de DAG régulièrement (toutes les 30 s par défaut pour détecter les changements). Tout code placé **en dehors** des tâches (requête à une base, appel d'API, lecture d'un gros fichier) s'exécute donc des milliers de fois par jour. Règle : le fichier ne fait que **décrire** le graphe ; le travail se fait **dans** les tâches.
:::

## 4. Écrire un DAG avec l'API TaskFlow

En Airflow 3, l'interface publique pour écrire des DAGs est le **Task SDK** : `from airflow.sdk import dag, task`. Une fonction décorée par `@task` devient une tâche ; appeler une tâche avec le résultat d'une autre crée **à la fois** la dépendance et le passage de données.

```python
import pendulum
from airflow.sdk import dag, task


@dag(
    schedule="0 6 * * *",                                  # chaque jour à 6 h (cron)
    start_date=pendulum.datetime(2026, 1, 1, tz="Europe/Paris"),
    catchup=False,                                         # ne pas rattraper les jours passés à l'activation
    tags=["ventes", "elt"],
    default_args={"retries": 2, "retry_delay": pendulum.duration(minutes=5)},
)
def ventes_quotidiennes():

    @task
    def extraire() -> str:
        # Télécharger l'export du jour et le déposer dans le data lake ; renvoyer seulement son CHEMIN
        chemin = "s3://lac/brut/ventes/2026-01-15.json"
        return chemin

    @task
    def transformer(chemin_brut: str) -> str:
        # Lire, nettoyer, écrire en Parquet ; renvoyer le chemin du résultat
        return chemin_brut.replace("/brut/", "/propre/").replace(".json", ".parquet")

    @task
    def charger(chemin_propre: str) -> int:
        # COPY dans l'entrepôt ; renvoyer le nombre de lignes chargées
        return 12_480

    @task
    def verifier(nb_lignes: int) -> None:
        if nb_lignes == 0:
            raise ValueError("aucune ligne chargée : on fait échouer la tâche pour déclencher l'alerte")

    verifier(charger(transformer(extraire())))           # extraire >> transformer >> charger >> verifier


ventes_quotidiennes()                                      # instancie le DAG pour qu'Airflow le découvre
```

Le DAG est découvert si le fichier se trouve dans le dossier `dags/` et que la fonction décorée par `@dag` est **appelée** au niveau du module. Le nom de la fonction devient le `dag_id`, celui de chaque fonction `@task` le `task_id`.

### Opérateurs et dépendances explicites

Les **opérateurs** sont des modèles de tâches prêts à l'emploi, fournis par des paquets *providers* (`apache-airflow-providers-postgres`, `-amazon`, `-google`, `-cncf-kubernetes`…). Les opérateurs de base sont dans le provider **standard**, installé avec Airflow 3.

```python
import pendulum
from airflow.providers.standard.operators.bash import BashOperator
from airflow.sdk import dag, task


@dag(schedule=None, start_date=pendulum.datetime(2026, 1, 1, tz="UTC"), catchup=False)
def exemple_operateurs():
    telecharger = BashOperator(
        task_id="telecharger",
        bash_command="curl -sf https://exemple.fr/export.csv -o /tmp/export_{{ ds_nodash }}.csv",
    )

    @task
    def compter():
        return 42

    @task
    def notifier(n: int):
        print(f"{n} lignes traitées")

    telecharger >> notifier(compter())        # >> : « telecharger avant ce qui suit »


exemple_operateurs()
```

`{{ ds_nodash }}` est un **gabarit Jinja** remplacé à l'exécution par la date logique de l'exécution (`20260115`). `a >> b` signifie « b dépend de a » ; `[a, b] >> c` : c attend a **et** b.

## 5. XCom : ce qui passe entre les tâches

Les valeurs renvoyées par une tâche `@task` sont stockées comme **XCom** (*cross-communication*) dans la base de métadonnées, puis relues par les tâches suivantes. C'est pratique… et dangereux si on en abuse.

::: warn Ne pas faire transiter les données par XCom
Un XCom doit rester **petit** : un chemin de fichier, un identifiant, un nombre de lignes, une date. Renvoyer un DataFrame de 2 Go depuis une tâche le sérialise dans la base de métadonnées : lenteur, saturation, plantages. Les **données** vont dans un stockage (data lake, entrepôt) ; Airflow ne transporte que des **références**. Airflow orchestre le travail, il n'est pas un moteur de calcul : un traitement lourd se délègue à Spark, à l'entrepôt (SQL, dbt) ou à un pod Kubernetes.
:::

```python
# Simulation sans Airflow : les tâches échangent des CHEMINS, les données restent sur disque
import json
import tempfile
from pathlib import Path

lac = Path(tempfile.mkdtemp())

def extraire():
    chemin = lac / "brut_2026-01-15.json"
    chemin.write_text(json.dumps([{"id": 1, "montant": "12,5"}, {"id": 2, "montant": None}]))
    return str(chemin)                                     # le « XCom » : quelques dizaines d'octets

def transformer(chemin_brut):
    lignes = json.loads(Path(chemin_brut).read_text())
    propres = [{"id": l["id"], "montant": float(l["montant"].replace(",", "."))} for l in lignes if l["montant"]]
    chemin = lac / "propre_2026-01-15.json"
    chemin.write_text(json.dumps(propres))
    return str(chemin)

xcom = transformer(extraire())
print(len(xcom) < 200, json.loads(Path(xcom).read_text()))   # True [{'id': 1, 'montant': 12.5}]
```

::: quiz Quiz 1.1 — Où placer le code ?
Dans un fichier de DAG, un développeur écrit au niveau du module (hors de toute tâche) : `clients = pd.read_sql("SELECT * FROM clients", engine)`. Quel est le problème ?

- [ ] Aucun, la requête s'exécute une fois par jour avec le DAG
- [x] La requête s'exécute à chaque analyse du fichier par le DAG processor (toutes les 30 s environ), surchargeant la base et ralentissant Airflow
- [ ] pandas est interdit dans Airflow
- [ ] La requête s'exécutera sur le scheduler et sera plus rapide
  > Le code de haut niveau d'un fichier de DAG est exécuté à chaque analyse, pas au moment du run. Toute lecture de données doit se faire **dans** une tâche.
:::

::: quiz Quiz 1.2 — ETL ou ELT ?
Une équipe charge chaque nuit les tables brutes de l'application dans Snowflake, puis les transforme avec des modèles SQL dbt. De quoi s'agit-il ?

- [ ] ETL
- [x] ELT
- [ ] Ni l'un ni l'autre
- [ ] De streaming
  > Les données sont chargées **brutes** dans l'entrepôt, puis transformées **dans** l'entrepôt : c'est l'ELT. Airflow orchestre alors l'extraction-chargement puis le lancement de dbt.
:::

::: exo Exercice 1 — Concevoir le DAG
Un pipeline doit chaque nuit : télécharger les commandes depuis une API, télécharger le catalogue produits depuis un fichier SFTP (indépendant), joindre les deux, puis en parallèle charger le résultat dans l'entrepôt et calculer des indicateurs de qualité, et enfin envoyer un rapport une fois **les deux** terminés. Dessine le graphe, donne les vagues de parallélisme, et écris le squelette TaskFlow (fonctions vides).
?? Voir la solution
```text
commandes ─┐
           ├─► joindre ─┬─► charger ──┐
catalogue ─┘            └─► qualite ──┴─► rapport
```

Vagues : {commandes, catalogue} → {joindre} → {charger, qualite} → {rapport}.

```python
import pendulum
from airflow.sdk import dag, task


@dag(schedule="0 2 * * *", start_date=pendulum.datetime(2026, 1, 1, tz="Europe/Paris"), catchup=False)
def commandes_nocturnes():
    @task
    def commandes() -> str: ...
    @task
    def catalogue() -> str: ...
    @task
    def joindre(chemin_commandes: str, chemin_catalogue: str) -> str: ...
    @task
    def charger(chemin: str) -> int: ...
    @task
    def qualite(chemin: str) -> dict: ...
    @task
    def rapport(nb_lignes: int, indicateurs: dict) -> None: ...

    jointure = joindre(commandes(), catalogue())
    rapport(charger(jointure), qualite(jointure))


commandes_nocturnes()
```

Les dépendances découlent des arguments : `joindre` attend ses deux entrées, `rapport` attend `charger` **et** `qualite`. Les tâches s'échangent des **chemins** et de petits résultats, jamais les tables elles-mêmes.
:::

::: culture Repères
- **Maxime Beauchemin**, ingénieur français, crée Airflow chez **Airbnb** en 2014 ; il crée aussi Apache Superset. Le projet entre à l'incubateur Apache en 2016 et devient projet de premier niveau en 2019.
- Airflow 2.0 (décembre 2020) introduit l'API TaskFlow et un scheduler haute disponibilité ; **Airflow 3.0** (avril 2025) apporte le Task SDK (`airflow.sdk`), une nouvelle interface, le versionnage des DAGs et les **assets** (anciens *datasets*).
- Alternatives modernes : **Dagster** (centré sur les « assets » de données), **Prefect** (flux Python dynamiques), **Kestra** (déclaratif en YAML, d'origine française), et les orchestrateurs managés des clouds (Cloud Composer et Amazon MWAA hébergent Airflow).

Ressources : [Documentation Airflow — tutoriel TaskFlow](https://airflow.apache.org/docs/apache-airflow/stable/tutorial/taskflow.html), [Notes de version Airflow 3](https://airflow.apache.org/docs/apache-airflow/stable/release_notes.html), [Astronomer Academy (cours gratuits)](https://academy.astronomer.io/).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| ETL / ELT | transformer avant / après le chargement ; l'ELT domine avec les entrepôts cloud |
| Orchestrateur | dépendances, nouvelles tentatives, rejouabilité, historique, passage à l'échelle |
| DAG | graphe acyclique de tâches ; tri topologique ; parallélisme des tâches indépendantes |
| Airflow 3 | DAG processor, scheduler, executor/workers, triggerer, API server, base de métadonnées |
| TaskFlow | `from airflow.sdk import dag, task` ; appels de tâches = dépendances + XCom |
| Opérateurs | providers ; `BashOperator` dans `airflow.providers.standard` ; `>>` pour l'ordre |
| XCom | petites valeurs (chemins, compteurs) ; les données restent dans le stockage |

## 🔗 Voir aussi

- **Matière** : [[Cours/airflow/Index Airflow|Index Airflow]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/airflow/md/1-planification-fiabilite-tests|Planification, idempotence, dépendances, tests et supervision]]
- **Liens** : [[Cours/big-data/Index Big Data|Big Data]] · [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/algo/md/1-arbres-graphes-dp|Algorithmique — tri topologique]]
