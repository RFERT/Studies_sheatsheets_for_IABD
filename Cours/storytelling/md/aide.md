---
title: Antisèche Data storytelling & dataviz
subtitle: Explorer contre expliquer, grande idée, récit, choix du graphique, perception, couleur d'accent, désencombrement, tableaux de bord, graphiques trompeurs et paradoxe de Simpson — l'essentiel sur une page.
domains: DATA, IA
tags: storytelling, dataviz, grande idée, récit, storyboard, titre-message, choix du graphique, barres, lignes, histogramme, nuage de points, petits multiples, Cleveland et McGill, attributs préattentifs, Gestalt, couleur, viridis, daltonisme, désencombrement, tableau de bord, KPI, indicateurs de vanité, Goodhart, axe tronqué, facteur de mensonge, Simpson
niveau: Révision express
---

Fiche de révision des deux modules : construire le récit et choisir le graphique, puis le design et les pièges.

## Explorer n'est pas expliquer

Explorer : **des dizaines** de graphiques rapides pour trouver. Expliquer : **quelques** graphiques soignés pour transmettre une idée à un public.

## La grande idée et le récit

**Grande idée** : une phrase complète = **point de vue** + **enjeu** + ce qu'on **attend du public**. Récit : **contexte → tension → résolution → appel à l'action**. Storyboard en **titres-phrases** ; test des **trois minutes** (peut-on raconter l'histoire sans support ?).

## Choisir le graphique selon le message

| Message | Graphique |
| --- | --- |
| comparer des catégories | **barres** (triées, horizontales si libellés longs) |
| évolution dans le temps | **lignes** |
| distribution | histogramme, boîtes à moustaches |
| relation entre deux variables | **nuage de points** |
| composition | barres empilées à 100 % (éviter les camemberts à nombreuses parts) |
| nombreuses séries | **petits multiples** |
| valeurs précises | un tableau |

**Cleveland et McGill (1984)** : **positions** et **longueurs** sont bien perçues ; angles, surfaces, saturation des couleurs mal perçus.

## Du graphique par défaut au graphique qui parle

Trier · une **couleur d'accent** sur l'élément important, le reste en gris · **étiquettes directes** plutôt que légende · **titre-message** (« Le Nord recule de 18 % ») · retirer l'inutile.

```python
import io
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

regions = {"Ouest": 31, "Sud": 27, "Est": 22, "Nord": 18}
fig, ax = plt.subplots(figsize=(6, 3))
noms = list(regions)[::-1]
barres = ax.barh(noms, [regions[n] for n in noms], color=["#d62728" if n == "Nord" else "#bbbbbb" for n in noms])
ax.bar_label(barres, fmt="%d %%", padding=3)
ax.set_title("Le Nord est la seule région en recul (−18 % sur un an)", loc="left")
for cote in ("top", "right", "bottom"): ax.spines[cote].set_visible(False)
ax.set_xticks([])
fig.savefig(io.BytesIO(), format="png", bbox_inches="tight")
print("graphique généré :", len(noms), "barres, titre-message, accent sur le Nord")
```

## Couleur et désencombrement

- Palettes **séquentielles** (une quantité), **divergentes** (écart à une référence), **qualitatives** (catégories) ; **viridis** plutôt que *jet* ; penser au **daltonisme** (≈ 8 % des hommes) ; même couleur = même sens partout.
- **Attributs préattentifs** (couleur, taille, position) captent l'œil avant la lecture ; lois de la **Gestalt** (proximité, similarité, enclos).
- Retirer la 3D, les bordures, les quadrillages lourds, les légendes inutiles et les fausses précisions (« 12,4783 % »).

## Tableaux de bord

Un **public** et ses **questions** ; **peu de KPI** actionnables et **contextualisés** (objectif, période précédente) ; lecture en **F** (le plus important en haut à gauche) ; **date de mise à jour** visible. Éviter les **indicateurs de vanité** (vues, téléchargements sans lien avec la valeur). **Loi de Goodhart** : quand une mesure devient un objectif, elle cesse d'être une bonne mesure.

## Graphiques trompeurs

Barres à **axe tronqué**, double axe, 3D, surfaces au lieu de longueurs, **période choisie**, valeurs absolues au lieu de taux, cumul qui masque une baisse, corrélation présentée comme causalité.

**Facteur de mensonge** (Tufte) = effet montré par le graphique / effet réel dans les données (idéal : 1).

## Paradoxe de Simpson

```python
donnees = {"A": {"petits": (81, 87), "gros": (192, 263)}, "B": {"petits": (234, 270), "gros": (55, 80)}}
for t, groupes in donnees.items():
    total = [sum(x) for x in zip(*groupes.values())]
    detail = ", ".join(f"{g} {s / n:.0%}" for g, (s, n) in groupes.items())
    print(f"traitement {t} : {detail} → global {total[0] / total[1]:.0%}")
```

A est meilleur **dans chaque groupe** mais moins bon **au global**, parce qu'il a été donné surtout aux cas difficiles (calculs rénaux, 1986). Toujours vérifier les **sous-groupes** et la variable de confusion.

::: quiz Auto-test — choix
On veut montrer l'évolution mensuelle du chiffre d'affaires sur 3 ans. Quel graphique ?
- [ ] un camembert par mois
- [x] une courbe (lignes), avec l'élément clé mis en avant dans le titre
- [ ] un nuage de points sans ordre
> Les lignes montrent naturellement une évolution temporelle et ses tendances.
:::

::: culture Ressources
- [Storytelling with Data](https://www.storytellingwithdata.com/) · [From Data to Viz](https://www.data-to-viz.com/) · [ColorBrewer](https://colorbrewer2.org/) · [Edward Tufte](https://www.edwardtufte.com/)
:::
