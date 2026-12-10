# Créer un cours en Markdown (sans coder)

Ce portail intègre un **système de cours industrialisé** : tu écris un simple fichier
Markdown (`.md`), et le moteur fabrique automatiquement la page complète (sommaire, quiz,
exercices, encarts, maths), l'ajoute au **portail**, à la **navbar** et à la **recherche**.

> 🧭 Modèle prêt à copier avec toute la syntaxe : [`Cours/_modeles/_MODELE-de-cours.md`](../Cours/_modeles/_MODELE-de-cours.md)

## Les 3 étapes pour ajouter un cours

### 1. Crée un dossier pour la matière
```
Cours/<nom-matiere>/md/
```

### 2. Écris tes modules en Markdown
Un fichier `.md` par module, par exemple `Cours/<nom-matiere>/md/0-intro.md`.
Commence par le **front-matter** (bloc entre `---`), puis le contenu :

```markdown
---
title: Mon premier module
subtitle: Une phrase d'accroche.
domains: DATA, IA
tags: mot-clé1, mot-clé2
objectifs: Ce que l'étudiant saura faire.
---

## 1. Première section
Du texte **Markdown** normal...

::: quiz Quiz 1.1
Ma question ?
- [ ] Mauvaise réponse
- [x] Bonne réponse
> Explication affichée après la réponse.
:::
```

### 3. Déclare la matière dans le manifeste
Ouvre [`matieres/cours.js`](../matieres/cours.js) et ajoute une entrée dans `subjects` :

```js
{
  code: "GIT",                          // identifiant court UNIQUE (URL ?c=GIT)
  name: "Git & GitHub",
  emoji: "🔧",
  color: "#f05133",
  desc: "Description de la carte du portail.",
  tags: ["commit", "branch"],
  modules: [
    { id: "bases", title: "Les bases", desc: "…",
      badge: "Module 1", file: "Cours/git/md/0-bases.md" }
  ]
}
```

**C'est fini.** La matière apparaît sur le portail, dans le menu « Cours » et dans la recherche.
La page du cours est servie par `cours.html?c=GIT` (index) et `cours.html?c=GIT&m=bases` (module).

> 💼 Si le sujet figure dans le catalogue **« Compétences pro »** (`competences.html`), reprends
> exactement son `code` depuis [`matieres/competences.js`](../matieres/competences.js) (le cours sera alors rangé dans
> la section « 💼 Compétences pro » de l'accueil et du menu ; sans ligne dans ce fichier, c'est une grande matière) : la carte du
> catalogue devient « Disponible » et pointe vers ton cours, sans autre modification.

## Syntaxe disponible

| Élément | Écriture |
|---|---|
| Section (+ sommaire auto) | `## Titre` |
| Gras / italique / code | `**gras**` · `*italique*` · `` `code` `` |
| Lien | `[texte](url)` |
| Liste | `- item` ou `1. item` |
| Tableau | `\| A \| B \|` + ligne `\|---\|---\|` |
| Bloc de code | ` ```python ... ``` ` |
| Maths | `\( inline \)` et `\[ bloc \]` (LaTeX, via MathJax) |
| Définition / théorème / exemple | `::: def`, `::: theorem`, `::: example` … + `:::` |
| Astuce / piège / info / note | `::: tip`, `::: warn`, `::: info`, `::: note`, `::: goal` |
| Data-IA / comparaison Python / pourquoi | `::: data`, `::: py`, `::: why` |
| Usages & métiers | `::: jobs Titre` + un tableau Markdown |
| Quiz | `::: quiz` avec `- [x]` pour la bonne réponse + `> explication` |
| Exercice corrigé | `::: exo` … `?? Voir la solution` … `:::` |
| Culture & histoire | `::: culture` … `:::` |

## Bon à savoir

- **Aucune compilation** : le rendu se fait à l'ouverture de la page.
- **Progression** : chaque matière a sa barre de progression (modules terminés), stockée
  localement par navigateur. Clé : `cours-<code>-done`.
- **Hors-ligne / `file://`** : la lecture des `.md` nécessite un contexte `http(s)`
  (GitHub Pages, ou `python -m http.server`). En `file://`, certains navigateurs la bloquent ;
  le moteur affiche alors un message expliquant comment faire.
- **Recherche fine** : les titres de matière et de module sont indexés automatiquement au
  chargement. Pour indexer aussi les **sections** (recherche profonde) dans l'index global
  partagé, lance `py assets/build-search-index.py` (optionnel).
