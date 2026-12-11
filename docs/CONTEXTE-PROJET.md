# Contexte du projet & passation entre discussions

Ce document permet de reprendre le travail dans une **nouvelle discussion** sans rien perdre.
Les règles techniques détaillées sont dans [`.github/copilot-instructions.md`](../.github/copilot-instructions.md)
(chargé automatiquement par Copilot) et la structure dans [`README.md`](../README.md).

## 1. L'objectif
Un « site » unique, bien organisé et extensible, qui réunit **tous** les cours de l'étudiant (3ᵉ année IABD, ESGI Paris),
utilisable sur PC et sur téléphone (Samsung S26 Ultra), hors-ligne, et publiable sur GitHub Pages.

## 2. État actuel (résumé)
| Domaine | Contenu |
|---|---|
| Matières | **Mathématiques** (modules 0 à 9 + examen blanc + fiches `.md` + aide-mémoire), **Python & Data Science** (modules 0 à 5 + fiches + aide-mémoire), **Rust** (16 modules + checkpoints + examen final, **en Markdown** via le moteur), **Machine Learning** (en Markdown), **Programmation fonctionnelle en Rust** (`RUSTFP`, `Cours/prog-fonctionnelle/`, 14 modules (dont nom, proptest, async, compagnon Python, défis, foncteurs et monades, λ-calcul et Curry-Howard) + examen + antisèche, encarts « λ Côté Haskell et OCaml », widgets `iterateur` / `closure` / `fold` / `railway`, paquet de flashcards `fp`) |
| Moteur de cours | Enrichi : callouts `def/theorem/example/data/py/why/jobs`…, coloration de code, bouton copier, temps de lecture, culture stylée (noms + liens pills), sommaire auto. Qualité au niveau des cours codés main |
| Portail | tableau de bord (progression, séries, objectif hebdo, calendrier d'activité), recherche globale, favoris, reprise du dernier module |
| Outils | navbar commune, Pomodoro, couleur d'accent, flashcards (répétition espacée), quiz mélangeables, mode examen chronométré, export PDF (maths) |
| Technique | PWA (manifest + service worker), thème clair/sombre, responsive mobile, guides « accès mobile » et « GitHub Pages » |
| Industrialisation | **Système de cours Markdown « zéro build »** : un `.md` + une ligne dans `matieres/cours.js` → page, portail, navbar et recherche auto (moteur `cours.html`/`course.js`/`markdown.js`). Exemple : matière **Git**. Modèle `Cours/_modeles/_MODELE-de-cours.md`, guide `docs/CREER-UN-COURS.md` |
| Miroirs Markdown | Les cours **maths** (`Cours/mathematiques/md/`) et **python** (`Cours/python/md/`) existent aussi en `.md` (générés depuis le HTML). **Non câblés au manifeste** : les pages HTML restent les versions live, les `.md` sont une source éditable / base de future migration |
| Culture | encarts « Culture & histoire » dans les cours existants |
| Portail Pharmacie | **2ᵉ portail autonome** (`matieres/pharmacie/`, DEUST Préparateur en pharmacie) : 9 modules HTML, parité fonctionnelle avec le portail IABD (flashcards SM‑2, examen blanc, antisèches, glossaire, suivi, PWA…), stockage `pharma-*`, `sw.js` et manifeste propres. Voir la section « Portail Pharmacie (autonome) » ci-dessous |

Matières encore **à construire** : voir `SUBJECTS` dans `assets/portal.js`, la page `ameliorations.html`
et surtout le **catalogue « Compétences pro »** (`competences.html`, carte « Compétences pro » du portail) :
57 cours hors cursus en 8 familles (hardware : composants, appareils : PC & smartphones, systèmes & réseaux,
génie logiciel, architecture/web, DevOps/MLOps, sécurité, soft skills), décrits dans `matieres/competences.js`
(`code`, `name`, `desc`, `programme`). **Fiches express** : champ `fiches:` d'une matière de `cours.js` → `aide.html?c=CODE&f=ID`
(ex. `MATH` : vecteurs/matrices/déterminants, suites et séries de la séance 4 avec prérequis ; widget `escalier`). **Classement de l'accueil** (`portal.js` `skillCodes`, `nav.js` `ensureSkills`) :
tout code présent dans `competences.js` est affiché dans la section « 💼 Compétences pro » (accueil + menu), les autres
matières sont les **grandes matières** ; `RUSTFP` et `ALGO` (grand cours d'algorithmique, 10 modules + examen, fusion de
l'ancien `ALGOAV`) en ont été retirés pour devenir des grandes matières. Le cours **`LANGC`** (C de A à Z) prévoit un module 0 « guide VS Code ».
Ce sont des coquilles « À venir » : **pour en remplir un, écrire le cours Markdown et le déclarer dans
`matieres/cours.js` avec le même `code`** — la carte passe seule en « Disponible » (ex. `GIT`). Liens profonds :
`competences.html#c-<code>` (carte) et `#cat-<famille>` ; chaque cours est indexé dans la recherche globale.

## 2 bis. Portail Pharmacie (autonome)
Dossier `matieres/pharmacie/` (détail : [`matieres/pharmacie/README.md`](../matieres/pharmacie/README.md)).
C'est un **site dans le site** : même esprit (statique, zéro build, mobile d'abord, hors-ligne) mais **100 % indépendant**
du portail IABD — copie adaptée du code, jamais de dépendance.

- **Architecture** : `assets/data.js` (modules, source unique) → `assets/common.js` (clés de stockage + utilitaires)
  → `assets/nav.js` (navbar, thème, accent, Pomodoro, PWA…) → scripts de page. Pages : `index.html` (accueil),
  `modules/<id>.html` ×9, `flashcards.html`, `aide.html` (`?m=<id>`) + `md/aide-<id>.md`, `glossaire.html`,
  `examen.html`, `parametrage.html`, `ameliorations.html`. Design system propre : `assets/style.css` (+ un CSS par outil).
- **Parité fonctionnelle avec IABD** : tableau de bord, streak, objectif hebdo, heatmap, favoris, reprise, révision du jour,
  examens J‑X, emploi du temps, bilan/points faibles, notes par module, flashcards SM‑2 + cartes à trous + export Anki,
  examen blanc chronométré, antisèches imprimables, glossaire interactif, lecture audio (TTS), partage lien + QR,
  recherche + filtres, raccourcis clavier, thème clair/sombre/auto, couleur d'accent, export/import de progression,
  PWA + iOS (iPhone 13), paramétrage, feuille de route + boîte à idées locale.
- **Séparation du stockage** : toutes les clés du portail Pharmacie sont préfixées **`pharma-`** (liste et formats dans
  le README du dossier). Aucune clé `esgi-*` / `cmd-*` / `pds-*` / `rust_*` n'est lue ni écrite : les deux portails
  peuvent cohabiter sur la même origine GitHub Pages sans se polluer. Format du journal `pharma-activity` identique à
  `esgi-activity`.
- **PWA séparée** : `matieres/pharmacie/sw.js` (cache `pharma-vN`) et `manifest.webmanifest` propres, portée = le dossier.
  Le `sw.js` racine IABD ne pré-cache pas les fichiers pharmacie.
- **Pièges** :
  - incrémenter `CACHE` dans `matieres/pharmacie/sw.js` à chaque fichier modifié/ajouté, et le lister dans `CORE` ;
  - ne jamais référencer `../../assets/` ni `matieres/cours.js` depuis ce dossier (la CI échoue) ;
  - un nouveau module = `data.js` + `modules/<id>.html` + `md/aide-<id>.md` + cartes + termes + `sw.js` (`MODULES`) ;
  - ordre des scripts imposé (`data.js` → `common.js` → `nav.js` → …) ; le thème n'est géré que par `nav.js` ;
  - pas d'index de recherche généré (`build-search-index.py` ne concerne que le portail IABD) : la recherche du
    portail Pharmacie s'appuie sur les données embarquées (`data.js`, glossaire, antisèches) ;
  - contenus de révision uniquement : vérifier les textes réglementaires (CSP, ANSM) avant de s'y fier.
- **CI** : `ci/validate_site.py` contrôle liens, antisèches, manifeste, `CORE` de `sw.js` et autonomie du dossier.
- **Backlog** : voir `matieres/pharmacie/ameliorations.html` (calculateur de doses/dilutions, base de médicaments,
  interactions interactives, ordonnance à analyser, cas de comptoir, schémas anatomiques, module Dispensation…).

## 3. Séparation proposée du travail
### 🛠️ Discussion « SITE » (infrastructure)
Périmètre : `index.html`, `assets/*`, `sw.js`, `manifest.webmanifest`, `flashcards.html` (moteur),
`ameliorations.html`, guides, thèmes, accessibilité, performance, déploiement.

Backlog (voir aussi `ameliorations.html`) :
- **Éditeur de code exécutable** (Pyodide pour Python, Rust Playground pour Rust) — priorité haute.
- **Visualisations interactives** ✅ *en place* (`labo.html`, `assets/viz.js`, blocs `::: viz`). Suite : graphes BFS/Dijkstra, k-means, réseau de neurones.
- **MathJax/KaTeX en local** (supprimer la dépendance CDN pour un vrai hors-ligne).
- **Design system partagé** : factoriser `style.css`/`app.js` dupliqués entre maths et python (quiz, thème, streak…).
  ✅ *Première brique faite* : moteur de cours Markdown générique (`course.css`/`course.js`) réutilisable.
- **Industrialisation des cours** ✅ *en place* (Markdown + manifeste). Pistes de suite : indexation fine des
  **sections** des cours Markdown dans la recherche globale (étendre `build-search-index.py` au manifeste + `.md`) ;
  migrer progressivement d'anciens cours HTML vers le format Markdown ; coloration syntaxique des blocs de code.
- Raccourcis globaux (`g` puis `m`/`p`/`r` pour changer de matière, `t` pour le thème).
- Auto-déploiement GitHub Pages (workflow Actions) et génération automatique de l'index de recherche.
- Dette connue : `app.js` quasi dupliqués ; la liste `CORE` de `sw.js` est manuelle.

### 📚 Discussion « COURS » (contenu)
Périmètre : tout `matieres/**` + banque de cartes dans `flashcards.html` (données uniquement).

Backlog :
- Approfondir/ajouter des modules (maths ; Python/Data Science : ML avancé, deep learning, etc.).
- Cours **Rust** : poursuivre la structuration, ajouter des exercices, un mini-projet.
- Nouvelles matières (C, SQL, Big Data/Spark, ML/IA…) en respectant les conventions du README.
- Pour chaque cours : quiz avec explications, exercices corrigés, fiche `.md`, antisèche reliée au cours,
  encart « Culture & histoire », mots-clés de recherche, section « entrées/sorties » pour les langages.
- Étendre la banque de flashcards (actuellement 30 cartes : maths/python/rust).

## 4. Pièges connus
- **Thème clair** : couleurs d'accent trop claires = texte illisible ; toujours tester les 2 thèmes.
- **Cache PWA** : après modification d'un fichier mis en cache, incrémenter `CACHE` dans `sw.js`.
- **iPhone / iOS Safari** : les réglages iOS (zoom au focus des champs <16 px, `text-size-adjust`, encoche en paysage,
  `overflow-x:clip` pour garder `position:sticky`) sont injectés par `assets/nav.js`. iOS exige une icône **PNG**
  (`assets/apple-touch-icon.png`) et la barre d'état est opaque (`apple-mobile-web-app-status-bar-style=black`).
  Les pages sans `nav.js` (ex. `matieres/sql/index.html`) portent leurs propres correctifs. Grille mobile : `minmax(0,1fr)`.
- **Service worker** actif seulement en `https://` ou `localhost`, jamais en `file://`.
- **Index de recherche** : régénérer (`py assets/build-search-index.py`) après toute modification de cours.
- **Duplication** des moteurs de quiz maths/python : répercuter les changements des deux côtés.
- **Accents dans les chemins** : quoter les chemins PowerShell ; pas de `&&`.
- Les clés `localStorage` sont listées dans `.github/copilot-instructions.md` : ne pas les renommer sans migration
  (sinon la progression de l'utilisateur est perdue).

## 5. Brief de démarrage à coller dans une nouvelle discussion
### 🛠️ Pour la discussion SITE
> Je continue le projet de portail de cours IABD (dépôt `Studies_sheatsheets_for_IABD`). Lis `.github/copilot-instructions.md`,
> `README.md` et `docs/CONTEXTE-PROJET.md`. Dans cette discussion on ne travaille **que sur le site/infrastructure**
> (portail, navbar, recherche, PWA, design system, thèmes, déploiement), pas sur le contenu des cours. Commence par
> me résumer l'état et me proposer les 3 chantiers les plus utiles du backlog « SITE ».

### 📚 Pour la discussion COURS
L'agent trouve **tout seul** la marche à suivre : `.github/copilot-instructions.md` est chargé
automatiquement, et `.github/instructions/creer-un-cours.instructions.md` (règle `applyTo: matieres/**`)
s'attache dès qu'il crée/édite un fichier de cours. Tu n'as donc qu'à donner la tâche :
> Je continue le projet de portail de cours IABD (dépôt `Studies_sheatsheets_for_IABD`). On travaille **uniquement
> sur le contenu des cours** (`matieres/**`), via le système Markdown « zéro build » (voir le guide
> `docs/CREER-UN-COURS.md` et le modèle `Cours/_modeles/_MODELE-de-cours.md`). Aujourd'hui je veux un cours sur :
> **[matière / sujet]**. Mon partiel est le : **[date]**.
