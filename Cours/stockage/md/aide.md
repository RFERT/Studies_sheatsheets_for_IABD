---
title: Antisèche Stockage
subtitle: Disque dur, flash NAND, contrôleur de SSD, amplification d'écriture, interfaces, IOPS et latence, santé SMART, RAID, systèmes de fichiers et sauvegarde — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: stockage, disque dur, HDD, CMR, SMR, SSD, flash NAND, SLC, MLC, TLC, QLC, 3D NAND, FTL, répartition d'usure, TRIM, surprovisionnement, cache SLC, amplification d'écriture, SATA, NVMe, IOPS, débit, latence, fio, SMART, TBW, DWPD, RAID, ZFS, Btrfs, 3-2-1
niveau: Révision express
---

Fiche de révision des deux modules : technologies et contrôleur, puis interfaces, mesure, fiabilité et organisation.

## Disque dur

Plateaux magnétiques, têtes, pistes, secteurs. Temps d'accès = **positionnement** + **demi-rotation** ≈ 10 ms → ~**100 IOPS** ; séquentiel correct (200-300 Mo/s) ; **coût par To** imbattable. **CMR** (pistes séparées) contre **SMR** (pistes qui se chevauchent : réécritures lentes, à éviter en RAID).

```python
for tpm in (5400, 7200, 15000):
    demi_rotation_ms = 60_000 / tpm / 2
    print(f"{tpm} tr/min : demi-rotation {demi_rotation_ms:.2f} ms → ≈ {1000 / (demi_rotation_ms + 5):.0f} IOPS avec 5 ms de positionnement")
```

## Flash NAND

Charge **piégée**, non volatile. Lecture et écriture par **pages**, effacement par **blocs** (pas de réécriture sur place).

| Type | Bits/cellule | Vitesse | Endurance |
| --- | --- | --- | --- |
| SLC | 1 | ++ | +++ |
| MLC | 2 | + | ++ |
| TLC | 3 | moyenne | + (courant) |
| QLC | 4 | lente en écriture soutenue | faible |

**3D NAND** : des centaines de couches empilées.

## Le contrôleur de SSD

**FTL** (table adresses logiques → physiques), **répartition de l'usure**, **ramasse-miettes**, **TRIM** (l'OS signale les blocs libérés), **surprovisionnement**, **cache SLC**, ECC, DRAM ou HMB (emprunt de RAM de l'hôte).

**Amplification d'écriture** = données écrites en flash / données écrites par l'hôte ; elle augmente quand le disque est **plein** → garder de l'espace libre. Ne **pas** défragmenter un SSD. Le débit chute une fois le cache SLC saturé.

## Interfaces et performances

| Interface | Débit typique |
| --- | --- |
| SATA / AHCI | ≈ 550 Mo/s |
| NVMe PCIe 3.0 x4 | ≈ 3,5 Go/s |
| NVMe PCIe 4.0 x4 | ≈ 7 Go/s |
| NVMe PCIe 5.0 x4 | jusqu'à ≈ 14 Go/s |
| eMMC, UFS | téléphones |

Trois mesures : **débit** (séquentiel, gros blocs), **IOPS** (aléatoire, 4 Kio), **latence** (surtout le p99). IOPS ≈ profondeur de file / latence.

```bash
fio --name=aleatoire --filename=test.bin --size=1G --rw=randread --bs=4k \
    --iodepth=32 --ioengine=libaio --direct=1 --runtime=30 --time_based   # --direct=1 : contourner le cache de l'OS
```

## Santé

SMART : secteurs **réalloués** et en attente (disque dur) ; `Percentage Used`, erreurs média (NVMe) — `smartctl -a /dev/nvme0`. Endurance : **TBW** (To écrits garantis) et **DWPD** (écritures complètes par jour).

## RAID

| Niveau | Principe | Tolère | Capacité utile (n disques) |
| --- | --- | --- | --- |
| 0 | répartition | **0** panne | n |
| 1 | miroir | n − 1 | 1 |
| 5 | parité XOR répartie | 1 | n − 1 |
| 6 | double parité | 2 | n − 2 |
| 10 | miroirs répartis | 1 par miroir | n / 2 |

Reconstruction longue et risquée sur de gros disques. **Le RAID n'est pas une sauvegarde** (suppression, rançongiciel et corruption sont répliqués).

## Systèmes de fichiers et sauvegarde

NTFS, exFAT (échanges), ext4, XFS, APFS ; **ZFS** et **Btrfs** : copie à l'écriture, **instantanés**, **sommes de contrôle** (détectent la corruption silencieuse). Sauvegarde **3-2-1** (3 copies, 2 supports, 1 hors site), une copie **immuable**, restaurations **testées**.

::: quiz Auto-test — RAID 5
Pourquoi RAID 5 peut-il reconstruire un disque perdu ?
- [ ] Il garde une copie de chaque disque
- [x] La parité est le XOR des blocs ; le XOR des blocs restants et de la parité redonne le bloc manquant
- [ ] Le contrôleur devine les données
> \(P = A \oplus B \oplus C\), donc \(B = A \oplus C \oplus P\).
:::

::: culture Ressources
- [fio](https://fio.readthedocs.io/) · [smartmontools](https://www.smartmontools.org/) · [OpenZFS](https://openzfs.github.io/openzfs-docs/) · [NIST SP 800-88 Rev. 2 (effacement)](https://csrc.nist.gov/pubs/sp/800/88/r2/final)
:::
