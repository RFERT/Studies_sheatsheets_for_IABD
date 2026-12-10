---
title: Smartphone — anatomie, SoC, téléphonie et localisation
subtitle: Ce que contient un téléphone, la puce qui réunit processeur, GPU, NPU et modem, comment un appel ou des données voyagent en 4G/5G, et comment le téléphone sait où il est.
domains: DATA, IA
tags: smartphone, anatomie, carte mère empilée, SoC, système sur puce, CPU big.LITTLE, GPU, NPU, ISP, DSP, modem, Snapdragon, Exynos, Apple A, Tensor, Dimensity, LPDDR, UFS, 4G, 5G, bandes de fréquences, antennes, SIM, eSIM, VoLTE, VoWiFi, GNSS, GPS, Galileo, trilatération, A-GPS, localisation Wi-Fi
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Identifier les composants d'un smartphone et leur agencement ; décrire un SoC (CPU hybride, GPU, NPU, ISP, DSP, modem) et ses grands fabricants ; comprendre la téléphonie mobile (cellules, bandes, 4G/5G, SIM/eSIM, VoLTE) ; expliquer la localisation par satellites (trilatération, A-GPS) et par Wi-Fi et réseaux mobiles.
---

::: goal Prérequis
- [[Cours/processeur/Index Processeur|Processeur]] (cœurs hybrides), [[Cours/memoire-vive/Index Mémoire vive|LPDDR]], [[Cours/connectique/md/1-radios-ethernet|radios]].
:::

## 1. Anatomie

```text
 Vue éclatée (de l'avant vers l'arrière)
 ┌──────────────────────────────────────────────┐
 │ verre de protection + dalle OLED + couche tactile          │
 │ châssis central (aluminium, acier ou titane) : structure, antennes, dissipation │
 │ ┌───────────────┐  ┌──────────────────────────────┐        │
 │ │ CARTE MÈRE    │  │ BATTERIE (lithium-polymère)  │        │
 │ │ en sandwich : │  │ ≈ 15 à 20 Wh                 │        │
 │ │ SoC + LPDDR   │  └──────────────────────────────┘        │
 │ │ empilée, UFS, │  nappes (connecteurs plats) vers l'écran, │
 │ │ modem, PMIC,  │  les caméras, le port USB-C, les boutons  │
 │ │ puces radio   │                                         │
 │ └───────────────┘  module caméras, haut-parleurs, moteur haptique, bobine de charge │
 │ dos en verre (charge sans fil) ou en métal (avec des fentes pour les antennes)   │
 └──────────────────────────────────────────────┘
```

La carte mère occupe une petite partie de la surface : la **batterie** prend la plus grande place. Les composants sont soudés sur les deux faces, souvent sur deux cartes empilées, et la mémoire LPDDR est empilée **au-dessus** du SoC (*package-on-package*) pour gagner de la place et raccourcir les liaisons (voir le cours Carte mère).

## 2. Le SoC : un ordinateur sur une puce

Un **SoC** (*System on Chip*) réunit sur une seule puce ce qui occupe plusieurs composants dans un PC :

| Bloc | Rôle |
| --- | --- |
| **CPU** hybride (big.LITTLE) | 1 à 2 cœurs très performants, 3 à 5 cœurs intermédiaires, cœurs économes (ARM) |
| **GPU** | interface, jeux, calcul |
| **NPU** (« Neural Engine », « Hexagon ») | inférence de réseaux de neurones à très faible consommation : photo, reconnaissance vocale, traduction, assistants locaux |
| **ISP** (*Image Signal Processor*) | traitement des images brutes du capteur photo, en temps réel (voir module 2) |
| **DSP** et puces basse consommation | audio, détection du mot d'activation (« Dis Siri »), capteurs toujours actifs |
| **modem** | 4G/5G (intégré au SoC ou séparé) |
| contrôleurs | mémoire LPDDR, stockage UFS, écran, USB, sécurité (enclave) |

| Famille de SoC | Fabricant | Téléphones |
| --- | --- | --- |
| Apple A (A17 Pro, A18, A19…) | Apple (conçus en interne, fabriqués par TSMC) | iPhone |
| Snapdragon 8 | Qualcomm | nombreux Android haut de gamme |
| Dimensity | MediaTek | Android de tous niveaux |
| Exynos | Samsung | certains Galaxy |
| Tensor | Google | Pixel (accent sur l'IA embarquée) |

Le SoC est gravé dans les procédés les plus fins disponibles (voir le cours Processeur), car l'efficacité énergétique est décisive : un téléphone ne peut évacuer durablement que quelques watts (voir le cours Énergie).

## 3. La téléphonie mobile

### Cellules et bandes

Le territoire est découpé en **cellules**, chacune servie par une **antenne-relais** (station de base). Le téléphone se connecte à la cellule la mieux reçue et **change de cellule** sans coupure en se déplaçant (*handover*). Chaque opérateur dispose de **bandes de fréquences** attribuées par le régulateur (l'Arcep en France) :

| Bande | Propriétés | Usage |
| --- | --- | --- |
| basses (700, 800, 900 MHz) | grande portée, pénètre bien les bâtiments, débit modéré | couverture rurale et intérieure |
| moyennes (1 800, 2 100, 2 600 MHz) | compromis | capacité en ville (4G) |
| **3,5 GHz** (« bande cœur » de la 5G en Europe) | larges canaux (jusqu'à 100 MHz), portée plus courte | très haut débit 5G |
| ondes millimétriques (26 GHz et plus) | débits énormes, portée de quelques centaines de mètres, bloquées par les obstacles | peu déployées en Europe |

Un téléphone doit gérer des **dizaines de bandes** pour fonctionner dans le monde entier : c'est l'une des difficultés de conception des modems et des antennes.

| Génération | Années | Apport principal |
| --- | --- | --- |
| 2G (GSM) | 1991 | voix numérique, SMS |
| 3G (UMTS) | ≈ 2004 | internet mobile |
| **4G** (LTE) | ≈ 2012 en France | tout en IP, haut débit ; la voix passe en **VoLTE** |
| **5G** | 2020 en France | débits plus élevés, latence plus faible, beaucoup plus d'appareils par cellule ; **5G SA** (*standalone*, cœur de réseau 5G natif) pour le découpage du réseau (*network slicing*) |

La **voix** sur 4G et 5G passe en paquets IP (**VoLTE**, **VoNR**) ; en intérieur, le téléphone peut passer ses appels par le **Wi-Fi** (**VoWiFi**). Les réseaux 2G et 3G sont progressivement **éteints** en France (entre 2025 et 2029 selon les opérateurs), ce qui concerne aussi des objets connectés anciens (alarmes, ascenseurs).

### SIM et eSIM

La **carte SIM** est une petite carte à puce sécurisée qui contient l'identité de l'abonné (IMSI) et la **clé secrète** partagée avec l'opérateur, qui sert à s'authentifier sur le réseau. L'**eSIM** est une puce **soudée** dans le téléphone, dans laquelle on télécharge un ou plusieurs **profils** d'opérateurs (par QR code ou application) : plus de tiroir (meilleure étanchéité), changement d'opérateur à distance, plusieurs lignes. L'**IMEI** identifie le **téléphone** lui-même (et permet de le bloquer en cas de vol).

## 4. La localisation

### Les satellites (GNSS)

Les **GNSS** (*Global Navigation Satellite Systems*) : **GPS** (États-Unis), **Galileo** (Union européenne), GLONASS (Russie), BeiDou (Chine). Les satellites diffusent en permanence leur **position** et l'**heure** très précise de leurs horloges atomiques. Le téléphone mesure le **temps de trajet** du signal de chaque satellite, en déduit sa **distance** (\(d = c \times t\)), et calcule sa position par **trilatération**. Il faut au moins **4 satellites** : 3 pour la position en trois dimensions, 1 de plus pour corriger le décalage de l'horloge du téléphone (bien moins précise que celle des satellites).

```python
import numpy as np

# Trilatération 2D simplifiée : 3 « émetteurs » de position connue, distances mesurées avec un peu de bruit
emetteurs = np.array([[0.0, 0.0], [1000.0, 0.0], [0.0, 800.0]])     # positions en mètres
vraie = np.array([420.0, 310.0])
rng = np.random.default_rng(0)
distances = np.linalg.norm(emetteurs - vraie, axis=1) + rng.normal(0, 3, 3)   # erreur de mesure ≈ 3 m

# Linéarisation : on soustrait l'équation du 1er émetteur aux autres → système linéaire A·x = b
x0, y0 = emetteurs[0]
A = 2 * (emetteurs[1:] - emetteurs[0])
b = (distances[0]**2 - distances[1:]**2
     + (emetteurs[1:]**2).sum(axis=1) - (x0**2 + y0**2))
estimee, *_ = np.linalg.lstsq(A, b, rcond=None)
print("position estimée :", estimee.round(1), "→ erreur :", round(float(np.linalg.norm(estimee - vraie)), 1), "m")
```

(Le vrai calcul GNSS est en 3D, avec la Terre en rotation et la correction de l'horloge, résolu par moindres carrés itératifs ; la relativité y joue même un rôle : sans correction, les horloges des satellites dériveraient de plusieurs kilomètres par jour en position.)

Améliorations et compléments :

| Technique | Principe |
| --- | --- |
| **A-GPS** (assisté) | le réseau mobile fournit au téléphone la position approximative des satellites (éphémérides) : fixation en quelques secondes au lieu de plusieurs dizaines |
| **double fréquence** (L1 + L5 / E1 + E5a) | corrige les erreurs de la traversée de l'ionosphère et des réflexions en ville : précision de l'ordre du mètre |
| **localisation Wi-Fi** | les réseaux Wi-Fi visibles et leur puissance sont comparés à une base de données des emplacements de points d'accès (constituée par les fabricants) : efficace en intérieur et en ville |
| **localisation cellulaire** | à partir des antennes-relais : grossière (centaines de mètres à kilomètres) mais toujours disponible ; utilisée pour les appels d'urgence (AML) |
| **capteurs** (accéléromètre, gyroscope, baromètre) | prolongent la position dans un tunnel (navigation à l'estime) et donnent l'étage (module 2) |

::: warn Localisation et vie privée
Un historique de localisation révèle domicile, travail, santé, religion, relations : c'est une donnée personnelle **très sensible** au sens du RGPD. Les systèmes demandent une autorisation par application (précise ou approximative, toujours ou seulement pendant l'utilisation : voir le cours Android & iOS). Pour un projet data, on **agrège** et on **dégrade** la précision avant toute analyse, et l'on garde à l'esprit que quelques points suffisent souvent à réidentifier une personne.
:::

::: quiz Quiz 1.1 — SoC
Quel bloc d'un SoC de smartphone est spécialisé dans l'inférence de réseaux de neurones à très faible consommation ?

- [ ] L'ISP
- [ ] Le modem
- [x] Le NPU
- [ ] Le contrôleur UFS
  > Le NPU exécute des opérations matricielles en basse précision (INT8, FP16) avec une excellente efficacité énergétique. L'ISP traite les images du capteur photo, en collaboration avec le NPU pour la photographie computationnelle.
:::

::: quiz Quiz 1.2 — Bandes
Pourquoi les opérateurs déploient-ils la 5G à la fois en 700 MHz et en 3,5 GHz ?

- [ ] Parce que le 700 MHz est plus rapide
- [x] Le 700 MHz porte loin et pénètre les bâtiments (couverture), le 3,5 GHz offre des canaux larges et un haut débit sur une portée plus courte (capacité)
- [ ] Parce que les téléphones ne gèrent qu'une bande à la fois
- [ ] Pour des raisons esthétiques
  > Basses fréquences = portée et pénétration ; hautes fréquences = largeur de bande et débit. Les réseaux combinent les deux, et les téléphones agrègent plusieurs bandes simultanément.
:::

::: quiz Quiz 1.3 — GNSS
Pourquoi faut-il au moins 4 satellites pour un positionnement GNSS en 3D ?

- [ ] Parce que chaque satellite ne voit qu'un quart de la Terre
- [x] Parce qu'il y a 4 inconnues : les trois coordonnées et le décalage de l'horloge du récepteur, qui fausse toutes les distances mesurées
- [ ] Parce que la Terre est ronde
- [ ] Parce que la loi l'impose
  > Une erreur d'une microseconde de l'horloge du téléphone fausserait les distances de 300 mètres. On traite donc ce décalage comme une quatrième inconnue, résolue grâce au quatrième satellite.
:::

::: exo Exercice 1 — Pourquoi le GPS est-il lent ou imprécis ?
Une application de course à pied relève des positions erratiques en centre-ville et met 40 secondes à trouver la position au premier lancement, en mode avion. Explique ces deux observations et propose des améliorations côté matériel, système et application.
?? Voir la solution
- **Démarrage lent en mode avion** : sans réseau, pas d'**A-GPS** : le récepteur doit télécharger lui-même les éphémérides depuis les satellites (le message de navigation est lent), ce qui prend des dizaines de secondes (« démarrage à froid »). Avec le réseau, ou des données d'assistance téléchargées récemment, la position arrive en quelques secondes.
- **Positions erratiques en ville** : les immeubles **masquent** une partie du ciel et **réfléchissent** les signaux (trajets multiples) : les distances mesurées sont faussées. Une puce **double fréquence** (L1 + L5 / E1 + E5a) réduit fortement ces erreurs.
- **Améliorations** :
  - matériel : récepteur double fréquence, plusieurs constellations (GPS + Galileo + BeiDou : plus de satellites visibles) ;
  - système : fusion avec le Wi-Fi et les capteurs (accéléromètre, gyroscope, baromètre) dans le service de localisation du système, qui lisse et comble les trous ;
  - application : **filtrage** des positions (rejeter les sauts impossibles pour un coureur, filtre de Kalman ou moyenne glissante), utiliser la **précision** estimée fournie avec chaque point, et calculer la distance sur la trace lissée plutôt que sur les points bruts.
:::

::: culture Repères
- **1973** : Martin Cooper (Motorola) passe le premier appel depuis un téléphone portable. **1992** : premier SMS. **2007** : l'iPhone ; **2008** : le premier téléphone Android (HTC Dream).
- **1978** : lancement du premier satellite GPS ; **1995** : GPS pleinement opérationnel ; **2000** : fin de la dégradation volontaire de la précision civile. **2016** : début des services de Galileo, dont la précision publique est aujourd'hui de l'ordre du mètre avec les récepteurs double fréquence.
- **2019** : premiers réseaux 5G commerciaux (Corée du Sud, États-Unis) ; **2020** : 5G en France.

Ressources : [Arcep : réseaux mobiles](https://www.arcep.fr/la-regulation/grands-dossiers-reseaux-mobiles.html), [EUSPA : Galileo](https://www.euspa.europa.eu/eu-space-programme/galileo), [GPS.gov](https://www.gps.gov/), [iFixit : démontages de smartphones](https://fr.ifixit.com/Device/Phone).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Anatomie | dalle + tactile, châssis, carte mère en sandwich, batterie dominante, nappes, caméras |
| SoC | CPU hybride, GPU, NPU, ISP, DSP, modem, contrôleurs ; Apple A, Snapdragon, Dimensity, Exynos, Tensor |
| Téléphonie | cellules, handover, bandes basses (portée) et hautes (débit) ; 2G à 5G (SA), VoLTE, VoWiFi ; SIM, eSIM, IMSI, IMEI |
| Localisation | GNSS (GPS, Galileo…), temps de trajet → distances → trilatération, 4 satellites (horloge) ; A-GPS, double fréquence, Wi-Fi, cellules, capteurs ; données sensibles (RGPD) |

## 🔗 Voir aussi

- **Matière** : [[Cours/smartphone/Index Smartphone|Index Le smartphone de l'intérieur]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/smartphone/md/1-capteurs-cameras-biometrie|Capteurs, caméras, biométrie, audio et robustesse]]
- **Liens** : [[Cours/mobile-os/Index Android & iOS|Android & iOS]] · [[Cours/connectique/Index Connectique|Connectique]] · [[Cours/energie/Index Énergie|Énergie]] · [[Cours/rgpd/Index RGPD|RGPD]]
