---
title: Antisèche Portfolio & projets perso
subtitle: Choisir ses projets, dépôt professionnel, hygiène Git, README, notebooks présentables, GitHub Pages, Hugging Face Spaces, Gradio et raconter ses projets — l'essentiel sur une page.
domains: DATA, IA
tags: portfolio, projets personnels, GitHub, README de profil, dépôts épinglés, arborescence, pyproject, licence, secrets, fichiers volumineux, Git LFS, DVC, README, démo, notebooks, Restart and Run All, nbstripout, GitHub Pages, GitHub Actions, Hugging Face Spaces, Gradio, pitch, questions d'approfondissement
niveau: Révision express
---

Fiche de révision des deux modules : construire un portfolio solide, puis publier et raconter.

## Pourquoi

Un projet publié est une **preuve**, une ligne de CV une **déclaration**. Le recruteur passe **peu de temps** : lisible en deux minutes, solide si l'on creuse.

## Choisir ses projets

| Faible | Fort |
| --- | --- |
| Titanic, Iris, MNIST | données **réelles** (open data, API) |
| un notebook d'entraînement | **de bout en bout** (ingestion → modèle → mise à disposition) |
| « 98 % d'accuracy » | métrique justifiée + **baseline** + analyse d'erreurs |
| tutoriel recopié | question personnelle, angle original |
| sans README | README, tests, démo |

Trio IABD : un **pipeline data engineering**, un **ML de bout en bout déployé**, un projet de **spécialité** (LLM, vision, open source). GitHub permet d'**épingler 6** dépôts ; le **README de profil** = dépôt public portant **le nom du compte**.

## Un dépôt professionnel

```text
projet/
├── README.md   LICENSE   pyproject.toml   .gitignore   .env.example
├── .github/workflows/ci.yml
├── src/projet/        tests/        notebooks/01-exploration.ipynb
└── docs/              Makefile
```

- **Aucun secret** dans l'historique (`.env` ignoré) ; une clé poussée = **révoquer**.
- Fichiers : GitHub avertit au-delà de **50 Mio** et **refuse au-delà de 100 Mio** → script de téléchargement, Git LFS ou DVC.
- Commits explicites, **licence** (sans licence, personne ne peut légalement réutiliser le code).

## Le README

Dans l'ordre : **quoi + résultat chiffré** en une phrase → **démo** (lien, GIF) → résultats contre baseline → **commandes copiables** → architecture → données → **limites** → licence.

## Notebooks présentables

**Restart & Run All** avant publication · narration en Markdown · code réutilisable dans `src/` · sorties maîtrisées (nbstripout pour les notebooks de travail) · graines fixées.

## Publier

| Besoin | Solution |
| --- | --- |
| site, rapport, tableau de bord HTML | **GitHub Pages** (statique uniquement) |
| démo d'un modèle Python | **Hugging Face Spaces** (Gradio, Docker) |
| petit modèle dans le navigateur | site statique + ONNX Runtime Web / Transformers.js |

GitHub Pages : site de compte (`<compte>.github.io`) ou de projet (`/<depot>/`) ; source = branche ou **workflow** (`permissions: pages: write, id-token: write`) ; **chemins relatifs**.

Spaces : dépôt Git reconstruit à chaque push ; SDK `gradio`, `docker`, `static` ; configuration par un **bloc YAML en tête du README** ; secrets dans les réglages. Conditions d'hébergement **à vérifier** (en 2026 : Spaces statiques gratuits, Gradio/Docker payants sauf deux Spaces Gradio ZeroGPU pour les comptes gratuits).

```python
import gradio as gr

def estimer(surface: float) -> str:
    if surface is None or surface <= 0:
        return "Surface invalide."
    return f"Estimation : {4000 * surface:,.0f} €".replace(",", " ")

demo = gr.Interface(fn=estimer, inputs=gr.Number(label="Surface (m²)"), outputs="text")
print(estimer(45))
# demo.launch()  ← lancé automatiquement par le Space (fichier app.py)
```

## Raconter ses projets

| Format | Contenu |
| --- | --- |
| 30 s | problème, ce que j'ai construit, résultat chiffré |
| 2 min | + données, approche, choix clé, difficulté |
| 10-15 min | + architecture, code, alternatives, limites, suite |

Préparer : « pourquoi ce modèle ? », « comment avez-vous validé ? », « qu'est-ce qui n'a pas marché ? », « et à 100 fois plus de données ? », « **qui a fait quoi ?** » (distinguer « nous » et « je »).

::: quiz Auto-test — hébergement
Une démo doit exécuter un modèle PyTorch de 300 Mo côté serveur. GitHub Pages convient-il ?
- [ ] Oui
- [x] Non : Pages ne sert que des fichiers statiques ; il faut un Space (Gradio ou Docker) ou un autre hébergeur
- [ ] Oui, si le dépôt est public
> Pages n'exécute aucun code serveur ; alternative : un modèle plus petit converti en ONNX et exécuté dans le navigateur.
:::

::: culture Ressources
- [GitHub : README de profil](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme) · [GitHub Pages : workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Spaces](https://huggingface.co/docs/hub/spaces-overview) · [choosealicense.com](https://choosealicense.com/)
:::
