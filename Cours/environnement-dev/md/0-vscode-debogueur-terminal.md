---
title: Environnement de dev — VS Code, débogueur intégré et terminal efficace
subtitle: Maîtriser son éditeur et son terminal pour passer moins de temps à se battre avec les outils et plus à réfléchir.
domains: DATA, IA
tags: environnement de développement, productivité, VS Code, raccourcis clavier, palette de commandes, multi-curseur, extensions, settings.json, espace de travail, débogueur, launch.json, Jupyter, Remote WSL, SSH, Dev Containers, terminal, shell, alias, historique, fzf, ripgrep, profil PowerShell, bashrc
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Utiliser les raccourcis essentiels de VS Code (navigation, édition multi-curseur, refactoring) ; configurer l'éditeur au niveau utilisateur et espace de travail ; déboguer un script, des tests et un notebook avec launch.json ; travailler à distance (WSL, SSH, Dev Containers) ; rendre son terminal efficace (historique, alias, fonctions, fzf, ripgrep).
---

::: goal Prérequis
- Avoir installé VS Code et Python ; savoir ouvrir un terminal.
- [[Cours/debogage/Index Débogage|Débogage]] (notions de points d'arrêt) et [[Cours/linux/Index Linux|Linux]] (shell).
:::

## 1. Pourquoi investir dans ses outils

Un développeur passe ses journées dans deux programmes : l'**éditeur** et le **terminal**. Gagner 5 secondes sur une action répétée 200 fois par jour représente plus d'une heure par semaine. Surtout, quand l'outil se fait oublier, on garde le fil de sa **réflexion** au lieu de chercher un menu.

La règle : chaque fois qu'on répète une action pénible, on cherche le raccourci, l'extension ou l'alias qui la supprime. On progresse par petites touches, sans vouloir tout apprendre d'un coup.

## 2. VS Code : les raccourcis qui changent tout

Raccourcis de VS Code sous Windows et Linux (sur macOS, `Ctrl` devient généralement `Cmd`) :

| Action | Raccourci | Remarque |
| --- | --- | --- |
| **Palette de commandes** | `Ctrl+Shift+P` | LE raccourci à retenir : toutes les commandes, par leur nom |
| Ouvrir un fichier par son nom | `Ctrl+P` | taper quelques lettres : recherche floue |
| Aller à un symbole du fichier / du projet | `Ctrl+Shift+O` / `Ctrl+T` | fonctions, classes |
| Aller à la définition / aux références | `F12` / `Shift+F12` | aussi : `Ctrl+clic` |
| **Renommer un symbole** partout | `F2` | refactoring sûr, contrairement à un rechercher-remplacer |
| Correction rapide | `Ctrl+.` | ajouter un import, extraire une variable… |
| Rechercher dans tout le projet | `Ctrl+Shift+F` | regex possibles (voir le cours Regex) |
| Terminal intégré | `` Ctrl+` `` | |
| Commenter / décommenter | `Ctrl+/` | |
| Déplacer / dupliquer une ligne | `Alt+↑/↓` / `Shift+Alt+↑/↓` | |
| Occurrence suivante en multi-curseur | `Ctrl+D` | `Ctrl+Shift+L` : toutes les occurrences |
| Curseur supplémentaire | `Alt+clic`, `Ctrl+Alt+↑/↓` | éditer plusieurs lignes à la fois |
| Problème suivant | `F8` | erreurs de lint et de typage |
| Afficher / masquer la barre latérale | `Ctrl+B` | |
| Liste des raccourcis | `Ctrl+K Ctrl+S` | et pour les personnaliser |

::: tip Le multi-curseur, l'outil du data scientist
Transformer une liste de 30 noms de colonnes collée depuis Excel en liste Python : sélectionner les lignes, `Shift+Alt+I` (un curseur en fin de chaque ligne), `Home`, taper `"`, `End`, taper `",`. En dix secondes, sans regex ni script.
:::

### Extensions utiles en data et IA

| Extension | Apport |
| --- | --- |
| **Python** + **Pylance** (Microsoft) | exécution, complétion, typage, navigation, environnements |
| **Jupyter** | notebooks dans VS Code, avec le débogueur et le visualiseur de variables |
| **Ruff** | lint et formatage à l'enregistrement |
| **GitLens** ou la vue Git intégrée | historique et blame ligne par ligne |
| **Remote - WSL**, **Remote - SSH**, **Dev Containers** | travailler dans Linux, sur un serveur ou dans un conteneur |
| **Rainbow CSV**, **Data Wrangler** | lire et explorer des CSV et des DataFrames |
| **YAML**, **Docker**, **HashiCorp Terraform** | complétion et validation des fichiers de configuration |

Moins on installe d'extensions, plus l'éditeur reste rapide et sûr : une extension s'exécute avec tes droits, il faut donc préférer les éditeurs reconnus.

### Configurer : utilisateur ou espace de travail

Les réglages sont dans des fichiers `settings.json` (palette : « Preferences: Open User Settings (JSON) »). Les réglages d'**espace de travail** (`.vscode/settings.json` dans le dépôt) s'appliquent au projet pour toute l'équipe et l'emportent sur les réglages utilisateur.

```jsonc
// .vscode/settings.json (versionné : toute l'équipe partage les mêmes règles)
{
  "editor.formatOnSave": true,
  "editor.rulers": [100],
  "files.trimTrailingWhitespace": true,
  "files.insertFinalNewline": true,
  "[python]": {
    "editor.defaultFormatter": "charliermarsh.ruff",
    "editor.codeActionsOnSave": { "source.organizeImports": "explicit" }
  },
  "python.testing.pytestEnabled": true,
  "python.testing.pytestArgs": ["tests"],
  "files.exclude": { "**/__pycache__": true, "**/.pytest_cache": true }
}
```

Le fichier `.vscode/extensions.json` peut **recommander** des extensions aux membres de l'équipe à l'ouverture du projet.

## 3. Le débogueur intégré

Le débogueur de VS Code (voir le cours Débogage pour la méthode) se configure dans `.vscode/launch.json` :

```jsonc
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Script courant",
      "type": "debugpy",
      "request": "launch",
      "program": "${file}",
      "console": "integratedTerminal",
      "justMyCode": true
    },
    {
      "name": "Pipeline avec arguments",
      "type": "debugpy",
      "request": "launch",
      "module": "projet.pipeline",
      "args": ["--date", "2026-03-15", "--dry-run"],
      "env": { "LOG_LEVEL": "DEBUG" },
      "envFile": "${workspaceFolder}/.env",
      "cwd": "${workspaceFolder}"
    },
    {
      "name": "API FastAPI",
      "type": "debugpy",
      "request": "launch",
      "module": "uvicorn",
      "args": ["projet.api:app", "--reload"],
      "jinja": true
    }
  ]
}
```

- `"type": "debugpy"` est le débogueur Python actuel (l'ancien type `"python"` est déprécié).
- `"module"` équivaut à `python -m …`, ce qui règle la plupart des problèmes d'imports relatifs.
- `"justMyCode": false` permet d'entrer dans le code des bibliothèques (pandas, scikit-learn).
- Les **tests** se déboguent depuis la vue Tests (icône de bécher), en cliquant sur « Debug Test ».
- Dans un **notebook**, « Debug Cell » exécute la cellule pas à pas, avec l'inspecteur de variables.

## 4. Travailler ailleurs que sur sa machine

| Extension | Situation | Principe |
| --- | --- | --- |
| **WSL** | développer sous Linux depuis Windows | VS Code s'exécute sous Windows, son serveur et tes outils dans WSL ; `code .` depuis le terminal Linux |
| **Remote - SSH** | entraîner sur un serveur à GPU | l'éditeur local pilote un serveur VS Code distant : fichiers, terminal et débogueur sur la machine distante |
| **Dev Containers** | environnement identique pour toute l'équipe | le projet s'ouvre **dans** un conteneur décrit par `.devcontainer/devcontainer.json` |

```json
{
  "name": "projet-data",
  "image": "mcr.microsoft.com/devcontainers/python:3.12",
  "features": {
    "ghcr.io/devcontainers/features/docker-in-docker:2": {}
  },
  "postCreateCommand": "pip install uv && uv sync",
  "customizations": {
    "vscode": { "extensions": ["ms-python.python", "charliermarsh.ruff", "ms-toolsai.jupyter"] }
  },
  "forwardPorts": [8000]
}
```

Un nouvel arrivant clone le dépôt, choisit « Reopen in Container » et obtient en quelques minutes la bonne version de Python, les dépendances et les extensions. **GitHub Codespaces** exécute la même configuration dans le cloud.

## 5. Un terminal efficace

### L'historique

| Bash / Zsh | PowerShell (avec PSReadLine) | Effet |
| --- | --- | --- |
| `Ctrl+R` | `Ctrl+R` | recherche incrémentale dans l'historique |
| `!!` | — | relancer la dernière commande (`sudo !!`) |
| `Alt+.` | `Alt+.` | réinsérer le dernier argument de la commande précédente |
| `Ctrl+A` / `Ctrl+E` | `Home` / `End` | début / fin de ligne |
| `Ctrl+W` / `Ctrl+U` | `Ctrl+Backspace` | effacer un mot / la ligne |
| `cd -` | `cd -` (PowerShell 7) | revenir au dossier précédent |

### Alias et fonctions

```bash
# ~/.bashrc ou ~/.zshrc
alias ll='ls -lah'
alias gs='git status -sb'
alias gl='git log --oneline --graph --decorate -20'
alias venv='source .venv/bin/activate'

mkcd() { mkdir -p "$1" && cd "$1"; }                 # créer un dossier et y entrer
port() { lsof -i ":$1"; }                            # quel processus occupe ce port ?
```

```powershell
# $PROFILE (ouvrir avec : code $PROFILE)
Set-Alias -Name g -Value git
function gs { git status -sb }
function ll { Get-ChildItem -Force @args }
function mkcd([string]$Chemin) { New-Item -ItemType Directory -Force $Chemin | Out-Null; Set-Location $Chemin }
Set-PSReadLineOption -PredictionSource History        # suggestions tirées de l'historique (PSReadLine 2.1+ ; Install-Module PSReadLine sous 5.1)
```

### Des outils modernes

| Outil | Remplace | Apport |
| --- | --- | --- |
| **ripgrep** (`rg`) | `grep -r` | très rapide, respecte `.gitignore` |
| **fd** | `find` | syntaxe simple, rapide |
| **fzf** | — | recherche floue interactive pour fichiers, historique (`Ctrl+R` amélioré), branches Git |
| **bat** | `cat` | coloration syntaxique, numéros de ligne |
| **jq** | — | filtrer du JSON (voir le cours Débogage) |
| **zoxide** (`z`) | `cd` | saute vers les dossiers fréquents en tapant un fragment de nom |
| **tldr** | `man` | exemples concrets d'une commande |

Ils s'installent avec `apt`, `brew` ou `winget` (par exemple `winget install BurntSushi.ripgrep.MSVC junegunn.fzf`).

::: warn Les alias ne remplacent pas les scripts partagés
Un alias personnel ne doit jamais devenir une **étape cachée** du projet (« chez moi ça marche, j'ai un alias »). Ce dont l'équipe a besoin va dans le dépôt : un `Makefile`, un fichier `justfile`, les scripts de `pyproject.toml`, ou des tâches VS Code (`.vscode/tasks.json`).
:::

::: quiz Quiz 1.1 — Raccourcis
Tu veux renommer la fonction `calc` en `prix_commande` dans tout le projet, sans toucher aux mots `calcul` ou `calcium` présents ailleurs. Quelle méthode est la plus sûre ?

- [ ] `Ctrl+H`, remplacer `calc` par `prix_commande`
- [x] Placer le curseur sur `calc` et appuyer sur `F2` (Rename Symbol)
- [ ] `Ctrl+D` plusieurs fois
- [ ] Modifier chaque fichier à la main
  > `F2` utilise l'analyse du langage (Pylance) : seules les références au **symbole** sont renommées, dans tous les fichiers, imports compris. Un rechercher-remplacer textuel toucherait aussi `calcul` et `calcium`.
:::

::: quiz Quiz 1.2 — Configuration
Où placer le réglage « formater avec ruff à l'enregistrement » pour qu'il s'applique à toute l'équipe sur ce projet ?

- [ ] Dans les réglages utilisateur de chacun
- [x] Dans `.vscode/settings.json`, versionné dans le dépôt
- [ ] Dans `launch.json`
- [ ] Dans `$PROFILE`
  > Les réglages d'espace de travail accompagnent le projet et l'emportent sur les réglages utilisateur. On complète avec `.vscode/extensions.json` pour recommander l'extension Ruff, et avec pre-commit et la CI, qui garantissent le format même pour les autres éditeurs.
:::

::: quiz Quiz 1.3 — Débogage
Un script lancé avec « Run Python File » échoue avec `ModuleNotFoundError: No module named 'projet'`, alors que `python -m projet.pipeline` fonctionne en terminal. Quel réglage de `launch.json` corrige le plus proprement le problème ?

- [ ] `"justMyCode": false`
- [x] Lancer avec `"module": "projet.pipeline"` (et `"cwd": "${workspaceFolder}"`) au lieu de `"program"`
- [ ] Ajouter `"console": "externalTerminal"`
- [ ] Désinstaller Pylance
  > `python chemin/vers/fichier.py` met le **dossier du fichier** dans le chemin d'import, alors que `python -m paquet.module` part du dossier courant et respecte la structure du paquet. `"module"` reproduit exactement la commande qui fonctionne.
:::

::: exo Exercice 1 — Préparer un dépôt pour l'équipe
Ton équipe démarre un projet FastAPI + pandas. Propose le contenu des fichiers `.vscode/extensions.json`, `.vscode/settings.json` (formatage, tests) et `.vscode/launch.json` (une configuration « API » et une « tests »), en justifiant ce qui est versionné et ce qui ne l'est pas.
?? Voir la solution
`.vscode/extensions.json` (recommandations affichées à l'ouverture du projet) :

```json
{
  "recommendations": ["ms-python.python", "ms-python.vscode-pylance", "charliermarsh.ruff", "ms-toolsai.jupyter"]
}
```

`.vscode/settings.json` : formatage ruff à l'enregistrement, tri des imports, pytest activé sur `tests/` (voir l'exemple de la section 2).

`.vscode/launch.json` :

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "API",
      "type": "debugpy",
      "request": "launch",
      "module": "uvicorn",
      "args": ["app.main:app", "--reload", "--port", "8000"],
      "envFile": "${workspaceFolder}/.env",
      "jinja": true
    },
    {
      "name": "Tests (fichier courant)",
      "type": "debugpy",
      "request": "launch",
      "module": "pytest",
      "args": ["${file}", "-x", "-q"],
      "justMyCode": false
    }
  ]
}
```

Ce qui est **versionné** : les recommandations d'extensions, les réglages qui conditionnent la qualité du code (formatage, tests) et les configurations de lancement communes. Ce qui ne l'est **pas** : le fichier `.env` (secrets, voir le module suivant ; on versionne un `.env.example` sans valeur sensible), les préférences personnelles (thème, police, raccourcis) qui restent dans les réglages utilisateur, et les éventuels chemins absolus propres à une machine. Le `.gitignore` peut contenir `.vscode/*` suivi de `!.vscode/settings.json`, `!.vscode/extensions.json` et `!.vscode/launch.json`.
:::

::: culture Repères
- **1976** : Bill Joy écrit **vi** ; **1976** également, Richard Stallman et Guy Steele créent **Emacs**. Leurs raccourcis vivent encore partout (`Ctrl+A` et `Ctrl+E` viennent d'Emacs).
- **2015** : Microsoft publie **Visual Studio Code**, open source, construit sur Electron. **2016** : le *Language Server Protocol* (LSP) sépare l'éditeur de l'analyse du langage ; la même intelligence sert ensuite VS Code, Vim, Emacs et d'autres.
- **2019** : les extensions Remote (SSH, WSL, Containers) ; la spécification **Dev Containers** devient ouverte en 2022.

Ressources : [Raccourcis VS Code (PDF Windows)](https://code.visualstudio.com/shortcuts/keyboard-shortcuts-windows.pdf), [Débogage Python dans VS Code](https://code.visualstudio.com/docs/python/debugging), [Dev Containers](https://containers.dev/), [The Missing Semester of Your CS Education (MIT)](https://missing.csail.mit.edu/), [fzf](https://github.com/junegunn/fzf), [ripgrep](https://github.com/BurntSushi/ripgrep).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Philosophie | supprimer les frictions répétées, petit à petit |
| VS Code | `Ctrl+Shift+P`, `Ctrl+P`, `F12`, `F2`, `Ctrl+.`, multi-curseur (`Ctrl+D`, `Alt+clic`) |
| Configuration | réglages utilisateur vs `.vscode/settings.json` versionné ; `extensions.json` |
| Débogage | `launch.json` avec `debugpy`, `module` plutôt que `program`, `envFile`, `justMyCode` ; tests et notebooks |
| À distance | WSL, Remote - SSH, Dev Containers (`devcontainer.json`), Codespaces |
| Terminal | `Ctrl+R`, alias et fonctions dans `.bashrc` ou `$PROFILE`, ripgrep, fzf, jq, zoxide ; ce qui est partagé va dans le dépôt |

## 🔗 Voir aussi

- **Matière** : [[Cours/environnement-dev/Index Environnement de dev|Index Environnement de dev]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/environnement-dev/md/1-environnements-secrets-dotfiles|Environnements Python, secrets et dotfiles]]
- **Liens** : [[Cours/debogage/Index Débogage|Débogage]] · [[Cours/powershell/Index PowerShell|PowerShell]] · [[Cours/linux/Index Linux|Linux]] · [[Cours/docker/Index Docker|Docker]]
