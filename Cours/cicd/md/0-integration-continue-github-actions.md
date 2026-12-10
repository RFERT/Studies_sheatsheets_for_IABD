---
title: Intégration continue et GitHub Actions
subtitle: Faire vérifier chaque modification par une machine, automatiquement, avant qu'elle n'atteigne la branche principale.
domains: DATA, IA
tags: CI/CD, intégration continue, livraison continue, déploiement continu, GitHub Actions, workflow, job, step, matrice, cache, artefact
niveau: Intermédiaire
duree: 75 min
objectifs: Distinguer intégration continue, livraison continue et déploiement continu ; lire et écrire un workflow GitHub Actions (événements, jobs, steps, runners) ; tester un projet Python sur plusieurs versions avec une matrice ; accélérer un pipeline avec le cache ; protéger la branche principale avec des vérifications obligatoires.
---

::: goal Prérequis
- **Git** : branches, commits, pull requests (cours Git, modules 2 à 5).
- **Tests** : écrire et lancer des tests `pytest` (cours Tests logiciels).
- **Linux** : lire une commande shell, variables d'environnement (cours Linux).
- Savoir ce qu'est un fichier YAML (indentation significative, listes avec `-`, dictionnaires `clé: valeur`).
:::

## 1. Le problème que résout la CI

Sans automatisation, la vérification d'un changement dépend de la discipline de chacun : « j'ai oublié de lancer les tests », « chez moi ça marche », « le notebook ne tourne plus depuis la mise à jour de pandas ». Plus on intègre rarement, plus les conflits et les régressions s'accumulent : c'est l'**enfer de l'intégration**.

::: def Les trois « C »
- **Intégration continue (CI)** : chaque changement poussé est automatiquement **construit et testé** ; on fusionne souvent, par petites touches.
- **Livraison continue (Continuous Delivery)** : chaque version qui passe la CI est **prête à être déployée** (artefact construit, testé, stocké) ; le déploiement reste une décision humaine (un clic).
- **Déploiement continu (Continuous Deployment)** : chaque version qui passe toutes les étapes est **déployée automatiquement** en production, sans intervention.
:::

```text
 commit ──► build ──► lint ──► tests ──► artefact ──► déploiement préprod ──► déploiement prod
 └──────────── intégration continue ───────────┘
 └──────────────────────── livraison continue (prod = bouton) ────────────────────┘
 └──────────────────────── déploiement continu (prod = automatique) ──────────────┘
```

Le principe fondamental : **échouer tôt et bruyamment**. Une erreur trouvée par la CI en 3 minutes coûte quelques minutes ; la même erreur trouvée en production coûte une nuit blanche. Pour un projet data, la CI vérifie aussi ce qui est propre au domaine : schéma des données, tests de transformation, performance minimale d'un modèle sur un jeu de référence.

## 2. Le vocabulaire de GitHub Actions

| Terme | Définition | Exemple |
| --- | --- | --- |
| **Workflow** | fichier YAML dans `.github/workflows/` qui décrit une automatisation | `ci.yml` |
| **Événement** (`on`) | ce qui déclenche le workflow | `push`, `pull_request`, `schedule`, `workflow_dispatch` |
| **Job** | ensemble d'étapes exécutées sur **une même machine** ; les jobs tournent **en parallèle** par défaut | `tests`, `lint` |
| **Step** | une commande shell (`run`) ou une action réutilisable (`uses`) | `pytest -q` |
| **Action** | brique réutilisable publiée sur la Marketplace | `actions/checkout@v7` |
| **Runner** | machine qui exécute un job (hébergée par GitHub ou auto-hébergée) | `ubuntu-latest` |

Chaque job démarre sur une machine **vierge** : rien n'est conservé d'un job à l'autre (ni fichiers, ni dépendances installées) sauf via les **artefacts** ou le **cache**. C'est ce qui rend la CI reproductible.

## 3. Un premier workflow complet

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:                 # toute PR, quelle que soit la branche cible

permissions:
  contents: read                # principe du moindre privilège pour le jeton GITHUB_TOKEN

jobs:
  tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7          # récupère le code du commit testé
      - uses: actions/setup-python@v7      # installe Python
        with:
          python-version: "3.13"
          cache: pip                        # cache des paquets téléchargés, clé = requirements
      - name: Installer les dépendances
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt
      - name: Lancer les tests
        run: pytest -q --maxfail=1
```

Lecture ligne à ligne :
- `on` : le workflow tourne à chaque push sur `main` **et** à chaque pull request.
- `permissions` : par défaut, le jeton automatique `GITHUB_TOKEN` peut avoir des droits d'écriture ; on les restreint à la lecture du code.
- `runs-on` : une VM Ubuntu fraîche, détruite à la fin.
- `uses` : une action, **versionnée** (`@v7`) ; `with` lui passe des paramètres.
- `run: |` : un bloc shell multi-ligne. Si **une** commande renvoie un code de sortie non nul, le step échoue, le job échoue, la PR affiche une croix rouge.

::: warn Les versions des actions bougent
Les actions officielles changent de version majeure régulièrement (fin 2026 : `checkout@v7`, `setup-python@v7`, `upload-artifact@v7`). Une version majeure trop ancienne finit par tourner sur un moteur Node.js obsolète et par afficher des avertissements, puis par échouer. Vérifie la page *Releases* de chaque action et laisse **Dependabot** proposer les mises à jour (section 6).
:::

## 4. Matrices, cache et jobs dépendants

### 4.1 Tester plusieurs versions en parallèle

```yaml
jobs:
  tests:
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false                     # ne pas annuler les autres combinaisons au premier échec
      matrix:
        os: [ubuntu-latest, windows-latest]
        python: ["3.11", "3.12", "3.13"]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: ${{ matrix.python }}
      - run: pip install -r requirements.txt
      - run: pytest -q
```

Une matrice \(2 \times 3\) lance **6 jobs** en parallèle. `${{ … }}` est une **expression** évaluée par GitHub (variables de matrice, secrets, contexte de l'événement). Pour une bibliothèque, on teste toutes les versions supportées ; pour une application déployée, la version de production suffit souvent.

### 4.2 Enchaîner des jobs

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
      - run: pip install ruff
      - run: ruff check .                   # analyse statique : erreurs, imports inutilisés…
      - run: ruff format --check .          # échoue si un fichier n'est pas formaté

  tests:
    needs: lint                             # attend le succès de lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
          cache: pip
      - run: pip install -r requirements.txt
      - run: pytest -q --cov=src --cov-report=xml
      - uses: actions/upload-artifact@v7    # conserve le rapport après la fin du job
        with:
          name: couverture
          path: coverage.xml
```

`needs` crée un **graphe de dépendances** entre jobs (un DAG, comme dans Airflow). Mettre le lint, rapide, en premier évite de payer les tests quand le code ne passe même pas l'analyse statique.

::: tip Cache ou artefact ?
Le **cache** sert à **accélérer** (dépendances téléchargées, réutilisées d'une exécution à l'autre, indexées par une clé comme le hash de `requirements.txt`) ; il peut disparaître sans casser le pipeline. L'**artefact** sert à **transmettre ou conserver un résultat** (rapport de tests, paquet construit, modèle entraîné) entre jobs ou pour un humain ; il a une durée de rétention.
:::

## 5. Événements utiles et conditions

```yaml
on:
  pull_request:
    paths:                                  # ne lancer que si ces fichiers changent
      - "src/**"
      - "tests/**"
      - "requirements.txt"
  schedule:
    - cron: "0 3 * * 1"                     # chaque lundi à 03:00 UTC
  workflow_dispatch:                        # bouton « Run workflow » dans l'interface

jobs:
  rapport:
    if: github.event_name == 'schedule'     # ce job ne tourne que pour le déclenchement planifié
    runs-on: ubuntu-latest
    steps:
      - run: echo "Contrôle hebdomadaire de la qualité des données"
```

La syntaxe `cron` a cinq champs : minute, heure, jour du mois, mois, jour de la semaine (0 = dimanche). Les horaires sont en **UTC** et une exécution planifiée peut être retardée en période de forte charge : ce n'est pas un ordonnanceur de production (pour cela : Airflow, cours dédié).

## 6. Protéger la branche principale

Une CI n'a de valeur que si son verdict est **obligatoire**. Dans *Settings → Branches* (ou *Rulesets*) de GitHub :

- **exiger une pull request** avant toute fusion sur `main` (pas de push direct) ;
- **exiger que les vérifications passent** (status checks : `tests`, `lint`) ;
- exiger au moins une **revue** approuvée ;
- exiger que la branche soit **à jour** avec `main` avant fusion.

Ajoute aussi un fichier `.github/dependabot.yml` pour recevoir des PR automatiques de mise à jour des dépendances et des actions :

```yaml
version: 2
updates:
  - package-ecosystem: pip
    directory: "/"
    schedule:
      interval: weekly
  - package-ecosystem: github-actions
    directory: "/"
    schedule:
      interval: weekly
```

::: quiz Quiz 1.1 — Livraison ou déploiement ?
Chaque commit sur `main` déclenche build et tests ; si tout passe, une image Docker est publiée dans un registre, et un responsable clique sur « Déployer » pour la mettre en production. De quoi s'agit-il ?

- [ ] De déploiement continu
- [x] De livraison continue
- [ ] Seulement d'intégration continue
- [ ] D'aucun des trois
  > Chaque version validée est **prête** à être déployée (artefact publié), mais la mise en production reste une décision humaine : c'est la livraison continue. Le déploiement continu supprimerait le clic.
:::

::: quiz Quiz 1.2 — Où sont mes fichiers ?
Le job `build` crée `dist/monpaquet.whl`. Le job suivant `deploy` (avec `needs: build`) ne trouve pas le fichier. Pourquoi ?

- [ ] `needs` exécute les jobs sur la même machine, le fichier a été supprimé
- [x] Chaque job tourne sur une machine neuve : il faut transmettre le fichier par un artefact (`upload-artifact` puis `download-artifact`)
- [ ] Il faut ajouter `cache: pip`
- [ ] Les fichiers `.whl` sont interdits dans GitHub Actions
  > `needs` impose l'**ordre**, pas le partage du système de fichiers. Les artefacts sont le mécanisme prévu pour passer un résultat d'un job à l'autre ; le cache, lui, n'est pas garanti et sert à l'accélération.
:::

::: exo Exercice 1 — Lire un workflow et trouver les problèmes
Ce workflow est censé tester un projet data à chaque PR. Relève au moins quatre problèmes.

```yaml
name: tests
on: push
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: pip install pandas scikit-learn pytest
      - run: pytest
      - run: python train.py --epochs 200
```

?? Voir la solution
1. **Pas de `actions/checkout`** : le code n'est pas récupéré, `pytest` ne trouve rien à tester.
2. **Pas de version de Python fixée** (`setup-python`) : on dépend de celle préinstallée sur l'image, qui change.
3. **Dépendances non épinglées** : `pip install pandas scikit-learn` installe les dernières versions ; la CI peut casser du jour au lendemain sans changement du code. Utiliser un `requirements.txt` (ou un fichier de verrouillage) versionné.
4. **`on: push` seulement** : pas d'exécution sur les `pull_request` venant de forks ; et aucun filtre de branche.
5. **Entraîner 200 époques dans la CI** : lent et coûteux à chaque push. La CI doit vérifier vite (test de fumée : 1 époque sur un petit échantillon) ; l'entraînement complet relève d'un pipeline dédié (MLOps, Airflow).
6. Pas de `permissions` restreintes ni de cache pip.
:::

::: exo Exercice 2 — Écrire le workflow d'un projet ML
Écris un workflow qui, à chaque pull request : (1) vérifie le formatage et le lint avec `ruff` ; (2) lance les tests unitaires sur Python 3.12 et 3.13 ; (3) **seulement si les tests passent**, exécute `python scripts/smoke_train.py` (entraînement éclair sur 1 % des données) et conserve le fichier `metrics.json` produit.
?? Voir la solution
```yaml
name: CI projet ML
on:
  pull_request:
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
      - run: pip install ruff
      - run: ruff check . && ruff format --check .
  tests:
    needs: lint
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python: ["3.12", "3.13"]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: ${{ matrix.python }}
          cache: pip
      - run: pip install -r requirements.txt
      - run: pytest -q
  smoke-train:
    needs: tests                     # attend que TOUTES les combinaisons de la matrice réussissent
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
          cache: pip
      - run: pip install -r requirements.txt
      - run: python scripts/smoke_train.py --fraction 0.01
      - uses: actions/upload-artifact@v7
        with:
          name: metrics
          path: metrics.json
```

Bonus : faire échouer `smoke_train.py` (code de sortie ≠ 0) si une métrique tombe sous un seuil plancher — la CI devient alors un garde-fou contre les régressions de modèle grossières.
:::

::: culture D'où vient l'intégration continue ?
- **Grady Booch** emploie le terme « continuous integration » en 1991 ; **Kent Beck** en fait une pratique centrale de l'*Extreme Programming* (1997-1999), et **Martin Fowler** la popularise avec son article de 2000 (révisé en 2006 et 2024).
- **CruiseControl** (2001) puis **Hudson/Jenkins** (2004/2011) sont les premiers serveurs de CI répandus ; **Travis CI** (2011) rend la CI gratuite pour l'open source ; **GitHub Actions** est lancé en 2018-2019, **GitLab CI** dès 2012.
- **Jez Humble et David Farley** formalisent la livraison continue dans *Continuous Delivery* (2010).

Ressources : [Documentation GitHub Actions](https://docs.github.com/actions), [Martin Fowler — Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html), [Référence de la syntaxe des workflows](https://docs.github.com/actions/writing-workflows/workflow-syntax-for-github-actions).
:::

## Synthèse

| Besoin | GitHub Actions |
| --- | --- |
| Déclencher | `on: push / pull_request / schedule / workflow_dispatch` |
| Récupérer le code | `actions/checkout` |
| Plusieurs versions | `strategy.matrix` |
| Ordonner les jobs | `needs` |
| Accélérer | cache (`setup-python` avec `cache: pip`) |
| Transmettre un fichier | artefacts (`upload-artifact` / `download-artifact`) |
| Rendre la CI obligatoire | règles de protection de branche + vérifications requises |
| Garder les dépendances à jour | Dependabot |

## 🔗 Voir aussi

- **Matière** : [[Cours/cicd/Index CI-CD|Index CI/CD]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/cicd/md/1-gitlab-deploiement-securite|GitLab CI, déploiement et sécurité du pipeline]]
- **Prérequis** : [[Cours/git/md/4-pull-requests|Git — pull requests]] · [[Cours/tests/md/0-pytest|Tests — pytest]]
