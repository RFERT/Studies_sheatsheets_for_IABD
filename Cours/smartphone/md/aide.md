---
title: Antisèche Smartphone
subtitle: Anatomie, SoC, téléphonie mobile, SIM et eSIM, localisation GNSS, capteurs MEMS, caméras et photographie computationnelle, biométrie, son, robustesse et réparabilité — l'essentiel sur une page.
domains: DATA, IA
tags: smartphone, SoC, CPU hybride, GPU, NPU, ISP, modem, cellule, handover, bandes de fréquences, 4G, 5G SA, VoLTE, eSIM, IMSI, IMEI, GNSS, GPS, Galileo, trilatération, A-GPS, MEMS, accéléromètre, gyroscope, fusion de capteurs, capteur CMOS, Bayer, OIS, empilement, HDR, C2PA, biométrie, FAR, FRR, IP68, réparabilité
niveau: Révision express
---

Fiche de révision des deux modules : puce, réseau et localisation, puis capteurs, caméras et durabilité.

## Anatomie et SoC

Dalle + tactile, châssis, carte mère **en sandwich**, **batterie** (le plus gros volume), nappes, modules caméra. Le **SoC** réunit CPU **hybride** (cœurs performants + économes), GPU, **NPU** (IA), **ISP** (traitement d'image), DSP, **modem**, contrôleurs. Familles : Apple A, Qualcomm Snapdragon, MediaTek Dimensity, Samsung Exynos, Google Tensor.

## Téléphonie mobile

- Le territoire est découpé en **cellules** ; le **handover** bascule d'une antenne à l'autre sans coupure.
- Bandes **basses** (< 1 GHz) : portée, pénétration des murs ; bandes **hautes** (3,5 GHz, ondes millimétriques) : débit, courte portée.
- 2G (voix) → 3G → **4G** (tout IP, voix en **VoLTE**) → **5G** (NSA appuyée sur la 4G, puis **SA** autonome) ; **VoWiFi** pour appeler via le Wi-Fi.
- **SIM / eSIM** (profil téléchargé) portent l'**IMSI** (abonné) ; l'**IMEI** identifie le **terminal**.

## Localisation

**GNSS** (GPS, Galileo, GLONASS, BeiDou) : chaque satellite diffuse l'heure d'émission ; temps de trajet → **distance** → **trilatération**. Il faut **4 satellites** : 3 inconnues de position + le décalage de l'horloge du téléphone.

```python
c = 299_792_458                                    # vitesse de la lumière (m/s)
for erreur_horloge in (1e-9, 1e-6):
    print(f"erreur d'horloge de {erreur_horloge * 1e9:.0f} ns → erreur de distance ≈ {c * erreur_horloge:,.1f} m".replace(",", " "))
```

Accélérateurs : **A-GPS** (éphémérides via le réseau), double fréquence (L1 + L5, meilleur en ville), Wi-Fi, cellules, capteurs inertiels. La position est une donnée **personnelle sensible** (RGPD).

## Capteurs

**MEMS** : accéléromètre, gyroscope, magnétomètre, baromètre ; proximité, luminosité ambiante. **Fusion de capteurs** pour l'orientation ; **filtrer** le signal avant de détecter (podomètre : norme de l'accélération, passe-bas, pics).

## Caméras

Capteur **CMOS** derrière une **matrice de Bayer** (50 % de vert) → dématriçage ; *binning* (4 pixels → 1, moins de bruit) ; objectifs grand-angle, ultra-grand-angle, **périscope** ; stabilisation **OIS** (optique) et **EIS** (électronique). Petit capteur = peu de photons = **bruit**.

**Photographie computationnelle** : empiler \(N\) images améliore le rapport signal/bruit d'un facteur \(\sqrt N\) ; HDR, mode nuit, portrait (segmentation par IA) ; format **RAW** ; authenticité des contenus avec **C2PA**.

## Biométrie

Empreinte (capacitive, optique, **ultrasons**), **visage 3D** (lumière structurée). Compromis réglé par le seuil : **fausse acceptation** (FAR) contre **faux rejet** (FRR). Les modèles biométriques restent dans l'**enclave sécurisée**.

## Son, robustesse, réparabilité

Moteur haptique **LRA**, haut-parleurs stéréo, micros en **faisceau** + réduction de bruit neuronale. **IP68** : 6 = étanche à la poussière, 8 = immersion selon les conditions **du fabricant**, en eau douce, sur appareil **neuf** (les joints vieillissent). UE : **étiquette énergie avec indice de réparabilité** (juin 2025), batteries remplaçables par l'utilisateur à partir de **2027**.

::: quiz Auto-test — GNSS
Pourquoi un récepteur GPS a-t-il besoin d'au moins 4 satellites et non 3 ?
- [ ] Pour la redondance seulement
- [x] Parce que l'horloge du téléphone n'est pas précise : son décalage est une 4e inconnue, en plus des 3 coordonnées
- [ ] Parce qu'un satellite sur quatre est toujours en panne
> Une erreur d'une microseconde fausse la distance de 300 m ; on résout donc aussi le décalage d'horloge.
:::

::: culture Ressources
- [GPS.gov](https://www.gps.gov/) · [Galileo (EUSPA)](https://www.euspa.europa.eu/eu-space-programme/galileo) · [C2PA](https://c2pa.org/) · [iFixit : smartphones](https://fr.ifixit.com/)
:::
