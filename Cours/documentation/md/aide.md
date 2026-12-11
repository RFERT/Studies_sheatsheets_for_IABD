---
title: Antisèche Documentation
subtitle: Diátaxis, README, docstrings, doctest, Sphinx et MkDocs, Mermaid, C4, ADR, OpenAPI, CHANGELOG et CONTRIBUTING — l'essentiel sur une page.
domains: DATA, IA
tags: documentation, Diátaxis, tutoriel, guide, référence, explication, README, démarrage rapide, docstring, Google style, NumPy style, doctest, Sphinx, autodoc, MkDocs, mkdocstrings, Read the Docs, docs-as-code, Mermaid, C4, ADR, OpenAPI, Swagger, CHANGELOG, Keep a Changelog, CONTRIBUTING
niveau: Révision express
---

Fiche de révision des deux modules : README, docstrings et génération, puis schémas, décisions et API.

## Diátaxis : quatre besoins

| Type | Le lecteur veut… | Forme |
| --- | --- | --- |
| **tutoriel** | apprendre | parcours guidé qui réussit |
| **guide pratique** | résoudre une tâche | recette ciblée |
| **référence** | vérifier un détail | exhaustif, sec, généré si possible |
| **explication** | comprendre le pourquoi | discussion, contexte, choix |

Ne pas mélanger : un tutoriel qui digresse perd le débutant, une référence bavarde ralentit l'expert.

## Le README

Quoi (une phrase) → **démarrage rapide copiable** → exemple d'utilisation → configuration → données → structure → contribuer → licence. Court, **exact**, mis à jour **dans la même PR** que le code.

## Docstrings

Le **contrat** pour l'appelant : paramètres (avec **unités**), retour, exceptions, choix non évidents. Un style unique (**Google** ou **NumPy**), types dans les annotations.

```python
def taux_conversion(conversions: int, visites: int) -> float:
    """Calcule le taux de conversion d'une page.

    Args:
        conversions: nombre d'achats sur la période.
        visites: nombre de sessions sur la même période.

    Returns:
        Taux entre 0 et 1.

    Raises:
        ValueError: si ``visites`` vaut 0 ou si ``conversions > visites``.

    Example:
        >>> taux_conversion(30, 1200)
        0.025
    """
    if visites == 0 or conversions > visites:
        raise ValueError("valeurs incohérentes")
    return conversions / visites

import doctest
print(doctest.run_docstring_examples(taux_conversion, {"taux_conversion": taux_conversion}, verbose=False) or "doctest OK")
```

**doctest** : les exemples sont exécutés en CI (`pytest --doctest-modules`) ; éviter les sorties non déterministes.

## Générer et publier

**Sphinx** (autodoc + napoleon) ou **MkDocs Material** + mkdocstrings ; build `--strict` en CI (avertissement = échec) ; publication sur GitHub Pages ou Read the Docs. **Docs-as-code** : la doc vit dans le dépôt, relue en PR.

## Schémas en texte : Mermaid

```text
flowchart LR
    A[API source] --> B[Ingestion] --> C[(Data lake)] --> D[Transformations] --> E[Tableau de bord]
```

Diagrammes `flowchart`, `sequenceDiagram`, `erDiagram`, versionnés et relus avec le code. Rendu par GitHub, GitLab et Obsidian (pas par ce site).

**Modèle C4** : contexte → conteneurs → composants → code ; les niveaux 1 et 2 sont les plus utiles.

## ADR

Un fichier par décision : **contexte**, **options envisagées**, **décision**, **conséquences** (+ et −). Jamais réécrit : remplacé par un nouvel ADR qui le rend obsolète.

## OpenAPI

Standard de description des API HTTP. FastAPI génère `/openapi.json`, `/docs` (Swagger UI) et `/redoc` ; enrichir avec descriptions, exemples, contraintes et réponses d'erreur. Versionner le schéma et détecter les **ruptures** en CI.

## CHANGELOG et CONTRIBUTING

- **CHANGELOG** (format Keep a Changelog) pour les **utilisateurs** : section `[Non publié]`, puis une section par version datée avec *Ajouté*, *Modifié*, *Déprécié*, *Supprimé*, *Corrigé*, *Sécurité*.
- **CONTRIBUTING** pour les **contributeurs** : installation de dev, tests, conventions, processus de PR.

::: quiz Auto-test — Diátaxis
Une page « Liste complète des paramètres de `train()` avec types et valeurs par défaut » est…
- [ ] un tutoriel
- [ ] une explication
- [x] une référence
> Elle sert à vérifier un détail précis ; idéalement générée depuis les docstrings.
:::

::: culture Ressources
- [Diátaxis](https://diataxis.fr/) · [Sphinx](https://www.sphinx-doc.org/) · [MkDocs Material](https://squidfunk.github.io/mkdocs-material/) · [Mermaid](https://mermaid.js.org/) · [C4 model](https://c4model.com/) · [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/)
:::
