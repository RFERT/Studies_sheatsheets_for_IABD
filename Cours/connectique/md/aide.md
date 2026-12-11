---
title: Antisèche Connectique & radios
subtitle: USB et ses noms, USB-C, câbles, Thunderbolt, HDMI et DisplayPort, audio, bases radio, Wi-Fi 4 à 7, Bluetooth, NFC, UWB et Ethernet — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: connectique, USB, USB 3.2, USB4, USB-C, Alt Mode, câble actif, Thunderbolt 5, dock, eGPU, HDMI 2.1, DisplayPort 2.1, DSC, audio, CNA, jack, codec Bluetooth, LDAC, LC3, radio, 2,4 GHz, 6 GHz, QAM, OFDMA, MIMO, Wi-Fi 6E, Wi-Fi 7, MLO, Bluetooth LE, NFC, UWB, Ethernet, MTU, catégorie 6A, fibre
niveau: Révision express
---

Fiche de révision des deux modules : câbles et prises, puis radios et Ethernet.

## USB : traduire les noms

| Débit | Nom actuel | Anciens noms |
| --- | --- | --- |
| 480 Mbit/s | USB 2.0 Hi-Speed | |
| 5 Gbit/s | USB 5Gbps | USB 3.0, 3.1 Gen 1, 3.2 Gen 1 |
| 10 Gbit/s | USB 10Gbps | USB 3.1 Gen 2, 3.2 Gen 2 |
| 20 Gbit/s | USB 20Gbps | USB 3.2 Gen 2x2 |
| 40 Gbit/s | USB4 40Gbps | |
| 80 Gbit/s | USB4 80Gbps (USB4 v2) | |

## USB-C : une prise, plusieurs protocoles

Données, **vidéo** (DisplayPort Alt Mode), **Thunderbolt**, **alimentation** (USB PD jusqu'à 240 W) : ce qui marche dépend **du port ET du câble**. Câble passif 40 Gbit/s limité à ≈ 0,8-1 m ; au-delà, câble **actif**. Lire les logos (débit, watts).

## Thunderbolt

TB3 et **TB4** : 40 Gbit/s (le 4 **garantit** des minima : 2 écrans 4K, PCIe 32 Gbit/s) ; **TB5** : 80 Gbit/s symétriques, jusqu'à 120 Gbit/s en mode asymétrique (vidéo). Transporte du **PCIe** externe → docks, SSD rapides, **eGPU** (bridés par la bande passante).

## Vidéo

| Norme | Débit max | Exemple |
| --- | --- | --- |
| HDMI 2.0 | 18 Gbit/s | 4K 60 Hz |
| **HDMI 2.1** | 48 Gbit/s | 4K 120 Hz, VRR |
| DisplayPort 1.4 | 32,4 Gbit/s | 4K 120 Hz (8 bits) |
| **DisplayPort 2.1** | jusqu'à 80 Gbit/s (UHBR20) | 4K 240 Hz, 8K |

**DSC** (compression visuellement sans perte) étend ces limites ; utiliser des câbles **certifiés**.

## Audio

Le **CNA** convertit le numérique en analogique, puis un **amplificateur** ; jack 3,5 mm analogique. Codecs Bluetooth : SBC (base), **AAC** (Apple), aptX, **LDAC** (haut débit), **LC3** (LE Audio) ; la **latence** Bluetooth gêne la vidéo et le jeu.

## Bases radio

| Bande | Portée | Encombrement |
| --- | --- | --- |
| 2,4 GHz | longue, traverse les murs | **très encombrée** (Bluetooth, micro-ondes) |
| 5 GHz | moyenne | moyen |
| 6 GHz | courte | **neuve**, larges canaux |

Modulation **QAM** (plus de bits par symbole si le signal est propre), **OFDM/OFDMA** (sous-porteuses partagées entre clients), **MIMO** (plusieurs flux spatiaux).

```python
import math
def shannon_mbits(largeur_mhz, snr_db): return largeur_mhz * math.log2(1 + 10 ** (snr_db / 10))
for snr in (10, 25, 40):
    print(f"canal 80 MHz, SNR {snr} dB → capacité max {shannon_mbits(80, snr):.0f} Mbit/s par flux")
```

**Limite de Shannon** : \(C = B \log_2(1 + \text{SNR})\). Débit utile ≈ **30-60 %** du débit PHY ; les chiffres marketing **additionnent** les bandes.

## Générations de Wi-Fi

| Nom | Norme | Apports |
| --- | --- | --- |
| Wi-Fi 4 | 802.11n | MIMO, 2,4 et 5 GHz |
| Wi-Fi 5 | 802.11ac | 5 GHz, 256-QAM, MU-MIMO descendant |
| **Wi-Fi 6** | 802.11ax | **OFDMA**, 1024-QAM, efficacité en milieu dense |
| Wi-Fi 6E | 802.11ax | bande **6 GHz** |
| **Wi-Fi 7** | 802.11be | canaux **320 MHz**, **4096-QAM**, **MLO** (plusieurs bandes à la fois) |

Le **placement** des points d'accès et le câblage (réseau maillé avec retour filaire) comptent plus que la norme.

## Bluetooth, NFC, UWB

Bluetooth Classic (audio) et **LE** (objets, LE Audio, *Channel Sounding* pour la distance) ; **NFC** (quelques cm : paiement, badges) ; **UWB** (localisation précise à ≈ 10 cm : clés de voiture, traceurs).

## Ethernet

PHY → MAC → **trame** (adresses MAC, **MTU 1 500** octets, **CRC**) ; commutateur **full duplex**. 1, **2,5**, 10 Gbit/s ; câbles **cat. 5e** (1 Gbit/s), **6** (10 Gbit/s sur courte distance), **6A** (10 Gbit/s sur 100 m). Datacenter : fibre, 100-800 Gbit/s, **RDMA** pour le calcul distribué.

::: quiz Auto-test — USB-C
Un écran ne s'affiche pas via un câble USB-C qui charge pourtant bien le portable. Cause probable ?
- [ ] Le portable ne gère pas l'USB
- [x] Le câble est un câble de charge USB 2.0 sans les paires haut débit nécessaires au DisplayPort Alt Mode (ou le port ne gère pas la vidéo)
- [ ] L'écran a besoin de plus de watts
> USB-C décrit la prise, pas les capacités : vérifier le câble (logo de débit) et le port (logo DP ou Thunderbolt).
:::

::: culture Ressources
- [USB-IF](https://www.usb.org/) · [Thunderbolt (Intel)](https://www.intel.com/content/www/us/en/architecture-and-technology/thunderbolt/overview.html) · [VESA DisplayPort](https://vesa.org/displayport-developer/) · [Wi-Fi Alliance](https://www.wi-fi.org/)
:::
