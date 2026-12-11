---
title: Antisèche CI/CD
subtitle: GitHub Actions, matrices, cache, jobs dépendants, protection de branche, GitLab CI, artefact unique, stratégies de déploiement, secrets et chaîne d'approvisionnement — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: CI/CD, intégration continue, GitHub Actions, workflow, job, step, matrix, cache, needs, artefact, protection de branche, Dependabot, GitLab CI, stages, rules, déploiement, canary, blue-green, rollback, secrets, OIDC, SBOM, supply chain
niveau: Révision express
---

Fiche de révision des deux modules : intégrer en continu avec GitHub Actions, puis livrer et sécuriser la chaîne.

## Vocabulaire GitHub Actions

**Workflow** (`.github/workflows/*.yml`) → déclenché par des **événements** → contient des **jobs** (chacun sur un **runner**, en parallèle par défaut) → composés de **steps** (`run:` une commande, ou `uses:` une **action** versionnée).

## Un workflow type

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read                      # moindre privilège
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ["3.11", "3.12", "3.13"]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: ${{ matrix.python-version }}
          cache: pip
      - run: pip install -r requirements.txt
      - run: ruff check .
      - run: pytest -q
  build:
    needs: test                       # seulement si tous les tests passent
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: docker build -t app:${{ github.sha }} .
```

## Mémo des besoins

| Besoin | Mécanisme |
| --- | --- |
| déclencher | `push`, `pull_request`, `schedule` (cron UTC), `workflow_dispatch` |
| plusieurs versions | `strategy.matrix` |
| ordonner | `needs` |
| accélérer | cache (`cache: pip`) |
| transmettre un fichier | `upload-artifact` / `download-artifact` |
| conditionner | `if: github.ref == 'refs/heads/main'` |
| rendre la CI obligatoire | protection de branche + vérifications requises |
| dépendances à jour | Dependabot |

## GitLab CI en une table

| GitHub Actions | GitLab CI (`.gitlab-ci.yml`) |
| --- | --- |
| workflow | pipeline |
| job + `needs` | job + `stages` (ou `needs`) |
| `on:` / `if:` | `rules:` |
| runner | runner |
| `${{ github.sha }}` | `$CI_COMMIT_SHA` |
| artefacts | `artifacts:` ; cache : `cache:` |

## Livrer

- **Construire une fois** : un artefact (image) identifié par le **SHA**, **promu** de recette en production, jamais reconstruit.
- Stratégies : *recreate* (coupure), *rolling* (progressif), *blue-green* (bascule et retour instantanés), *canary* (petit pourcentage), *shadow* (trafic dupliqué, réponses ignorées).
- Le **rollback** se prévoit avant le déploiement.

## Secrets et chaîne d'approvisionnement

- Jamais dans Git ; secrets chiffrés du dépôt ou coffre ; **OIDC** plutôt que des clés longue durée vers le cloud.
- Une fuite = **révocation** immédiate (le retrait du commit ne suffit pas).
- `permissions:` minimales, actions tierces **épinglées par SHA**, prudence avec `pull_request_target` (code non fiable + secrets).
- **SBOM** (inventaire des composants) et **signature** des artefacts.

::: tip
Les versions majeures des actions évoluent (`checkout@v7` à la rédaction) : laisser Dependabot proposer les mises à jour.
:::

::: quiz Auto-test — artefact
Pourquoi ne pas reconstruire l'image Docker pour la production après l'avoir testée en recette ?
- [ ] Parce que c'est plus lent
- [x] Parce qu'une reconstruction peut produire une image différente de celle qui a été testée
- [ ] Parce que GitHub l'interdit
> Dépendances mises à jour, base modifiée : seul l'artefact identifié par son SHA garantit que l'on déploie exactement ce qu'on a validé.
:::

::: culture Ressources
- [GitHub Actions](https://docs.github.com/en/actions) · [GitLab CI/CD](https://docs.gitlab.com/ci/) · [Sécuriser ses workflows](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions) · [SLSA](https://slsa.dev/)
:::
