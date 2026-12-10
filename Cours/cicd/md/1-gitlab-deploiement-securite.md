---
title: GitLab CI, déploiement automatisé et sécurité du pipeline
subtitle: Du test au déploiement : stages, environnements, stratégies de mise en production, secrets et chaîne d'approvisionnement.
domains: DATA, IA
tags: GitLab CI, stages, runners, rules, déploiement, environnement, blue-green, canary, rollback, secrets, OIDC, supply chain, SBOM, Docker
niveau: Intermédiaire à avancé
duree: 75 min
objectifs: Écrire un fichier .gitlab-ci.yml (stages, jobs, règles, artefacts, cache) ; construire et publier une image Docker depuis la CI ; déployer par environnement avec validation manuelle ; choisir une stratégie de déploiement et prévoir le retour arrière ; gérer les secrets sans les exposer ; sécuriser la chaîne d'approvisionnement du pipeline.
---

::: goal Prérequis
- **Module précédent** : vocabulaire CI/CD, workflows GitHub Actions.
- **Docker** : image, Dockerfile, registre, tag (cours Docker).
- **MLOps** (conseillé) : registre de modèles, déploiement d'un modèle.
:::

## 1. GitLab CI : les mêmes idées, un autre vocabulaire

Le pipeline est décrit dans un fichier unique à la racine : `.gitlab-ci.yml`. Les jobs sont regroupés en **stages** exécutés dans l'ordre ; les jobs d'un même stage tournent en parallèle.

| GitHub Actions | GitLab CI |
| --- | --- |
| workflow (`.github/workflows/*.yml`) | pipeline (`.gitlab-ci.yml`) |
| job + `needs` | job + `stage` (ordre des stages) ou `needs` (DAG) |
| `runs-on` | `image` (conteneur Docker) + `tags` (choix du runner) |
| `on:` | `rules:` / `workflow:rules` |
| `secrets.X` | variables CI/CD protégées et masquées (`$X`) |
| environnements | `environment:` |

```yaml
# .gitlab-ci.yml
stages: [lint, test, build, deploy]

default:
  image: python:3.13-slim          # chaque job tourne dans ce conteneur

variables:
  PIP_CACHE_DIR: "$CI_PROJECT_DIR/.cache/pip"

cache:
  key:
    files: [requirements.txt]      # le cache est invalidé quand les dépendances changent
  paths: [.cache/pip]

lint:
  stage: lint
  script:
    - pip install ruff
    - ruff check .

tests:
  stage: test
  script:
    - pip install -r requirements.txt
    - pytest -q --junitxml=rapport.xml
  artifacts:
    when: always                   # garder le rapport même en cas d'échec
    reports:
      junit: rapport.xml           # affiché directement dans la merge request

build-image:
  stage: build
  image: docker:27
  services: [docker:27-dind]       # démon Docker dans un conteneur annexe
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH   # seulement sur la branche principale
  script:
    - docker login -u "$CI_REGISTRY_USER" -p "$CI_REGISTRY_PASSWORD" "$CI_REGISTRY"
    - docker build -t "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA" .
    - docker push "$CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA"

deploy-prod:
  stage: deploy
  environment: production
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      when: manual                 # bouton : livraison continue, pas déploiement continu
  script:
    - echo "Déploiement de $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA"
```

Les variables `CI_*` sont **prédéfinies** par GitLab (branche, commit, registre du projet, identifiants temporaires). `rules` remplace l'ancienne syntaxe `only/except` : la première règle qui correspond décide si le job est ajouté au pipeline et comment (`when: manual`, `on_success`, `never`…).

::: info Runners
Un **runner** est l'agent qui exécute les jobs. GitLab.com fournit des runners partagés ; une entreprise installe souvent les siens (auto-hébergés) pour accéder au réseau interne, à des GPU, ou pour maîtriser les coûts. Un runner auto-hébergé exécute le code de **n'importe quelle** branche qui peut déclencher un pipeline : ne jamais en attacher un à un projet public sans isolement.
:::

## 2. Construire une seule fois, déployer partout

Règle d'or : l'artefact (image Docker, paquet, modèle) est **construit une seule fois**, identifié de façon **immuable** (par le hash du commit, pas par `latest`), puis **promu** d'environnement en environnement. On ne reconstruit pas pour la production ce qu'on a testé en préproduction.

```text
commit a1b2c3d ──► image app:a1b2c3d ──► tests ──► préprod (app:a1b2c3d) ──► validation ──► prod (app:a1b2c3d)
```

Ce que l'on change d'un environnement à l'autre, c'est la **configuration** (URL de base de données, niveau de logs), injectée par variables d'environnement — jamais le code ni l'image.

```yaml
# Publier une image sur le registre GitHub (ghcr.io) depuis GitHub Actions
name: release
on:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write                     # nécessaire pour pousser l'image
jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - name: Connexion au registre
        run: echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u "${{ github.actor }}" --password-stdin
      - name: Construire et pousser
        run: |
          IMAGE="ghcr.io/${{ github.repository }}:${{ github.sha }}"
          docker build -t "$IMAGE" .
          docker push "$IMAGE"
```

## 3. Stratégies de déploiement

| Stratégie | Principe | Avantage | Inconvénient |
| --- | --- | --- | --- |
| **Recreate** | arrêter l'ancienne version, démarrer la nouvelle | simple | interruption de service |
| **Rolling** (progressif) | remplacer les instances une à une | pas d'interruption, défaut de Kubernetes | deux versions coexistent un moment |
| **Blue-green** | deux environnements complets ; basculer le trafic d'un coup | retour arrière instantané | double infrastructure |
| **Canary** | envoyer 1 %, puis 10 %, puis 100 % du trafic à la nouvelle version en surveillant les métriques | risque limité, détection réelle | nécessite une observabilité fine |
| **Shadow** | la nouvelle version reçoit une copie du trafic mais ses réponses ne sont pas servies | test sans risque (idéal pour un nouveau modèle de ML) | coût doublé, pas d'effet sur l'utilisateur mesuré |

::: tip Pour un modèle de Machine Learning
Le déploiement **shadow** puis **canary** est le plus courant : on compare les prédictions du nouveau modèle à l'ancien sur du trafic réel, on surveille la latence et la distribution des scores, puis on augmente progressivement. Un test A/B mesure ensuite l'effet métier. Voir le cours MLOps, module déploiement et monitoring.
:::

Le **retour arrière** (*rollback*) doit être prévu **avant** le déploiement : redéployer l'image précédente (immuable, toujours dans le registre) doit être une opération d'une minute. Les migrations de base de données compliquent tout : on les écrit **compatibles avec l'ancienne et la nouvelle version** (ajouter une colonne, la remplir, basculer le code, supprimer l'ancienne colonne plus tard — le motif *expand and contract*).

## 4. Les secrets

Un secret (mot de passe, clé d'API, jeton cloud) ne doit **jamais** apparaître dans le dépôt, même dans un commit effacé ensuite : l'historique Git le conserve, et des robots scannent GitHub en continu pour récupérer les clés publiées.

- **Stockage** : secrets chiffrés de GitHub (*Settings → Secrets*), variables CI/CD **masquées** et **protégées** de GitLab (disponibles seulement sur les branches protégées), ou un coffre (HashiCorp Vault, AWS Secrets Manager).
- **Utilisation** : `${{ secrets.API_KEY }}` (GitHub) ou `$API_KEY` (GitLab) ; les valeurs sont masquées dans les logs… sauf si on les transforme (encodage base64, affichage caractère par caractère) — le masquage n'est pas une protection contre un script malveillant.
- **Mieux que des clés longues durées : OIDC.** Le pipeline obtient un jeton **signé et éphémère** qui prouve son identité (« dépôt X, branche main ») ; le fournisseur cloud l'échange contre des droits temporaires. Plus aucune clé à stocker, à faire tourner, ni à fuiter. AWS, Azure et GCP le supportent, avec la permission `id-token: write` côté GitHub.

::: warn Si une clé a fuité
Supprimer le fichier ne suffit pas : **révoque la clé immédiatement** chez le fournisseur, crée-en une nouvelle, puis seulement nettoie l'historique (`git filter-repo`) si nécessaire. Considère que la clé a été utilisée par un tiers dès la seconde où elle a été poussée.
:::

## 5. Sécuriser la chaîne d'approvisionnement

Le pipeline exécute du code tiers (actions, images, paquets) avec accès à tes secrets : c'est une cible de choix. La catégorie « Software Supply Chain Failures » est entrée à la 3e place du Top 10 OWASP 2025.

- **Moindre privilège** : `permissions:` minimales par workflow et par job ; jetons à portée limitée.
- **Épingler les actions tierces par SHA de commit** (`uses: org/action@8f4b7f8…`) plutôt que par tag, qu'un mainteneur compromis peut déplacer. En mars 2025, l'action populaire `tj-actions/changed-files` a été compromise et ses tags redirigés vers un code qui affichait les secrets dans les logs de milliers de dépôts.
- **Attention à `pull_request_target`** : ce déclencheur tourne avec les secrets du dépôt **cible** ; s'il récupère et exécute le code d'une PR venant d'un fork, n'importe qui peut voler les secrets.
- **Dépendances** : fichiers de verrouillage, Dependabot ou Renovate, audit (`pip-audit`), et un **SBOM** (*Software Bill of Materials*, liste de tous les composants) pour savoir en quelques minutes si une vulnérabilité annoncée te concerne.
- **Signer et attester** les artefacts (Sigstore/cosign, attestations de provenance SLSA) pour prouver qu'une image a bien été construite par ton pipeline.

::: quiz Quiz 2.1 — Image à déployer en production
Quelle pratique est correcte pour la production ?

- [ ] Reconstruire l'image depuis la branche `main` au moment du déploiement en production
- [ ] Déployer le tag `latest`
- [x] Déployer l'image déjà testée en préproduction, identifiée par le hash du commit
- [ ] Construire l'image sur le poste du développeur puis la pousser
  > Reconstruire ou utiliser `latest` peut produire une image **différente** de celle testée (dépendances mises à jour entre-temps, tag déplacé). Un identifiant immuable garantit que ce qui part en production est exactement ce qui a été validé, et rend le retour arrière trivial.
:::

::: quiz Quiz 2.2 — Une clé dans un commit
Un collègue a poussé une clé d'API dans un commit, puis l'a supprimée dans le commit suivant. Que faire en premier ?

- [ ] Rien, le fichier n'existe plus
- [ ] Réécrire l'historique Git pour supprimer le commit
- [x] Révoquer la clé chez le fournisseur et en générer une nouvelle
- [ ] Rendre le dépôt privé
  > La clé reste lisible dans l'historique (et dans tous les clones et forks). Des robots la récupèrent en quelques minutes sur les dépôts publics. La seule action qui supprime le risque est la **révocation** ; le nettoyage de l'historique vient ensuite.
:::

::: exo Exercice 1 — Concevoir le pipeline d'une API de prédiction
Une équipe sert un modèle via une API FastAPI conteneurisée. Propose un pipeline en stages (outil au choix) : ce qui tourne à chaque merge request, ce qui tourne sur `main`, comment se fait la mise en production et le retour arrière, et où sont les secrets.
?? Voir la solution
- **Merge request** : lint (`ruff`), tests unitaires (`pytest`), test de l'API avec `TestClient`, test de fumée du modèle (chargement + prédiction sur 10 exemples connus, latence < seuil), `pip-audit`. Résultat obligatoire pour fusionner.
- **`main`** : construction **unique** de l'image taguée par le SHA, scan de l'image (Trivy), publication dans le registre, SBOM et signature ; déploiement **automatique en préproduction** puis tests de bout en bout.
- **Production** : job **manuel** (ou automatique après N heures de préprod sans alerte) qui déploie **la même** image ; stratégie **canary** (5 % du trafic, surveillance du taux d'erreur, de la latence et de la distribution des prédictions, puis 100 %).
- **Retour arrière** : redéployer le SHA précédent (bouton « Rollback » de l'environnement GitLab, ou `kubectl rollout undo`).
- **Secrets** : variables protégées et masquées ou coffre ; accès cloud par **OIDC** ; aucun secret dans l'image (injectés au démarrage par variables d'environnement ou secrets Kubernetes).
:::

::: exo Exercice 2 — Revue de sécurité d'un workflow
Trouve les risques dans ce workflow et corrige-le.

```yaml
name: preview
on: pull_request_target
permissions: write-all
jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - uses: un-auteur/deploy-preview@main
      - run: ./scripts/build.sh
        env:
          CLOUD_KEY: ${{ secrets.CLOUD_KEY }}
```

?? Voir la solution
1. **`pull_request_target` + checkout du code de la PR + exécution de `build.sh`** : le script d'un contributeur externe s'exécute avec le secret `CLOUD_KEY` — vol de secret immédiat. Utiliser `pull_request` (sans secrets pour les forks) ; si un déploiement de prévisualisation avec secrets est indispensable, le séparer dans un workflow qui ne s'exécute qu'après approbation (environnement protégé avec relecteurs requis).
2. **`permissions: write-all`** : le jeton peut écrire dans le dépôt, les packages, les releases… Restreindre à `contents: read` (plus ce qui est strictement nécessaire).
3. **Action tierce épinglée sur `@main`** : n'importe quel commit futur de l'auteur s'exécutera chez toi. Épingler par **SHA complet** et l'auditer.
4. **Clé cloud longue durée** : préférer OIDC avec un rôle limité à la création d'environnements de prévisualisation.
:::

::: culture Repères
- **Netflix** popularise le déploiement canary et le *chaos engineering* (Chaos Monkey, 2011) ; **Martin Fowler** décrit le blue-green deployment en 2010.
- L'attaque **SolarWinds** (2020), où le système de build lui-même avait été compromis pour injecter une porte dérobée dans des mises à jour signées, a fait de la sécurité des pipelines une priorité mondiale ; le cadre **SLSA** (Google, 2021) et **Sigstore** (Linux Foundation, 2021) en sont des réponses.
- Le rapport annuel **DORA** (*Accelerate*, Forsgren, Humble, Kim, 2018) mesure la performance des équipes par 4 indicateurs : fréquence de déploiement, délai de mise en production, taux d'échec des changements, temps de restauration.

Ressources : [Documentation GitLab CI/CD](https://docs.gitlab.com/ci/), [Sécurité des GitHub Actions — guide officiel](https://docs.github.com/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions), [SLSA](https://slsa.dev/), [OWASP Top 10 CI/CD Security Risks](https://owasp.org/www-project-top-10-ci-cd-security-risks/).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| GitLab CI | `stages`, jobs, `rules`, `artifacts`, `cache`, variables `CI_*`, runners |
| Artefact | construit **une fois**, identifié par le SHA, **promu** entre environnements |
| Stratégies | recreate, rolling, blue-green, canary, shadow ; rollback prévu à l'avance |
| Secrets | jamais dans Git ; secrets chiffrés / coffre ; OIDC plutôt que clés longues ; fuite = révocation |
| Chaîne d'approvisionnement | moindre privilège, actions épinglées par SHA, `pull_request_target` dangereux, SBOM, signature |

## 🔗 Voir aussi

- **Matière** : [[Cours/cicd/Index CI-CD|Index CI/CD]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/cicd/md/0-integration-continue-github-actions|Intégration continue et GitHub Actions]]
- **Liens** : [[Cours/docker/md/1-compose-production|Docker en production]] · [[Cours/mlops/md/1-deploiement-monitoring|MLOps — déploiement]] · [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]]
