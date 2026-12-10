---
title: Revue de code — conventions d'équipe et automatisation
subtitle: Commits, branches et style partagés, et des garde-fous automatiques (pre-commit, CI, protections de branche, CODEOWNERS) pour que la revue humaine se concentre sur l'essentiel.
domains: DATA, IA
tags: revue de code, Conventional Commits, messages de commit, SemVer, branches, trunk-based, GitFlow, nommage des branches, style, EditorConfig, pre-commit, hook commit-msg, CI, protection de branche, rulesets, CODEOWNERS, modèle de PR, Dependabot, squash merge
niveau: Intermédiaire
duree: 65 min
objectifs: Écrire des messages de commit conventionnels et comprendre leur lien avec SemVer ; choisir une stratégie de branches (trunk-based ou GitFlow) et une convention de nommage ; partager le style (EditorConfig, formatter) ; automatiser les contrôles (pre-commit, CI requise, protections de branche, CODEOWNERS, modèles de PR, Dependabot) ; écrire un hook commit-msg.
---

::: goal Prérequis
- [[Cours/revue-de-code/md/0-objectifs-pr-commentaires|Module 1]] : objectifs de la revue, pull requests, commentaires.
- [[Cours/cicd/Index CI-CD|CI/CD]] (GitHub Actions) et [[Cours/clean-code/md/1-solid-erreurs-outils|ruff et pre-commit]].
:::

## 1. Des messages de commit utiles

Un historique Git se lit lors d'un débogage (`git log`, `git blame`, `git bisect`) : chaque message doit dire **quoi** et **pourquoi**.

```text
fix(features): éviter la division par zéro du panier moyen

Un client sans commande faisait échouer le job nocturne (ticket DATA-142).
panier_moyen renvoie désormais None ; le rapport affiche « — ».

Refs: DATA-142
```

Règles classiques (Chris Beams, *How to Write a Git Commit Message*) : une ligne de résumé d'environ 50 caractères (au plus 72), à l'impératif ou à l'infinitif, sans point final ; une ligne vide ; un corps qui explique le **pourquoi**, coupé à 72 colonnes.

### Conventional Commits

La spécification **Conventional Commits** structure la première ligne : `type(portée optionnelle)!: description`.

| Type | Usage | Effet en SemVer |
| --- | --- | --- |
| `feat` | nouvelle fonctionnalité | version **mineure** (1.**3**.0) |
| `fix` | correction de bug | version **corrective** (1.2.**1**) |
| `docs`, `test`, `refactor`, `perf`, `style`, `build`, `ci`, `chore` | le reste | aucune publication en soi |
| `!` après le type, ou pied `BREAKING CHANGE:` | changement **incompatible** | version **majeure** (**2**.0.0) |

Le **versionnement sémantique** (SemVer, `MAJEUR.MINEUR.CORRECTIF`) promet aux utilisateurs d'une bibliothèque qu'une version mineure ou corrective ne casse rien. Avec des commits conventionnels, des outils (semantic-release, release-please, commitizen) calculent la version suivante et génèrent le **changelog** automatiquement.

```python
import re

MOTIF = re.compile(
    r"^(?P<type>feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)"
    r"(?:\((?P<portee>[a-z0-9-]+)\))?(?P<rupture>!)?: (?P<description>\S.{0,70})$"
)

def verifier(message: str) -> list[str]:
    lignes = message.splitlines()
    erreurs = []
    if not lignes or not MOTIF.match(lignes[0]):
        erreurs.append("1re ligne : « type(portée)!: description » (≤ 72 caractères au total)")
    if len(lignes) > 1 and lignes[1].strip():
        erreurs.append("la 2e ligne doit être vide")
    return erreurs

def prochaine_version(version: str, messages: list[str]) -> str:
    majeur, mineur, correctif = map(int, version.split("."))
    entetes = [m.splitlines()[0] for m in messages]
    if any(MOTIF.match(e) and MOTIF.match(e)["rupture"] for e in entetes) or any("BREAKING CHANGE:" in m for m in messages):
        return f"{majeur + 1}.0.0"
    if any(e.startswith("feat") for e in entetes):
        return f"{majeur}.{mineur + 1}.0"
    if any(e.startswith("fix") for e in entetes):
        return f"{majeur}.{mineur}.{correctif + 1}"
    return version

for m in ["fix(features): éviter la division par zéro", "Corrigé le bug", "feat!: nouveau format de sortie"]:
    print(f"{m!r:48} → {verifier(m) or 'OK'}")
print(prochaine_version("1.4.2", ["fix: a", "docs: b"]), prochaine_version("1.4.2", ["feat(api): c", "fix: d"]),
      prochaine_version("1.4.2", ["feat!: e"]))       # 1.4.3 1.5.0 2.0.0
```

## 2. Branches et fusion

| Stratégie | Principe | Adaptée à |
| --- | --- | --- |
| **Trunk-based** | branches **courtes** (quelques heures à 2 jours) fusionnées dans `main`, toujours déployable ; fonctionnalités inachevées derrière des *feature flags* | équipes qui livrent en continu, services web, pipelines data |
| **GitHub flow** | une branche par sujet, PR, revue, fusion dans `main`, déploiement | la plupart des projets |
| **GitFlow** | `main`, `develop`, branches `feature/`, `release/`, `hotfix/` | logiciels livrés en versions (applications installées), plusieurs versions maintenues |

Plus une branche vit longtemps, plus la fusion est douloureuse (conflits, intégration tardive). Les études du programme DORA associent les équipes les plus performantes à des branches courtes et à une intégration fréquente.

Conventions de nommage courantes : `feat/DATA-142-panier-moyen`, `fix/…`, `docs/…` (type, ticket, description courte, sans espace ni accent).

| Mode de fusion | Historique | Quand |
| --- | --- | --- |
| **merge commit** | conserve tous les commits + un commit de fusion | historique complet voulu |
| **squash and merge** | **un** commit par PR sur `main` (le titre de PR devient le message) | PR avec des commits « wip », « fix typo » ; historique lisible |
| **rebase and merge** | commits rejoués linéairement | commits déjà propres et atomiques |

## 3. Partager le style

Le style ne doit **jamais** être un sujet de revue : il est décidé **une fois** et appliqué par des outils.

```ini
# .editorconfig : réglages de base respectés par la plupart des éditeurs
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 4

[*.{yml,yaml,json,js,css,html}]
indent_size = 2

[*.md]
trim_trailing_whitespace = false
```

Pour Python : `ruff format` et `ruff check` configurés dans `pyproject.toml` ; pour les fins de ligne dans un dépôt partagé entre Windows et Linux, un fichier `.gitattributes` (`* text=auto eol=lf`, et `*.ps1 text eol=crlf` si nécessaire).

## 4. Automatiser les garde-fous

```text
 poste du développeur              GitHub                                     main
 ───────────────────────          ────────────────────────────────────       ─────
 pre-commit (format, lint,   →    PR → CI requise (tests, lint, types,   →   fusion
 secrets, commit-msg)              sécurité) + revue CODEOWNERS              (squash)
                                   + modèle de description
```

### Hooks pre-commit, y compris pour le message

```yaml
# .pre-commit-config.yaml (extrait)
default_install_hook_types: [pre-commit, commit-msg]
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.7
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format
  - repo: local
    hooks:
      - id: conventional-commit
        name: message de commit conventionnel
        entry: python scripts/verifier_commit.py
        language: system
        stages: [commit-msg]          # reçoit le chemin du fichier contenant le message
```

### Protections de branche et CI requise

Dans les paramètres du dépôt (**Settings → Rules → Rulesets**, ou les anciennes *branch protection rules*), pour `main` :

- **exiger une pull request** avant toute fusion, avec au moins **1 approbation** ;
- **invalider les approbations** si de nouveaux commits sont poussés ;
- **exiger que les vérifications de statut passent** (le job CI `tests`, le lint) ;
- **exiger que les conversations soient résolues** ;
- **interdire le force push** et la suppression de la branche ;
- éventuellement exiger la **revue des CODEOWNERS** et des commits **signés**.

```text
# .github/CODEOWNERS : qui doit relire quoi (le dernier motif correspondant l'emporte)
*                      @equipe-data
/src/features/         @alice @bob
/infra/                @equipe-plateforme
/.github/workflows/    @equipe-plateforme
*.sql                  @equipe-bi
```

### Modèle de PR et dépendances

Un fichier `.github/pull_request_template.md` pré-remplit chaque description (sections « Pourquoi / Quoi / Comment vérifier » et une checklist : tests ajoutés, documentation à jour, pas de secret, impact sur les données). **Dependabot** (ou Renovate) ouvre des PR de mise à jour des dépendances, que la CI valide :

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "pip"
    directory: "/"
    schedule:
      interval: "weekly"
    groups:
      outils-dev:
        patterns: ["pytest*", "ruff", "mypy"]
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "monthly"
```

::: tip Mesurer sans fliquer
Quelques indicateurs aident l'équipe à s'améliorer : délai avant la première revue, temps total d'une PR, taille médiane des PR, proportion de PR fusionnées sans commentaire. Ils servent à repérer un **goulot** (une seule personne qui relit tout, des PR trop grosses), jamais à classer les individus : sinon chacun optimise l'indicateur au détriment de la qualité (loi de Goodhart).
:::

::: quiz Quiz 2.1 — SemVer
Une bibliothèque est en version 2.7.3. Depuis, on a fusionné `fix: arrondi des montants`, `feat(io): lecture de Parquet` et `docs: exemples`. Quelle est la prochaine version selon Conventional Commits et SemVer ?

- [ ] 2.7.4
- [x] 2.8.0
- [ ] 3.0.0
- [ ] 2.7.3-feat
  > Le changement le plus important l'emporte : un `feat` sans rupture fait passer à la version mineure suivante et remet le correctif à 0. Il faudrait un `!` ou un pied `BREAKING CHANGE:` pour passer à 3.0.0.
:::

::: quiz Quiz 2.2 — Garde-fous
Un développeur a contourné ses hooks locaux avec `git commit --no-verify` et pousse du code non formaté. Quel mécanisme l'arrête ?

- [ ] Le hook pre-commit, qui s'exécute aussi sur GitHub
- [x] La CI requise par la règle de protection de `main` : la PR ne peut pas être fusionnée tant que la vérification échoue
- [ ] Le fichier `.editorconfig`
- [ ] CODEOWNERS
  > Les hooks locaux sont une **aide** (retour rapide) mais se contournent. La garantie vient du serveur : une vérification **obligatoire** en CI, exécutant les mêmes outils (par exemple `pre-commit run --all-files`), avant toute fusion.
:::

::: quiz Quiz 2.3 — Fusion
Une PR contient 14 commits du type « wip », « oups », « fix test ». Quelle stratégie de fusion garde un historique de `main` lisible ?

- [ ] merge commit
- [x] squash and merge, avec un titre de PR au format conventionnel
- [ ] rebase and merge
- [ ] force push sur `main`
  > Le squash produit un seul commit propre par PR, dont le message est le titre (conventionnel) de la PR. Le rebase rejouerait les 14 commits brouillons sur `main`, et le merge commit les conserverait aussi.
:::

::: exo Exercice 2 — Mettre en place les règles d'un dépôt d'équipe
Ton équipe de 5 personnes démarre un projet Python (pipeline de features + API de prédiction + Terraform). Propose les fichiers et réglages à mettre en place le premier jour, et écris le script `scripts/verifier_commit.py` appelé par le hook `commit-msg`.
?? Voir la solution
Fichiers et réglages :

1. `pyproject.toml` avec la configuration ruff et mypy ; `.editorconfig` ; `.gitattributes` (`* text=auto eol=lf`).
2. `.pre-commit-config.yaml` : ruff, fins de ligne, `check-added-large-files`, `detect-private-key`, et le hook `commit-msg` ci-dessous. Chaque membre lance `pre-commit install` une fois.
3. `.github/workflows/ci.yml` : `pre-commit run --all-files`, `pytest`, `mypy`, `terraform fmt -check` et `validate` ; ce job est marqué **requis**.
4. Ruleset sur `main` : PR obligatoire, 1 approbation (2 pour `/infra/` via CODEOWNERS), CI requise, conversations résolues, pas de force push, **squash merge** uniquement.
5. `CODEOWNERS`, `pull_request_template.md`, `dependabot.yml`.
6. Un court `CONTRIBUTING.md` qui résume tout cela (voir le cours Documentation).

```python
"""Hook commit-msg : vérifie la première ligne du message (Conventional Commits)."""
import re
import sys

MOTIF = re.compile(
    r"^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)"
    r"(\([a-z0-9-]+\))?!?: \S.{0,70}$"
)
IGNORES = ("Merge ", "Revert ", "fixup! ", "squash! ")    # messages générés par Git

def main(chemin: str) -> int:
    with open(chemin, encoding="utf-8") as f:
        lignes = [l for l in f.read().splitlines() if not l.startswith("#")]   # Git ajoute des commentaires
    premiere = lignes[0] if lignes else ""
    if premiere.startswith(IGNORES) or MOTIF.match(premiere):
        return 0
    print(f"Message refusé : {premiere!r}\n"
          "Format attendu : type(portée): description, par exemple « fix(api): valider l'âge ».\n"
          "Types : feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert.", file=sys.stderr)
    return 1

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1]))
```

Le script renvoie un code non nul pour bloquer le commit ; Git lui passe le chemin du fichier `.git/COMMIT_EDITMSG`. Pour vérifier aussi les titres de PR (qui deviennent les messages en squash merge), on ajoute une action de CI dédiée qui contrôle le titre.
:::

::: culture Repères
- **2008** : Tim Pope publie *A Note About Git Commit Messages* (résumé de 50 caractères, corps à 72 colonnes). **2010** : Vincent Driessen décrit **GitFlow** ; il ajoutera en 2020 une note recommandant des approches plus simples pour le déploiement continu.
- **2013** : Tom Preston-Werner publie **SemVer 2.0.0**. Les conventions de commit de l'équipe AngularJS inspirent **Conventional Commits** (version 1.0.0 en 2019).
- **2017** : GitHub introduit CODEOWNERS ; **2019** : Dependabot rejoint GitHub.

Ressources : [Conventional Commits (FR)](https://www.conventionalcommits.org/fr/v1.0.0/), [SemVer (FR)](https://semver.org/lang/fr/), [Chris Beams : How to Write a Git Commit Message](https://cbea.ms/git-commit/), [GitHub : rulesets](https://docs.github.com/fr/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets), [GitHub : CODEOWNERS](https://docs.github.com/fr/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners), [trunkbaseddevelopment.com](https://trunkbaseddevelopment.com/), [EditorConfig](https://editorconfig.org/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Commits | résumé court + corps qui explique le pourquoi ; Conventional Commits `type(portée)!: description` |
| SemVer | `fix` → correctif, `feat` → mineure, `!` ou `BREAKING CHANGE` → majeure ; changelog automatique |
| Branches | courtes (trunk-based ou GitHub flow) ; GitFlow pour des versions livrées ; squash merge pour un historique lisible |
| Style | EditorConfig, formatter, `.gitattributes` : jamais en revue humaine |
| Garde-fous | pre-commit (dont commit-msg) en local, CI **requise** côté serveur, rulesets, CODEOWNERS, modèle de PR, Dependabot |
| Indicateurs | délais et tailles de PR pour repérer des goulots, jamais pour juger les personnes |

## 🔗 Voir aussi

- **Matière** : [[Cours/revue-de-code/Index Revue de code|Index Revue de code]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/revue-de-code/md/0-objectifs-pr-commentaires|Objectifs, pull requests et commentaires]]
- **Liens** : [[Cours/git/Index Git|Git]] · [[Cours/cicd/Index CI-CD|CI/CD]] · [[Cours/clean-code/Index Clean code|Clean code]] · [[Cours/documentation/Index Documentation|Documentation]]
