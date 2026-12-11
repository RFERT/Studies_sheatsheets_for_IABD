---
title: Antisèche Carte mère
subtitle: Anatomie, sockets, VRM, formats, chipset et topologie, PCI Express, lignes et bifurcation, M.2, contrôleurs intégrés, firmware, pile CMOS et horloge — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: carte mère, socket, LGA, PGA, BGA, VRM, phases, convertisseur abaisseur, format, ATX, micro-ATX, Mini-ITX, chipset, DMI, PCI Express, lignes, génération, 128b/130b, PAM4, bifurcation, M.2, NVMe, SATA, USB, TPM, flash SPI, UEFI, pile CR2032, horloge temps réel, clear CMOS
niveau: Révision express
---

Fiche de révision des deux modules : anatomie et alimentation, puis bus et contrôleurs.

## Anatomie

Socket du processeur · **VRM** autour du socket · emplacements **DIMM** · emplacements **PCIe** · connecteurs **M.2** · **chipset** (sous un radiateur) · puce de **firmware** (flash SPI) · pile **CMOS** · connecteurs d'alimentation **24 broches** et **EPS 12 V** (4+4) · ports du panneau arrière · en-têtes (ventilateurs, USB, façade). Circuit imprimé de **6 à 12 couches**.

| Socket | Broches | Exemples |
| --- | --- | --- |
| **LGA** | sur la carte mère | Intel LGA 1851, AMD AM5 |
| PGA | sur le processeur | AMD AM4 |
| **BGA** | processeur soudé | portables, téléphones |

## Les VRM

Convertissent le **12 V** en ≈ **1 V** pour le processeur. Courants énormes : \(I = P / U\).

```python
puissance, tension = 200, 1.1
courant = puissance / tension
for phases in (1, 8, 16):
    i = courant / phases
    print(f"{phases:2} phase(s) : {i:6.1f} A par phase, pertes RI² relatives ∝ {phases * i**2 / courant**2:.3f}")
```

**Convertisseur abaisseur multiphase** : répartir le courant sur plusieurs phases réduit les pertes \(RI^2\) et l'ondulation. Les VRM **chauffent** : radiateurs et flux d'air.

## Formats

| Format | Taille | Particularité |
| --- | --- | --- |
| E-ATX | 305 × 330 mm | stations de travail |
| **ATX** | 305 × 244 mm | standard, 7 emplacements d'extension |
| micro-ATX | 244 × 244 mm | 4 emplacements |
| **Mini-ITX** | 170 × 170 mm | **un seul** PCIe |

Portables : cartes **sur mesure** ; téléphones : cartes en **sandwich**, mémoire en *package-on-package* au-dessus du SoC.

## Chipset et topologie

Le processeur fournit directement les lignes PCIe principales (carte graphique, premier M.2) et la mémoire ; le **chipset** ajoute des E/S (USB, SATA, M.2 supplémentaires, réseau) derrière **un seul lien** partagé avec le processeur. Les données **chaudes** vont sur un M.2 relié **au CPU**.

## PCI Express

Liaison **série point à point**, **full duplex**, en lignes x1, x4, x8, x16. Débit **doublé** à chaque génération.

| Génération | Codage | ≈ Go/s par ligne et par sens | x16 |
| --- | --- | --- | --- |
| 3.0 | 128b/130b | ≈ 1 | ≈ 16 |
| 4.0 | 128b/130b | ≈ 2 | ≈ 32 |
| 5.0 | 128b/130b | ≈ 4 | ≈ 63 |
| 6.0 | PAM4 + FLIT | ≈ 7,5 | ≈ 121 |

(1.0 et 2.0 utilisaient le codage 8b/10b.) Compatibilité **ascendante et descendante** : la liaison fonctionne à la génération et à la largeur les plus faibles des deux côtés.

Lignes : **20 à 28** sur un processeur de bureau, **64 à 128** sur un serveur → partage (un M.2 désactive des ports SATA), **bifurcation** (x16 → x8/x8 ou 4 × x4), commutateurs PCIe.

## M.2 et contrôleurs

M.2 **NVMe** (PCIe x4) ou **SATA** (plus lent) : vérifier ce que l'emplacement accepte ; tailles `2280` = 22 mm × 80 mm. Contrôleurs intégrés : USB, SATA, Ethernet, Wi-Fi/Bluetooth, codec audio, capteurs, **TPM**.

## Firmware et heure

Firmware **UEFI** dans une **flash SPI** ; réglages en NVRAM ; pile **CR2032** qui alimente l'**horloge temps réel** (heure qui se dérègle = pile usée). **Clear CMOS** (cavalier ou bouton) pour revenir aux réglages d'usine après un mauvais overclocking.

::: quiz Auto-test — PCIe
Une carte graphique PCIe 4.0 x16 dans un emplacement PCIe 3.0 x16 :
- [ ] ne fonctionne pas
- [x] fonctionne en PCIe 3.0 x16, avec un débit maximal divisé par deux
- [ ] fonctionne en 4.0 grâce à la carte
> La liaison négocie la meilleure génération commune ; en pratique, la perte en jeu est souvent faible.
:::

::: culture Ressources
- [PCI-SIG](https://pcisig.com/) · [PCI Express (Wikipédia)](https://fr.wikipedia.org/wiki/PCI_Express) · [Format ATX (Wikipédia)](https://fr.wikipedia.org/wiki/Format_ATX) · [UEFI Forum](https://uefi.org/)
:::
