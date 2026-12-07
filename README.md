# Studies_sheatsheets_for_IABD

Tous les cours d'un·e étudiant·e **IABD** (IA & Big Data) de l'ESGI, réunis dans un
portail web unique, interactif, responsive (optimisé mobile / Samsung S26 Ultra) et
pensé pour grandir.

## 🚀 Démarrer
Ouvre simplement [`index.html`](index.html) dans un navigateur (double-clic).
Aucune dépendance ni serveur requis : tout fonctionne en `file://`.

## 🗂️ Structure
```
index.html               Portail : tableau de bord, recherche, cartes de matières
ameliorations.html       Feuille de route & idées d'évolution
competences.html         Catalogue « Compétences pro » : menu filtrable de cours hors cursus
                         (données : matieres/competences.js)
flashcards.html          Flashcards à répétition espacée (toutes matières)
quiz.html                Quiz adaptatif : banque auto (tous les quiz + questions générées)
labo.html                Labo de visualisations interactives (relations, matrices, gradient…)
cours.html               Moteur de cours générique (rend les cours Markdown)
manifest.webmanifest     Manifeste PWA (installable)
sw.js                    Service worker (consultation hors-ligne)
assets/
  portal.css             Design system du hub
  portal.js              Rendu des matières, progression, recherche, heatmap
  nav.js                 Navbar commune + Pomodoro + accent + accessibilité (toutes pages)
  course.css / course.js Rendu des cours écrits en Markdown
  markdown.js            Mini-parseur Markdown maison (sans dépendance)
  quiz.js                Moteur du quiz adaptatif (extraction, génération, pondération)
  viz.js / viz.css       Visualisations interactives canvas (blocs « ::: viz » + labo.html)
  search-index.js        Index de recherche (généré — ne pas éditer à la main)
  build-search-index.py  Générateur de l'index (Python 3, sans dépendance)
matieres/
  cours.js               MANIFESTE des cours Markdown (source unique)
  _MODELE-de-cours.md    Modèle + syntaxe pour créer un cours
  mathematiques/         Cours de maths (modules, fiches, examen blanc, aide-mémoire)
  rust/                  Cours Rust (Markdown, 21 modules) + révision express + antisèche
                         (rust-cursus.html = ancienne version, archivée)
  python/                Python & Data Science (6 modules, fiches, aide-mémoire)
  git/                   Exemple de cours « industrialisé » (Markdown pur)
  pharmacie/             Portail Pharmacie (DEUST Préparateur) : 100 % autonome, PWA et stockage `pharma-*`
                         propres — voir matieres/pharmacie/README.md
```

## ✨ Fonctionnalités
- **Navbar commune** (menu « Cours ») sur chaque page, injectée par `assets/nav.js`
  (chemins relatifs auto-calculés), avec sélecteur de **couleur d'accent**, **minuteur
  Pomodoro** flottant et améliorations d'**accessibilité** (skip-link, focus visible).
- **Tableau de bord de progression** (anneau global + barres par matière) + **calendrier
  d'activité** (heatmap façon GitHub), stockés localement et privés.
- **Recherche globale** dans tous les cours et sections (raccourci `/`, insensible
  aux accents, liens profonds, mots-clés enrichis depuis le code et les termes clés).
- **Antisèches / aide-mémoire** par matière (référence rapide filtrable : Rust, Python, maths),
  chaque carte liant la **section de cours** correspondante.
- **Flashcards** à répétition espacée (SM-2 simplifié), **quiz mélangeables**, **mode examen
  chronométré** (timer + score), **objectif hebdomadaire** et **calendrier d'activité**.
- **PWA** installable et consultable **hors-ligne** (manifest + service worker).
- **Cours Rust** (16 modules + checkpoints + examen final) : entièrement en **Markdown**, rendu par le
  moteur de cours unifié (même UI que les autres matières). L'ancienne appli `rust-cursus.html` est archivée.
- **Export PDF** des cours de maths (bouton 🖨️ ou impression du navigateur).
- **Thème clair/sombre** et design **responsive** mobile.
- **Portail Pharmacie** ([`matieres/pharmacie/`](matieres/pharmacie/README.md)) : second portail **autonome**
  (DEUST Préparateur en pharmacie) avec les mêmes fonctionnalités (flashcards, examen blanc, antisèches,
  glossaire, suivi, PWA…), son propre `sw.js`/manifeste et ses clés `pharma-*`. Ouvrir `matieres/pharmacie/index.html`.

## ➕ Ajouter une matière

### 🏭 Méthode « industrielle » (recommandée, sans coder)
Écris un simple fichier **Markdown** et le moteur fabrique toute la page (sommaire, quiz,
exercices, encarts, maths), l'ajoute au portail, à la navbar et à la recherche.
1. Crée `Cours/<matiere>/md/` et écris tes modules en `.md`
   (modèle : [`Cours/_modeles/_MODELE-de-cours.md`](Cours/_modeles/_MODELE-de-cours.md)).
2. Déclare la matière dans [`matieres/cours.js`](matieres/cours.js) (manifeste).
3. C'est tout — guide complet : [`docs/CREER-UN-COURS.md`](docs/CREER-UN-COURS.md).

Exemple vivant : la matière **Git & GitHub** (`Cours/git/md/`), servie par `cours.html?c=GIT`.

### ✍️ Méthode « HTML sur-mesure » (cours historiques)
Pour un cours très spécifique (maths, python, rust), on peut toujours écrire des pages HTML dédiées :
1. Crée un dossier dans `matieres/`.
2. Ajoute une entrée dans le tableau `SUBJECTS` de [`assets/portal.js`](assets/portal.js).
3. (Optionnel) Déclare la source dans [`assets/build-search-index.py`](assets/build-search-index.py).

## 🔎 Régénérer l'index de recherche
Après avoir ajouté ou modifié des cours :
```
python assets/build-search-index.py
```
Cela met à jour `assets/search-index.js` (et `.json`).

## 📜 Convention : encart « Culture & histoire »
Chaque cours peut inclure un encart **à l'écart du cours fonctionnel** (hors programme)
qui raconte l'histoire de la notion, ses grands noms et pourquoi elle compte.
- Dans un cours **statique** (maths) : une section `<section class="culture" id="culture">`
  placée en fin de module (le style `.culture` est dans `matieres/mathematiques/assets/style.css`).
- Dans le **cursus Rust** (dynamique) : un champ `culture:` (chaîne HTML) ajouté à une entrée
  de `COURSE`, rendu automatiquement sous la leçon.
- Structure type : un `.chead` (titre + badge), un `.csub`, un paragraphe d'intro,
  `<h4>` thématiques, une liste `.names` (figures + dates), puis des liens `.clinks`.
Les encarts sont automatiquement indexés dans la recherche (type « Culture & histoire »).

## ⚡ Convention : antisèche / aide-mémoire
Chaque matière peut fournir une page **antisèche** autonome (référence rapide) :
- Rust : `matieres/rust/cheatsheet-rust.html` (syntaxe, méthodes, paradigmes).
- Maths : `matieres/mathematiques/aide-memoire.html` (formules, règles, marches à suivre).
Patron : un **filtre de recherche instantané** (raccourci `/`), des cartes `.cs-card`
en colonnes (`column-width`), styles d'impression, thème auto. Pour les maths, des
**puces de catégorie** filtrent par domaine. Déclare chaque page dans
`build-search-index.py` et ajoute un lien `extra` dans `SUBJECTS` (`portal.js`).
