---
title: Antisèche Monter un PC
subtitle: Partir du besoin, répartir le budget, équilibre et goulots, compatibilités, montage pas à pas, premier démarrage, réglages UEFI, pilotes et validation — l'essentiel sur une page.
domains: DATA, IA
tags: monter un PC, configuration, budget, goulot d'étranglement, compatibilité, socket, chipset, mise à jour du firmware, DDR5, dimensions, ventirad, M.2, alimentation, 12V-2x6, électricité statique, montage, pâte thermique, entretoises, premier démarrage, entraînement mémoire, LED de diagnostic, XMP, EXPO, Secure Boot, TPM, pilotes, MemTest86, OCCT, Cinebench, fio
niveau: Révision express
---

Fiche de révision des deux modules : concevoir une configuration cohérente, puis l'assembler et la valider.

## Partir du besoin

| Usage | Priorités |
| --- | --- |
| bureautique | silence, efficacité, iGPU |
| **data** (pandas, Spark local) | **RAM** (32-64 Go), SSD NVMe rapide, cœurs |
| **IA locale** | **VRAM** du GPU avant tout, puis RAM |
| jeu | GPU, puis CPU rapide en mono-cœur |
| compilation | cœurs, RAM |

Prévoir en plus : écran, périphériques, licences.

## Équilibre et goulots

Le composant le plus faible **pour l'usage visé** limite tout le reste. Avant d'acheter, **mesurer** quelle ressource sature sur la machine actuelle (CPU à 100 %, RAM pleine et swap, GPU sous-utilisé, disque saturé).

## Compatibilités à vérifier

| Point | Piège |
| --- | --- |
| socket + chipset | processeur récent sur carte au **firmware trop ancien** (mettre à jour, flash sans CPU si possible) |
| mémoire | génération (DDR4 ≠ DDR5), format ; **4 barrettes DDR5** = fréquence souvent réduite → préférer 2 |
| graphique | processeur **sans iGPU** → carte graphique obligatoire pour avoir un affichage |
| dimensions | longueur de la carte graphique, hauteur du ventirad, format de carte mère et du boîtier |
| stockage | nombre d'emplacements **M.2**, partage de lignes avec les ports SATA |
| alimentation | puissance, connecteurs **12V-2x6** natifs, marge de 30-50 % |

## Le montage

1. Poste dégagé, **électricité statique** (se relier à la terre, bracelet), manuel de la carte mère ouvert.
2. Hors boîtier : **processeur** (sans forcer, repère du coin), **M.2**, **mémoire** en **A2/B2** pour le double canal.
3. **Ventirad** : retirer le **film protecteur**, pâte (si non pré-appliquée), brancher sur **CPU_FAN**.
4. Test **hors boîtier** possible (configuration minimale).
5. Boîtier : **entretoises** aux bons endroits, carte mère, alimentation, **carte graphique** (câbles PCIe séparés, **12V-2x6 enfoncé à fond**), connecteurs de façade, gestion des câbles, **flux d'air** (entrée devant/bas, sortie arrière/haut).

## Premier démarrage

Le premier démarrage peut être **long** (entraînement de la mémoire DDR5 : patienter). **LED de diagnostic** CPU / DRAM / VGA / BOOT indiquent l'étape bloquante. En cas d'échec : configuration minimale, une barrette, **réinitialisation du CMOS**.

## Réglages UEFI

Mettre à jour le firmware · activer **XMP/EXPO** · vérifier le **double canal** · courbes de ventilateurs · **UEFI + Secure Boot + TPM** (Windows 11) · limites de puissance si besoin de silence.

## Système et pilotes

Clé d'installation (Windows ou Linux) ; pilotes **chipset**, **réseau**, **graphique** (CUDA pour l'IA) ; vérifier le gestionnaire de périphériques ; installer l'environnement data/IA (voir le cours Environnement de dev).

## Valider

| Test | Outil |
| --- | --- |
| mémoire | **MemTest86** (plusieurs passes) |
| stabilité CPU, températures | OCCT, Prime95 |
| performance CPU | Cinebench |
| GPU | 3DMark, entraînement PyTorch réel |
| stockage | **fio** ou CrystalDiskMark |

Comparer aux **références** publiées et **consigner** les mesures (point de comparaison futur).

```python
mesures = {"CPU charge (°C)": (82, 95), "GPU charge (°C)": (74, 85), "SSD (°C)": (61, 70)}
for capteur, (valeur, limite) in mesures.items():
    print(f"{capteur:16} {valeur:3} / {limite} → {'OK' if valeur < limite - 5 else 'à surveiller'}")
```

::: quiz Auto-test — démarrage
Un PC neuf allume ventilateurs et LED, mais l'écran reste noir pendant 1 minute avec la LED DRAM allumée. Premier réflexe ?
- [ ] Renvoyer la carte mère
- [x] Patienter (entraînement mémoire DDR5), puis si besoin vérifier l'insertion des barrettes et tester avec une seule en A2
- [ ] Changer l'alimentation
> Le premier démarrage DDR5 peut prendre plusieurs minutes ; ensuite, isoler en configuration minimale.
:::

::: culture Ressources
- [PCPartPicker (compatibilités)](https://pcpartpicker.com/) · [MemTest86](https://www.memtest86.com/) · [OCCT](https://www.ocbase.com/) · [Gamers Nexus : guide de montage](https://gamersnexus.net/)
:::
