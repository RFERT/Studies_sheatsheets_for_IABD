---
title: Data storytelling — structurer une histoire et choisir le bon graphique
subtitle: Transformer une analyse en un message qui fait agir : trouver la grande idée, construire le récit, et choisir pour chaque message le graphique qui le rend évident.
domains: DATA, IA
tags: data storytelling, dataviz, visualisation, récit, grande idée, contexte, public, arc narratif, storyboard, exploratoire, explicative, type de graphique, barres, lignes, nuage de points, histogramme, boîte à moustaches, carte de chaleur, camembert, tableau, petits multiples, matplotlib, seaborn, Plotly
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Distinguer analyse exploratoire et communication explicative ; formuler la « grande idée » d'une présentation ; construire un récit (contexte, tension, résolution, appel à l'action) et un storyboard ; choisir le graphique adapté au message (comparaison, évolution, distribution, relation, composition) ; produire un graphique annoté avec matplotlib.
---

::: goal Prérequis
- [[Cours/python/Index Python & Data|Python & Data]] (pandas, matplotlib) ; [[Cours/vulgarisation/Index Vulgarisation|Vulgarisation]] (public, message clé).
:::

## 1. Explorer n'est pas expliquer

| | **Analyse exploratoire** | **Communication explicative** |
| --- | --- | --- |
| Pour qui | soi-même, l'équipe data | un public (décideur, métier, client) |
| But | **trouver** ce qui est intéressant | **transmettre** ce qu'on a trouvé, pour faire agir |
| Nombre de graphiques | des dizaines, vite faits | quelques-uns, soignés |
| Style | brut, axes par défaut | épuré, annoté, avec un message |

L'erreur classique : présenter les 40 graphiques de l'exploration (« voici tout ce que nous avons regardé »). Le public n'a pas besoin des 99 pierres retournées, mais des **une ou deux pépites** trouvées dessous (image de Cole Nussbaumer Knaflic, *Storytelling with Data*).

## 2. La grande idée

Avant d'ouvrir un outil de visualisation, on formule la **grande idée** (*big idea*) : **une phrase complète** qui contient le point de vue et l'enjeu.

| Pas une grande idée | Une grande idée |
| --- | --- |
| « Analyse du churn 2025 » (un sujet) | « Les clients qui ne reçoivent aucune aide pendant leur premier mois partent deux fois plus : un appel de bienvenue réduirait le churn de 15 %, pour un coût de 40 k€. » |
| « Résultats du modèle » | « Le modèle repère 7 départs sur 10 un mois à l'avance : assez pour lancer un pilote de fidélisation dans une région. » |

Test : si quelqu'un ne retenait **que** cette phrase, aurait-il compris l'essentiel et ce qu'on attend de lui ?

## 3. Construire le récit

Une histoire efficace suit un **arc narratif** connu depuis Aristote : un début, un milieu, une fin.

```text
 CONTEXTE           TENSION / PROBLÈME              RÉSOLUTION                APPEL À L'ACTION
 « Voici la      →  « Mais quelque chose ne va   →  « Voici ce que les      →  « Voici ce que nous
   situation »        pas, et ça coûte cher »         données montrent »        vous proposons »
 (1 graphique)      (1-2 graphiques : l'écart,      (1-2 graphiques :          (pas de graphique :
                     la tendance inquiétante)        la cause, la solution)      une décision)
```

Le **storyboard** consiste à esquisser à la main (papier, post-it) la suite des diapositives avant de les produire : chaque diapositive porte **un message** écrit en **titre-phrase** (« Les ventes en ligne ont dépassé les magasins en 2025 », et non « Ventes par canal »). On vérifie que la suite des seuls titres raconte toute l'histoire.

::: tip Le test des trois minutes
Pourriez-vous raconter votre histoire en **trois minutes**, sans support, à quelqu'un dans un ascenseur ? Si oui, vous avez clarifié votre message ; si non, la présentation risque de l'être encore moins.
:::

## 4. Choisir le bon graphique

On choisit le graphique d'après **le message**, pas d'après les données disponibles ou l'esthétique :

| Message | Graphique adapté | À éviter |
| --- | --- | --- |
| **comparer** des catégories | **barres** horizontales (libellés longs) ou verticales, **triées** | camembert à 8 parts, barres 3D |
| montrer une **évolution** dans le temps | **lignes** (temps continu), barres (peu de périodes) | lignes reliant des catégories non ordonnées |
| montrer une **distribution** | **histogramme**, densité, **boîte à moustaches** (pour comparer plusieurs groupes), *violin plot* | moyenne seule (cache la dispersion et les valeurs extrêmes) |
| montrer une **relation** entre deux variables | **nuage de points**, avec éventuellement une tendance | deux courbes sur deux axes différents (double axe) |
| montrer une **composition** (parts d'un tout) | barres **empilées à 100 %**, *waterfall* (contributions successives), camembert **seulement** avec 2 ou 3 parts | camembert à nombreuses parts, anneaux décoratifs |
| **beaucoup** de catégories ou de séries | **petits multiples** (une petite vignette par catégorie, mêmes axes) | un graphique « spaghetti » à 12 courbes |
| valeurs **précises** à consulter | **tableau** (bien mis en forme) | un graphique où il faut deviner les valeurs |
| deux dimensions croisées | **carte de chaleur** (*heatmap*) | — |
| données **géographiques** | carte choroplèthe (taux, pas volumes) | carte de volumes, qui ne fait que montrer où vivent les gens |

L'œil compare **bien** des **positions** sur une échelle commune et des **longueurs**, **mal** des angles, des surfaces et des couleurs (hiérarchie établie par Cleveland et McGill en 1984). C'est pourquoi les barres l'emportent presque toujours sur le camembert pour comparer.

### Un exemple : du graphique par défaut au graphique qui parle

```python
import io
import matplotlib
matplotlib.use("Agg")                                       # pas de fenêtre : on enregistre l'image
import matplotlib.pyplot as plt

canaux = ["Magasins", "Site web", "Application", "Marketplace", "Téléphone"]
croissance = [-4.0, 12.5, 31.0, 8.0, -9.5]                  # évolution du CA 2025 vs 2024, en %

# Version « exploratoire » : ordre arbitraire, aucun message
fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(canaux, croissance)
ax.set_title("Croissance par canal")
fig.savefig(io.BytesIO(), format="png"); plt.close(fig)

# Version « explicative » : triée, horizontale, une seule couleur d'accent, titre-message, annotations
ordre = sorted(zip(croissance, canaux))
valeurs, noms = zip(*ordre)
couleurs = ["#2563EB" if n == "Application" else "#B0B7C3" for n in noms]
fig, ax = plt.subplots(figsize=(7, 3.2))
ax.barh(noms, valeurs, color=couleurs)
ax.axvline(0, color="#555555", linewidth=0.8)
for v, n in zip(valeurs, noms):
    ax.text(v + (0.8 if v >= 0 else -0.8), n, f"{v:+.1f} %", va="center", ha="left" if v >= 0 else "right", fontsize=9)
ax.set_title("L'application tire la croissance (+31 %) ; magasins et téléphone reculent", loc="left", fontsize=11)
for cote in ("top", "right", "bottom"):
    ax.spines[cote].set_visible(False)
ax.set_xticks([])
ax.tick_params(axis="y", length=0)
tampon = io.BytesIO()
fig.savefig(tampon, format="png", dpi=150, bbox_inches="tight"); plt.close(fig)
print("graphique explicatif généré :", len(tampon.getvalue()) // 1024, "Kio")
```

La seconde version **trie** les barres, met en **couleur** uniquement ce qui porte le message, remplace l'axe par des **étiquettes directes** et utilise un **titre-phrase**. Le lecteur comprend en deux secondes ce qu'il aurait mis trente secondes à déduire, ou n'aurait pas vu.

| Outil | Points forts |
| --- | --- |
| **matplotlib** | contrôle total, figures statiques pour rapports et articles |
| **seaborn** | graphiques statistiques en une ligne (distributions, relations, catégories), sur matplotlib |
| **Plotly**, Altair, Bokeh | graphiques **interactifs** (survol, zoom) pour le Web et les notebooks |
| **Power BI**, Tableau, Looker Studio, Superset, Metabase | tableaux de bord pour le métier (module 2) |

::: quiz Quiz 1.1 — Grande idée
Laquelle de ces formulations est une « grande idée » au sens du storytelling ?

- [ ] « Analyse des ventes du premier trimestre »
- [ ] « Résultats du tableau de bord »
- [x] « Les ventes de l'application ont crû de 31 % ; doubler son budget marketing au deuxième trimestre rapporterait environ 400 k€ »
- [ ] « Présentation des données »
  > Une grande idée est une phrase complète, avec un point de vue, un enjeu et ce qu'on attend du public. Les autres formulations ne sont que des sujets.
:::

::: quiz Quiz 1.2 — Type de graphique
Tu veux montrer que l'âge des clients qui résilient est très dispersé selon les régions, et comparer 6 régions. Quel graphique choisir ?

- [ ] Un camembert par région
- [ ] La moyenne d'âge par région en barres
- [x] Des boîtes à moustaches (ou des violons) côte à côte, une par région
- [ ] Une carte de France colorée par le nombre de résiliations
  > Le message porte sur la **distribution** (dispersion) et la **comparaison** entre groupes : les boîtes à moustaches montrent médiane, quartiles et valeurs extrêmes de chaque région sur une même échelle. Une moyenne cacherait la dispersion ; une carte de volumes ne parle pas d'âge.
:::

::: quiz Quiz 1.3 — Perception
Pourquoi les barres sont-elles généralement préférables au camembert pour comparer des catégories ?

- [ ] Parce que les camemberts sont démodés
- [x] Parce que l'œil compare précisément des longueurs alignées sur une échelle commune, mais mal des angles et des surfaces
- [ ] Parce que les barres prennent moins de place
- [ ] Parce que les camemberts ne peuvent pas afficher de pourcentages
  > C'est le résultat des expériences de Cleveland et McGill (1984) sur la précision des jugements visuels. Un camembert reste lisible pour 2 ou 3 parts très différentes (« la moitié », « un quart »).
:::

::: exo Exercice 1 — Storyboard d'une analyse de churn
Ton analyse montre : (1) le churn mensuel est passé de 2,1 % à 3,4 % en un an ; (2) la hausse est concentrée sur les clients arrivés via une offre promotionnelle ; (3) ces clients n'utilisent presque jamais le service les deux premières semaines ; (4) un test d'e-mail d'accueil sur 2 000 clients a réduit leur churn de 20 %. Propose la grande idée, puis le storyboard (titres-phrases et type de graphique de chaque diapositive).
?? Voir la solution
**Grande idée** : « Le churn a bondi à cause des clients recrutés par promotion, qui décrochent dès les deux premières semaines ; généraliser l'e-mail d'accueil testé réduirait leur churn de 20 %, soit environ 1 200 clients conservés par an. »

| N° | Titre-phrase | Graphique |
| --- | --- | --- |
| 1 | « Le churn mensuel est passé de 2,1 % à 3,4 % en un an » | **ligne** sur 12 mois, valeurs de début et de fin annotées |
| 2 | « Toute la hausse vient des clients recrutés par promotion » | **lignes** par canal d'acquisition (2 couleurs : promotion en accent, autres en gris) ou barres groupées |
| 3 | « Ces clients décrochent dès les deux premières semaines » | courbe de **rétention** (ou histogramme de l'utilisation sur les 14 premiers jours), promotion contre autres |
| 4 | « Un e-mail d'accueil a réduit leur churn de 20 % lors du test » | **barres** test / témoin avec intervalle d'incertitude |
| 5 | « Nous proposons de le généraliser dès avril » | pas de graphique : décision, coût, gain attendu, mesure de suivi |

Contexte (1), tension (2-3), résolution (4), appel à l'action (5). La lecture des seuls titres raconte l'histoire complète.
:::

::: culture Repères
- **1786** : William Playfair invente le graphique en barres et la courbe temporelle ; **1801** : le camembert. **1858** : Florence Nightingale utilise ses diagrammes « en rose » pour convaincre le gouvernement britannique d'améliorer l'hygiène des hôpitaux militaires. **1869** : la carte de Charles Joseph Minard sur la campagne de Russie de Napoléon, souvent citée comme l'un des meilleurs graphiques jamais réalisés.
- **1983** : Edward Tufte, *The Visual Display of Quantitative Information* ; **1984** : Cleveland et McGill classent la précision des encodages visuels.
- **2015** : Cole Nussbaumer Knaflic, *Storytelling with Data*.

Ressources : [Storytelling with Data](https://www.storytellingwithdata.com/), [From Data to Viz (arbre de choix des graphiques)](https://www.data-to-viz.com/), [Financial Times : Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary), [Galerie matplotlib](https://matplotlib.org/stable/gallery/index.html), [Seaborn](https://seaborn.pydata.org/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Explorer contre expliquer | des dizaines de graphiques pour trouver, quelques-uns soignés pour transmettre |
| Grande idée | une phrase complète : point de vue + enjeu + ce qu'on attend du public |
| Récit | contexte, tension, résolution, appel à l'action ; storyboard en titres-phrases ; test des trois minutes |
| Choix du graphique | selon le message : barres (comparer), lignes (évoluer), histogramme et boîtes (distribuer), nuage (relier), barres à 100 % (composer), petits multiples, tableau |
| Perception | positions et longueurs bien perçues ; angles, surfaces, couleurs mal perçus (Cleveland et McGill) |
| Mise en forme | trier, couleur d'accent, étiquettes directes, titre-message |

## 🔗 Voir aussi

- **Matière** : [[Cours/storytelling/Index Storytelling|Index Data storytelling & dataviz]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/storytelling/md/1-design-dashboards-pieges|Couleurs, hiérarchie visuelle, tableaux de bord et graphiques trompeurs]]
- **Liens** : [[Cours/vulgarisation/Index Vulgarisation|Vulgarisation]] · [[Cours/python/Index Python & Data|Python & Data]] · [[Cours/soutenance/Index Soutenance|Soutenance]]
