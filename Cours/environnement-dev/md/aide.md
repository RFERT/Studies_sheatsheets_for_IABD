---
title: Antisèche Environnement de dev
subtitle: VS Code, débogueur, développement à distance, terminal, environnements Python (venv, uv, conda), verrouillage, configuration, secrets et dotfiles — l'essentiel sur une page.
domains: DATA, IA
tags: environnement de développement, VS Code, raccourcis, multi-curseur, settings.json, launch.json, debugpy, WSL, Remote SSH, Dev Containers, Codespaces, terminal, alias, ripgrep, fzf, jq, venv, pip, uv, conda, pyproject.toml, lockfile, variables d'environnement, .env, secrets, dotfiles, chezmoi
niveau: Révision express
---

Fiche de révision des deux modules : l'éditeur et le terminal, puis environnements, configuration et poste reproductible.

## Raccourcis VS Code

| Raccourci | Action |
| --- | --- |
| `Ctrl+Shift+P` | palette de commandes |
| `Ctrl+P` | ouvrir un fichier |
| `F12` / `Shift+F12` | aller à la définition / références |
| `F2` | renommer un symbole partout |
| `Ctrl+.` | corrections rapides |
| `Ctrl+D` / `Alt+clic` | multi-curseur |
| `Ctrl+ù` (AZERTY) | terminal intégré |
| `F5` / `F9` | déboguer / point d'arrêt |

Réglages **utilisateur** (personnels) contre **espace de travail** (`.vscode/settings.json`, versionné) ; `.vscode/extensions.json` pour recommander les extensions du projet.

## Le débogueur

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Entraîner",
      "type": "debugpy",
      "request": "launch",
      "module": "projet.train",
      "args": ["--epochs", "2"],
      "envFile": "${workspaceFolder}/.env",
      "justMyCode": true
    }
  ]
}
```

`module` plutôt que `program` pour respecter les imports du paquet ; `justMyCode: false` pour entrer dans les bibliothèques.

## Travailler ailleurs

**WSL** (Linux dans Windows), **Remote - SSH** (serveur GPU), **Dev Containers** (`devcontainer.json` : environnement identique pour toute l'équipe), **Codespaces** (dans le navigateur).

## Le terminal

`Ctrl+R` (historique), alias et fonctions dans `.bashrc` / `$PROFILE`, outils modernes : **ripgrep** (`rg`), **fzf**, **jq**, zoxide. Ce qui est utile à l'équipe va dans le dépôt (Makefile, scripts), pas dans ses alias.

## Environnements Python

Un environnement **par projet** ; on versionne la **description**, jamais `.venv/`.

| Fichier | Contenu |
| --- | --- |
| `pyproject.toml` | dépendances **déclarées** (plages : `pandas>=2.2`) |
| fichier de verrouillage (`uv.lock`, `requirements.txt` compilé) | versions **exactes** + empreintes |

```bash
python -m venv .venv && source .venv/bin/activate   # Windows : .venv\Scripts\activate
python -m pip install -e ".[dev]"

uv init ; uv add pandas scikit-learn ; uv add --dev pytest
uv run pytest            # exécute dans l'environnement synchronisé
uv sync --locked         # en CI : échoue si le verrou n'est pas à jour

conda create -n geo -c conda-forge python=3.12 gdal   # dépendances natives (GDAL, CUDA…)
```

## Configuration et secrets

```python
import os
os.environ.setdefault("DATABASE_URL", "postgresql://localhost/dev")      # simulation d'un .env chargé
def config():
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL manquante (voir .env.example)")  # échouer au démarrage
    return {"database_url": url, "debug": os.environ.get("DEBUG", "0") == "1"}
print(config())
```

- `.env` local **ignoré** par Git, `.env.example` **versionné** (sans valeurs) ; validation au démarrage ; secrets masqués dans les logs.
- **Jamais de secret dans Git** : scanners (gitleaks, protection push de GitHub), gestionnaire de secrets ; en cas de fuite, **révoquer d'abord**.

## Dotfiles

Configuration personnelle versionnée **sans secret** (`.bashrc`, `.gitconfig`, réglages de l'éditeur), installée avec GNU Stow ou chezmoi ; liste des logiciels (`winget export`, Brewfile) ; synchronisation des réglages VS Code.

::: quiz Auto-test — verrouillage
Pourquoi versionner un fichier de verrouillage en plus de `pyproject.toml` ?
- [ ] Pour accélérer pip
- [x] Pour installer exactement les mêmes versions partout (CI, collègues, production), y compris les dépendances indirectes
- [ ] Parce que `pyproject.toml` est facultatif
> Les plages déclarées laissent varier les versions au fil du temps ; le verrou fige un ensemble testé.
:::

::: culture Ressources
- [VS Code : Python](https://code.visualstudio.com/docs/python/python-tutorial) · [uv](https://docs.astral.sh/uv/) · [Packaging Python](https://packaging.python.org/) · [Dev Containers](https://containers.dev/) · [chezmoi](https://www.chezmoi.io/)
:::
