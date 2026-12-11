---
title: Antisèche Web (HTML, CSS, JavaScript)
subtitle: HTML sémantique, accessibilité, cascade, modèle de boîte, flexbox et grid, responsive, JavaScript, DOM, événements, async/await, fetch, CORS et GitHub Pages — l'essentiel sur une page.
domains: DATA, IA
tags: web, HTML, sémantique, accessibilité, a11y, ARIA, CSS, cascade, spécificité, box-sizing, flexbox, grid, responsive, mobile first, media queries, JavaScript, const, let, DOM, querySelector, textContent, événements, délégation, Promise, async, await, fetch, CORS, modules ES, GitHub Pages
niveau: Révision express
---

Fiche de révision des deux modules : structurer et styliser une page, puis la rendre interactive.

## HTML sémantique

```html
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tableau de bord</title>
</head>
<body>
  <header><nav><a href="./">Accueil</a></nav></header>
  <main>
    <h1>Ventes</h1>
    <section><h2>Par région</h2><img src="carte.png" alt="Carte des ventes : l'Ouest domine"></section>
    <form><label for="q">Rechercher</label><input id="q" name="q"><button>OK</button></form>
  </main>
  <footer>…</footer>
</body>
</html>
```

Un seul `h1`, titres sans saut de niveau ; `button` pour une action, `a` pour une navigation.

## Accessibilité

`alt` sur les images porteuses de sens (vide `alt=""` si décoratives) · `label` relié à chaque champ · contraste **4,5:1** · pas d'information par la **seule couleur** · focus **visible** · navigation au clavier · **HTML natif avant ARIA**.

## Cascade

`!important` > **spécificité** (id > classe/attribut/pseudo-classe > élément) > **ordre** d'apparition. Certaines propriétés (couleur, police) s'**héritent**.

```css
*, *::before, *::after { box-sizing: border-box; }   /* largeur = contenu + padding + bordure */
.cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: 1rem; }
.barre  { display: flex; justify-content: space-between; align-items: center; }
@media (min-width: 48rem) { .barre { gap: 2rem; } }              /* mobile first */
@media (prefers-reduced-motion: reduce) { * { animation: none; } }
```

**Boîte** : contenu + padding + border + margin. **Flexbox** = 1 dimension, **grid** = 2 dimensions. Unités relatives (`rem`, `%`, `ch`), `prefers-color-scheme` pour le thème sombre.

## JavaScript pour qui connaît Python

| Python | JavaScript |
| --- | --- |
| `x = 1` | `const x = 1;` (ou `let` si réaffecté ; jamais `var`) |
| `==` | **`===`** (sans conversion de type) |
| `f"{x}"` | `` `${x}` `` |
| `lambda x: x * 2` | `x => x * 2` |
| compréhension | `.map()`, `.filter()`, `.reduce()` |
| `d.get("a", 0)` | `d?.a ?? 0` |
| `sorted(l)` | `[...l].sort((a, b) => a - b)` (sans comparateur : tri **lexicographique** !) |

## DOM et événements

```js
const liste = document.querySelector("#liste");
for (const nom of ["Ada", "Alan"]) {
  const li = document.createElement("li");
  li.textContent = nom;                         // jamais innerHTML avec une donnée (XSS)
  liste.append(li);
}
liste.addEventListener("click", (e) => {        // délégation : un seul écouteur
  const li = e.target.closest("li");
  if (li) li.classList.toggle("choisi");
});
```

## Asynchrone et fetch

```js
async function charger() {
  try {
    const r = await fetch("data/ventes.json", { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`); // fetch ne rejette PAS sur 404/500
    return await r.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}
```

Un seul thread + **boucle d'événements** : code synchrone, puis **microtâches** (promesses), puis **tâches** (`setTimeout`). POST : `JSON.stringify` + en-tête `Content-Type: application/json`.

## CORS et publication

- **CORS** : protection **du navigateur** contre les lectures cross-origin, réglée **côté serveur** (`Access-Control-Allow-Origin`) ; ne protège **pas** l'API d'autres clients.
- Modules ES : `<script type="module">`, `import`/`export`.
- **GitHub Pages** : chemins **relatifs**, `.nojekyll` si besoin, **aucun secret** côté client (tout le code est lisible).

::: quiz Auto-test — tri
Que renvoie `[10, 9, 1].sort()` en JavaScript ?
- [ ] `[1, 9, 10]`
- [x] `[1, 10, 9]`
- [ ] `[10, 9, 1]`
> Sans comparateur, les éléments sont comparés comme des chaînes : "10" < "9". Utiliser `sort((a, b) => a - b)`.
:::

::: culture Ressources
- [MDN Web Docs](https://developer.mozilla.org/fr/) · [web.dev](https://web.dev/learn) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [CSS-Tricks : Flexbox](https://css-tricks.com/snippets/css/a-guide-to-flexbox/)
:::
