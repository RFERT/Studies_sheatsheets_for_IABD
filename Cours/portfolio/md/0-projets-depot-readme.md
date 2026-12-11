---
title: Portfolio — choisir ses projets, un dépôt professionnel, README et notebooks
subtitle: Construire des preuves plutôt que des déclarations. Quels projets montrer, comment tenir un dépôt GitHub qu'un recruteur comprend en deux minutes, et comment rendre README et notebooks présentables.
domains: DATA, IA
tags: portfolio, projets personnels, GitHub, profil GitHub, README de profil, dépôts épinglés, structure de dépôt, pyproject, gitignore, licence, MIT, Apache, secrets, fichiers volumineux, Git LFS, DVC, README, badges, démo, quickstart, résultats, limites, notebooks, Restart and Run All, nbstripout, reproductibilité, recruteur
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Choisir trois à six projets qui démontrent des compétences recherchées (de bout en bout, mesurés, originaux) ; structurer un dépôt professionnel (arborescence, dépendances, licence, pas de secrets ni de données lourdes) ; écrire un README qui donne envie et permet de lancer le projet ; rendre un notebook lisible et réexécutable ; auditer automatiquement un dépôt.
---

::: goal Prérequis
- [[Cours/git/Index Git|Git]] ; utile : [[Cours/documentation/Index Documentation|Documentation]] et [[Cours/environnement-dev/Index Environnement de dev|Environnement de dev]].
:::

## 1. Pourquoi un portfolio ?

Sur un CV, « maîtrise de Python, Spark et scikit-learn » est une **déclaration** que des centaines de candidats écrivent. Un dépôt qui ingère de vraies données, entraîne un modèle, le compare à une baseline et le déploie est une **preuve**. Pour un profil junior ou en alternance, les projets personnels comblent le manque d'expérience professionnelle et fournissent la matière des entretiens (voir le cours Préparation aux entretiens).

Le recruteur passe **peu de temps** sur un dépôt : il lit le titre, la première phrase et la démo, regarde éventuellement la structure et un fichier de code. Le portfolio doit donc être **lisible en deux minutes** et **solide si l'on creuse**.

## 2. Choisir les bons projets

### Les critères

| Critère | Faible | Fort |
| --- | --- | --- |
| **données** | jeu d'école (Titanic, Iris, MNIST) | données réelles, collectées ou ouvertes (data.gouv.fr, API publiques), avec leurs défauts |
| **périmètre** | un notebook d'entraînement | de bout en bout : ingestion, nettoyage, modèle, évaluation, mise à disposition |
| **mesure** | « 98 % d'accuracy » sans contexte | métrique justifiée, comparaison à une baseline, analyse des erreurs |
| **originalité** | tutoriel recopié | question personnelle, angle ou jeu de données peu exploités |
| **finition** | code mort, pas de README | README, tests, environnement reproductible, démo |
| **pertinence** | sans lien avec le poste visé | aligné sur l'offre (data engineering, ML, analyse) |

**La qualité prime sur la quantité** : trois projets finis valent mieux que quinze dépôts abandonnés. GitHub permet d'**épingler jusqu'à six** dépôts sur son profil : ce sont eux que l'on soigne.

### Un trio équilibré pour un profil IABD

1. **Un projet data engineering** : un pipeline planifié qui collecte des données publiques (horaires de transport, qualité de l'air, prix de l'énergie), les transforme et les stocke, avec orchestration, tests de qualité des données et tableau de bord (voir les cours Airflow et Docker).
2. **Un projet machine learning de bout en bout** : un problème concret, une baseline, un modèle validé correctement, une API ou une démo en ligne, un suivi des expériences (voir les cours Machine Learning et MLOps).
3. **Un projet qui montre une spécialité ou une curiosité** : un système de questions-réponses sur des documents, de la vision par ordinateur embarquée, une contribution à un projet open source, une visualisation interactive.

::: tip Contribuer à l'open source
Une contribution acceptée dans un projet reconnu (correction de documentation, test, petit correctif) montre qu'on sait lire du code existant, respecter des conventions et collaborer via les revues de code. Commencer par les tickets étiquetés `good first issue`.
:::

## 3. Un dépôt professionnel

### L'arborescence

```text
qualite-air-lyon/
├── README.md               ← la vitrine
├── LICENSE                 ← MIT ou Apache-2.0 pour un projet ouvert
├── pyproject.toml          ← dépendances et métadonnées (ou requirements.txt)
├── .gitignore              ← .venv/, __pycache__/, data/, .env
├── .env.example            ← les variables attendues, SANS valeurs secrètes
├── .github/workflows/ci.yml← tests et lint à chaque push
├── src/qualite_air/        ← le code importable (collecte, transformation, modèle)
├── tests/                  ← tests automatisés
├── notebooks/              ← exploration, numérotée : 01-exploration.ipynb…
├── docs/                   ← captures, schéma d'architecture
└── Makefile                ← make install / make test / make run
```

### Les règles d'hygiène

- **Aucun secret** dans l'historique : clés d'API dans un `.env` ignoré par Git, et un `.env.example` documenté. Une clé poussée par erreur doit être **révoquée**, car la supprimer dans un nouveau commit ne l'efface pas de l'historique (voir le cours Sécurité applicative).
- **Pas de données volumineuses** : GitHub avertit au-delà de 50 Mio par fichier et **bloque au-delà de 100 Mio**. On fournit un script de téléchargement, ou on utilise Git LFS ou DVC (voir le cours MLOps).
- **Des commits lisibles** : messages explicites (« ajoute la validation temporelle », pas « fix » ou « wip »), une branche par fonctionnalité.
- **Une licence** : sans licence, le code reste par défaut protégé par le droit d'auteur et personne ne peut légalement le réutiliser. [choosealicense.com](https://choosealicense.com/) aide à choisir.
- **Le README de profil** : un dépôt public portant **exactement le nom de son compte** et contenant un `README.md` s'affiche en haut du profil GitHub. On y met trois lignes de présentation, la pile technique et des liens vers les projets phares.

### Auditer un dépôt automatiquement

```python
import re
import tempfile
from pathlib import Path

MOTIF_SECRET = re.compile(r"(api[_-]?key|secret|password|token)\s*[=:]\s*['\"]?[A-Za-z0-9_\-]{12,}", re.I)
LIMITE_GITHUB = 100 * 1024 * 1024            # GitHub refuse les fichiers de plus de 100 Mio

def auditer(racine: Path) -> list[str]:
    remarques = []
    for fichier, conseil in [("README.md", "ajouter un README"), ("LICENSE", "choisir une licence"),
                             (".gitignore", "ajouter un .gitignore")]:
        if not (racine / fichier).exists():
            remarques.append(f"manque {fichier} : {conseil}")
    if not any((racine / f).exists() for f in ("pyproject.toml", "requirements.txt")):
        remarques.append("dépendances non déclarées (pyproject.toml ou requirements.txt)")
    if not (racine / "tests").is_dir():
        remarques.append("aucun dossier tests/")
    if not (racine / ".github" / "workflows").is_dir():
        remarques.append("pas d'intégration continue (.github/workflows)")
    readme = racine / "README.md"
    if readme.exists():
        texte = readme.read_text(encoding="utf-8")
        for section in ("install", "résultat"):
            if section not in texte.lower():
                remarques.append(f"README : pas de section contenant « {section} »")
    for f in racine.rglob("*"):
        if f.is_file() and ".git" not in f.parts:
            if f.stat().st_size > LIMITE_GITHUB:
                remarques.append(f"fichier trop lourd pour GitHub : {f.name}")
            elif f.suffix in {".py", ".env", ".yml", ".yaml", ".toml", ".cfg"}:
                if MOTIF_SECRET.search(f.read_text(encoding="utf-8", errors="ignore")):
                    remarques.append(f"secret probable dans {f.relative_to(racine)}")
    return remarques

with tempfile.TemporaryDirectory() as dossier:
    racine = Path(dossier)
    (racine / "README.md").write_text("# Qualité de l'air\n\n## Installation\npip install -e .\n", encoding="utf-8")
    (racine / "pyproject.toml").write_text("[project]\nname = 'qualite-air'\n", encoding="utf-8")
    (racine / "src").mkdir()
    (racine / "src" / "config.py").write_text("API_KEY = 'sk_live_4f9a8b7c6d5e4f3a'\n", encoding="utf-8")
    for remarque in auditer(racine):
        print("-", remarque)
```

## 4. Le README, la vitrine du projet

Le README répond, **dans cet ordre**, aux questions du lecteur pressé puis du lecteur curieux : *quoi ? ça marche ? comment le lancer ? comment ça marche ? quelles limites ?*

~~~markdown
# 🌫️ Prévision de la qualité de l'air à Lyon

Prévoit l'indice ATMO du lendemain par quartier à partir des mesures horaires et de la météo,
avec une erreur absolue moyenne de 0,41 point contre 0,78 pour la baseline « comme aujourd'hui ».

![CI](https://github.com/<compte>/qualite-air-lyon/actions/workflows/ci.yml/badge.svg)

**Démo en ligne** : <lien> · ![aperçu](docs/demo.gif)

## Le problème
Pourquoi c'est utile, pour qui, quelle décision la prévision éclaire.

## Résultats
| Modèle | MAE | Remarque |
| --- | --- | --- |
| Baseline (valeur du jour) | 0,78 | |
| Gradient boosting | **0,41** | validation temporelle sur 2025 |

## Lancer le projet
```bash
git clone https://github.com/<compte>/qualite-air-lyon && cd qualite-air-lyon
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
make data && make train && make app
```

## Architecture
Schéma : collecte (API) → stockage (Parquet) → features → modèle → API → démo.

## Données
Sources, licences, période, nettoyages effectués.

## Limites et pistes
Pas de données de trafic ; épisodes de pollution rares sous-représentés ; prochaine étape : …

## Licence
MIT
~~~

| Faire | Éviter |
| --- | --- |
| une phrase qui dit **quoi** et le **résultat chiffré** | un titre seul, ou « projet de cours » |
| une démo visible (lien, GIF, capture) | obliger à installer pour voir quelque chose |
| des commandes **copiables** et testées sur une machine propre | « installez les dépendances » sans préciser lesquelles |
| la baseline à côté du résultat | un score isolé, sans comparaison |
| les **limites** assumées | survendre ; le recruteur creusera |
| citer ses sources et sa contribution dans un travail d'équipe | laisser croire qu'on a tout fait seul |

## 5. Des notebooks présentables

Le notebook est parfait pour **explorer et raconter**, mauvais pour **industrialiser**. Pour un portfolio :

- **Redémarrer et tout réexécuter** (*Restart & Run All*) avant de publier : les cellules doivent s'exécuter **dans l'ordre**, sans dépendre d'un état caché. Les compteurs d'exécution 1, 2, 3… en sont le signe visible.
- **Raconter** : des cellules Markdown expliquent la question, chaque étape et la conclusion. Un graphique sans phrase d'interprétation n'apporte rien (voir le cours Storytelling).
- **Déplacer le code réutilisable** dans `src/`, et l'importer : le notebook reste court et le code est testable.
- **Maîtriser les sorties** : garder les graphiques utiles à la lecture, supprimer les sorties énormes (tableaux de milliers de lignes) ; `nbstripout` peut retirer automatiquement les sorties avant chaque commit pour les notebooks de travail.
- **Fixer les graines** aléatoires et les versions des bibliothèques pour que les chiffres soient reproductibles.
- GitHub affiche directement les notebooks ; pour les gros fichiers, le rendu peut échouer : on publie alors une version HTML ou on réduit les sorties.

::: quiz Quiz 1.1 — Choisir ses projets
Lequel de ces projets a le plus de valeur dans un portfolio de data engineer junior ?

- [ ] Un notebook qui reproduit un tutoriel de classification sur le jeu Titanic
- [ ] Quinze dépôts d'exercices de cours sans README
- [x] Un pipeline planifié qui collecte des données publiques réelles, les teste, les stocke et alimente un tableau de bord, avec README et démo
- [ ] Un dépôt privé contenant un excellent projet
  > Il démontre les compétences du poste visé de bout en bout, sur des données réelles, avec une finition visible. Le jeu Titanic est vu des milliers de fois, les exercices sans README ne se lisent pas, et un dépôt privé est invisible pour le recruteur.
:::

::: quiz Quiz 1.2 — Hygiène du dépôt
Tu as poussé par erreur une clé d'API dans `config.py`. Que dois-tu faire en priorité ?

- [ ] Supprimer la ligne et faire un nouveau commit
- [x] Révoquer la clé auprès du fournisseur et en générer une nouvelle, puis la sortir du code (variable d'environnement) et nettoyer l'historique si nécessaire
- [ ] Rendre le dépôt privé, ce qui suffit
- [ ] Rien, personne ne lit les anciens commits
  > La clé reste dans l'historique Git, et des robots parcourent GitHub à la recherche de secrets en quelques minutes. Seule la révocation la rend inutilisable. Passer le dépôt en privé n'efface pas les copies éventuelles.
:::

::: quiz Quiz 1.3 — Le README
Quelle première phrase de README est la plus efficace ?

- [ ] « Projet réalisé dans le cadre du module de machine learning. »
- [ ] « Ce dépôt contient du code Python. »
- [x] « Prévoit la demande horaire de vélos par station avec une erreur moyenne 35 % plus faible que la baseline saisonnière. »
- [ ] « Bienvenue sur mon super projet ! »
  > Elle dit en une phrase ce que fait le projet et ce qu'il obtient, mesuré par rapport à une référence. Les autres n'apprennent rien au lecteur pressé.
:::

::: exo Exercice 1 — Réécrire un README
Voici le README d'un projet : « # projet_final_v3 — Projet de ML. Lancer main.py. Le modèle marche bien (accuracy 97 %). » Le projet prédit la résiliation d'abonnements d'une salle de sport (5 % de résiliations) avec un gradient boosting, et une application Streamlit permet d'explorer les prédictions. Liste les problèmes, puis propose le plan détaillé d'un meilleur README.
?? Voir la solution
**Problèmes** :
1. Le nom `projet_final_v3` et le titre ne disent rien du sujet.
2. « Lancer main.py » ne dit ni comment installer, ni avec quelle version de Python, ni où sont les données.
3. **L'accuracy de 97 % est trompeuse** : avec 5 % de résiliations, prédire « personne ne résilie » donne 95 %. Le score doit être accompagné d'une métrique adaptée (rappel et précision sur la classe résiliation, aire sous la courbe précision-rappel) et d'une baseline.
4. Pas de démo, pas de limites, pas de licence, pas de source des données.

**Plan proposé** :
- **Titre** : « Prédire les résiliations d'une salle de sport » (et renommer le dépôt `prediction-resiliation-salle`).
- **Phrase d'accroche** : « Identifie chaque mois les 10 % d'abonnés les plus à risque ; ce groupe contient 62 % des résiliations réelles, contre 10 % pour un tirage au hasard » (chiffres issus de l'évaluation réelle).
- **Démo** : lien vers l'application Streamlit et capture animée.
- **Résultats** : tableau baseline (règle « pas venu depuis 3 semaines ») contre modèle, avec rappel, précision et aire sous la courbe précision-rappel ; validation temporelle.
- **Lancer le projet** : création de l'environnement virtuel, installation, téléchargement ou génération des données, entraînement, lancement de l'application.
- **Données** : origine (synthétiques ? anonymisées ?), période, variables.
- **Architecture** et **structure du dépôt**.
- **Limites** : déséquilibre des classes, données d'une seule salle, absence de facteurs externes.
- **Licence**.
:::

::: culture Repères
- **2001** : Fernando Pérez crée IPython ; **2014** : le projet Jupyter naît d'IPython pour devenir indépendant du langage (Julia, Python, R).
- **2008** : lancement de GitHub, qui fait du dépôt public une vitrine professionnelle pour les développeurs.
- **2010** : création de Kaggle, dont les compétitions et les notebooks publics deviennent un portfolio pour les data scientists.
- **Juillet 2020** : GitHub introduit le README de profil (dépôt portant le nom du compte).

Ressources : [GitHub : README de profil](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme), [GitHub : fichiers volumineux](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github), [choosealicense.com](https://choosealicense.com/), [Make a README](https://www.makeareadme.com/), [nbstripout](https://github.com/kynan/nbstripout).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Pourquoi | une preuve vaut mieux qu'une déclaration ; lisible en deux minutes, solide si l'on creuse |
| Projets | données réelles, de bout en bout, mesurés contre une baseline, originaux, finis ; trois à six projets épinglés |
| Dépôt | arborescence claire, dépendances, licence, `.gitignore`, CI, aucun secret, pas de fichier de plus de 100 Mio |
| README | quoi et résultat chiffré, démo, résultats avec baseline, commandes copiables, architecture, données, limites |
| Notebooks | réexécutables dans l'ordre, narration, code réutilisable dans `src/`, sorties maîtrisées, graines fixées |

## 🔗 Voir aussi

- **Matière** : [[Cours/portfolio/Index Portfolio|Index Portfolio & projets perso]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/portfolio/md/1-publier-raconter|Publier ses démos et raconter ses projets]]
- **Liens** : [[Cours/git/Index Git|Git]] · [[Cours/documentation/Index Documentation|Documentation]] · [[Cours/entretiens/Index Entretiens|Préparation aux entretiens]] · [[Cours/storytelling/Index Storytelling|Storytelling]]
