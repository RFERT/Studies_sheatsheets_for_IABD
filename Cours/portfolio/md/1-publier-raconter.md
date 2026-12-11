---
title: Portfolio — publier ses démos et raconter ses projets
subtitle: Mettre un projet en ligne pour qu'on puisse l'essayer sans rien installer (GitHub Pages, Hugging Face Spaces), puis le présenter à l'oral en 30 secondes, 2 minutes ou 15 minutes, et résister aux questions qui creusent.
domains: DATA, IA
tags: portfolio, démo, GitHub Pages, site statique, GitHub Actions, workflow, déploiement, Hugging Face, Spaces, Gradio, Docker, Space statique, métadonnées YAML, secrets, inférence côté navigateur, pitch, présentation de projet, entretien, questions techniques, contribution, honnêteté, rétrospective
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Publier un site statique sur GitHub Pages par une branche ou un workflow GitHub Actions ; déployer une démo de modèle avec Gradio sur Hugging Face Spaces (métadonnées, dépendances, secrets, conditions d'hébergement) ; choisir l'hébergement adapté à la démo ; présenter un projet en trois formats et préparer les questions d'approfondissement.
---

::: goal Prérequis
- [[Cours/portfolio/md/0-projets-depot-readme|Module 1]] ; utile : [[Cours/cicd/Index CI-CD|CI/CD]] et [[Cours/web/Index Web|Web]].
:::

## 1. Pourquoi publier une démo ?

Un recruteur n'installera presque jamais un projet pour le tester. Un **lien cliquable** dans le README, le CV ou le profil LinkedIn transforme un dépôt en expérience concrète : on entre une valeur, on voit la prédiction. La démo montre aussi qu'on sait **déployer**, compétence recherchée chez les profils data et ML.

| Besoin | Solution adaptée |
| --- | --- |
| site vitrine, documentation, rapport, tableau de bord exporté en HTML | **GitHub Pages** (site statique) |
| démo interactive d'un modèle exécuté côté serveur en Python | **Hugging Face Spaces** (Gradio ou Docker) |
| application complète (API, base de données) | un hébergeur cloud ou un conteneur (voir les cours Docker et Cloud) |
| petit modèle exécutable dans le navigateur | site statique + inférence côté client (ONNX Runtime Web, Transformers.js) |

## 2. GitHub Pages : publier un site statique

GitHub Pages sert gratuitement des fichiers **statiques** (HTML, CSS, JavaScript, images) depuis un dépôt. Il n'exécute **aucun code serveur** : pas de Python, pas de base de données.

- **Site de compte** : un dépôt nommé `<compte>.github.io`, servi à `https://<compte>.github.io`.
- **Site de projet** : n'importe quel dépôt, servi à `https://<compte>.github.io/<depot>/`.
- **Source de publication** (*Settings → Pages*) : soit une **branche** (sa racine ou son dossier `/docs`), soit un **workflow GitHub Actions** qui construit le site puis le déploie.

Le workflow est utile quand le site est **généré** : un script Python produit un rapport HTML, un générateur de site (MkDocs, Jekyll, Quarto) construit la documentation.

```yaml
# .github/workflows/pages.yml : construit le rapport puis le publie
name: Publier le rapport
on:
  push:
    branches: [main]
  workflow_dispatch:            # bouton « Run workflow » manuel

permissions:
  contents: read
  pages: write                  # nécessaire pour déployer
  id-token: write               # nécessaire pour prouver l'identité du workflow

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: python scripts/generer_rapport.py --sortie site/
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: site/

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

Les numéros de version (`@v7`, `@v5`…) sont ceux de la rédaction ; ils évoluent régulièrement, d'où l'intérêt de Dependabot (voir le cours CI/CD).

::: warn Chemins relatifs
Un site de projet vit sous `/<depot>/`. Un lien absolu `/style.css` pointe vers la racine du domaine et casse. On utilise des chemins **relatifs** (`style.css`, `./img/graphe.png`) ou l'option de chemin de base du générateur.
:::

## 3. Hugging Face Spaces : une démo de modèle

Un **Space** est un dépôt Git hébergé par Hugging Face, qui est reconstruit et redémarré à chaque push. Trois SDK sont proposés :

| SDK | Contenu | Usage |
| --- | --- | --- |
| `gradio` | une application Python avec Gradio | démo de modèle en quelques lignes |
| `docker` | un `Dockerfile` quelconque | Streamlit, FastAPI, n'importe quelle pile |
| `static` | HTML, CSS, JavaScript | visualisation, inférence côté navigateur |

::: warn Conditions d'hébergement
À la date de rédaction (2026), la documentation indique que les **Spaces statiques sont gratuits pour tous**, que la **création de Spaces Gradio ou Docker** nécessite un abonnement payant, et qu'un compte gratuit peut tout de même héberger **jusqu'à deux Spaces Gradio** sur l'infrastructure ZeroGPU. Ces conditions changent souvent : vérifier la [page de présentation des Spaces](https://huggingface.co/docs/hub/spaces-overview) avant de choisir.
:::

### L'application Gradio

```python
import gradio as gr

# Dans un vrai projet : modele = joblib.load("modele.joblib"), entraîné et versionné à part.
COEFFICIENTS = {"base": 52_000, "par_m2": 4_100, "par_piece": 6_500}
QUARTIERS = {"Presqu'île": 1.25, "Croix-Rousse": 1.10, "Villeurbanne": 0.85}

def estimer(surface: float, pieces: int, quartier: str) -> str:
    if surface is None or surface <= 0:
        return "Surface invalide."
    prix = (COEFFICIENTS["base"] + COEFFICIENTS["par_m2"] * surface
            + COEFFICIENTS["par_piece"] * pieces) * QUARTIERS[quartier]
    montant = f"{prix:,.0f}".replace(",", " ")      # séparateur de milliers à la française
    return f"Estimation : {montant} € (modèle de démonstration, erreur moyenne ± 12 %)"

demo = gr.Interface(
    fn=estimer,
    inputs=[gr.Number(label="Surface (m²)", value=45),
            gr.Slider(1, 8, step=1, value=2, label="Nombre de pièces"),
            gr.Dropdown(list(QUARTIERS), value="Croix-Rousse", label="Quartier")],
    outputs=gr.Textbox(label="Prix estimé"),
    title="Estimation de prix immobilier",
    description="Démo du projet : <lien vers le dépôt GitHub>",
    examples=[[30, 1, "Presqu'île"], [80, 4, "Villeurbanne"]],
)

print(estimer(45, 2, "Croix-Rousse"))      # la fonction se teste sans interface
if __name__ == "__main__":
    demo.launch()                          # sur un Space, c'est ce fichier app.py qui est lancé
```

### La configuration du Space

Le Space se configure par un bloc YAML **en tête du `README.md`** du dépôt ; les dépendances vont dans `requirements.txt`.

```yaml
---
title: Estimation de prix immobilier
emoji: 🏠
colorFrom: blue
colorTo: green
sdk: gradio
app_file: app.py
pinned: false
short_description: Démo d'un modèle de prix immobilier à Lyon
---
```

```text
mon-space/
├── README.md          ← bloc YAML ci-dessus + description
├── app.py             ← l'application Gradio
├── requirements.txt   ← scikit-learn, joblib… (versions fixées)
└── modele.joblib      ← le modèle entraîné (ou téléchargé depuis le Hub au démarrage)
```

Bonnes pratiques :
- les **clés d'API** vont dans *Settings → Variables and secrets* du Space et se lisent avec `os.environ`, jamais dans le code ;
- **valider les entrées** et afficher un message clair plutôt qu'une trace d'erreur ;
- indiquer les **limites** du modèle dans la démo (données d'entraînement, incertitude) ;
- lier le Space au dépôt GitHub et réciproquement ; un **GIF** dans le README sert de secours si le Space est en veille ou indisponible.

## 4. Raconter ses projets

Un projet doit pouvoir être présenté en **trois formats**.

| Format | Quand | Contenu |
| --- | --- | --- |
| **30 secondes** | « parlez-moi de vos projets » | problème, ce que j'ai construit, résultat chiffré |
| **2 minutes** | premier entretien | + données, approche, choix principal et pourquoi, difficulté surmontée |
| **10 à 15 minutes** | entretien technique, démo d'écran partagé | + architecture, code, erreurs d'analyse, alternatives écartées, limites, suite |

La trame **problème → ma contribution → résultat mesuré → ce que j'ai appris** reprend la méthode STAR du cours Préparation aux entretiens.

### Les questions qui creusent

Le recruteur teste si l'on **comprend** ce qu'on a fait. À préparer pour chaque projet :

- « Pourquoi ce modèle plutôt qu'un autre ? » → la baseline, les alternatives essayées, le compromis retenu.
- « Comment avez-vous validé ? » → découpage (temporel ?), fuite de données évitée, métrique justifiée.
- « Qu'est-ce qui n'a pas marché ? » → une vraie difficulté et ce qu'on en a tiré.
- « Que feriez-vous avec un mois de plus ? » → des pistes réalistes et priorisées.
- « Et si le volume était multiplié par 100 ? » → les goulots (mémoire, calcul) et la solution (traitement distribué, batch, cache : voir les cours Spark et Performance).
- « Qui a fait quoi ? » → dans un projet d'équipe, distinguer clairement **« nous »** et **« je »** ; s'attribuer le travail des autres est vite démasqué.

```python
import re

DEBIT_MOTS_PAR_MINUTE = 140     # débit oral courant : environ 130 à 160 mots par minute

def analyser_pitch(texte: str, duree_cible_s: int) -> dict:
    mots = re.findall(r"\w+(?:['’]\w+)?", texte)
    duree = len(mots) / DEBIT_MOTS_PAR_MINUTE * 60
    return {
        "mots": len(mots),
        "duree_estimee_s": round(duree),
        "dans_le_temps": duree <= duree_cible_s,
        "resultat_chiffre": bool(re.search(r"\d", texte)),
        "parle_de_sa_contribution": bool(re.search(r"\b(j'ai|je)\b", texte, re.I)),
    }

pitch = ("Les vélos en libre-service manquent souvent aux heures de pointe. J'ai construit un modèle "
         "qui prévoit la demande par station pour le lendemain, à partir de l'historique et de la météo. "
         "Il réduit l'erreur de 35 % par rapport à la prévision saisonnière, et une démo en ligne permet "
         "de l'essayer. J'y ai surtout appris à valider un modèle sur des données temporelles.")
print(analyser_pitch(pitch, duree_cible_s=30))
```

::: quiz Quiz 2.1 — Choisir l'hébergement
Tu veux publier une démo où l'utilisateur envoie une image et un modèle PyTorch de 300 Mo, exécuté en Python, renvoie une classe. Quelle solution convient ?

- [ ] GitHub Pages, en y déposant le script Python
- [x] Un Space Hugging Face (Gradio ou Docker), qui exécute du Python côté serveur
- [ ] Le README du dépôt GitHub
- [ ] Un notebook sur GitHub, que GitHub exécutera à chaque visite
  > GitHub Pages ne sert que des fichiers statiques et n'exécute pas de Python ; GitHub affiche les notebooks sans les exécuter. Un Space exécute l'application Python. Alternative : convertir un modèle plus petit en ONNX pour l'exécuter dans le navigateur.
:::

::: quiz Quiz 2.2 — GitHub Pages
Le site de projet publié à `https://ada.github.io/rapport-air/` s'affiche sans mise en forme, alors qu'il fonctionnait en local. Le HTML contient `<link rel="stylesheet" href="/style.css">`. Pourquoi ?

- [ ] GitHub Pages ne prend pas en charge le CSS
- [x] Le chemin absolu `/style.css` pointe vers `https://ada.github.io/style.css`, hors du sous-dossier du projet ; il faut un chemin relatif `style.css`
- [ ] Le fichier CSS doit s'appeler `index.css`
- [ ] Il faut activer JavaScript
  > Un site de projet est servi sous `/<depot>/`. En local, le site était à la racine, donc le chemin absolu fonctionnait par hasard.
:::

::: quiz Quiz 2.3 — Raconter
En entretien, on te demande ce que tu as fait dans un projet de groupe de quatre personnes où tu as surtout construit le pipeline de données. Quelle réponse est la meilleure ?

- [ ] « J'ai fait le projet : collecte, modèle, application. »
- [ ] « On a tous tout fait ensemble. »
- [x] « Nous étions quatre ; j'étais responsable du pipeline de collecte et de nettoyage. J'ai notamment… Le modèle a été développé par un camarade, je peux expliquer comment on l'a intégré. »
- [ ] « Je préfère ne pas détailler la répartition. »
  > Distinguer « nous » et « je » est honnête et permet de mettre en valeur sa vraie contribution. Les questions techniques révèlent vite une contribution exagérée, et une réponse floue ne permet pas d'évaluer.
:::

::: exo Exercice 2 — Plan de publication
Ton projet est une analyse des retards de trains régionaux : un pipeline Python télécharge les données ouvertes chaque semaine, un notebook produit des graphiques, et un petit modèle de gradient boosting prédit le risque de retard d'un trajet. Propose (1) ce que tu publies et où, (2) les fichiers à ajouter au dépôt pour automatiser la publication, (3) ton pitch de 30 secondes.
?? Voir la solution
**(1) Publication**
- Un **rapport HTML** (analyse, graphiques commentés) sur **GitHub Pages**, régénéré automatiquement chaque semaine.
- La **démo de prédiction** (choix d'une ligne, d'un jour et d'une heure, puis risque de retard affiché) sur un **Space Hugging Face** Gradio si les conditions d'hébergement le permettent. Sinon, on exporte le modèle en ONNX et on l'exécute dans une page statique, ou on se limite au rapport avec un GIF de la démo locale.
- Des liens croisés entre le README, le rapport et le Space.

**(2) Fichiers**
- `scripts/generer_rapport.py`, qui exécute l'analyse et écrit `site/index.html` avec des chemins relatifs.
- `.github/workflows/pages.yml` comme dans la partie 2, avec un déclencheur `schedule` (`cron: "0 6 * * 1"`, chaque lundi à 6 h UTC) en plus de `push`.
- `space/app.py`, `space/requirements.txt` et `space/README.md` avec le bloc YAML (`sdk: gradio`, `app_file: app.py`).
- Un `README.md` racine avec les liens, le résultat chiffré et une capture.

**(3) Pitch de 30 s** : « Les retards des trains régionaux sont fréquents mais mal anticipés par les voyageurs. J'ai construit un pipeline qui récupère chaque semaine les données ouvertes de ponctualité, un rapport publié automatiquement et un modèle qui estime le risque de retard d'un trajet. Il repère 70 % des trajets en retard de plus de 15 minutes, en se trompant une fois sur trois (chiffres à remplacer par ses résultats réels). Le plus formateur a été d'automatiser toute la chaîne avec GitHub Actions. »
:::

::: culture Repères
- **2008** : GitHub lance GitHub Pages, qui popularise l'hébergement gratuit de sites statiques depuis un dépôt.
- **2019** : la start-up Gradio publie sa bibliothèque de démos de modèles en Python ; elle est rachetée par Hugging Face fin 2021.
- **2021** : Hugging Face lance les Spaces pour héberger des démos de machine learning à côté des modèles et des jeux de données du Hub.

Ressources : [GitHub Pages : workflows personnalisés](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [Spaces : présentation](https://huggingface.co/docs/hub/spaces-overview), [Spaces : référence de configuration](https://huggingface.co/docs/hub/spaces-config-reference), [Documentation Gradio](https://www.gradio.app/docs).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Pourquoi | un lien cliquable vaut mieux qu'une installation ; montre qu'on sait déployer |
| GitHub Pages | statique uniquement ; site de compte ou de projet ; branche ou workflow (`pages: write`, `id-token: write`) ; chemins relatifs |
| Spaces | dépôt Git reconstruit à chaque push ; SDK `gradio`, `docker`, `static` ; YAML en tête du README ; secrets dans les réglages ; conditions d'hébergement à vérifier |
| Démo | entrées validées, limites affichées, liens croisés, GIF de secours |
| Raconter | 30 s, 2 min, 15 min ; problème → contribution → résultat → apprentissage ; « nous » contre « je » ; préparer les questions qui creusent |

## 🔗 Voir aussi

- **Matière** : [[Cours/portfolio/Index Portfolio|Index Portfolio & projets perso]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/portfolio/md/0-projets-depot-readme|Choisir ses projets, un dépôt professionnel, README et notebooks]]
- **Liens** : [[Cours/cicd/Index CI-CD|CI/CD]] · [[Cours/web/Index Web|Web]] · [[Cours/entretiens/Index Entretiens|Préparation aux entretiens]] · [[Cours/soutenance/Index Soutenance|Soutenance]]
