---
title: Écrans — couleur, HDR, tactile et chaîne d'affichage
subtitle: Gamut, gamma, luminance et contraste (utiles pour vos visualisations), HDR et scintillement, fonctionnement d'une dalle tactile, et trajet d'une image du GPU jusqu'à la dalle.
domains: DATA, IA
tags: écran, couleur, espace colorimétrique, gamut, sRGB, DCI-P3, Rec. 2020, gamma, luminance relative, contraste, WCAG, calibration, Delta E, luminosité, nits, cd/m², HDR, HDR10, Dolby Vision, DisplayHDR, PWM, scintillement, tactile capacitif, multipoint, stylet, capteur d'empreinte sous l'écran, framebuffer, compositeur, VSync, déchirement, VRR, FreeSync, G-SYNC, bande passante vidéo
niveau: Intermédiaire
duree: 65 min
objectifs: Comprendre espaces colorimétriques, gamut et gamma ; calculer une luminance relative et un rapport de contraste WCAG pour des graphiques accessibles ; distinguer luminosité, HDR et certifications ; expliquer le scintillement PWM ; décrire le fonctionnement d'une dalle tactile capacitive et d'un stylet ; suivre la chaîne d'affichage (framebuffer, compositeur, balayage, VSync, VRR) et calculer la bande passante vidéo.
---

::: goal Prérequis
- [[Cours/ecrans/md/0-pixels-lcd-oled-hz|Module 1]] : pixels, LCD, OLED, fréquence.
- Utile : [[Cours/web/md/0-html-css|accessibilité web]] (contraste).
:::

## 1. La couleur

### Espaces colorimétriques et gamut

L'œil perçoit une immense variété de couleurs ; un écran n'en reproduit qu'une partie, son **gamut**, délimitée par les couleurs exactes de ses sous-pixels rouge, vert et bleu. Les **espaces colorimétriques** normalisent ces primaires pour que la même valeur RVB donne la même couleur partout.

| Espace | Étendue | Usage |
| --- | --- | --- |
| **sRGB** (1996) | référence historique | **le Web**, la plupart des images et des graphiques (matplotlib, navigateurs) |
| **DCI-P3** / Display P3 | ≈ 25 % plus large que sRGB, surtout dans les rouges et les verts | cinéma, téléphones et Mac récents, contenus HDR |
| **Adobe RGB** | plus large dans les cyans et les verts | photographie destinée à l'impression |
| **Rec. 2020** | très large | norme cible de la télévision UHD et HDR ; aucun écran grand public ne le couvre entièrement |

Un écran à large gamut qui affiche un contenu sRGB **sans gestion des couleurs** rend des couleurs **sursaturées** (rouges criards, peaux orangées). Les systèmes et navigateurs modernes gèrent les profils ICC, et beaucoup d'écrans offrent un mode « sRGB ».

### Gamma et luminance

Les valeurs RVB (0 à 255) ne sont **pas** proportionnelles à la lumière émise : elles sont encodées avec une courbe **gamma** (environ une puissance 2,2), qui alloue plus de valeurs aux tons sombres, auxquels l'œil est plus sensible. Pour calculer une luminance, il faut donc d'abord **linéariser**.

La norme d'accessibilité **WCAG** définit la **luminance relative** et le **rapport de contraste** entre deux couleurs, de 1:1 (identiques) à 21:1 (noir sur blanc). Elle exige au moins **4,5:1** pour le texte normal (niveau AA). C'est directement utile pour choisir les couleurs d'un tableau de bord ou d'un graphique.

```python
def lineaire(canal_8bits):
    c = canal_8bits / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4     # courbe sRGB officielle

def luminance(hex_couleur):
    r, g, b = (int(hex_couleur[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * lineaire(r) + 0.7152 * lineaire(g) + 0.0722 * lineaire(b)  # le vert pèse le plus pour l'œil

def contraste(c1, c2):
    l1, l2 = sorted((luminance(c1), luminance(c2)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)

paires = [("#000000", "#FFFFFF"), ("#777777", "#FFFFFF"), ("#2563EB", "#FFFFFF"),
          ("#FFD700", "#FFFFFF"), ("#E15759", "#4E79A7")]
for texte, fond in paires:
    r = contraste(texte, fond)
    print(f"{texte} sur {fond} : {r:5.2f}:1 {'✔ AA' if r >= 4.5 else '✘ insuffisant pour du texte'}")
```

Le jaune sur blanc ou deux couleurs de même luminance (rouge et bleu moyens) sont illisibles pour beaucoup de personnes, surtout daltoniennes : dans un graphique, distinguer les séries **aussi** par la luminance, les formes ou les étiquettes, et utiliser des palettes pensées pour cela (`viridis`, `cividis`, palettes de Paul Tol ou Okabe-Ito).

### Calibrer

Un écran dérive avec le temps. Une **sonde** de calibration mesure les couleurs affichées et crée un **profil** correctif. On mesure l'écart avec la couleur attendue par le **ΔE** (Delta E) : en dessous d'environ 2, la différence est imperceptible pour la plupart des observateurs.

## 2. Luminosité, HDR et scintillement

La **luminosité** se mesure en **nits** (candelas par mètre carré, cd/m²) :

| Situation | Luminosité utile |
| --- | --- |
| bureau intérieur | 150 à 250 nits |
| portable en extérieur | 400 à 600 nits |
| téléphone en plein soleil | 1 500 à 3 000 nits (pics) |
| pics de contenu HDR | 600 à plus de 1 000 nits |

Le **HDR** (*High Dynamic Range*) étend l'écart entre les zones les plus sombres et les plus lumineuses d'une même image, avec plus de nuances (10 bits) et un gamut plus large. Les formats : **HDR10** (métadonnées statiques), **HDR10+** et **Dolby Vision** (métadonnées dynamiques, scène par scène), **HLG** (télévision). La certification **VESA DisplayHDR** (400, 600, 1000, True Black pour l'OLED) indique ce qu'un écran tient réellement : un « DisplayHDR 400 » sans gradation locale n'offre pas une vraie expérience HDR.

### Le scintillement PWM

Pour **baisser la luminosité**, beaucoup d'écrans (surtout OLED, mais aussi certains rétroéclairages LCD) ne réduisent pas le courant : ils **allument et éteignent** très vite la lumière (**PWM**, modulation de largeur d'impulsion). À 50 % de luminosité, la lumière est allumée la moitié du temps. Si la fréquence est basse (240 à 480 Hz), certaines personnes ressentent fatigue visuelle ou maux de tête. Les écrans les plus récents utilisent des fréquences de PWM bien plus élevées (plus de 1 000 Hz) ou une gradation par courant continu (« DC dimming ») ; les tests spécialisés mesurent ce scintillement.

## 3. Le tactile

Les écrans tactiles des téléphones, tablettes et portables sont **capacitifs projetés** : une grille transparente d'électrodes (oxyde d'indium-étain), en lignes et en colonnes, couvre la dalle. Le contrôleur tactile mesure en permanence la **capacité** à chaque croisement. Un doigt, conducteur, perturbe le champ électrique localement : le contrôleur localise les points de contact par **interpolation**, plusieurs centaines de fois par seconde (**fréquence d'échantillonnage tactile** de 120 à plus de 480 Hz sur les téléphones de jeu).

| Caractéristique | Explication |
| --- | --- |
| **multipoint** | la mesure à chaque croisement (capacité mutuelle) distingue de nombreux doigts simultanés : pincer, zoomer, faire pivoter |
| gants, eau | un gant isolant ne perturbe pas le champ ; des gouttes d'eau créent de faux contacts (mode « mains mouillées » sur certains appareils) |
| **rejet de la paume** | le logiciel ignore les grandes surfaces de contact quand on écrit au stylet |
| intégration | la grille est intégrée à la dalle (*in-cell*, *on-cell*) pour réduire l'épaisseur et améliorer la clarté |

Les **stylets** : passifs (un embout conducteur, simple doigt fin), **actifs** (ils émettent un signal : pression, inclinaison, bouton ; Apple Pencil, stylets compatibles USI ou MPP), ou à **résonance électromagnétique** (EMR, technologie Wacom, sans batterie dans le stylet : une couche de détection sous la dalle l'alimente par induction).

Sous l'écran se cachent de plus en plus de capteurs : **lecteur d'empreinte** optique (une caméra photographie le doigt éclairé par l'OLED) ou à **ultrasons** (qui cartographie le relief en 3D), capteurs de luminosité et de proximité, voire **caméra** sous l'écran (au prix d'une qualité d'image réduite). Voir le cours Smartphone.

## 4. La chaîne d'affichage

```text
 Application ─► dessine dans son tampon (via le GPU)
 Compositeur du système (DWM sous Windows, Wayland/X11 sous Linux, WindowServer sous macOS)
    └─► assemble les fenêtres dans le framebuffer final
 GPU : contrôleur d'affichage ─► BALAYAGE (scanout) du framebuffer, ligne par ligne, au rythme de l'écran
    └─► câble (HDMI, DisplayPort, eDP interne, MIPI DSI sur téléphone)
 Écran : contrôleur (TCON) + puces pilotes de la dalle ─► tensions appliquées à chaque sous-pixel
```

Le **framebuffer** est la zone de mémoire qui contient l'image à afficher. Pour éviter de montrer une image à moitié dessinée, on utilise au moins deux tampons : l'un est **balayé** pendant que l'autre est **dessiné**, puis on les échange. Si l'échange a lieu **pendant** le balayage, le haut de l'écran montre l'ancienne image et le bas la nouvelle : c'est le **déchirement** (*tearing*). La **VSync** attend la fin du balayage pour échanger, au prix d'une latence et de saccades si le GPU ne suit pas. Les écrans à **fréquence variable** (**VRR** : FreeSync, G-SYNC, HDMI 2.1 VRR) inversent la logique : c'est l'écran qui attend que l'image soit prête, sans déchirement ni saccades.

```python
def debit_video_gbit_s(largeur, hauteur, hz, bits_par_canal=8, surcout_balayage=1.1):
    """Débit des pixels actifs (3 canaux) avec ≈ 10 % de surcoût de synchronisation (blanking)."""
    return largeur * hauteur * hz * bits_par_canal * 3 * surcout_balayage / 1e9

for nom, l, h, hz, bpc in [("Full HD 60 Hz 8 bits", 1920, 1080, 60, 8), ("QHD 165 Hz 8 bits", 2560, 1440, 165, 8),
                           ("4K 60 Hz 10 bits", 3840, 2160, 60, 10), ("4K 144 Hz 10 bits", 3840, 2160, 144, 10),
                           ("8K 60 Hz 10 bits", 7680, 4320, 60, 10)]:
    print(f"{nom:22}: ≈ {debit_video_gbit_s(l, h, hz, bpc):5.1f} Gbit/s")
print("framebuffer 4K en 8 bits RGBA :", 3840 * 2160 * 4 / 2**20, "Mio")
```

Un 4K à 144 Hz en 10 bits demande près de 40 Gbit/s : au-delà de HDMI 2.0 (14,4 Gbit/s utiles) et proche des limites d'HDMI 2.1 (≈ 42 Gbit/s utiles) et de DisplayPort 1.4 (25,9 Gbit/s utiles). D'où la compression visuellement sans perte **DSC** (*Display Stream Compression*) et les nouvelles versions de DisplayPort (2.1) : voir le cours Connectique.

::: quiz Quiz 2.1 — Contraste
Un graphique utilise du texte gris #777777 sur fond blanc. Que dit le critère WCAG AA pour le texte normal ?

- [ ] Conforme, car le gris est foncé
- [x] Non conforme : le contraste est d'environ 4,48:1, juste sous le seuil de 4,5:1
- [ ] Le WCAG ne concerne que le Web, pas les graphiques
- [ ] Conforme si l'écran est en HDR
  > Le calcul (luminance linéarisée) donne ≈ 4,48:1. Un gris #767676 suffit à passer 4,5:1. Les recommandations s'appliquent aussi aux graphiques et tableaux de bord, consultés par des publics variés.
:::

::: quiz Quiz 2.2 — Gamut
Pourquoi les couleurs d'un graphique conçu en sRGB peuvent-elles paraître sursaturées sur un écran à large gamut ?

- [ ] Parce que l'écran a une résolution trop élevée
- [x] Parce que, sans gestion des couleurs, les valeurs RVB sont interprétées avec les primaires plus saturées de l'écran (P3) au lieu de celles du sRGB
- [ ] Parce que le sRGB est obsolète
- [ ] Parce que le gamma est désactivé
  > La même valeur `(255, 0, 0)` désigne un rouge différent selon l'espace. La gestion des couleurs (profils ICC, mode sRGB de l'écran) convertit les valeurs pour retrouver les teintes voulues.
:::

::: quiz Quiz 2.3 — Déchirement
Qu'est-ce qui provoque le déchirement de l'image (*tearing*) ?

- [ ] Un câble défectueux
- [x] L'échange des tampons d'image pendant que l'écran est en train de balayer le framebuffer : une partie de l'écran montre l'image précédente, l'autre la nouvelle
- [ ] Un temps de réponse trop court
- [ ] Un gamut trop large
  > La VSync synchronise les échanges sur la fin du balayage (avec de la latence), et le VRR (FreeSync, G-SYNC) adapte le rythme de l'écran à celui du GPU.
:::

::: exo Exercice 2 — Un tableau de bord lisible par tous
Le tableau de bord de ton équipe utilise un fond blanc, du texte #999999 pour les légendes, et quatre séries de courbes en #E15759 (rouge), #59A14F (vert), #EDC948 (jaune) et #76B7B2 (turquoise). Évalue le contraste de chaque couleur sur le fond, identifie les problèmes, et propose une version corrigée.
?? Voir la solution
```python
def lineaire(c8):
    c = c8 / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def luminance(h):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * lineaire(r) + 0.7152 * lineaire(g) + 0.0722 * lineaire(b)

def contraste(a, b):
    l1, l2 = sorted((luminance(a), luminance(b)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)

for c in ["#999999", "#E15759", "#59A14F", "#EDC948", "#76B7B2", "#595959", "#0072B2", "#D55E00", "#009E73", "#CC79A7"]:
    print(f"{c} : {contraste(c, '#FFFFFF'):4.2f}:1")
```

Constats : le texte #999999 (≈ 2,8:1) est trop clair ; le jaune (≈ 1,6:1) et le turquoise (≈ 2,3:1) sont à peine visibles sur blanc. Le WCAG demande **3:1** pour les éléments graphiques porteurs d'information (courbes, icônes) et 4,5:1 pour le texte. Rouge et vert, de luminances proches, se confondent pour les personnes ayant une deutéranopie (environ 6 % des hommes ont une forme de daltonisme rouge-vert).

Version corrigée : légendes en **#595959** (≈ 7:1) ; courbes issues de la palette d'Okabe-Ito, conçue pour les daltoniens (bleu #0072B2, vermillon #D55E00, vert #009E73, mauve #CC79A7), vérifiées au-dessus de 3:1 ; **styles de trait** différents (plein, tirets, pointillés) et **étiquettes directes** en bout de courbe plutôt qu'une légende séparée. On vérifie enfin le rendu avec un simulateur de daltonisme.
:::

::: culture Repères
- **1931** : la CIE définit le premier espace colorimétrique de référence (CIE 1931 XYZ), base de tous les autres. **1996** : HP et Microsoft publient le **sRGB**.
- **1965** : E. A. Johnson (Royal Radar Establishment, Royaume-Uni) décrit l'écran tactile capacitif ; **2007** : l'iPhone popularise le multipoint capacitif.
- **2008** : WCAG 2.0, et ses formules de luminance et de contraste ; **2014-2015** : format Dolby Vision, puis norme HDR10 ; **2017** : certification VESA DisplayHDR.

Ressources : [WCAG 2.2 : contraste (W3C)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [Palette d'Okabe-Ito](https://jfly.uni-koeln.de/color/), [Colorblindly / Coblis (simulateurs)](https://www.color-blindness.com/coblis-color-blindness-simulator/), [VESA DisplayHDR](https://displayhdr.org/), [Matplotlib : choisir une colormap](https://matplotlib.org/stable/users/explain/colors/colormaps.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Couleur | gamut ; sRGB (Web), DCI-P3, Adobe RGB, Rec. 2020 ; gestion des couleurs et profils ICC ; ΔE < 2 |
| Gamma et contraste | linéariser avant de calculer ; luminance relative ; WCAG : 4,5:1 (texte), 3:1 (graphiques) ; palettes pour daltoniens |
| Luminosité, HDR | nits ; HDR10, HDR10+, Dolby Vision, HLG ; DisplayHDR ; scintillement PWM à basse luminosité |
| Tactile | capacitif projeté (grille, capacité mutuelle, multipoint) ; stylets passifs, actifs, EMR ; capteurs sous l'écran |
| Chaîne | application → compositeur → framebuffer → balayage → câble → TCON → dalle ; VSync, déchirement, VRR ; débits vidéo et DSC |

## 🔗 Voir aussi

- **Matière** : [[Cours/ecrans/Index Écrans|Index Écrans & tactile]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/ecrans/md/0-pixels-lcd-oled-hz|Pixels, LCD, OLED et fréquence]]
- **Liens** : [[Cours/web/md/0-html-css|Accessibilité web]] · [[Cours/connectique/Index Connectique|Connectique]] · [[Cours/python/Index Python & Data|Visualisation]]
