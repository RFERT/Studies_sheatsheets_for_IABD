---
title: Antisèche Revue de code
subtitle: Objectifs, pull request, relecture, commentaires, Conventional Comments, commits, Conventional Commits, SemVer, branches, style partagé et garde-fous automatiques — l'essentiel sur une page.
domains: DATA, IA
tags: revue de code, code review, pull request, merge request, description, auto-relecture, checklist, commentaires, Conventional Comments, nit, commit, Conventional Commits, SemVer, changelog, trunk-based, GitHub flow, GitFlow, squash, EditorConfig, pre-commit, protection de branche, CODEOWNERS, Dependabot
niveau: Révision express
---

Fiche de révision des deux modules : bien relire et être bien relu, puis conventions et automatisation.

## À quoi sert la revue ?

D'abord **partager la connaissance** et garder le code **maintenable**, ensuite trouver des défauts. Elle **ne remplace pas** les tests. Viser le **progrès**, pas la perfection : approuver dès que la PR améliore l'ensemble.

## Côté auteur

- PR **petite** (quelques centaines de lignes au plus), **une** intention.
- Description : **pourquoi** · **quoi** · **comment vérifier** · points d'attention ; captures ou métriques si utile.
- **Auto-relecture** avant de demander, CI **verte**.

## Côté relecteur

1. **Conception** d'abord (le bon problème, la bonne approche ?), détails ensuite.
2. Checklist : fonctionnalité, cas limites, tests, lisibilité, sécurité, performance.
3. Pièges **data/ML** : fuite de données, graines et reproductibilité, jointures qui dupliquent, métrique adaptée, données sensibles dans les notebooks ou les logs.

## Écrire de bons commentaires

Sur le **code**, pas la personne ; **actionnable** ; **argumenté** ; poser des questions plutôt qu'imposer. **Conventional Comments** :

| Préfixe | Sens |
| --- | --- |
| `praise:` | ce qui est bien fait |
| `issue (blocking):` | problème à corriger avant fusion |
| `suggestion (non-blocking):` | amélioration facultative |
| `question:` | demande de clarification |
| `nitpick:` | détail mineur |

Désaccord qui s'éternise → **passer à l'oral**, puis consigner la décision. Le style se règle par des **outils**, jamais en revue humaine.

## Messages de commit

Résumé court à l'impératif, ligne vide, **corps qui explique le pourquoi**. **Conventional Commits** : `type(portée)!: description`.

```python
import re
MOTIF = re.compile(r"^(feat|fix|docs|refactor|test|chore|perf|ci|build)(\([\w-]+\))?(!)?: .{1,72}$")
def increment(messages):
    for m in messages:
        correspondance = MOTIF.match(m)
        if "BREAKING CHANGE" in m or (correspondance and correspondance.group(3)):
            return "majeure"
    if any(m.startswith("feat") for m in messages):
        return "mineure"
    return "correctif"
for lot in (["fix(api): handle empty body"], ["feat(cv): add time split", "docs: readme"],
            ["feat(api)!: rename /predict to /v2/predictions"]):
    print(lot[0], "→", increment(lot), "| valide :", all(MOTIF.match(m) for m in lot))
```

**SemVer** `MAJEURE.MINEURE.CORRECTIF` : `fix` → correctif, `feat` → mineure, `!` ou `BREAKING CHANGE` → majeure ; changelog généré automatiquement.

## Branches et fusion

| Modèle | Quand |
| --- | --- |
| **trunk-based** / GitHub flow | branches courtes, intégration fréquente, déploiement continu |
| GitFlow | versions livrées et maintenues en parallèle |

**Squash merge** pour un historique lisible (un commit par PR).

## Garde-fous automatiques

- **EditorConfig**, formatter, `.gitattributes` (fins de ligne).
- **pre-commit** en local (y compris le hook `commit-msg`), **CI requise** côté serveur.
- Protection de branche / rulesets, **CODEOWNERS** (relecteurs automatiques), modèle de PR, **Dependabot**.
- Indicateurs (délai de revue, taille des PR) pour repérer des goulots, **jamais** pour juger les personnes.

::: quiz Auto-test — SemVer
Une version 2.4.1 reçoit `feat: add batch endpoint` et `fix: typo`. Nouvelle version ?
- [ ] 2.4.2
- [x] 2.5.0
- [ ] 3.0.0
> Une fonctionnalité rétrocompatible incrémente la mineure et remet le correctif à zéro.
:::

::: culture Ressources
- [Google : Code Review Developer Guide](https://google.github.io/eng-practices/review/) · [Conventional Comments](https://conventionalcomments.org/) · [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) · [SemVer](https://semver.org/lang/fr/)
:::
