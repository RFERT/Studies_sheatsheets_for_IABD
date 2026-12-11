---
title: Antisèche Écrans
subtitle: Pixels et densité, LCD (TN, IPS, VA), Mini-LED, OLED, fréquence et temps de réponse, couleur et gamut, gamma, HDR, scintillement, tactile et chaîne d'affichage — l'essentiel sur une page.
domains: DATA
tags: écran, pixel, sous-pixel, définition, ppp, densité, profondeur de couleur, LCD, TN, IPS, VA, rétroéclairage, Mini-LED, OLED, QD-OLED, marquage, Hz, temps de réponse, LTPO, gamut, sRGB, DCI-P3, Rec. 2020, profil ICC, Delta E, gamma, luminance, HDR, nits, PWM, tactile capacitif, VSync, VRR, DSC
niveau: Révision express
---

Fiche de révision des deux modules : technologies de dalles, puis couleur, tactile et chaîne d'affichage.

## Pixels et densité

Chaque pixel = **sous-pixels** rouge, vert, bleu. 8 bits par canal = \(2^{24}\) ≈ **16,7 millions** de couleurs ; 10 bits ≈ 1,07 milliard (HDR).

\[ \text{ppp} = \frac{\sqrt{L^2 + H^2}}{\text{diagonale en pouces}} \]

```python
import math
def ppp(l, h, pouces): return math.hypot(l, h) / pouces
for nom, l, h, d in [("27\" 1440p", 2560, 1440, 27), ("27\" 4K", 3840, 2160, 27), ("6,7\" téléphone", 2796, 1290, 6.7)]:
    print(f"{nom:16} : {ppp(l, h, d):4.0f} ppp")
```

## LCD, Mini-LED, OLED

| Dalle | Principe | Forces | Faiblesses |
| --- | --- | --- | --- |
| **TN** | cristaux liquides devant un rétroéclairage | rapide, bon marché | angles, couleurs |
| **IPS** | idem | couleurs, angles | contraste ≈ 1000:1, *IPS glow* |
| **VA** | idem | contraste ≈ 3000:1 | traînées dans les noirs |
| **Mini-LED** | rétroéclairage en centaines/milliers de **zones** | très lumineux, bon HDR | halos (*blooming*) |
| **OLED** | chaque pixel **émet** sa lumière | **noirs parfaits**, réponse quasi instantanée | **marquage** des images fixes, luminosité plein écran |

Variantes OLED : **QD-OLED** (boîtes quantiques), OLED **tandem** (deux couches empilées : plus lumineux et durable).

## Mouvement

**Hz** (images par seconde affichées : fluidité), **temps de réponse** (transition d'un pixel : traînées), **latence** d'entrée. **LTPO** (téléphones) : fréquence variable de 1 à 120 Hz pour économiser la batterie.

## Couleur

**Gamut** = couleurs reproductibles. Espaces : **sRGB** (Web, Windows), **DCI-P3** (cinéma, Apple), Adobe RGB (impression), **Rec. 2020** (HDR, cible). Gestion des couleurs par **profils ICC** ; calibrer avec une sonde ; précision ΔE < 2 = écart imperceptible.

**Gamma** : les valeurs sRGB ne sont **pas linéaires** en luminance → linéariser avant de calculer (moyenne, flou, contraste). Contraste WCAG : 4,5:1 (texte), 3:1 (éléments graphiques) ; palettes adaptées aux daltoniens.

## Luminosité, HDR, scintillement

Luminance en **nits** (cd/m²). HDR10 (métadonnées statiques), HDR10+ et **Dolby Vision** (dynamiques), **HLG** (diffusion TV) ; certification VESA DisplayHDR. **PWM** : à faible luminosité, certains écrans (surtout OLED) clignotent pour moduler la lumière → fatigue chez les personnes sensibles.

## Tactile

**Capacitif projeté** : grille d'électrodes, mesure de la **capacité mutuelle** à chaque intersection → multipoint. Stylets passifs, **actifs** (signal émis), **EMR** (Wacom, sans pile). Capteurs d'empreinte et caméras **sous l'écran**.

## La chaîne d'affichage

Application → **compositeur** → framebuffer → balayage → câble → **TCON** (contrôleur de dalle) → dalle. **VSync** évite le **déchirement** au prix de latence ; **VRR** (G-SYNC, FreeSync, HDMI VRR) adapte l'écran au rythme du GPU. Débit vidéo ≈ largeur × hauteur × Hz × bits par pixel ; **DSC** compresse sans perte visible quand le câble ne suffit pas.

```python
def gbit_s(l, h, hz, bits_par_canal=10): return l * h * hz * bits_par_canal * 3 / 1e9
print(f"4K 144 Hz 10 bits ≈ {gbit_s(3840, 2160, 144):.1f} Gbit/s de pixels utiles (hors blanking)")
```

::: quiz Auto-test — OLED
Pourquoi un logo de chaîne TV fixe pendant des mois peut-il rester visible sur un OLED ?
- [ ] Le rétroéclairage s'use au centre
- [x] Les sous-pixels organiques qui l'affichent vieillissent plus vite que leurs voisins (marquage)
- [ ] Le TCON mémorise l'image
> Chaque pixel OLED émet et s'use selon son usage ; les téléviseurs compensent (décalage de pixels, cycles de rafraîchissement).
:::

::: culture Ressources
- [RTINGS : tests d'écrans](https://www.rtings.com/monitor) · [VESA DisplayHDR](https://displayhdr.org/) · [Test UFO (flou de mouvement)](https://www.testufo.com/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
:::
