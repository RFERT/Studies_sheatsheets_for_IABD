---
title: Écrans — pixels, LCD, OLED et fréquence de rafraîchissement
subtitle: Comment une dalle forme une image, ce qui distingue LCD, mini-LED et OLED, et ce que signifient résolution, densité, 120 Hz et temps de réponse.
domains: DATA, IA
tags: écran, dalle, pixel, sous-pixel, RGB, résolution, définition, densité, ppp, ppi, distance de vision, LCD, cristaux liquides, TN, IPS, VA, rétroéclairage, LED, mini-LED, zones de gradation, OLED, AMOLED, noir parfait, marquage, burn-in, taux de rafraîchissement, Hz, LTPO, temps de réponse, flou de mouvement
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Expliquer pixels et sous-pixels et calculer une densité (ppp) ; comparer LCD (TN, IPS, VA), mini-LED et OLED (contraste, noirs, durée de vie, consommation) ; comprendre la fréquence de rafraîchissement, le LTPO et le temps de réponse ; choisir un écran selon l'usage (travail sur données, design, jeu, mobile).
---

::: goal Prérequis
- Aucun ; utile : [[Cours/gpu/Index GPU|GPU]] (qui produit les images).
:::

## 1. Pixels et densité

Une image est une grille de **pixels**. Chaque pixel est composé de **sous-pixels** rouge, vert et bleu (RVB, ou RGB) dont on fait varier l'intensité : l'œil mélange les trois couleurs et perçoit une teinte unique. Avec 8 bits par sous-pixel, on obtient \(256^3 \approx 16{,}7\) millions de couleurs ; avec 10 bits, plus d'un milliard.

| Appellation | Définition (pixels) | Nombre de pixels |
| --- | --- | --- |
| Full HD (1080p) | 1 920 × 1 080 | 2,1 millions |
| QHD (1440p) | 2 560 × 1 440 | 3,7 millions |
| 4K UHD | 3 840 × 2 160 | 8,3 millions |
| 5K | 5 120 × 2 880 | 14,7 millions |

La **densité** (en ppp, pixels par pouce, *ppi*) dit si l'on distingue les pixels :

\[ \text{ppp} = \frac{\sqrt{L^2 + H^2}}{\text{diagonale en pouces}} \]

```python
from math import sqrt, radians, tan

def ppp(largeur, hauteur, diagonale_pouces):
    return sqrt(largeur**2 + hauteur**2) / diagonale_pouces

def distance_retine_cm(densite):
    """Distance à partir de laquelle un pixel sous-tend moins d'une minute d'arc (acuité visuelle « normale »)."""
    taille_pixel_cm = 2.54 / densite
    return taille_pixel_cm / tan(radians(1 / 60))

for nom, l, h, d in [("téléphone 6,1\" 2556×1179", 2556, 1179, 6.1), ("portable 14\" 2880×1800", 2880, 1800, 14),
                     ("moniteur 27\" QHD", 2560, 1440, 27), ("moniteur 27\" 4K", 3840, 2160, 27), ("TV 65\" 4K", 3840, 2160, 65)]:
    densite = ppp(l, h, d)
    print(f"{nom:28}: {densite:4.0f} ppp → pixels invisibles au-delà de ≈ {distance_retine_cm(densite):4.0f} cm")
```

Un téléphone tenu à 30 cm a besoin d'environ 300 à 450 ppp ; un moniteur à 70 cm, d'une centaine à 160 ppp. Pour travailler sur du code ou des tableaux de données, un 27 pouces 4K affiche un texte nettement plus fin qu'un 27 pouces QHD, à condition d'activer la **mise à l'échelle** (150 %) du système.

## 2. LCD : des cristaux liquides devant une lumière

Un écran **LCD** ne produit pas de lumière : un **rétroéclairage** (des LED) éclaire en permanence toute la dalle, et chaque sous-pixel agit comme un **volet** qui laisse passer plus ou moins de lumière. Les **cristaux liquides**, pris entre deux filtres polarisants, tournent sous l'effet d'une tension et modifient la polarisation de la lumière, donc la quantité qui traverse le second filtre.

| Technologie LCD | Points forts | Points faibles | Usage |
| --- | --- | --- | --- |
| **TN** | très rapide, bon marché | angles de vision et couleurs médiocres | anciens écrans de jeu, entrée de gamme |
| **IPS** (et variantes) | **couleurs** fidèles, **angles** de vision larges | contraste moyen (≈ 1 000:1), léger halo dans le noir (*IPS glow*) | bureautique, développement, retouche |
| **VA** | **contraste** élevé (3 000 à 5 000:1) | transitions plus lentes dans les tons sombres (traînées) | films, jeu, écrans incurvés |

La limite fondamentale du LCD : le volet ne bloque jamais **parfaitement** la lumière, d'où des **noirs grisâtres** dans une pièce sombre.

Le **mini-LED** améliore ce point : le rétroéclairage est découpé en centaines ou milliers de **zones** qu'on peut atténuer séparément (*local dimming*). Les noirs sont bien meilleurs et la luminosité très élevée (HDR), mais un objet lumineux sur fond noir peut s'entourer d'un **halo** (*blooming*), car une zone est bien plus grande qu'un pixel.

## 3. OLED : chaque pixel émet sa lumière

Dans un écran **OLED** (*Organic Light-Emitting Diode* ; **AMOLED** pour sa version à matrice active des téléphones), chaque sous-pixel est une minuscule diode **organique** qui **émet** sa propre lumière. Pas de rétroéclairage :

| Avantages | Inconvénients |
| --- | --- |
| **noirs parfaits** (pixel éteint) et contraste « infini » | **marquage** (*burn-in*) : les matériaux organiques vieillissent, et une image fixe affichée très longtemps (barre des tâches, logo, interface d'outil) peut laisser une trace |
| temps de réponse quasi instantané (< 0,1 ms) | luminosité plein écran souvent plus limitée que le mini-LED |
| dalles fines, souples (téléphones pliables) | coût ; scintillement à basse luminosité sur certains modèles (voir module 2) |
| consommation réduite avec des contenus sombres (mode sombre utile sur OLED) | consommation plus élevée sur des fonds blancs plein écran |

Pour limiter le marquage, les écrans déplacent légèrement l'image (*pixel shift*), compensent l'usure, et proposent des cycles de rafraîchissement des pixels ; côté usage : mode sombre, masquage automatique de la barre des tâches, économiseur d'écran. Les variantes récentes (**QD-OLED**, OLED « tandem » à deux couches empilées, utilisé dans des tablettes et portables) améliorent luminosité et durée de vie.

## 4. Fréquence de rafraîchissement et temps de réponse

| Notion | Définition | Ordres de grandeur |
| --- | --- | --- |
| **fréquence de rafraîchissement** | nombre d'images que l'écran affiche par seconde (Hz) | 60 Hz (standard), 90-120 Hz (téléphones, portables), 144-360 Hz et plus (jeu) |
| **temps de réponse** | temps qu'un pixel met à changer de couleur (souvent « gris à gris », en ms) | 1 à 5 ms (LCD rapide), < 0,1 ms (OLED) |
| **latence d'affichage** (*input lag*) | délai entre l'arrivée du signal et l'affichage | quelques ms pour un bon écran |

À 60 Hz, une nouvelle image arrive toutes les 16,7 ms ; à 120 Hz, toutes les 8,3 ms : le défilement et les mouvements de la souris paraissent bien plus **fluides**. Mais si le temps de réponse est plus long que l'intervalle entre deux images, les pixels n'ont pas fini leur transition : traînées et **flou de mouvement**.

```python
for hz in (60, 90, 120, 144, 240):
    print(f"{hz:3} Hz : une image toutes les {1000 / hz:5.2f} ms")

def pixels_parcourus(vitesse_px_s, hz):
    """Saut entre deux positions successives d'un objet en mouvement (persistance de l'image)."""
    return vitesse_px_s / hz

print(f"curseur à 2 000 px/s : saut de {pixels_parcourus(2000, 60):.0f} px à 60 Hz, {pixels_parcourus(2000, 144):.0f} px à 144 Hz")
```

Les téléphones et portables récents utilisent le **LTPO** (*Low-Temperature Polycrystalline Oxide*) : la fréquence varie **dynamiquement** de 1 à 120 Hz. L'écran se rafraîchit lentement quand l'image est fixe (texte, écran toujours allumé), ce qui économise beaucoup de batterie, et accélère dès que l'on fait défiler.

::: quiz Quiz 1.1 — Densité
Quelle est la densité d'un écran de 27 pouces en 3 840 × 2 160 ?

- [ ] Environ 82 ppp
- [ ] Environ 109 ppp
- [x] Environ 163 ppp
- [ ] Environ 326 ppp
  > \(\sqrt{3840^2 + 2160^2} \approx 4406\) pixels sur la diagonale, divisés par 27 pouces ≈ 163 ppp. Le même écran en QHD (2 560 × 1 440) est à ≈ 109 ppp.
:::

::: quiz Quiz 1.2 — OLED
Pourquoi un écran OLED a-t-il des noirs « parfaits » alors qu'un LCD IPS affiche un noir grisâtre dans le noir ?

- [ ] Parce que l'OLED a un meilleur rétroéclairage
- [x] Parce que chaque pixel OLED produit sa propre lumière et peut être complètement éteint, alors qu'un LCD filtre un rétroéclairage toujours allumé, que les cristaux ne bloquent jamais totalement
- [ ] Parce que l'OLED a une plus haute résolution
- [ ] Parce que l'IPS n'affiche pas le noir
  > Le mini-LED réduit l'écart en éteignant des zones entières du rétroéclairage, mais une zone couvre des milliers de pixels, d'où les halos autour des objets lumineux.
:::

::: quiz Quiz 1.3 — LTPO
Quel est le principal intérêt d'un écran LTPO sur un téléphone ?

- [ ] Afficher en 8K
- [x] Faire varier la fréquence de rafraîchissement (jusqu'à 1 Hz pour une image fixe, 120 Hz en défilement) pour économiser la batterie sans sacrifier la fluidité
- [ ] Supprimer le marquage
- [ ] Augmenter la résolution
  > Rafraîchir 120 fois par seconde une image qui ne change pas gaspille de l'énergie. Le LTPO adapte la fréquence au contenu, ce qui rend aussi possible l'écran « toujours allumé ».
:::

::: exo Exercice 1 — Choisir des écrans pour une équipe data
Une équipe a trois profils : (a) deux data engineers qui lisent du code et des tableaux huit heures par jour, (b) une data designer qui produit des visualisations pour l'impression et le web, (c) un développeur qui teste aussi une application mobile de démonstration en jeu 3D. Propose pour chacun une technologie de dalle, une taille, une définition et une fréquence, en justifiant.
?? Voir la solution
| Profil | Proposition | Justification |
| --- | --- | --- |
| (a) code et tableaux | **IPS 27" 4K** (≈ 163 ppp) à 60 ou 100 Hz, ou deux écrans, avec mise à l'échelle 150 % ; pied réglable | texte très net (moins de fatigue), angles de vision larges ; l'OLED est déconseillé pour des interfaces **fixes** affichées toute la journée (marquage), et l'intérêt du haut rafraîchissement est limité (même si 100-120 Hz rend le défilement plus agréable) |
| (b) visualisations | **IPS 27" 4K calibrable**, couvrant le sRGB et une large part du DCI-P3, avec une sonde de calibration | fidélité des couleurs prioritaire (voir module 2) ; un OLED peut convenir pour le web, avec précautions sur le marquage |
| (c) tests 3D | écran **144 à 240 Hz**, IPS rapide ou OLED, en QHD (pour que la carte graphique suive) | fluidité et temps de réponse ; vérifier aussi le rendu sur un téléphone réel (OLED, 120 Hz LTPO) |

Dans tous les cas : une hauteur réglable (le haut de l'écran à hauteur des yeux), une luminosité adaptée à la pièce, et des pauses régulières (la règle « 20-20-20 » : toutes les 20 minutes, regarder à 20 pieds, soit environ 6 m, pendant 20 secondes).
:::

::: culture Repères
- **1897** : le tube cathodique (Karl Ferdinand Braun) ; il domine les écrans jusqu'aux années 2000. **1968** : premier écran LCD (George Heilmeier, RCA) ; **1987** : Ching Tang et Steven Van Slyke (Kodak) publient la première diode électroluminescente organique efficace.
- **2007** : premier téléviseur OLED commercialisé (Sony XEL-1, 11 pouces) ; **2010** : Apple popularise les écrans « Retina » à haute densité (iPhone 4, 326 ppp).
- **2021** : les écrans LTPO à fréquence variable arrivent dans les téléphones haut de gamme.

Ressources : [RTINGS : tests et explications d'écrans](https://www.rtings.com/monitor/learn), [Blur Busters : flou de mouvement](https://blurbusters.com/), [DisplayMate (archives de tests)](https://www.displaymate.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Pixels | sous-pixels RVB ; 8 bits (16,7 M couleurs) ou 10 bits ; définition et densité (ppp = diagonale en pixels / pouces) |
| LCD | rétroéclairage + volets à cristaux liquides ; TN (rapide), IPS (couleurs, angles), VA (contraste) ; noirs imparfaits |
| Mini-LED | rétroéclairage en zones ; très lumineux ; halos |
| OLED | pixels autoémissifs, noirs parfaits, réponse instantanée ; marquage des images fixes ; QD-OLED, tandem |
| Mouvement | Hz (fluidité), temps de réponse (traînées), latence ; LTPO de 1 à 120 Hz pour l'autonomie |

## 🔗 Voir aussi

- **Matière** : [[Cours/ecrans/Index Écrans|Index Écrans & tactile]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/ecrans/md/1-couleur-tactile-chaine|Couleur, HDR, tactile et chaîne d'affichage]]
- **Liens** : [[Cours/gpu/Index GPU|GPU]] · [[Cours/smartphone/Index Smartphone|Smartphone]] · [[Cours/connectique/Index Connectique|Connectique]]
