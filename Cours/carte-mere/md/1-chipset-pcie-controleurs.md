---
title: Carte mère — chipset, PCI Express et contrôleurs intégrés
subtitle: Qui est relié à quoi, combien de lignes PCIe on a vraiment, ce que valent les générations, et les petites puces qui gèrent USB, réseau, audio et l'heure.
domains: DATA, IA
tags: carte mère, chipset, DMI, Infinity Fabric, PCI Express, PCIe, lignes, voies, génération, GT/s, codage 128b/130b, PAM4, x16, x8, x4, bifurcation, M.2, NVMe, SATA, contrôleur USB, contrôleur réseau, codec audio, puce firmware, SPI, pile CMOS, horloge temps réel, RTC
niveau: Intermédiaire
duree: 60 min
objectifs: Expliquer le rôle du chipset et du lien qui le relie au processeur ; calculer le débit d'un lien PCIe selon la génération et la largeur ; répartir les lignes PCIe entre carte graphique, SSD et extensions (bifurcation, partage) ; identifier les contrôleurs intégrés (USB, SATA, réseau, audio) ; comprendre le rôle de la puce de firmware, de la pile CMOS et de l'horloge temps réel.
---

::: goal Prérequis
- [[Cours/carte-mere/md/0-anatomie-vrm-formats|Module 1]] : anatomie, VRM, formats.
:::

## 1. Le chipset et la topologie

Le processeur moderne intègre lui-même le contrôleur mémoire et une partie des lignes PCIe (pour la carte graphique et un ou deux SSD). Le **chipset** est une puce séparée qui fournit les entrées/sorties **supplémentaires** : plus de ports USB et SATA, d'emplacements M.2, de lignes PCIe pour les petites cartes, le réseau, l'audio. Il est relié au processeur par **un seul lien**, partagé par tout ce qu'il dessert.

```text
                    ┌───────────── PROCESSEUR ─────────────┐
  DDR5 (2 canaux) ══╡ contrôleur mémoire                   │
                    │ 16 lignes PCIe 5.0 ══════════════════╪══ carte graphique (x16)
                    │ 4 lignes PCIe 5.0  ══════════════════╪══ SSD M.2 n°1 (x4)
                    └──────────────┬───────────────────────┘
                                   │ lien CPU ↔ chipset (DMI 4.0 x8 chez Intel, PCIe 4.0 x4 chez AMD AM5)
                    ┌──────────────┴───────── CHIPSET ─────┐
                    │ PCIe 4.0 : SSD M.2 n°2 et 3, emplacements x4 / x1                       │
                    │ USB 3.2 / USB 2.0, SATA ×4, réseau 2,5 Gbit/s, Wi-Fi, codec audio     │
                    └─────────────────────────────────────────────────────────────────────────┘
```

Conséquence pratique : un SSD branché sur un M.2 **du chipset** partage le lien CPU-chipset avec l'USB, le réseau et les autres SSD de ce côté. Pour la base de données ou le jeu de données le plus sollicité, on préfère l'emplacement M.2 relié **directement** au processeur (le manuel de la carte mère l'indique).

## 2. PCI Express

**PCI Express** (PCIe) est un bus **série point à point** : chaque périphérique a son propre lien, composé de **lignes** (*lanes*). Une ligne est une paire de connexions différentielles dans chaque sens (**full duplex**). Un lien a une **largeur** de x1, x2, x4, x8 ou x16 lignes.

| Génération | Année | Débit brut par ligne | Codage | Débit utile par ligne et par sens | x16 |
| --- | --- | --- | --- | --- | --- |
| 1.0 | 2003 | 2,5 GT/s | 8b/10b | 250 Mo/s | 4 Go/s |
| 2.0 | 2007 | 5 GT/s | 8b/10b | 500 Mo/s | 8 Go/s |
| 3.0 | 2010 | 8 GT/s | 128b/130b | ≈ 0,98 Go/s | ≈ 15,8 Go/s |
| 4.0 | 2017 | 16 GT/s | 128b/130b | ≈ 1,97 Go/s | ≈ 31,5 Go/s |
| 5.0 | 2019 | 32 GT/s | 128b/130b | ≈ 3,94 Go/s | ≈ 63 Go/s |
| 6.0 | 2022 | 64 GT/s | PAM4 + FLIT | ≈ 7,5 Go/s | ≈ 121 Go/s |

Chaque génération **double** le débit par ligne. Le **codage** ajoute des bits de contrôle : en 8b/10b, 20 % du débit brut sont perdus ; en 128b/130b, environ 1,5 %. La génération 6.0 passe à la modulation **PAM4** (4 niveaux de tension, donc 2 bits par symbole) et à des paquets de taille fixe avec correction d'erreurs.

```python
def debit_pcie_go_s(generation, lignes):
    gt_s = {1: 2.5, 2: 5, 3: 8, 4: 16, 5: 32}[generation]
    efficacite = 8 / 10 if generation <= 2 else 128 / 130
    return gt_s * efficacite / 8 * lignes             # GT/s × efficacité → Gbit/s utiles ; / 8 → Go/s

for gen, lignes in [(3, 4), (4, 4), (5, 4), (4, 16), (5, 16), (4, 8)]:
    print(f"PCIe {gen}.0 x{lignes:<2} : {debit_pcie_go_s(gen, lignes):5.1f} Go/s par sens")

jeu_de_donnees_go = 24
for gen, lignes in [(3, 16), (4, 8), (4, 16), (5, 16)]:
    t = jeu_de_donnees_go / debit_pcie_go_s(gen, lignes)
    print(f"copier {jeu_de_donnees_go} Go vers la GPU en PCIe {gen}.0 x{lignes} : ≥ {t:.2f} s")
```

Les générations sont **compatibles** dans les deux sens : un SSD PCIe 5.0 fonctionne dans un emplacement 4.0 (à la vitesse 4.0), une carte 4.0 dans un emplacement 5.0. De même pour la largeur : une carte x16 dans un emplacement câblé en x8 fonctionne avec la moitié du débit. Pour une carte graphique de jeu ou d'entraînement, passer de x16 à x8 coûte généralement peu (quelques pour cent), car les données restent dans la VRAM ; pour des charges qui **transfèrent** beaucoup entre CPU et GPU (gros lots non préchargés, plusieurs GPU qui communiquent sans NVLink), la différence se voit davantage.

### Partager les lignes

Un processeur de bureau offre typiquement 20 à 28 lignes PCIe, un processeur de station de travail ou de serveur 64 à 128 : c'est l'une des raisons pour lesquelles les machines multi-GPU utilisent des plates-formes serveur.

| Mécanisme | Effet |
| --- | --- |
| **partage** | utiliser certains M.2 ou SATA désactive d'autres ports, ou fait passer l'emplacement x16 en x8 (le manuel le précise toujours) |
| **bifurcation** | un emplacement x16 est découpé en x8/x8 ou x4/x4/x4/x4 (cartes porte-SSD), si le processeur et l'UEFI le permettent |
| **commutateurs PCIe** (PLX) | multiplient les ports en aval d'un lien, au prix d'un débit partagé |

Le connecteur **M.2** accepte des SSD **NVMe** (PCIe x4, clé « M ») ou plus anciens **SATA** (clé « B+M », limités à environ 550 Mo/s). Les tailles s'écrivent en millimètres : 2280 = 22 mm de large, 80 mm de long (le format le plus courant).

## 3. Les contrôleurs intégrés

| Contrôleur | Rôle | Remarques |
| --- | --- | --- |
| **USB** | ports USB-A et USB-C ; intégré au processeur et au chipset ; puces supplémentaires pour USB4/Thunderbolt | voir le cours Connectique pour les versions et débits |
| **SATA** | disques durs et SSD 2,5 pouces | 6 Gbit/s (≈ 550 Mo/s utiles) ; en déclin au profit du M.2 |
| **réseau** | carte Ethernet (1, 2,5, 5 ou 10 Gbit/s) et module Wi-Fi/Bluetooth (souvent une petite carte M.2 clé E, remplaçable) | puces Intel, Realtek, MediaTek, Qualcomm |
| **codec audio** | conversion numérique ↔ analogique pour les prises jack | Realtek ALC sur la plupart des cartes ; qualité variable selon l'isolation du circuit |
| **Super I/O, contrôleur embarqué** | ventilateurs, capteurs de température, LED, anciens ports | lu par les outils de surveillance (HWiNFO) |
| **TPM** | module de sécurité, souvent intégré au processeur (fTPM, Pluton) | voir le cours Firmware |

## 4. La puce de firmware, la pile CMOS et l'horloge

- La **puce de firmware** est une mémoire **flash SPI** de 16 à 64 Mo qui contient l'**UEFI** : le premier code exécuté au démarrage (voir le cours Firmware). Certaines cartes ont une puce de secours (*dual BIOS*) ou une fonction de mise à jour **sans processeur** (*BIOS Flashback*), utile pour faire reconnaître un processeur plus récent que le firmware d'origine.
- Les **réglages** de l'UEFI (ordre de démarrage, profils mémoire) sont stockés en mémoire non volatile ; historiquement dans une petite RAM **CMOS** alimentée par une **pile bouton** (CR2032).
- Cette pile alimente aussi l'**horloge temps réel** (RTC), qui garde l'heure quand l'ordinateur est débranché. Une pile épuisée (après 5 à 10 ans) se reconnaît à un PC qui revient à une date ancienne et perd ses réglages à chaque coupure de courant ; conséquence fréquente et surprenante : des **certificats TLS** rejetés comme « pas encore valides » et des mises à jour qui échouent.
- **Réinitialiser le CMOS** (cavalier, bouton ou retrait de la pile quelques minutes, PC débranché) restaure les réglages d'usine du firmware : remède classique après un réglage mémoire instable qui empêche le démarrage.

::: quiz Quiz 2.1 — Débit PCIe
Quel est le débit utile approximatif d'un SSD sur un lien PCIe 4.0 x4 ?

- [ ] 1 Go/s
- [x] Environ 7,9 Go/s par sens
- [ ] 16 Go/s
- [ ] 64 Go/s
  > \(16 \text{ GT/s} \times 128/130 \div 8 \approx 1{,}97\) Go/s par ligne, × 4 lignes ≈ 7,9 Go/s. Les meilleurs SSD PCIe 4.0 atteignent environ 7 Go/s en lecture séquentielle, proches de cette limite.
:::

::: quiz Quiz 2.2 — Topologie
Deux SSD sont installés : l'un sur le M.2 relié au processeur, l'autre sur un M.2 du chipset. Lequel est le mieux placé pour la base de données la plus sollicitée, et pourquoi ?

- [ ] Celui du chipset, qui a plus de lignes
- [x] Celui du processeur : il ne partage pas le lien CPU-chipset avec l'USB, le réseau et les autres périphériques, et sa latence est un peu plus faible
- [ ] Aucune différence
- [ ] Il faut mettre la base sur un disque SATA
  > Tout ce qui est branché au chipset partage un unique lien vers le processeur. En charge simultanée (copie USB, réseau, autre SSD), ce lien peut saturer.
:::

::: quiz Quiz 2.3 — Pile CMOS
Un PC affiche la date du 1er janvier 2020 à chaque démarrage après avoir été débranché, et le navigateur refuse les sites en HTTPS. Cause la plus probable ?

- [ ] Un virus
- [ ] Un SSD défaillant
- [x] La pile CMOS est épuisée : l'horloge temps réel n'est plus alimentée, l'heure est fausse et les certificats semblent « pas encore valides »
- [ ] Un problème de pilote graphique
  > Les certificats TLS ont des dates de validité : avec une horloge très en retard, ils apparaissent invalides. Remplacer la pile CR2032 (quelques euros) et resynchroniser l'heure règle le problème.
:::

::: exo Exercice 2 — Répartir les lignes PCIe
Une carte mère ATX offre : un emplacement x16 relié au processeur (PCIe 5.0, qui passe en x8 si le M.2_2 est utilisé), M.2_1 (processeur, PCIe 5.0 x4), M.2_2 (processeur, PCIe 5.0 x4, partagé avec l'emplacement x16), M.2_3 et M.2_4 (chipset, PCIe 4.0 x4), et un lien CPU-chipset PCIe 4.0 x4.

Tu installes une carte graphique PCIe 4.0 x16 pour l'entraînement, un SSD système, un SSD rapide pour les jeux de données, et un SSD d'archives. Propose une répartition et calcule les débits disponibles.
?? Voir la solution
```python
def debit(gen, lignes):
    gt = {3: 8, 4: 16, 5: 32}[gen]
    return gt * 128 / 130 / 8 * lignes

print(f"GPU 4.0 x16 dans l'emplacement 5.0 : {debit(4, 16):.1f} Go/s (la carte est en 4.0)")
print(f"SSD jeux de données sur M.2_1 (5.0 x4) : {debit(5, 4):.1f} Go/s si le SSD est en 5.0, sinon {debit(4, 4):.1f}")
print(f"SSD système et archives sur M.2_3/M.2_4 : {debit(4, 4):.1f} Go/s chacun, partageant un lien chipset de {debit(4, 4):.1f} Go/s")
```

Répartition proposée :

- **carte graphique** dans l'emplacement x16 en **laissant M.2_2 vide**, pour garder les 16 lignes (≈ 31,5 Go/s en 4.0) ;
- **SSD des jeux de données** sur **M.2_1** (relié au processeur) : débit maximal sans partage, idéal pour alimenter l'entraînement ;
- **SSD système** et **SSD d'archives** sur M.2_3 et M.2_4 (chipset) : ils partagent le lien CPU-chipset (≈ 7,9 Go/s), ce qui est suffisant pour des usages moins intensifs.

Si un quatrième SSD rapide était indispensable sur M.2_2, la carte graphique passerait en x8 (≈ 15,8 Go/s en 4.0) : acceptable pour l'entraînement si les données sont chargées en VRAM par gros lots, à mesurer sur sa propre charge.
:::

::: culture Repères
- **1992** : Intel lance le bus **PCI** (parallèle, partagé). **2003** : **PCI Express** le remplace par des liens série point à point ; la norme est publiée par le consortium PCI-SIG.
- **2008-2011** : le pont nord (contrôleur mémoire et graphique) disparaît dans le processeur ; le chipset devient un simple concentrateur d'entrées/sorties (PCH chez Intel).
- **2022** : PCIe 6.0 (PAM4) ; **2025** : publication de PCIe 7.0 (128 GT/s), visant d'abord les datacenters d'IA.

Ressources : [PCI-SIG](https://pcisig.com/), [Format M.2 (Wikipédia)](https://fr.wikipedia.org/wiki/M.2), [PCI Express (Wikipédia)](https://fr.wikipedia.org/wiki/PCI_Express).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Chipset | entrées/sorties supplémentaires derrière **un** lien partagé avec le processeur ; préférer les M.2 reliés au CPU pour les données chaudes |
| PCIe | série point à point, full duplex ; lignes x1 à x16 ; débit doublé à chaque génération ; 8b/10b puis 128b/130b, PAM4 en 6.0 ; compatibilité ascendante et descendante |
| Lignes | 20 à 28 sur un processeur de bureau, 64 à 128 sur serveur ; partage, bifurcation, commutateurs |
| M.2 | NVMe (PCIe x4) ou SATA ; tailles 2280, etc. |
| Contrôleurs | USB, SATA, réseau, Wi-Fi, codec audio, capteurs, TPM |
| Firmware et heure | flash SPI (UEFI), réglages, pile CR2032, horloge temps réel, réinitialisation du CMOS |

## 🔗 Voir aussi

- **Matière** : [[Cours/carte-mere/Index Carte mère|Index Carte mère, chipset & bus]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/carte-mere/md/0-anatomie-vrm-formats|Anatomie, VRM et formats]]
- **Liens** : [[Cours/stockage/Index Stockage|Stockage]] · [[Cours/connectique/Index Connectique|Connectique]] · [[Cours/firmware/Index Firmware|Firmware]] · [[Cours/gpu/Index GPU|GPU]]
