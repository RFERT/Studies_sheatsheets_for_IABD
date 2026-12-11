---
title: Connectique — USB, Thunderbolt, HDMI, DisplayPort et audio
subtitle: Démêler les noms des versions USB, comprendre qu'USB-C n'est qu'une prise, choisir les bons câbles et docks, et savoir ce que transportent HDMI, DisplayPort et l'audio.
domains: DATA, IA
tags: connectique, USB, USB 2.0, USB 3.2, USB4, USB-C, connecteur, protocole, mode alternatif, DisplayPort Alt Mode, câble, e-marker, Thunderbolt, Thunderbolt 4, Thunderbolt 5, dock, eGPU, HDMI, HDMI 2.1, DisplayPort, DSC, audio, CNA, DAC, prise jack, Bluetooth audio, SBC, AAC, aptX, LDAC, LC3
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Associer chaque nom commercial USB à son débit réel ; distinguer le connecteur USB-C des protocoles qu'il transporte (USB, DisplayPort, Thunderbolt, alimentation) ; choisir câbles, docks et boîtiers eGPU ; comparer HDMI et DisplayPort ; comprendre la chaîne audio (CNA, codecs Bluetooth) ; calculer des temps de transfert réalistes.
---

::: goal Prérequis
- [[Cours/carte-mere/md/1-chipset-pcie-controleurs|Carte mère : contrôleurs et PCIe]] ; [[Cours/energie/md/0-alimentation-batteries-charge|USB Power Delivery]].
:::

## 1. USB : des noms à retenir… et à traduire

**USB** (*Universal Serial Bus*) relie presque tout. Le nommage officiel a beaucoup changé, d'où une grande confusion. Le tableau ci-dessous donne la correspondance :

| Nom marketing actuel | Ancien(s) nom(s) technique(s) | Débit maximal | Débit utile réaliste |
| --- | --- | --- | --- |
| USB 2.0 (Hi-Speed) | USB 2.0 | 480 Mbit/s | ≈ 35-40 Mo/s |
| **USB 5 Gbit/s** | USB 3.0, USB 3.1 Gen 1, USB 3.2 Gen 1 | 5 Gbit/s | ≈ 400-450 Mo/s |
| **USB 10 Gbit/s** | USB 3.1 Gen 2, USB 3.2 Gen 2 | 10 Gbit/s | ≈ 900-1 000 Mo/s |
| **USB 20 Gbit/s** | USB 3.2 Gen 2×2 (USB-C uniquement, peu répandu) | 20 Gbit/s | ≈ 1,8-2 Go/s |
| **USB 40 Gbit/s** | USB4 (version 1) | 40 Gbit/s | ≈ 3-3,8 Go/s |
| **USB 80 Gbit/s** | USB4 version 2.0 | 80 Gbit/s (jusqu'à 120 asymétrique) | ≈ 6-7 Go/s |

Un SSD externe NVMe ne donne donc son plein potentiel que sur un port et dans un boîtier USB 10, 20 ou 40 Gbit/s, avec un câble adapté ; sur un port USB 5 Gbit/s, il plafonne autour de 450 Mo/s.

```python
DEBITS_UTILES_GO_S = {
    "USB 2.0": 0.038, "USB 5 Gbit/s": 0.42, "USB 10 Gbit/s": 0.95, "USB 40 Gbit/s / Thunderbolt 4": 3.0,
    "Ethernet 1 Gbit/s": 0.117, "Ethernet 10 Gbit/s": 1.17, "Wi-Fi 6 (réaliste)": 0.08,
}
jeu_de_donnees_go = 120
for lien, go_s in DEBITS_UTILES_GO_S.items():
    t = jeu_de_donnees_go / go_s
    print(f"{lien:31}: {t / 60:6.1f} min pour {jeu_de_donnees_go} Go")
```

(Le débit réel dépend aussi du support : un disque dur externe plafonne à environ 150-250 Mo/s, quel que soit le port.)

## 2. USB-C : une prise, plusieurs protocoles

**USB-C** est un **connecteur** : réversible, compact, robuste. Il ne dit **rien** du débit ni des fonctions disponibles. Un port USB-C peut transporter :

| Fonction | Ce qu'il faut |
| --- | --- |
| données USB 2.0 seulement | c'est le cas de nombreux câbles de charge bon marché et de certains ports |
| données USB 5 à 80 Gbit/s | contrôleur du port **et** câble de la bonne catégorie |
| **vidéo** (DisplayPort en *Alt Mode*) | port qui le gère (souvent indiqué par un logo DP ou un éclair) |
| **Thunderbolt** 3/4/5 | contrôleur Thunderbolt (ou USB4 compatible) |
| **alimentation** USB PD (jusqu'à 100 ou 240 W) | chargeur et câble compatibles (câble 5 A à puce *e-marker* au-delà de 60 W) |

En **mode alternatif**, certaines des paires de fils du câble USB-C transportent directement un autre protocole, le plus souvent **DisplayPort** : on branche un écran sur un port USB-C sans adaptateur actif. USB4 et Thunderbolt **tunnelisent** plusieurs flux (USB, DisplayPort, PCIe) sur le même lien et les partagent dynamiquement.

### Les câbles

La plupart des problèmes « mon écran / mon disque ne marche pas en USB-C » viennent du **câble**. Les câbles USB-C se distinguent par :

- leur **débit** (USB 2.0, 5, 10, 20, 40, 80 Gbit/s) : les logos récents de l'USB-IF l'indiquent ;
- leur **puissance** (60 W ou 240 W) ;
- leur **longueur** : au-delà de 0,8 à 1 m, les débits de 40 Gbit/s et plus exigent des câbles **actifs** (électronique de réamplification) ou optiques.

Garder un câble de bonne qualité clairement étiqueté « 40 Gbit/s, 240 W » pour les docks et les disques rapides évite bien des diagnostics.

## 3. Thunderbolt, docks et eGPU

**Thunderbolt** (Intel, avec Apple) prolonge le bus **PCIe** à l'extérieur de la machine, en plus de la vidéo et de l'USB.

| Version | Débit | Points clés |
| --- | --- | --- |
| Thunderbolt 3 (2015) | 40 Gbit/s | passage à la prise USB-C ; PCIe x4 |
| **Thunderbolt 4** (2020) | 40 Gbit/s | même débit, mais exigences **minimales** garanties (deux écrans 4K, PCIe 32 Gbit/s, charge, réveil par le dock) ; basé sur USB4 |
| **Thunderbolt 5** (2023) | 80 Gbit/s (120 Gbit/s dans un sens en mode « boost » vidéo) | basé sur USB4 v2 ; PCIe jusqu'à 64 Gbit/s |

Un **dock** Thunderbolt ou USB4 transforme un portable en poste de travail avec un seul câble : écrans, réseau filaire, clavier, disques et charge. Un boîtier **eGPU** accueille une carte graphique de bureau et la relie en PCIe par Thunderbolt : utile pour le jeu ou l'IA sur un portable fin, mais le lien (≈ PCIe 3.0 ou 4.0 x4, voir le cours Carte mère) bride la carte, surtout si les données font des allers-retours avec le processeur.

## 4. La vidéo : HDMI et DisplayPort

| Interface | Version | Débit utile approximatif | Exemple de capacité |
| --- | --- | --- | --- |
| **HDMI** | 2.0 | 14,4 Gbit/s | 4K 60 Hz 8 bits |
| | 2.1 | ≈ 42 Gbit/s | 4K 144 Hz 10 bits ; 8K 60 Hz avec compression DSC ; VRR, eARC pour l'audio |
| **DisplayPort** | 1.4 | ≈ 25,9 Gbit/s | 4K 120 Hz 8 bits ; plus avec DSC |
| | 2.1 (UHBR20) | ≈ 77 Gbit/s | 4K 240 Hz, 8K 60 Hz sans compression |

**HDMI** domine les téléviseurs et les vidéoprojecteurs ; **DisplayPort** les moniteurs informatiques (chaînage de plusieurs écrans en *MST*, fréquences élevées). Les deux savent porter la **compression DSC** (*Display Stream Compression*), visuellement sans perte, qui réduit le débit d'un facteur 2 à 3. Comme pour l'USB, **câble** et **version** doivent suivre : un câble HDMI « Ultra High Speed » certifié est nécessaire pour les débits d'HDMI 2.1. Les connecteurs internes des portables (eDP) et des téléphones (MIPI DSI) suivent la même logique.

## 5. L'audio

Le son numérique (une suite d'échantillons, 44 100 ou 48 000 par seconde, sur 16 à 24 bits) doit être converti en tension analogique pour faire bouger la membrane d'un haut-parleur : c'est le rôle du **CNA** (convertisseur numérique-analogique, *DAC*), suivi d'un **amplificateur**. Sur un PC, le CNA est dans le **codec audio** de la carte mère (voir le cours Carte mère) ; sur un téléphone, dans la puce principale ou un composant dédié. La **prise jack** 3,5 mm transporte le signal **analogique** déjà converti ; un adaptateur USB-C vers jack contient lui-même un petit CNA.

En **Bluetooth**, le son est **compressé** par un **codec** avant transmission, puis décodé et converti par le casque :

| Codec | Débit typique | Remarques |
| --- | --- | --- |
| **SBC** | ≈ 200-345 kbit/s | obligatoire, universel, qualité correcte |
| **AAC** | ≈ 256 kbit/s | privilégié par les appareils Apple |
| **aptX** / aptX HD / Adaptive | 352 à 576 kbit/s | Qualcomm, surtout sur Android |
| **LDAC** | 330 à 990 kbit/s | Sony ; le débit maximal est rarement tenu en pratique |
| **LC3** (LE Audio) | variable, efficace | Bluetooth 5.2+ : meilleure qualité à débit égal, faible consommation, partage audio (Auracast) |

La **latence** du Bluetooth (de 40 à plus de 200 ms) explique le décalage son/image dans certains jeux ou vidéos : les systèmes compensent pour la vidéo, pas toujours pour le jeu ou la musique en direct.

::: quiz Quiz 1.1 — Noms USB
Un boîtier annonce « USB 3.2 Gen 2 ». Quel débit maximal en attendre ?

- [ ] 5 Gbit/s
- [x] 10 Gbit/s
- [ ] 20 Gbit/s
- [ ] 40 Gbit/s
  > USB 3.2 Gen 2 = USB 3.1 Gen 2 = « USB 10 Gbit/s ». Le Gen 1 vaut 5 Gbit/s, le Gen 2×2 20 Gbit/s. Le nommage officiel actuel, par débit, est plus clair.
:::

::: quiz Quiz 1.2 — USB-C
Un écran branché par USB-C sur un portable ne s'allume pas, alors qu'il fonctionne sur un autre portable avec le même câble. Quelle est la cause la plus probable ?

- [ ] L'écran est en panne
- [x] Le port USB-C du premier portable ne gère pas le mode alternatif DisplayPort (ou pas sur ce port-là)
- [ ] Le câble est trop long
- [ ] L'écran n'est pas compatible USB 2.0
  > USB-C n'est qu'une forme de prise. Seuls certains ports transportent la vidéo (Alt Mode DisplayPort, Thunderbolt, USB4), ce qu'indique la fiche technique ou un logo près du port.
:::

::: quiz Quiz 1.3 — Bluetooth
Pourquoi un casque Bluetooth ne transmet-il pas le son en qualité CD sans aucune perte ?

- [ ] Parce que le Bluetooth est analogique
- [x] Parce que le débit radio réellement disponible est limité : le son est compressé par un codec (SBC, AAC, aptX, LDAC, LC3), généralement avec pertes
- [ ] Parce que les casques n'ont pas de CNA
- [ ] Parce que la prise jack est obligatoire
  > La qualité CD non compressée représente 1 411 kbit/s ; le Bluetooth audio classique tient de façon fiable quelques centaines de kbit/s. Le codec LC3 de LE Audio offre une meilleure qualité perçue à débit égal.
:::

::: exo Exercice 1 — Poste nomade pour une data scientist
Une data scientist travaille sur un portable avec deux ports USB-C Thunderbolt 4 et un port USB-A 5 Gbit/s. Au bureau, elle veut deux écrans 4K à 60 Hz, le réseau filaire, la charge, et un SSD externe pour ses jeux de données (150 Go copiés chaque matin).

1. Propose l'équipement (dock, câbles, boîtier SSD).
2. Compare le temps de copie de 150 Go sur le port USB-A, sur un boîtier USB 10 Gbit/s et sur un boîtier Thunderbolt/USB4.
?? Voir la solution
1. Un **dock Thunderbolt 4** (ou USB4) alimenté, branché par **un seul câble Thunderbolt 4 certifié** (40 Gbit/s, 100 W ou plus) : il fournit deux sorties vidéo (DisplayPort ou HDMI 2.0+) pour les deux écrans 4K 60 Hz, un port Ethernet (2,5 Gbit/s si possible), des ports USB et la charge du portable. Le **SSD NVMe** dans un boîtier **USB4/Thunderbolt** branché sur le **second** port Thunderbolt du portable (pour ne pas partager la bande passante du dock avec la vidéo), avec un câble court (0,5 à 0,8 m) certifié 40 Gbit/s.

```python
volume = 150
for lien, go_s in [("USB-A 5 Gbit/s", 0.42), ("boîtier USB 10 Gbit/s", 0.95), ("boîtier USB4 / Thunderbolt", 3.0)]:
    print(f"{lien:28}: {volume / go_s / 60:5.1f} min")
```

2. Environ 6 minutes sur l'USB-A, 2,6 minutes en USB 10 Gbit/s, moins d'une minute en Thunderbolt/USB4 (si le SSD suit). Mieux encore : se demander s'il faut **copier** 150 Go chaque matin. Travailler directement sur le SSD externe, ou synchroniser seulement les fichiers modifiés (`rsync`, Robocopy), ou lire les données depuis un stockage réseau rapide, évite la copie elle-même.
:::

::: culture Repères
- **1996** : USB 1.0 (12 Mbit/s), conçu par un consortium mené par Intel (Ajay Bhatt) ; **2000** : USB 2.0 ; **2008** : USB 3.0. **2014** : la prise **USB-C**. **2019** : USB4.
- **2002-2003** : HDMI (Hitachi, Panasonic, Philips, Sony et d'autres) ; **2006** : DisplayPort (VESA). **2011** : Thunderbolt (Intel et Apple), d'abord sur prise Mini DisplayPort.
- **1999** : Bluetooth 1.0, du nom du roi danois Harald « à la dent bleue », qui avait unifié des tribus, comme la norme voulait unifier les appareils.

Ressources : [USB-IF (USB Implementers Forum)](https://www.usb.org/), [Thunderbolt (Wikipédia)](https://fr.wikipedia.org/wiki/Thunderbolt_(interface)), [HDMI Forum](https://www.hdmi.org/), [VESA DisplayPort](https://www.displayport.org/), [Bluetooth SIG : LE Audio](https://www.bluetooth.com/learn-about-bluetooth/recent-enhancements/le-audio/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| USB | USB 2.0 (480 Mbit/s), 5, 10, 20, 40, 80 Gbit/s ; anciens noms 3.x Gen 1/2 à traduire |
| USB-C | une prise ; données, vidéo (Alt Mode DP), Thunderbolt, alimentation selon le port **et** le câble ; câbles actifs au-delà d'un mètre en 40 Gbit/s |
| Thunderbolt | 3 et 4 à 40 Gbit/s (le 4 garantit des minima), 5 à 80-120 Gbit/s ; PCIe externe, docks, eGPU bridés |
| Vidéo | HDMI 2.0/2.1, DisplayPort 1.4/2.1 ; DSC ; câbles certifiés |
| Audio | CNA + amplificateur ; jack analogique ; codecs Bluetooth SBC, AAC, aptX, LDAC, LC3 ; latence |

## 🔗 Voir aussi

- **Matière** : [[Cours/connectique/Index Connectique|Index Ports, connectique & radios]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/connectique/md/1-radios-ethernet|Radios (Wi-Fi, Bluetooth, NFC, UWB) et Ethernet]]
- **Liens** : [[Cours/energie/Index Énergie|USB Power Delivery]] · [[Cours/ecrans/Index Écrans|Écrans]] · [[Cours/stockage/Index Stockage|Stockage]]
