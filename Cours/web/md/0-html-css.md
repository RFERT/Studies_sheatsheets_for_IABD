---
title: Web — HTML sémantique, accessibilité et CSS responsive
subtitle: Structurer une page qui a du sens, puis la mettre en page avec le modèle de boîte, flexbox et grid.
domains: DATA, IA
tags: web, HTML, HTML sémantique, accessibilité, ARIA, formulaire, CSS, sélecteurs, spécificité, cascade, modèle de boîte, box-sizing, flexbox, grid, responsive, media queries, mobile first, variables CSS
niveau: Débutant à intermédiaire
duree: 75 min
objectifs: Écrire une page HTML sémantique et accessible ; comprendre la cascade, la spécificité et l'héritage CSS ; maîtriser le modèle de boîte ; choisir entre flexbox et grid ; construire une mise en page responsive « mobile first » avec media queries et unités relatives.
---

::: goal Prérequis
- Savoir éditer un fichier texte et ouvrir un fichier dans un navigateur.
- Aucune connaissance web préalable. Utile pour la suite : [[Cours/api/Index API|APIs REST]], pour afficher des données venant d'un backend.
:::

## 1. Les trois langages du front

| Langage | Rôle | Analogie |
| --- | --- | --- |
| **HTML** | la **structure** et le **sens** du contenu | le squelette |
| **CSS** | la **présentation** (couleurs, mise en page) | les vêtements |
| **JavaScript** | le **comportement** (interactions, données) | les muscles |

Pourquoi un data scientist s'y intéresse : tableaux de bord (Streamlit et Dash génèrent du HTML), rapports interactifs, démonstrations de modèles, documentation, et ce portail lui-même, écrit en HTML, CSS et JS sans framework.

## 2. HTML sémantique

Un document HTML est un **arbre** d'éléments. Une balise **sémantique** dit **ce qu'est** le contenu, pas à quoi il ressemble.

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Prédiction de churn — tableau de bord</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>Churn clients</h1>
    <nav aria-label="Navigation principale">
      <ul><li><a href="/">Accueil</a></li><li><a href="/modeles">Modèles</a></li></ul>
    </nav>
  </header>

  <main>
    <section aria-labelledby="titre-kpi">
      <h2 id="titre-kpi">Indicateurs du mois</h2>
      <article class="carte"><h3>Taux de churn</h3><p><data value="0.042">4,2 %</data></p></article>
    </section>

    <figure>
      <img src="roc.png" alt="Courbe ROC du modèle : AUC de 0,87, nettement au-dessus de la diagonale du hasard">
      <figcaption>Figure 1 — Courbe ROC sur le jeu de test.</figcaption>
    </figure>

    <form action="/predire" method="post">
      <label for="anciennete">Ancienneté (mois)</label>
      <input id="anciennete" name="anciennete" type="number" min="0" required>
      <button type="submit">Prédire</button>
    </form>
  </main>

  <footer><p>© 2026 — Projet IABD</p></footer>
  <script src="app.js" defer></script>
</body>
</html>
```

| Élément | Sens |
| --- | --- |
| `header`, `footer`, `nav`, `main` | zones de page (un seul `main`) |
| `section` | regroupement thématique, avec un titre |
| `article` | contenu autonome (carte, billet, commentaire) |
| `h1` à `h6` | **hiérarchie** des titres : ne pas sauter de niveau pour le style |
| `button` / `a` | une **action** / une **navigation** vers une URL |
| `table`, `th`, `caption` | des **données tabulaires**, jamais pour la mise en page |

Les deux lignes indispensables du `head` : `charset="utf-8"` (sinon les accents cassent) et la meta **viewport**, sans laquelle un téléphone affiche la page comme sur un écran de 980 px, dézoomée. L'attribut `defer` charge le script sans bloquer l'affichage et l'exécute une fois l'arbre HTML construit.

## 3. Accessibilité (a11y)

Une page accessible est utilisable au **clavier**, avec un **lecteur d'écran**, en zoom 200 %, par une personne daltonienne. En France, le **RGAA** l'impose aux services publics et, depuis le 28 juin 2025 (transposition de l'*European Accessibility Act*), à de nombreux services numériques privés (e-commerce, banque…).

| Règle | Pourquoi |
| --- | --- |
| `alt` sur chaque image : décrire **l'information**, `alt=""` si décorative | le lecteur d'écran lit l'`alt` |
| un `label for` relié à chaque champ | cliquer sur le label donne le focus ; le champ est annoncé |
| de vrais `button` et `a`, pas des `div` cliquables | focus clavier, touche Entrée et rôle fournis gratuitement |
| contraste suffisant (4,5:1 pour le texte normal, WCAG niveau AA) | lisibilité |
| ne pas transmettre l'information **par la seule couleur** | daltonisme : ajouter une icône ou un texte |
| focus visible (ne pas supprimer `outline` sans le remplacer) | navigation au clavier |

::: tip Première règle d'ARIA
Les attributs **ARIA** (`aria-label`, `role`, `aria-expanded`…) complètent la sémantique quand HTML ne suffit pas. Mais la première règle de l'ARIA du W3C est : **n'utilisez pas ARIA si un élément HTML natif fait l'affaire**. Un `<button>` vaut mieux qu'un `<div role="button" tabindex="0">` auquel il faudrait ajouter la gestion du clavier.
:::

## 4. CSS : sélecteurs, cascade et spécificité

```css
/* sélecteur { propriété: valeur; } */
p { line-height: 1.6; }                   /* élément */
.carte { border-radius: 12px; }           /* classe */
#titre-kpi { margin-top: 0; }             /* identifiant (à éviter pour le style) */
nav a:hover { text-decoration: underline; }   /* descendant + pseudo-classe */
.carte > h3 { font-size: 1rem; }          /* enfant direct */
input[type="number"] { width: 8ch; }      /* attribut */
```

Quand plusieurs règles visent le même élément, le navigateur applique la **cascade** :

1. **Importance** : `!important` l'emporte (à éviter : c'est une escalade sans fin).
2. **Spécificité**, comptée comme un triplet (id, classe, élément) : `#a` = (1,0,0) > `.b.c` = (0,2,0) > `div p` = (0,0,2). Les attributs et pseudo-classes comptent comme des classes.
3. **Ordre** : à spécificité égale, la **dernière** règle gagne.

Certaines propriétés (couleur, police) sont **héritées** par les enfants ; d'autres (marges, bordures) non.

## 5. Le modèle de boîte

Chaque élément est une boîte : **contenu**, puis **padding** (intérieur), **border**, et **margin** (extérieur).

```text
┌──────────── margin ─────────────┐
│ ┌────────── border ───────────┐ │
│ │ ┌──────── padding ────────┐ │ │
│ │ │        contenu          │ │ │
│ │ └─────────────────────────┘ │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

Par défaut (`box-sizing: content-box`), `width: 300px` ne concerne **que le contenu** : avec 20 px de padding et 2 px de bordure de chaque côté, la boîte mesure \(300 + 2 \times 20 + 2 \times 2 = 344\) px. Presque tous les projets commencent donc par :

```css
*, *::before, *::after { box-sizing: border-box; }   /* width inclut padding et border */
```

Autres pièges : les **marges verticales** de deux blocs adjacents **fusionnent** (on garde la plus grande, pas la somme) ; les éléments `inline` (`span`, `a`) ignorent `width`, `height` et les marges verticales.

## 6. Flexbox et grid

| | **Flexbox** | **Grid** |
| --- | --- | --- |
| Dimension | **une** (ligne **ou** colonne) | **deux** (lignes **et** colonnes) |
| Logique | le contenu dicte la taille | la grille dicte le placement |
| Usage typique | barre de navigation, alignement de boutons, centrage | mise en page de page, galerie de cartes, tableau de bord |

```css
/* Flexbox : une barre de navigation */
.barre {
  display: flex;
  justify-content: space-between;   /* axe principal (horizontal ici) */
  align-items: center;              /* axe secondaire */
  gap: 1rem;
  flex-wrap: wrap;                  /* passe à la ligne si l'écran est étroit */
}
.barre .recherche { flex: 1; }      /* prend l'espace restant */

/* Centrer parfaitement un élément */
.centre { display: grid; place-items: center; min-height: 100vh; }

/* Grid : cartes qui se réorganisent seules, sans media query */
.cartes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 1rem;
}

/* Grid : mise en page nommée */
.page {
  display: grid;
  grid-template-areas: "entete entete" "menu contenu" "pied pied";
  grid-template-columns: 220px 1fr;
}
header { grid-area: entete; }
```

`repeat(auto-fill, minmax(240px, 1fr))` signifie : « autant de colonnes d'au moins 240 px que possible, qui se partagent l'espace restant ». Le `min(100%, 240px)` évite un débordement sur les écrans plus étroits que 240 px.

## 7. Responsive et mobile first

On écrit d'abord le style **mobile** (une colonne), puis on **enrichit** pour les grands écrans avec des media queries `min-width` :

```css
:root {                               /* variables CSS (custom properties) */
  --accent: #2563eb;
  --espace: 1rem;
}
body { font-family: system-ui, sans-serif; margin: 0; padding: var(--espace); }
.page { display: grid; grid-template-columns: 1fr; gap: var(--espace); }
img { max-width: 100%; height: auto; }   /* les images ne débordent jamais */

@media (min-width: 768px) {              /* tablette et plus */
  .page { grid-template-columns: 220px 1fr; }
}

@media (prefers-color-scheme: dark) {    /* respecter le thème du système */
  :root { --accent: #60a5fa; }
  body { background: #0f172a; color: #e2e8f0; }
}

@media (prefers-reduced-motion: reduce) {   /* accessibilité : moins d'animations */
  * { animation: none !important; transition: none !important; }
}
```

| Unité | Relative à | Usage |
| --- | --- | --- |
| `px` | pixel CSS | bordures fines |
| `rem` | taille de police de la racine (souvent 16 px) | typographie, espacements : respecte le zoom de l'utilisateur |
| `em` | police de l'élément courant | composants qui s'adaptent à leur texte |
| `%` | conteneur parent | largeurs fluides |
| `vw`, `vh`, `dvh` | taille de la fenêtre (`dvh` tient compte des barres mobiles) | sections plein écran |
| `ch` | largeur du caractère « 0 » | largeur de champs, lignes de 60-75 caractères |

::: quiz Quiz 1.1 — Spécificité
Un paragraphe `<p class="note" id="intro">` est visé par `p.note { color: blue }`, `#intro { color: red }` et `.note { color: green }` (déclarée en dernier). Quelle couleur s'affiche ?

- [ ] blue, car c'est la règle la plus précise sur l'élément
- [x] red, car un identifiant (1,0,0) l'emporte sur toute combinaison de classes et d'éléments
- [ ] green, car c'est la dernière règle déclarée
- [ ] un mélange des trois
  > Spécificités : `p.note` = (0,1,1), `#intro` = (1,0,0), `.note` = (0,1,0). L'ordre ne départage qu'à spécificité **égale**. C'est pour cela qu'on évite les `#id` en CSS : ils sont très difficiles à surcharger ensuite.
:::

::: quiz Quiz 1.2 — Modèle de boîte
Avec `box-sizing: border-box`, `width: 300px`, `padding: 20px` et `border: 2px solid`, quelle est la largeur totale (hors marges) ?

- [x] 300 px
- [ ] 322 px
- [ ] 342 px
- [ ] 344 px
  > En `border-box`, la largeur déclarée **inclut** padding et bordure : le contenu se réduit à \(300 - 40 - 4 = 256\) px. En `content-box` (le défaut), on aurait 344 px.
:::

::: quiz Quiz 1.3 — Accessibilité
Quel élément utiliser pour un contrôle qui ouvre un panneau de filtres sur la même page ?

- [ ] `<a href="#">Filtres</a>`
- [ ] `<div class="bouton" onclick="ouvrir()">Filtres</div>`
- [x] `<button type="button" aria-expanded="false" aria-controls="filtres">Filtres</button>`
- [ ] `<span>Filtres</span>`
  > Une **action** qui ne change pas d'URL est un bouton. `<button>` est focalisable et activable au clavier ; `aria-expanded` annonce l'état ouvert/fermé au lecteur d'écran (à mettre à jour en JS). Le `div` n'est pas accessible au clavier et le lien `href="#"` ment sur sa nature.
:::

::: exo Exercice 1 — Une grille de KPI responsive
Écris le HTML et le CSS d'une section « Indicateurs » contenant 4 cartes (titre + valeur). Contraintes : une colonne sur mobile, autant de colonnes que possible au-delà (cartes d'au moins 200 px), espacement de 1 rem, valeur en gros caractères, et une carte « alerte » signalée autrement que par la couleur.
?? Voir la solution
```html
<section class="kpis" aria-labelledby="titre-kpis">
  <h2 id="titre-kpis">Indicateurs</h2>
  <div class="grille">
    <article class="carte"><h3>Clients actifs</h3><p class="valeur">12 480</p></article>
    <article class="carte"><h3>Churn</h3><p class="valeur">4,2 %</p></article>
    <article class="carte alerte"><h3>Latence p99</h3><p class="valeur">⚠ 812 ms <span class="visually-hidden">(au-dessus du seuil)</span></p></article>
    <article class="carte"><h3>AUC</h3><p class="valeur">0,87</p></article>
  </div>
</section>
```

```css
*, *::before, *::after { box-sizing: border-box; }
.grille {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr));
  gap: 1rem;
}
.carte { padding: 1rem; border: 1px solid #cbd5e1; border-radius: 12px; }
.carte h3 { margin: 0 0 .5rem; font-size: 1rem; }
.valeur { margin: 0; font-size: 2rem; font-weight: 700; }
.alerte { border: 3px solid #b91c1c; }              /* bordure épaisse + icône, pas seulement la couleur */
.visually-hidden {                                  /* lu par les lecteurs d'écran, invisible à l'écran */
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}
```

La grille `auto-fill` + `minmax` donne naturellement une colonne sur un téléphone : aucune media query n'est nécessaire. L'alerte combine bordure épaisse, icône et texte caché pour les lecteurs d'écran : l'information ne repose pas sur la seule couleur.
:::

::: culture Repères
- **1989-1991** : Tim Berners-Lee invente le Web au CERN (HTML, HTTP, URL). **1994** : Håkon Wium Lie propose CSS ; le W3C est fondé.
- **2010** : Ethan Marcotte popularise le *responsive web design*. **2014** : HTML5 devient recommandation W3C ; HTML est aujourd'hui un « standard vivant » maintenu par le WHATWG.
- **2017** : CSS Grid arrive simultanément dans les principaux navigateurs.

Ressources : [MDN Web Docs (référence)](https://developer.mozilla.org/fr/), [Flexbox Froggy](https://flexboxfroggy.com/#fr), [Grid Garden](https://cssgridgarden.com/#fr), [WCAG 2.2 en bref](https://www.w3.org/WAI/standards-guidelines/wcag/fr), [RGAA](https://accessibilite.numerique.gouv.fr/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| HTML | structure et **sens** : `header`, `nav`, `main`, `section`, `article`, hiérarchie des titres, `lang`, `charset`, viewport |
| Accessibilité | `alt`, `label`, vrais `button`/`a`, contraste 4,5:1, pas d'information par la seule couleur, focus visible ; HTML natif avant ARIA |
| Cascade | importance > spécificité (id, classe, élément) > ordre ; héritage de certaines propriétés |
| Boîte | contenu + padding + border + margin ; `box-sizing: border-box` partout |
| Mise en page | flexbox = 1 dimension, grid = 2 dimensions ; `auto-fill` + `minmax` |
| Responsive | mobile first + `min-width`, unités relatives (`rem`, `%`, `ch`), `prefers-color-scheme`, `prefers-reduced-motion` |

## 🔗 Voir aussi

- **Matière** : [[Cours/web/Index Web|Index Développement web]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/web/md/1-javascript-dom-fetch|JavaScript, DOM, fetch et publication]]
- **Liens** : [[Cours/api/Index API|APIs REST]] · [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]]
