---
title: Data storytelling — couleurs, hiérarchie visuelle, tableaux de bord et graphiques trompeurs
subtitle: Guider le regard, désencombrer, concevoir des tableaux de bord qui servent vraiment, et reconnaître (pour ne jamais les commettre) les graphiques qui mentent.
domains: DATA, IA
tags: data storytelling, dataviz, attributs préattentifs, couleur, palette séquentielle, palette divergente, palette qualitative, daltonisme, hiérarchie visuelle, Gestalt, désencombrement, encre utile, tableau de bord, KPI, indicateur de vanité, objectif, comparaison, axe tronqué, double axe, 3D, facteur de mensonge, choix de la période, paradoxe de Simpson, valeurs absolues et relatives
niveau: Intermédiaire
duree: 65 min
objectifs: Utiliser les attributs préattentifs et la couleur pour guider le regard ; choisir un type de palette adapté aux données et accessible ; désencombrer un graphique ; concevoir un tableau de bord orienté décision (public, questions, KPI contextualisés, mise en page) ; reconnaître les graphiques trompeurs (axe tronqué, double axe, 3D, période choisie, paradoxe de Simpson) et calculer un facteur de mensonge.
---

::: goal Prérequis
- [[Cours/storytelling/md/0-recit-choisir-graphique|Module 1]] : récit et choix du graphique.
- [[Cours/ecrans/md/1-couleur-tactile-chaine|Couleur et contraste]] (utile).
:::

## 1. Guider le regard

Certains attributs visuels sont perçus **avant** toute lecture consciente, en moins d'un quart de seconde : ce sont les **attributs préattentifs**. Un point rouge parmi des points gris « saute aux yeux ».

| Attribut | Usage |
| --- | --- |
| **couleur** (teinte, intensité) | l'attribut le plus puissant : réserver une couleur vive à **ce qui porte le message**, le reste en gris |
| **taille**, épaisseur | importance |
| **position** | ce qui est en haut à gauche est lu en premier (dans les langues lues de gauche à droite) |
| **forme**, orientation, encadrement | distinguer, regrouper |

La règle d'or : **si tout est mis en valeur, rien ne l'est**. Un graphique explicatif utilise généralement **une** couleur d'accent, au plus deux.

### Les lois de la Gestalt

La psychologie de la forme (Gestalt, début du XXe siècle) décrit comment le cerveau **regroupe** les éléments : par **proximité** (ce qui est proche va ensemble), **similarité** (même couleur ou forme), **enclos** (dans un même cadre), **connexion** (reliés par une ligne), **continuité**. On s'en sert pour remplacer les légendes par des **étiquettes directes** à côté des courbes, et pour grouper les éléments d'un tableau de bord avec des espacements plutôt qu'avec des bordures.

## 2. La couleur

| Type de palette | Données | Exemple |
| --- | --- | --- |
| **séquentielle** (clair → foncé) | valeurs ordonnées, de faible à élevé | taux de churn par région, densité |
| **divergente** (deux teintes autour d'un centre neutre) | écart à une référence (zéro, moyenne, objectif) | évolution positive/négative, écart au budget |
| **qualitative** (teintes distinctes) | catégories sans ordre | canaux de vente, produits (au plus 6 à 8) |

Règles :

- palettes **perceptuellement uniformes** (`viridis`, `cividis`, `magma`) pour les cartes de chaleur ; éviter l'arc-en-ciel (`jet`), qui crée de fausses frontières et trompe sur l'ordre ;
- penser au **daltonisme** (environ 8 % des hommes et 0,5 % des femmes) : éviter de n'opposer que rouge et vert, doubler la couleur par une forme, une étiquette ou un style de trait ; palettes d'Okabe-Ito ou de Paul Tol ;
- **cohérence** : une même catégorie garde la même couleur dans toute la présentation ;
- signification culturelle : rouge = alerte ou baisse, vert = bon ; ne pas utiliser le rouge pour une simple catégorie.

## 3. Désencombrer

Edward Tufte parle de maximiser l'**encre utile** (*data-ink ratio*) : chaque élément du graphique doit servir à transmettre l'information.

| Élément à supprimer ou alléger | Pourquoi |
| --- | --- |
| bordures, fond coloré, quadrillage dense | bruit visuel |
| effets 3D, ombres, dégradés | déforment la lecture et n'apportent rien |
| légende séparée | remplacer par des **étiquettes directes** |
| axe entier quand on étiquette les valeurs | redondant |
| décimales inutiles (« 31,0472 % ») | une précision illusoire |
| couleurs différentes sans signification | font chercher un sens qui n'existe pas |

```python
import io
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

mois = np.arange(1, 13)
rng = np.random.default_rng(3)
series = {"Nord": 50 + mois * 1.0 + rng.normal(0, 2, 12), "Sud": 52 + rng.normal(0, 2, 12),
          "Est": 49 + rng.normal(0, 2, 12), "Ouest": 51 - mois * 0.8 + rng.normal(0, 2, 12)}

fig, ax = plt.subplots(figsize=(7, 3.5))
for nom, y in series.items():
    accent = nom == "Ouest"                               # le message : l'Ouest décroche
    ax.plot(mois, y, color="#D55E00" if accent else "#B0B7C3", linewidth=2.5 if accent else 1.5)
    ax.text(12.2, y[-1], nom, va="center", color="#D55E00" if accent else "#6B7280",
            fontweight="bold" if accent else "normal")    # étiquette directe, pas de légende
ax.set_title("L'Ouest décroche depuis le printemps : −10 points de satisfaction en un an", loc="left")
for cote in ("top", "right"):
    ax.spines[cote].set_visible(False)
ax.set_xticks([1, 4, 7, 10, 12], ["janv.", "avr.", "juil.", "oct.", "déc."])
ax.set_ylabel("satisfaction (/100)")
fig.savefig(io.BytesIO(), format="png", bbox_inches="tight"); plt.close(fig)
print("courbe d'accent : Ouest ; autres séries en gris, étiquettes directes")
```

## 4. Les tableaux de bord utiles

Un tableau de bord n'est pas un mur de graphiques : c'est un outil de **suivi** et de **décision** pour un public précis.

| Étape | Questions |
| --- | --- |
| **public et usage** | qui le consulte, à quelle fréquence (chaque matin, chaque mois), pour **décider quoi** ? |
| **questions** | 3 à 5 questions auxquelles il doit répondre (« sommes-nous dans les clous ce mois-ci ? où est le problème ? ») |
| **indicateurs (KPI)** | peu nombreux, définis précisément (formule, source, fréquence de mise à jour), **actionnables** |
| **contexte** | chaque chiffre avec une **référence** : objectif, période précédente, même période l'an dernier ; un chiffre seul (« 12 430 ventes ») ne dit pas si c'est bien |
| **mise en page** | l'essentiel **en haut à gauche** (lecture en F ou en Z), du général au détail, regroupements par thème |
| **interaction** | filtres utiles (période, région), exploration du détail ; sans en faire un outil d'analyse ad hoc |
| **confiance** | date de mise à jour visible, définitions accessibles, qualité des données surveillée |

::: warn Les indicateurs de vanité
Un **indicateur de vanité** flatte sans aider à décider : nombre total d'inscrits (qui ne fait que croître), pages vues, nombre de modèles entraînés. On lui préfère un indicateur **actionnable** et **normalisé** : taux d'utilisateurs actifs, taux de conversion, churn, délai de traitement, coût par résultat. Et l'on garde en tête la **loi de Goodhart** : quand un indicateur devient un objectif, il cesse d'être un bon indicateur (les équipes optimisent le chiffre plutôt que la réalité).
:::

## 5. Les graphiques trompeurs

Reconnaître ces procédés permet de les éviter dans ses propres graphiques, et de ne pas s'y laisser prendre chez les autres.

| Procédé | Effet | Bonne pratique |
| --- | --- | --- |
| **axe des ordonnées tronqué** sur des **barres** | une différence de 2 % paraît énorme | barres **toujours** à partir de zéro (la longueur encode la valeur) ; pour une ligne, un axe resserré est acceptable s'il est clairement indiqué |
| **double axe** | deux échelles choisies librement créent une corrélation visuelle arbitraire | deux graphiques alignés, ou des valeurs indexées (base 100) |
| **3D**, perspective | les éléments au premier plan paraissent plus grands | 2D |
| **surfaces ou volumes** proportionnels à une seule dimension | un cercle deux fois plus large a une surface 4 fois plus grande | encoder par longueur ; si surface, la rendre proportionnelle à la valeur |
| **période choisie** (*cherry picking*) | commencer au point bas pour montrer une « forte hausse » | montrer une période longue et justifiée |
| **valeurs absolues** au lieu de taux | « plus de cas dans les grandes villes » | rapporter à la population (taux) |
| **cumul** | une courbe cumulée monte toujours, même si l'activité baisse | montrer aussi les valeurs par période |
| **corrélation présentée comme causalité** | deux courbes qui montent ensemble | parler de lien ; la causalité demande une expérience ou une analyse adaptée |

Tufte mesure la distorsion par le **facteur de mensonge** : le rapport entre l'effet **montré** et l'effet **réel**.

```python
def facteur_de_mensonge(valeur_a, valeur_b, debut_axe):
    effet_reel = (valeur_b - valeur_a) / valeur_a
    effet_montre = ((valeur_b - debut_axe) - (valeur_a - debut_axe)) / (valeur_a - debut_axe)
    return effet_montre / effet_reel

# Deux barres à 41 % et 43 % ; axe commençant à 40 % au lieu de 0
print(f"axe à 0 : facteur {facteur_de_mensonge(41, 43, 0):.1f} ; axe à 40 : facteur {facteur_de_mensonge(41, 43, 40):.0f}")
```

Avec un axe qui commence à 40 %, la seconde barre paraît **trois fois** plus haute que la première, alors que l'écart réel n'est que de 5 % : un facteur de mensonge de 41.

### Le paradoxe de Simpson

Une tendance visible dans **chaque** groupe peut **s'inverser** quand on agrège les groupes, si ceux-ci sont de tailles différentes. Exemple classique (calculs rénaux, 1986) :

```python
import pandas as pd

df = pd.DataFrame({
    "traitement": ["A", "A", "B", "B"],
    "gravite":    ["petits calculs", "gros calculs", "petits calculs", "gros calculs"],
    "succes":     [81, 192, 234, 55],
    "patients":   [87, 263, 270, 80],
})
df["taux"] = df["succes"] / df["patients"]
print(df.pivot(index="gravite", columns="traitement", values="taux").round(3))

global_ = df.groupby("traitement")[["succes", "patients"]].sum()
print((global_["succes"] / global_["patients"]).round(3).to_dict())
```

Le traitement A réussit **mieux** pour les petits **et** pour les gros calculs, mais **moins bien** au total : on l'a surtout donné aux cas graves (gros calculs), plus difficiles. Présenter seulement le chiffre global conduirait à la mauvaise décision. Leçon : toujours chercher les **variables de confusion** (ici la gravité) et montrer les résultats par groupe quand leurs tailles diffèrent.

::: quiz Quiz 2.1 — Couleur
Pour une carte de chaleur des taux de churn par région et par mois (de 1 % à 9 %), quelle palette choisir ?

- [ ] Arc-en-ciel (`jet`), pour un maximum de couleurs
- [x] Une palette séquentielle perceptuellement uniforme (`viridis`, `cividis`, ou un dégradé d'une teinte)
- [ ] Une palette qualitative de 10 teintes
- [ ] Une palette divergente centrée sur 1 %
  > Les valeurs sont ordonnées, de faibles à élevées, sans point central naturel : palette séquentielle. L'arc-en-ciel crée de fausses frontières ; une palette divergente conviendrait pour un écart à une référence (par exemple à l'objectif de 5 %).
:::

::: quiz Quiz 2.2 — Tableau de bord
Quel KPI est le plus utile sur le tableau de bord hebdomadaire d'une équipe produit ?

- [ ] Le nombre total d'inscrits depuis la création du service
- [x] Le taux d'utilisateurs actifs de la semaine, comparé à la semaine précédente et à l'objectif
- [ ] Le nombre de lignes de code écrites
- [ ] Le nombre de graphiques du tableau de bord
  > Un cumul ne fait que croître (indicateur de vanité) ; un taux, comparé à une référence et à un objectif, dit si la situation s'améliore et déclenche une action.
:::

::: quiz Quiz 2.3 — Simpson
Une analyse montre que le taux de conversion global du canal A est inférieur à celui du canal B, alors que A convertit mieux que B dans chaque tranche d'âge. Que se passe-t-il ?

- [ ] Une erreur de calcul
- [x] Un paradoxe de Simpson : A reçoit proportionnellement plus de visiteurs d'une tranche d'âge qui convertit peu ; le chiffre global mélange des populations différentes
- [ ] B est forcément meilleur
- [ ] Il faut supprimer les tranches d'âge
  > L'agrégation masque une variable de confusion (la composition par âge). La décision dépend de la question : pour comparer l'efficacité des canaux, il faut comparer à population égale (par tranche, ou en standardisant).
:::

::: exo Exercice 2 — Corriger un tableau de bord
Le tableau de bord commercial actuel affiche : un compteur géant « 1 284 302 visites depuis 2019 », un camembert 3D des ventes par 11 catégories, deux courbes « CA » et « budget marketing » sur deux axes verticaux différents, et une carte des ventes en valeur absolue par département. Le directeur commercial le consulte chaque lundi pour décider où concentrer ses équipes. Propose une version corrigée, élément par élément.
?? Voir la solution
| Élément actuel | Problème | Remplacement |
| --- | --- | --- |
| compteur « visites depuis 2019 » | indicateur de vanité, cumul, aucun contexte | **taux de conversion** de la semaine, avec la semaine précédente et l'objectif (petite flèche et couleur seulement si l'écart est significatif) |
| camembert 3D à 11 catégories | angles illisibles, 3D trompeuse | **barres horizontales triées** du CA par catégorie, avec l'évolution par rapport à l'an dernier (palette divergente ou petite colonne d'écart) |
| CA et budget sur deux axes | double axe : corrélation visuelle arbitraire | deux petits graphiques **alignés** sur le même axe temporel, ou un indicateur de **rendement** (CA généré par euro de marketing) |
| carte des ventes en valeur absolue | montre surtout où vivent les gens | carte de l'**écart à l'objectif** ou du CA **par habitant** ou par point de vente (palette divergente), avec un tableau des 5 départements les plus en retard |

**Mise en page** : en haut à gauche, les 3 KPI de la semaine avec leur contexte ; au centre, les catégories ; à droite, la carte et le classement des départements en retard, qui répond directement à la question « où concentrer les équipes ? ». En pied de page : date de mise à jour et définitions des indicateurs. On teste ensuite avec le directeur : peut-il répondre à sa question en moins de 30 secondes ?
:::

::: culture Repères
- **1912-1923** : Max Wertheimer, Wolfgang Köhler et Kurt Koffka posent les lois de la Gestalt. **1954** : Darrell Huff publie *How to Lie with Statistics*, best-seller sur les graphiques trompeurs.
- **1951** : Edward Simpson décrit le paradoxe qui porte son nom ; **1975** : l'étude des admissions à l'université de Berkeley en devient l'exemple célèbre ; **1986** : l'étude sur les calculs rénaux (Charig et al.).
- **1983** : Edward Tufte introduit l'« encre utile » et le « facteur de mensonge » ; **2015** : Nathaniel Smith et Stéfan van der Walt créent la palette `viridis`, devenue la palette par défaut de matplotlib 2.0 en 2017.

Ressources : [Storytelling with Data](https://www.storytellingwithdata.com/), [Palettes Okabe-Ito et Paul Tol](https://personal.sron.nl/~pault/), [Matplotlib : choisir une colormap](https://matplotlib.org/stable/users/explain/colors/colormaps.html), [Calling Bullshit (Université de Washington)](https://callingbullshit.org/), [Stephen Few : conception de tableaux de bord](https://www.perceptualedge.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Regard | attributs préattentifs (couleur, taille, position) ; une couleur d'accent ; Gestalt et étiquettes directes |
| Couleur | séquentielle, divergente, qualitative ; viridis plutôt que jet ; daltonisme ; cohérence |
| Désencombrer | encre utile : pas de 3D, de bordures, de légendes inutiles ni de fausses précisions |
| Tableaux de bord | public, questions, peu de KPI actionnables et contextualisés (objectif, période précédente), lecture en F, date de mise à jour ; pas d'indicateurs de vanité ; Goodhart |
| Pièges | barres tronquées, double axe, 3D, surfaces, période choisie, absolus contre taux, cumul, causalité ; facteur de mensonge ; paradoxe de Simpson |

## 🔗 Voir aussi

- **Matière** : [[Cours/storytelling/Index Storytelling|Index Data storytelling & dataviz]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/storytelling/md/0-recit-choisir-graphique|Récit et choix du graphique]]
- **Liens** : [[Cours/ecrans/Index Écrans|Écrans (couleur, contraste)]] · [[Cours/mathematiques/Index Mathématiques|Statistiques]] · [[Cours/observabilite/Index Observabilité|Observabilité]]
