---
title: Documentation — README, docstrings et documentation générée
subtitle: Écrire la documentation que les gens lisent vraiment, au plus près du code, et la publier automatiquement.
domains: DATA, IA
tags: documentation, README, docstrings, PEP 257, style Google, style NumPy, annotations de type, doctest, Sphinx, autodoc, napoleon, MkDocs, Material for MkDocs, mkdocstrings, Read the Docs, GitHub Pages, Diátaxis, tutoriel, guide pratique, référence, explication, docs-as-code
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Rédiger un README qui permet de démarrer en quelques minutes ; écrire des docstrings utiles (Google ou NumPy) avec annotations de type et exemples testés par doctest ; générer un site de documentation (Sphinx ou MkDocs + mkdocstrings) et le publier ; organiser une documentation selon Diátaxis.
---

::: goal Prérequis
- **Python** (fonctions, modules) et **Markdown**.
- [[Cours/git/Index Git|Git]] et notions de [[Cours/cicd/Index CI-CD|CI/CD]] pour la publication automatique.
:::

## 1. Pourquoi documenter (et pour qui)

La documentation répond aux questions que le code ne peut pas résoudre seul : **à quoi** sert ce projet, **comment** l'installer et l'utiliser, **pourquoi** il est conçu ainsi. Son premier lecteur est souvent… toi, six mois plus tard.

Le cadre **Diátaxis** (Daniele Procida) distingue quatre types de documentation, qui répondent à des besoins différents et qu'il ne faut **pas mélanger** :

| Type | Le lecteur veut… | Forme | Exemple |
| --- | --- | --- | --- |
| **Tutoriel** | **apprendre** | leçon guidée, pas à pas, qui réussit toujours | « Entraîner ton premier modèle en 10 minutes » |
| **Guide pratique** (*how-to*) | **résoudre** un problème précis | recette orientée objectif | « Comment ajouter une nouvelle source de données » |
| **Référence** | **vérifier** une information | description exhaustive et sèche | la liste des fonctions et de leurs paramètres (générée depuis les docstrings) |
| **Explication** | **comprendre** | discussion, contexte, alternatives | « Pourquoi nous utilisons Parquet plutôt que CSV » (voir les ADR au module suivant) |

Une documentation qui mélange tout (un tutoriel interrompu par des digressions théoriques et des tableaux de paramètres) n'est utile à personne.

## 2. Le README : la porte d'entrée

Le README est la page d'accueil du dépôt sur GitHub ou GitLab. En moins d'une minute, le lecteur doit savoir **ce que fait** le projet, et en quelques minutes, le **faire tourner**.

~~~markdown
# churn-predict

Prédit la probabilité de départ (churn) des clients d'un opérateur à partir de leur historique
de consommation. Sert les scores via une API FastAPI et un batch nocturne.

![CI](https://github.com/equipe/churn-predict/actions/workflows/ci.yml/badge.svg)

## Démarrage rapide

```bash
git clone https://github.com/equipe/churn-predict.git && cd churn-predict
uv sync                                  # installe les dépendances (Python 3.12)
cp .env.example .env                     # puis renseigner DATABASE_URL
uv run pytest                            # vérifier l'installation
uv run uvicorn churn.api:app --reload    # API sur http://localhost:8000/docs
```

## Utilisation

```python
from churn import charger_modele
modele = charger_modele("models/churn-v3.joblib")
modele.predict_proba(features)[:, 1]
```

## Structure

| Dossier | Contenu |
| --- | --- |
| `src/churn/` | code du package (features, modèle, API) |
| `notebooks/` | explorations (non utilisées en production) |
| `tests/` | tests unitaires et d'intégration |

## Données
Source : entrepôt `dwh.clients` (accès sur demande à l'équipe data). Aucune donnée réelle dans le dépôt ;
un échantillon synthétique est dans `data/sample.parquet`.

## Contribuer
Voir [CONTRIBUTING.md](CONTRIBUTING.md). Licence : MIT. Contact : équipe data (#data-churn).
~~~
| Section | Indispensable ? | Remarque |
| --- | --- | --- |
| description en une ou deux phrases | oui | le **quoi** et le **pour qui** |
| démarrage rapide **copiable** | oui | testé sur une machine neuve ; prérequis précis (versions) |
| exemple d'utilisation | oui | le cas le plus courant |
| configuration | souvent | variables d'environnement, avec un `.env.example` **sans** secret |
| données | en data | provenance, accès, confidentialité (RGPD), jeu d'exemple |
| structure, contribution, licence, contact | selon le projet | une licence explicite est indispensable pour un projet public |

::: warn Le README qui ment
Le pire README est celui qui est **faux** : une commande obsolète fait perdre plus de temps que l'absence de documentation. Remèdes : garder le README **court** (renvoyer vers la documentation détaillée), le mettre à jour **dans la même PR** que le code qu'il décrit (case à cocher dans le modèle de PR), et tester automatiquement les commandes quand c'est possible (la CI exécute les mêmes étapes que le démarrage rapide).
:::

## 3. Les docstrings

Une **docstring** est la chaîne littérale placée en première instruction d'un module, d'une classe ou d'une fonction (PEP 257). Elle est accessible à l'exécution (`help(f)`, `f.__doc__`), affichée par les éditeurs au survol, et extraite par les générateurs de documentation.

```python
def taux_conversion(achats: int, visites: int) -> float | None:
    """Calcule le taux de conversion d'un canal marketing.

    Le taux vaut ``achats / visites``. Un canal sans visite n'a pas de taux
    défini : on renvoie ``None`` plutôt que 0, qui laisserait croire à un
    canal inefficace.

    Args:
        achats: Nombre de commandes validées sur la période (>= 0).
        visites: Nombre de sessions sur la période (>= 0).

    Returns:
        Le taux entre 0 et 1, ou ``None`` si ``visites`` vaut 0.

    Raises:
        ValueError: Si une valeur est négative ou si ``achats > visites``.

    Examples:
        >>> taux_conversion(30, 1200)
        0.025
        >>> taux_conversion(0, 0) is None
        True
    """
    if achats < 0 or visites < 0:
        raise ValueError("les compteurs doivent être positifs")
    if achats > visites:
        raise ValueError("plus d'achats que de visites : données incohérentes")
    return None if visites == 0 else achats / visites

if __name__ == "__main__":
    import doctest
    print(doctest.testmod(verbose=False))      # TestResults(failed=0, attempted=2)
```

| Bonne pratique | Pourquoi |
| --- | --- |
| première ligne : **résumé** à l'impératif ou descriptif, qui tient sur une ligne | c'est ce qu'affichent les listes et les infobulles |
| décrire le **contrat** : sens des paramètres, unités, valeurs possibles, exceptions | le code dit *comment*, la docstring dit *quoi* et *sous quelles conditions* |
| les **types** dans les annotations, pas dans le texte | une seule source de vérité, vérifiée par mypy |
| expliquer les choix non évidents (`None` plutôt que 0) | c'est précisément ce qu'on oublie |
| des **exemples** exécutables | ils documentent **et** testent |

Les deux styles dominants en data sont le style **Google** (ci-dessus : `Args:`, `Returns:`, `Raises:`) et le style **NumPy** (sections soulignées `Parameters` / `----------`), utilisé par NumPy, pandas et scikit-learn. Le plus important est d'en **choisir un** pour tout le projet (ruff peut l'imposer avec les règles `D`, pydocstyle, et `convention = "google"`).

### doctest : des exemples qui ne mentent pas

Le module **doctest** exécute les lignes `>>>` et compare la sortie à celle écrite dans la docstring. Avec pytest : `pytest --doctest-modules src/`. Un exemple qui ne fonctionne plus fait échouer la CI : la documentation reste exacte. Doctest convient aux exemples courts et déterministes, pas aux tests complexes (sorties flottantes longues, ordre d'un `set`, horodatages).

## 4. Générer et publier la documentation

Les générateurs lisent les docstrings et les pages rédigées pour produire un **site** navigable avec recherche.

| Outil | Format des pages | Points forts |
| --- | --- | --- |
| **Sphinx** | reStructuredText (ou Markdown avec MyST) | référence de l'écosystème Python (docs de Python, NumPy, scikit-learn) ; `autodoc` + `napoleon` lisent les docstrings Google/NumPy ; renvois croisés entre projets (intersphinx) |
| **MkDocs** + **Material for MkDocs** | Markdown | simple, très beau, rapide à mettre en place ; **mkdocstrings** extrait les docstrings |

```yaml
# mkdocs.yml
site_name: churn-predict
repo_url: https://github.com/equipe/churn-predict
theme:
  name: material
  language: fr
  features: [navigation.sections, search.suggest, content.code.copy]
plugins:
  - search
  - mkdocstrings:
      handlers:
        python:
          options:
            docstring_style: google
nav:
  - Accueil: index.md
  - Tutoriel: tutoriel.md
  - Guides:
      - Ajouter une source: guides/nouvelle-source.md
  - Référence: reference.md        # contient la directive mkdocstrings du module churn.features
  - Explications: explications.md
```

```bash
pip install mkdocs-material "mkdocstrings[python]"
mkdocs serve          # aperçu local avec rechargement automatique (http://127.0.0.1:8000)
mkdocs build          # site statique dans site/
mkdocs gh-deploy      # publie sur la branche gh-pages (GitHub Pages)
```

Dans la page `reference.md`, une directive mkdocstrings (trois deux-points suivis du chemin du module, ici `churn.features`) insère la documentation de tout le module. En CI, on construit la documentation à chaque PR (pour détecter les liens cassés : `mkdocs build --strict`) et on la publie à chaque fusion sur `main`, sur GitHub Pages ou **Read the Docs**, qui héberge gratuitement la documentation des projets open source et gère plusieurs versions. Cette approche, **docs-as-code**, applique à la documentation les outils du code : Git, revue, CI.

::: quiz Quiz 1.1 — Diátaxis
Une page explique pas à pas, pour un nouvel arrivant, comment installer le projet et entraîner un premier modèle sur un jeu d'exemple. De quel type s'agit-il ?

- [x] Un tutoriel
- [ ] Un guide pratique
- [ ] Une référence
- [ ] Une explication
  > Le lecteur veut **apprendre** en faisant, avec un parcours garanti de réussir. Un guide pratique suppose qu'on sait déjà se servir du projet et qu'on cherche à résoudre un problème précis.
:::

::: quiz Quiz 1.2 — Docstring
Quelle information a le **moins** sa place dans une docstring ?

- [ ] L'unité d'un paramètre (« durée en secondes »)
- [ ] Les exceptions levées et leurs conditions
- [x] Le détail ligne par ligne de l'algorithme interne
- [ ] Un exemple d'appel
  > La docstring décrit le **contrat** vu de l'appelant. Le fonctionnement interne change au fil des refactorings et se lit dans le code (avec, si besoin, des commentaires sur le *pourquoi*).
:::

::: quiz Quiz 1.3 — doctest
Pourquoi `>>> {"b", "a"}` est-il un mauvais exemple de doctest ?

- [ ] Parce que les ensembles ne peuvent pas être affichés
- [x] Parce que l'ordre d'affichage d'un `set` de chaînes peut varier d'une exécution à l'autre (hachage aléatoire), ce qui rend le test instable
- [ ] Parce que doctest ne gère que les nombres
- [ ] Parce qu'il faut toujours utiliser `print`
  > doctest compare du **texte**. Pour un résultat non ordonné, écrire `>>> sorted(resultat)`. Même prudence avec les flottants (`round`) et les dates.
:::

::: exo Exercice 1 — Documenter une fonction de features
Écris la docstring (style Google, avec 2 exemples doctest) et les annotations de type de cette fonction, puis vérifie les exemples avec doctest.

```text
def fenetre(xs, k):
    if k <= 0:
        raise ValueError("k > 0")
    return [sum(xs[max(0, i - k + 1): i + 1]) / len(xs[max(0, i - k + 1): i + 1]) for i in range(len(xs))]
```
?? Voir la solution
```python
def moyenne_glissante(valeurs: list[float], fenetre: int) -> list[float]:
    """Calcule la moyenne glissante « vers le passé » d'une série.

    Pour chaque position ``i``, on fait la moyenne des ``fenetre`` dernières
    valeurs, position ``i`` incluse. Au début de la série, la fenêtre est
    tronquée (moyenne des valeurs disponibles) : la sortie a donc la même
    longueur que l'entrée, sans valeur manquante.

    Args:
        valeurs: Série ordonnée dans le temps (la plus ancienne en premier).
        fenetre: Nombre de valeurs moyennées, au moins 1.

    Returns:
        Une liste de même longueur que ``valeurs``.

    Raises:
        ValueError: Si ``fenetre`` est inférieure à 1.

    Examples:
        >>> moyenne_glissante([10, 20, 30, 40], 2)
        [10.0, 15.0, 25.0, 35.0]
        >>> moyenne_glissante([], 3)
        []
    """
    if fenetre < 1:
        raise ValueError("la fenêtre doit contenir au moins une valeur")
    resultat = []
    for i in range(len(valeurs)):
        tranche = valeurs[max(0, i - fenetre + 1): i + 1]
        resultat.append(sum(tranche) / len(tranche))
    return resultat

import doctest
print(doctest.run_docstring_examples(moyenne_glissante, {"moyenne_glissante": moyenne_glissante}, verbose=False) or "doctests OK")
```

Améliorations apportées au passage : des noms explicites (`moyenne_glissante`, `fenetre`), un message d'erreur clair, et surtout la documentation du **comportement en bord de série** (fenêtre tronquée), qui est exactement la question que se pose un utilisateur et qui diffère de `pandas.Series.rolling(k).mean()` (qui renvoie `NaN` au début, sauf avec `min_periods=1`).
:::

::: culture Repères
- **1984** : Donald Knuth propose la **programmation lettrée** (*literate programming*) : un programme écrit comme un document destiné aux humains.
- **2001** : PEP 257 (conventions des docstrings). **2008** : Sphinx est créé (Georg Brandl) pour la documentation de Python 2.6. **2010** : Read the Docs est fondé. **2014** : MkDocs est publié.
- **2017** : Daniele Procida présente le cadre de documentation qui deviendra **Diátaxis**.

Ressources : [Diátaxis (FR)](https://diataxis.fr/), [PEP 257](https://peps.python.org/pep-0257/), [Guide de style Google : docstrings](https://google.github.io/styleguide/pyguide.html#38-comments-and-docstrings), [numpydoc](https://numpydoc.readthedocs.io/en/latest/format.html), [Sphinx](https://www.sphinx-doc.org/), [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/), [mkdocstrings](https://mkdocstrings.github.io/), [doctest](https://docs.python.org/fr/3/library/doctest.html), [Make a README](https://www.makeareadme.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Diátaxis | tutoriel (apprendre), guide (résoudre), référence (vérifier), explication (comprendre) : ne pas mélanger |
| README | quoi + démarrage rapide copiable + exemple + configuration + données ; court, exact, mis à jour dans la même PR |
| Docstrings | contrat de l'appelant (paramètres, unités, retours, exceptions, choix non évidents) ; un style unique (Google ou NumPy) ; types en annotations |
| doctest | exemples exécutés en CI (`pytest --doctest-modules`) ; éviter les sorties non déterministes |
| Génération | Sphinx (autodoc + napoleon) ou MkDocs Material + mkdocstrings ; `--strict` en CI ; GitHub Pages ou Read the Docs ; docs-as-code |

## 🔗 Voir aussi

- **Matière** : [[Cours/documentation/Index Documentation|Index Documentation technique]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/documentation/md/1-schemas-adr-api|Schémas Mermaid, ADR et documentation d'API]]
- **Liens** : [[Cours/clean-code/Index Clean code|Clean code]] · [[Cours/tests/Index Tests|Tests]] · [[Cours/web/md/1-javascript-dom-fetch|GitHub Pages]]
