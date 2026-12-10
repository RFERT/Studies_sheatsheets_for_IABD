---
title: Environnement de dev — environnements Python, secrets et dotfiles
subtitle: Des dépendances isolées et reproductibles, des secrets qui ne finissent jamais dans Git, et un poste de travail qu'on reconstruit en une commande.
domains: DATA, IA
tags: environnement de développement, environnement virtuel, venv, pip, requirements.txt, pip-tools, uv, uv.lock, pyproject.toml, conda, conda-forge, Miniforge, mamba, fichier de verrouillage, reproductibilité, variables d'environnement, .env, python-dotenv, pydantic-settings, secrets, gitleaks, rotation, dotfiles, chezmoi, stow, winget
niveau: Intermédiaire
duree: 75 min
objectifs: Expliquer pourquoi isoler les dépendances ; utiliser venv + pip, uv et conda à bon escient ; distinguer dépendances déclarées et verrouillées ; configurer une application par variables d'environnement ; protéger les secrets (fichier .env ignoré, scanners, rotation en cas de fuite) ; versionner ses dotfiles et automatiser l'installation de son poste.
---

::: goal Prérequis
- [[Cours/environnement-dev/md/0-vscode-debogueur-terminal|Module 1]] : VS Code et terminal.
- [[Cours/git/Index Git|Git]] et notions de [[Cours/securite-applicative/Index Sécurité applicative|sécurité applicative]].
:::

## 1. Pourquoi des environnements isolés ?

Le projet A a besoin de `pandas 1.5`, le projet B de `pandas 2.2`. Installées dans le Python du système, les deux versions s'écrasent. Pire : mettre à jour une bibliothèque pour un projet peut casser silencieusement l'autre, ou un outil du système.

Un **environnement virtuel** est un dossier qui contient son propre interpréteur (ou un lien vers lui) et ses propres paquets. Chaque projet a le sien ; rien n'est installé globalement.

Deux notions à distinguer :

| | **Dépendances déclarées** | **Dépendances verrouillées** (*lock*) |
| --- | --- | --- |
| Fichier | `pyproject.toml` (`dependencies = ["pandas>=2.2", "scikit-learn"]`) | `uv.lock`, `poetry.lock`, `requirements.txt` produit par `pip-compile` |
| Contenu | ce dont le projet a besoin, avec des **plages** de versions | la version **exacte** de **toutes** les dépendances, y compris indirectes, avec leurs empreintes |
| Rôle | dire ce qui est compatible | **reproduire** exactement le même environnement partout (collègue, CI, production) |

Sans fichier de verrouillage, `pip install pandas` installe la dernière version **du jour** : deux installations à un mois d'écart peuvent différer, et le modèle entraîné en mars ne se recharge plus en avril.

## 2. venv + pip : la base standard

```bash
python -m venv .venv                     # crée l'environnement dans le dossier du projet
source .venv/bin/activate                # Linux/macOS
# .venv\Scripts\Activate.ps1             # Windows PowerShell
python -m pip install pandas scikit-learn
python -m pip freeze > requirements.txt  # fige les versions installées (sans empreintes ni distinction directes/indirectes)
deactivate
```

- Toujours appeler `python -m pip` (et non `pip`) : on est sûr d'utiliser le pip **de l'interpréteur actif**.
- `.venv/` va dans le `.gitignore` : on versionne la **description** de l'environnement, jamais l'environnement lui-même.
- **pip-tools** sépare proprement les deux niveaux : on écrit `requirements.in` (dépendances directes) et `pip-compile` produit un `requirements.txt` verrouillé, avec `--generate-hashes` pour vérifier l'intégrité des paquets téléchargés.

## 3. uv : l'outil tout-en-un

**uv** (Astral, 2024, écrit en Rust) remplace `pip`, `pip-tools`, `venv`, `pyenv` et `pipx` par un seul outil, de 10 à 100 fois plus rapide grâce à un cache global et à la résolution parallèle.

```bash
uv python install 3.12                   # installe une version de Python (sans droits administrateur)
uv init projet-churn && cd projet-churn  # crée pyproject.toml, .python-version, structure minimale
uv add pandas scikit-learn fastapi       # ajoute à pyproject.toml ET met à jour uv.lock
uv add --dev pytest ruff mypy            # dépendances de développement (groupe dev)
uv sync                                  # crée/met à jour .venv pour qu'il corresponde exactement à uv.lock
uv run pytest                            # exécute dans l'environnement du projet, sans l'activer
uv run python -m projet.pipeline
uv lock --upgrade-package pandas         # monter une dépendance de façon contrôlée
uvx ruff check .                         # lancer un outil dans un environnement jetable (comme pipx)
```

En CI, `uv sync --locked` **échoue** si `uv.lock` ne correspond plus à `pyproject.toml` : impossible d'oublier de committer le verrouillage. Le fichier `uv.lock` est **multiplateforme** : le même fichier sert sous Windows, Linux et macOS.

## 4. conda : quand les dépendances ne sont pas que Python

pip installe des paquets **Python**. Certaines bibliothèques reposent sur des composants **natifs** complexes (CUDA et cuDNN, GDAL pour la géomatique, compilateurs, bibliothèques mathématiques). **conda** gère des paquets de **n'importe quel langage**, avec leurs bibliothèques système.

```bash
conda create -n geo -c conda-forge python=3.12 geopandas gdal
conda activate geo
conda env export --from-history > environment.yml     # dépendances déclarées (portable)
conda env create -f environment.yml
```

| Outil | Points forts | Limites |
| --- | --- | --- |
| **venv + pip** | standard, intégré à Python | pas de verrouillage complet natif, pas de gestion de versions de Python |
| **uv** | très rapide, verrouillage multiplateforme, gère les versions de Python | uniquement l'écosystème Python (PyPI) |
| **conda / mamba** | dépendances natives (CUDA, GDAL, R) | plus lent (mamba et le solveur libmamba corrigent cela), environnements volumineux |

::: warn Licence d'Anaconda
Le canal par défaut d'Anaconda (`defaults`) est soumis à des conditions commerciales : son usage est **payant** pour les organisations de plus de 200 personnes. Le canal communautaire **conda-forge**, installé par défaut avec **Miniforge**, est libre. En entreprise, vérifier la politique interne avant d'installer Anaconda. Dans tous les cas, éviter de **mélanger** pip et conda dans un même environnement sans précaution (installer d'abord tout ce qui est possible avec conda, puis pip en dernier).
:::

## 5. Configuration et variables d'environnement

Une même application tourne en local, en recette et en production, avec des bases et des clés différentes. Le principe des *Twelve-Factor Apps* : la **configuration** qui varie selon l'environnement vit dans des **variables d'environnement**, pas dans le code.

```python
import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Config:
    database_url: str
    seuil_relance: float = 0.6
    log_level: str = "INFO"

    @classmethod
    def depuis_environnement(cls, env=os.environ):
        manquantes = [v for v in ("DATABASE_URL",) if v not in env]
        if manquantes:                                       # échouer tôt, au démarrage, avec un message clair
            raise RuntimeError(f"variables d'environnement manquantes : {manquantes}")
        return cls(
            database_url=env["DATABASE_URL"],
            seuil_relance=float(env.get("SEUIL_RELANCE", cls.seuil_relance)),
            log_level=env.get("LOG_LEVEL", cls.log_level),
        )

    def __repr__(self):                                      # ne jamais afficher un secret dans les logs
        return f"Config(database_url='***', seuil_relance={self.seuil_relance}, log_level={self.log_level!r})"

cfg = Config.depuis_environnement({"DATABASE_URL": "postgresql://app:motdepasse@db/prod", "SEUIL_RELANCE": "0.7"})
print(cfg)
try:
    Config.depuis_environnement({})
except RuntimeError as e:
    print(e)
```

En développement, on garde ces variables dans un fichier **`.env`** (chargé par `python-dotenv`, par `pydantic-settings`, par `uv run --env-file .env` ou par l'option `envFile` de VS Code). **`pydantic-settings`** offre la même chose que la classe ci-dessus avec validation des types et un type `SecretStr` qui masque la valeur à l'affichage.

```text
# .env.example — versionné : documente les variables attendues, SANS valeur sensible
DATABASE_URL=postgresql://utilisateur:motdepasse@localhost:5432/churn
SEUIL_RELANCE=0.6
OPENAI_API_KEY=
```

## 6. Les secrets ne vont jamais dans Git

Clés d'API, mots de passe, jetons, clés SSH privées : un secret commité est **compromis**, même si le dépôt est privé (il est copié sur chaque poste, dans les sauvegardes, dans la CI) et surtout s'il est public : des robots parcourent GitHub en permanence et exploitent une clé cloud **en quelques minutes**.

| Mesure | Comment |
| --- | --- |
| ignorer les fichiers sensibles | `.gitignore` : `.env`, `*.pem`, `*.key`, `credentials.json`, `.venv/` |
| détecter **avant** le commit | hooks `gitleaks` ou `detect-secrets` dans pre-commit ; le hook `detect-private-key` |
| détecter côté serveur | *secret scanning* et *push protection* de GitHub (bloque un push contenant une clé reconnue) |
| stocker hors du code | gestionnaire de secrets : secrets GitHub Actions, AWS Secrets Manager, Azure Key Vault, HashiCorp Vault ; en local, le trousseau du système (`keyring`) |
| limiter les dégâts | clés à **privilèges minimaux**, expiration, une clé par usage |

::: warn En cas de fuite : révoquer d'abord
Si un secret a été poussé, la **première** action est de le **révoquer** et d'en générer un nouveau (rotation), car il faut le considérer comme connu de tous. Supprimer le fichier dans un nouveau commit ne sert à rien (il reste dans l'historique), et réécrire l'historique (`git filter-repo`, BFG) ne suffit pas non plus : les clones, forks et caches l'ont déjà. On réécrit l'historique **en plus**, pour la propreté, jamais **à la place** de la révocation.
:::

## 7. Dotfiles : un poste reproductible

Les **dotfiles** sont les fichiers de configuration de ton environnement, souvent cachés (leur nom commence par un point) : `.bashrc`, `.zshrc`, `.gitconfig`, `$PROFILE` de PowerShell, `settings.json` de VS Code, configuration de SSH (`~/.ssh/config`, **sans** les clés privées).

Les versionner dans un dépôt Git (souvent public, donc **sans secret**) permet de retrouver son environnement sur une nouvelle machine en quelques minutes et d'en garder l'historique.

```text
dotfiles/
├── git/.gitconfig
├── shell/.bashrc
├── powershell/Microsoft.PowerShell_profile.ps1
├── vscode/settings.json
├── winget-packages.json      # winget export -o winget-packages.json
└── installer.sh / installer.ps1
```

| Outil | Principe |
| --- | --- |
| **GNU Stow** | crée des liens symboliques depuis le dépôt vers `~` |
| **chezmoi** | gère modèles (différences entre machines), chiffrement des fichiers sensibles, scripts d'installation ; multiplateforme |
| **winget** / **Homebrew** | `winget export` puis `winget import` (Windows), `brew bundle dump` puis `brew bundle` (macOS) : réinstaller tous ses logiciels |
| **Settings Sync** de VS Code | synchronise réglages et extensions via un compte GitHub ou Microsoft |

```gitconfig
# ~/.gitconfig (extrait)
[user]
    name = Ada Lovelace
    email = ada@exemple.fr
[init]
    defaultBranch = main
[pull]
    rebase = true
[alias]
    lg = log --oneline --graph --decorate -20
    st = status -sb
[core]
    autocrlf = input
```

::: quiz Quiz 2.1 — Verrouillage
Pourquoi versionner `uv.lock` (ou un `requirements.txt` produit par pip-compile) en plus de `pyproject.toml` ?

- [ ] Parce que `pyproject.toml` n'est pas lu par uv
- [x] Parce que `pyproject.toml` déclare des plages compatibles, alors que le fichier de verrouillage fige les versions exactes de toutes les dépendances, indirectes comprises : l'environnement est reproductible
- [ ] Pour accélérer Git
- [ ] Parce que le fichier de verrouillage contient les secrets du projet
  > `pandas>=2.2` peut désigner 2.2.0 aujourd'hui et une version plus récente demain. Le verrou garantit que le poste du collègue, la CI et la production exécutent exactement les mêmes versions. Pour une **bibliothèque** publiée sur PyPI, on garde en revanche des plages larges dans `pyproject.toml`, pour ne pas bloquer les projets qui l'utilisent.
:::

::: quiz Quiz 2.2 — Secret poussé
Tu t'aperçois qu'une clé d'API a été poussée sur un dépôt GitHub public il y a dix minutes. Quelle est la première action ?

- [ ] Supprimer le fichier et pousser un nouveau commit
- [ ] Rendre le dépôt privé
- [x] Révoquer la clé chez le fournisseur et en générer une nouvelle, puis nettoyer l'historique et ajouter un scanner de secrets
- [ ] Réécrire l'historique avec `git filter-repo` et forcer le push
  > La clé est déjà potentiellement copiée par des robots. Seule la **révocation** la rend inutilisable. Le reste (nettoyage, rendre privé, prévention) vient ensuite.
:::

::: quiz Quiz 2.3 — conda ou uv
Pour un projet qui a besoin de GDAL (bibliothèque C de géomatique) et de PyTorch avec CUDA, sur des postes Windows et Linux hétérogènes, quel outil simplifie le plus l'installation des dépendances natives ?

- [ ] pip seul, en compilant GDAL soi-même
- [x] conda/mamba avec le canal conda-forge (éventuellement combiné à pip pour quelques paquets purement Python)
- [ ] Aucun, il faut installer les bibliothèques système à la main
- [ ] Un fichier `.env`
  > conda distribue des binaires précompilés des bibliothèques natives et de leurs dépendances, cohérents entre eux, sur toutes les plateformes. uv et pip excellent pour l'écosystème Python pur (les roues PyTorch récentes embarquent d'ailleurs CUDA), mais GDAL reste plus simple avec conda-forge.
:::

::: exo Exercice 2 — Rendre un projet reproductible et sûr
Un camarade te transmet un projet : un notebook qui commence par `!pip install pandas sklearn xgboost`, une clé d'API écrite en clair dans une cellule, et un fichier `données_clients.csv` de 300 Mo dans le dépôt. Liste, dans l'ordre, les actions à mener et les fichiers à créer.
?? Voir la solution
1. **Sécurité d'abord** : révoquer la clé d'API exposée et en créer une nouvelle (on la considère compromise, même si le dépôt est privé). Retirer `données_clients.csv` du dépôt : ce sont probablement des **données personnelles** (RGPD), qui n'ont rien à faire dans Git. Si le dépôt a été partagé, nettoyer l'historique (`git filter-repo --path données_clients.csv --invert-paths`) et prévenir les personnes concernées.
2. **Environnement** : `uv init`, puis `uv add pandas scikit-learn xgboost` (`sklearn` est un paquet PyPI **obsolète** ; le bon nom est `scikit-learn`). Committer `pyproject.toml`, `uv.lock` et `.python-version`. Supprimer les `!pip install` du notebook.
3. **Configuration** : lire la clé avec `os.environ["API_KEY"]` (ou pydantic-settings) ; créer `.env` (non versionné) et `.env.example` (versionné, sans valeur).
4. **`.gitignore`** : `.venv/`, `.env`, `data/`, `*.csv` volumineux, `.ipynb_checkpoints/`.
5. **Données** : documenter dans le README d'où elles viennent et comment y accéder (stockage partagé, DVC, entrepôt) ; fournir un petit échantillon **synthétique** pour les tests.
6. **Prévention** : `.pre-commit-config.yaml` avec `gitleaks`, `detect-private-key`, `check-added-large-files` et `nbstripout` ; activer la *push protection* de GitHub.
7. **Démarrage rapide** dans le README : `uv sync`, `cp .env.example .env`, `uv run jupyter lab`. Vérifier sur une machine propre (ou un Dev Container) que tout fonctionne.
:::

::: culture Repères
- **2007** : Ian Bicking publie **virtualenv** ; **2012** : `venv` entre dans la bibliothèque standard (Python 3.3, PEP 405). **2012** également, Continuum Analytics (future Anaconda) lance **conda**.
- **2011** : Adam Wiggins (Heroku) publie *The Twelve-Factor App*. **2016** : PEP 518 introduit `pyproject.toml`.
- **2024** : Astral publie **uv** ; PEP 751 (2025) normalise un format de fichier de verrouillage commun, `pylock.toml`.

Ressources : [Documentation uv](https://docs.astral.sh/uv/), [venv (Python)](https://docs.python.org/fr/3/library/venv.html), [conda-forge](https://conda-forge.org/), [Miniforge](https://github.com/conda-forge/miniforge), [The Twelve-Factor App : configuration](https://12factor.net/fr/config), [gitleaks](https://github.com/gitleaks/gitleaks), [GitHub : secret scanning](https://docs.github.com/fr/code-security/secret-scanning/introduction/about-secret-scanning), [chezmoi](https://www.chezmoi.io/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Isolation | un environnement par projet ; on versionne la description, jamais `.venv/` |
| Déclaré vs verrouillé | `pyproject.toml` (plages) + fichier de verrouillage (versions exactes, empreintes) |
| Outils | venv + pip (`python -m pip`), pip-tools ; **uv** (`add`, `sync`, `run`, `lock`, `--locked` en CI) ; conda-forge pour le natif |
| Configuration | variables d'environnement, validées au démarrage ; `.env` local ignoré, `.env.example` versionné ; masquer les secrets dans les logs |
| Secrets | jamais dans Git ; scanners en pre-commit et sur GitHub ; gestionnaires de secrets ; en cas de fuite : **révoquer** d'abord |
| Dotfiles | configuration versionnée sans secret ; Stow ou chezmoi ; `winget export`, Brewfile, Settings Sync |

## 🔗 Voir aussi

- **Matière** : [[Cours/environnement-dev/Index Environnement de dev|Index Environnement de dev]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/environnement-dev/md/0-vscode-debogueur-terminal|VS Code, débogueur intégré et terminal]]
- **Liens** : [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]] · [[Cours/rgpd/Index RGPD|RGPD]] · [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/cicd/Index CI-CD|CI/CD]]
