---
title: Stockage — interfaces, performances, santé, RAID et systèmes de fichiers
subtitle: SATA, NVMe, eMMC et UFS ; mesurer IOPS, débit et latence ; surveiller la santé d'un disque ; combiner des disques en RAID et choisir un système de fichiers, sans oublier la sauvegarde.
domains: DATA, BIG DATA
tags: stockage, SATA, AHCI, NVMe, M.2, eMMC, UFS, IOPS, débit, latence, profondeur de file, fio, CrystalDiskMark, SMART, smartctl, TBW, DWPD, RAID 0, RAID 1, RAID 5, RAID 6, RAID 10, parité, XOR, reconstruction, système de fichiers, NTFS, ext4, APFS, ZFS, Btrfs, copie à l'écriture, sauvegarde 3-2-1
niveau: Intermédiaire
duree: 75 min
objectifs: Comparer les interfaces (SATA/AHCI, NVMe, eMMC, UFS) ; distinguer IOPS, débit et latence et les mesurer avec fio ou CrystalDiskMark ; lire les indicateurs SMART et estimer une durée de vie à partir du TBW ; calculer capacité et tolérance aux pannes des niveaux de RAID et reconstruire une donnée par parité XOR ; choisir un système de fichiers ; appliquer la règle 3-2-1.
---

::: goal Prérequis
- [[Cours/stockage/md/0-hdd-flash-controleur|Module 1]] : disque dur, flash, contrôleur.
- [[Cours/carte-mere/md/1-chipset-pcie-controleurs|PCI Express et M.2]].
:::

## 1. Les interfaces

| Interface | Protocole | Débit maximal | Usage |
| --- | --- | --- | --- |
| **SATA III** | AHCI (conçu pour les disques durs : 1 file de 32 commandes) | 6 Gbit/s ≈ **550 Mo/s** utiles | disques durs, SSD 2,5 pouces, anciens M.2 SATA |
| **NVMe** sur PCIe 3.0 / 4.0 / 5.0 x4 | NVMe : jusqu'à 65 535 files de 65 536 commandes | ≈ 3,5 / 7 / 14 Go/s | SSD M.2 et U.2/E1.S en serveur |
| **eMMC** | interface parallèle simple, soudée | ≈ 250 à 400 Mo/s | téléphones d'entrée de gamme, Chromebooks, objets connectés |
| **UFS** 3.1 / 4.0 | série, full duplex, files de commandes | jusqu'à ≈ 2 / 4 Go/s en lecture | stockage des smartphones et tablettes |

**NVMe** a été conçu pour la flash : de nombreuses files parallèles, un chemin court jusqu'au processeur via PCIe, très peu de surcoût logiciel. Un SSD NVMe divise la latence par plusieurs fois par rapport à un SSD SATA, et multiplie le débit séquentiel par 6 à 25 selon la génération PCIe.

## 2. IOPS, débit et latence

| Mesure | Définition | Ce qui compte pour… |
| --- | --- | --- |
| **débit** (Mo/s) | quantité de données par seconde, souvent en **séquentiel** et gros blocs (1 Mio) | copier des fichiers, lire des Parquet entiers, sauvegardes |
| **IOPS** | nombre d'opérations par seconde, souvent en **aléatoire** et petits blocs (4 Kio) | bases de données, démarrage de l'OS, compilation, nombreux petits fichiers |
| **latence** (µs, ms) | temps d'une opération ; regarder les **percentiles** (p99) | réactivité, bases transactionnelles |

Ces grandeurs sont liées : débit = IOPS × taille de bloc. Et par la loi de Little : IOPS ≈ **profondeur de file** (nombre d'opérations en cours) / latence. Un SSD n'atteint ses IOPS maximales annoncées qu'avec **beaucoup** d'opérations parallèles (QD32 ou plus) ; un programme qui lit un fichier à la fois en attendant chaque réponse (QD1) n'en voit qu'une fraction.

```python
def iops(profondeur_file, latence_us):
    return profondeur_file / (latence_us * 1e-6)          # loi de Little

def debit_mo_s(nb_iops, bloc_kio):
    return nb_iops * bloc_kio / 1024

for qd in (1, 4, 32):
    n = iops(qd, latence_us=80)                            # latence typique d'une lecture NVMe de 4 Kio
    print(f"QD{qd:<2} : {n:9,.0f} IOPS → {debit_mo_s(n, 4):6.0f} Mo/s en blocs de 4 Kio")
print(f"disque dur QD1 : {iops(1, 12_000):.0f} IOPS")
```

(En pratique, la latence augmente quand la file s'allonge, et le SSD finit par saturer : les chiffres réels plafonnent.) Pour la data : préférer des **gros fichiers** lus séquentiellement (Parquet, quelques centaines de Mo par fichier) à des millions de petits fichiers, et **paralléliser** les lectures.

### Mesurer

- **CrystalDiskMark** (Windows) : quatre tests classiques (séquentiel 1 Mio QD8, aléatoire 4 Kio QD1 et QD32) ; KDiskMark sous Linux.
- **fio** (Linux, Windows, macOS) : l'outil de référence, entièrement paramétrable.

```bash
# Lecture aléatoire de blocs de 4 Kio, file de 32, 60 s, en contournant le cache de l'OS
fio --name=aleatoire --filename=/data/test.bin --size=8G --rw=randread --bs=4k \
    --iodepth=32 --ioengine=libaio --direct=1 --runtime=60 --time_based --group_reporting

# Écriture séquentielle de 1 Mio pour voir le débit APRÈS saturation du cache SLC (fichier de 100 Go)
fio --name=sequentiel --filename=/data/gros.bin --size=100G --rw=write --bs=1M \
    --iodepth=8 --ioengine=libaio --direct=1 --group_reporting
```

`--direct=1` contourne le cache de l'OS : sans lui, on mesure la RAM, pas le disque. Toujours tester sur un fichier dédié, **jamais** sur un périphérique brut contenant des données (une écriture sur `/dev/nvme0n1` détruit le système de fichiers).

## 3. Santé et durée de vie

Les disques exposent des indicateurs **SMART** (*Self-Monitoring, Analysis and Reporting Technology*) :

```bash
sudo smartctl -a /dev/sda          # disque SATA (paquet smartmontools)
sudo smartctl -a /dev/nvme0        # SSD NVMe
```

| Indicateur | Disque dur | SSD NVMe |
| --- | --- | --- |
| secteurs réalloués, en attente, illisibles | **alerte** dès qu'ils augmentent : sauvegarder et remplacer | — |
| `Percentage Used` | — | usure estimée de l'endurance (100 % = endurance nominale atteinte) |
| `Data Units Written` | — | volume écrit (unités de 512 000 octets) |
| `Available Spare` | — | réserve de blocs restante |
| `Media and Data Integrity Errors` | — | erreurs non corrigées : alerte |
| température | > 50-55 °C prolongé : mauvais pour la durée de vie | throttling au-delà de 70-80 °C environ |

Sous Windows : **CrystalDiskInfo** affiche ces informations de façon lisible (voir le cours Diagnostic).

L'**endurance** d'un SSD est garantie en **TBW** (*TeraBytes Written*, téraoctets écrits) ou en **DWPD** (*Drive Writes Per Day*, nombre d'écritures complètes du disque par jour pendant la garantie).

```python
def duree_vie_ans(tbw, go_par_jour, waf=1.0):
    return tbw * 1000 / (go_par_jour * waf) / 365

print(f"SSD grand public 1 To (600 TBW), 50 Go/jour      : {duree_vie_ans(600, 50):5.1f} ans")
print(f"même SSD, base de données 400 Go/jour, WAF 2     : {duree_vie_ans(600, 400, waf=2):5.1f} ans")
print(f"SSD datacenter 1,92 To à 1 DWPD sur 5 ans        : {1.92 * 365 * 5:.0f} TBW")
```

Pour un usage personnel, l'endurance d'un SSD dépasse presque toujours la durée de vie de la machine. Pour une base de données ou un cache qui écrit en permanence, on choisit des SSD **datacenter**, avec un DWPD adapté et une protection contre les coupures de courant.

## 4. Le RAID

Le **RAID** (*Redundant Array of Independent Disks*) combine plusieurs disques pour la **performance**, la **disponibilité**, ou les deux.

| Niveau | Principe | Capacité utile (n disques de C) | Tolère la perte de | Usage |
| --- | --- | --- | --- | --- |
| **RAID 0** | données réparties (*striping*) | \(n \times C\) | **aucun** disque (une panne = tout est perdu) | performance pure, données jetables |
| **RAID 1** | miroir | \(C\) | \(n - 1\) disques | système, petites bases |
| **RAID 5** | répartition + **parité** distribuée | \((n - 1) \times C\) | 1 disque | NAS, compromis capacité/sécurité |
| **RAID 6** | double parité | \((n - 2) \times C\) | 2 disques | grandes grappes de gros disques |
| **RAID 10** | miroirs répartis | \(n \times C / 2\) | 1 disque par miroir | bases de données (performance + sécurité) |

La parité du RAID 5 repose sur le **XOR** : la parité est le XOR des blocs de données ; si un disque disparaît, le XOR des blocs restants et de la parité **reconstruit** le bloc perdu.

```python
from functools import reduce

disques = [b"Donnees ", b"IABD 3A ", b"RAID 5 !"]                  # 3 disques de données
parite = bytes(reduce(lambda a, b: a ^ b, colonne) for colonne in zip(*disques))

perdu = 1                                                          # le disque n°1 tombe en panne
restants = [d for i, d in enumerate(disques) if i != perdu] + [parite]
reconstruit = bytes(reduce(lambda a, b: a ^ b, colonne) for colonne in zip(*restants))
print(reconstruit, reconstruit == disques[perdu])                  # b'IABD 3A ' True

def capacite(niveau, n, taille_to):
    return {"0": n * taille_to, "1": taille_to, "5": (n - 1) * taille_to,
            "6": (n - 2) * taille_to, "10": n * taille_to / 2}[niveau]

for niv in ("0", "1", "5", "6", "10"):
    print(f"RAID {niv:>2} avec 6 disques de 16 To : {capacite(niv, 6, 16):5.0f} To utiles")
```

::: warn Le RAID n'est PAS une sauvegarde
Le RAID protège contre la **panne d'un disque**, pas contre une **suppression** accidentelle, un **rançongiciel**, un bug applicatif, un incendie ou le vol : toutes ces erreurs sont **fidèlement répliquées** sur tous les disques. Et la reconstruction d'un RAID 5 de gros disques dure des heures, voire des jours, pendant lesquels une seconde panne (fréquente sur des disques du même lot) fait tout perdre : on préfère le RAID 6 au-delà de quelques téraoctets par disque. Il faut **en plus** des sauvegardes, selon la règle **3-2-1** (voir le cours Virtualisation) : 3 copies, 2 supports différents, 1 hors site, et des restaurations testées.
:::

## 5. Les systèmes de fichiers

Un **système de fichiers** organise les blocs du disque en fichiers et dossiers, et gère métadonnées, droits et cohérence après une coupure de courant.

| Système | Plateforme | Points forts |
| --- | --- | --- |
| **NTFS** | Windows | journalisation, droits (ACL), compression, chiffrement EFS |
| **exFAT** | clés USB, cartes SD | lisible partout (Windows, macOS, Linux, appareils photo), sans journal ni droits |
| **ext4** | Linux (par défaut sur beaucoup de distributions) | journalisé, robuste, performant |
| **XFS** | Linux, serveurs | très gros fichiers et volumes, parallélisme |
| **APFS** | macOS, iOS | copie à l'écriture, instantanés, clones de fichiers, chiffrement natif |
| **ZFS** | Linux, FreeBSD, NAS (TrueNAS) | gestionnaire de volumes intégré (RAID-Z), **sommes de contrôle** sur toutes les données (détecte la corruption silencieuse), instantanés, compression, envoi incrémental |
| **Btrfs** | Linux (openSUSE, Fedora), NAS Synology | copie à l'écriture, instantanés, sommes de contrôle |

Les systèmes à **copie à l'écriture** (ZFS, Btrfs, APFS) n'écrasent jamais un bloc en place : ils écrivent ailleurs puis basculent un pointeur, ce qui rend les **instantanés** quasi gratuits (même principe que les snapshots de VM, voir le cours Virtualisation) et évite les états incohérents en cas de coupure.

::: quiz Quiz 2.1 — IOPS
Pourquoi un SSD annoncé à 1 000 000 d'IOPS n'en atteint-il qu'une fraction quand un script Python lit des milliers de petits fichiers un par un ?

- [ ] Parce que Python ne sait pas lire les SSD
- [x] Parce que les lectures sont faites une par une (profondeur de file de 1) : les IOPS sont alors limitées par la latence de chaque lecture, et non par la capacité parallèle du SSD
- [ ] Parce que les petits fichiers sont compressés
- [ ] Parce que le SSD est en RAID 1
  > IOPS ≈ profondeur de file / latence. Avec 80 µs de latence et une seule lecture à la fois, on plafonne vers 12 500 IOPS. Paralléliser les lectures (threads, asyncio) ou regrouper les données en gros fichiers change tout.
:::

::: quiz Quiz 2.2 — RAID
Une grappe RAID 5 de 4 disques de 12 To perd un disque. Que se passe-t-il ?

- [ ] Toutes les données sont perdues
- [x] Les données restent accessibles (reconstruites à la volée par parité) ; il faut remplacer le disque et lancer une reconstruction, pendant laquelle une seconde panne serait fatale
- [ ] Le RAID passe automatiquement en RAID 6
- [ ] Rien, la capacité augmente
  > Le RAID 5 tolère une panne. La reconstruction de 12 To dure de nombreuses heures et sollicite fortement les disques restants : c'est le moment le plus risqué, d'où l'intérêt du RAID 6 et, surtout, des sauvegardes.
:::

::: quiz Quiz 2.3 — SMART
Sur un disque dur de NAS, le compteur « Reallocated Sector Count » passe de 0 à 24 en une semaine. Que faire ?

- [ ] Rien, c'est normal
- [ ] Défragmenter le disque
- [x] Vérifier que les sauvegardes sont à jour et planifier le remplacement rapide du disque : des secteurs défaillants sont remplacés par des secteurs de réserve, signe de dégradation
- [ ] Désactiver SMART
  > Un nombre de secteurs réalloués qui **augmente** est l'un des meilleurs signes avant-coureurs de panne d'un disque dur. Les statistiques publiées par Backblaze sur des centaines de milliers de disques le confirment.
:::

::: exo Exercice 2 — Concevoir le stockage d'un serveur d'analyse
Un serveur d'analyse dispose de 8 baies. Il doit héberger 60 To de données Parquet (lues massivement, rarement réécrites), tolérer la panne de 2 disques, et offrir un espace rapide pour les fichiers temporaires de Spark (shuffle, environ 2 To, données jetables).

Propose une configuration (types de disques, niveaux de RAID ou système de fichiers) et une stratégie de sauvegarde.
?? Voir la solution
```python
taille_disque = 16                       # To
n = 6
utile_raid6 = (n - 2) * taille_disque    # 64 To utiles, tolère 2 pannes
print("RAID 6 / RAID-Z2 sur 6 disques de 16 To :", utile_raid6, "To utiles")
```

- **Données** : 6 disques durs CMR de 16 To en **RAID 6** ou, mieux, en **ZFS RAID-Z2** (double parité, sommes de contrôle contre la corruption silencieuse, compression, instantanés). Capacité utile : 64 To, pour 60 To de données ; c'est juste, et il faudra prévoir l'extension (ZFS se dégrade quand il est rempli au-delà de 80 % environ : prendre des disques de 20 To serait plus raisonnable).
- **Temporaire Spark** : 2 SSD NVMe dans les baies restantes, en **RAID 0** (ou montés séparément, Spark sachant répartir ses répertoires temporaires) : performance maximale, et la perte d'un disque ne coûte qu'un job à relancer.
- **Sauvegardes** (le RAID n'en est pas une) : instantanés ZFS quotidiens (protection contre les suppressions accidentelles), réplication incrémentale (`zfs send`) vers un second serveur ou un stockage objet **hors site**, avec une copie **immuable** contre les rançongiciels, et un test de restauration trimestriel.
- **Surveillance** : `smartctl` et `zpool status` en tâche planifiée, avec alerte, et vérification mensuelle de l'intégrité (`zpool scrub`).
:::

::: culture Repères
- **1987** : David Patterson, Garth Gibson et Randy Katz (Berkeley) publient *A Case for Redundant Arrays of Inexpensive Disks*, qui définit les niveaux de RAID.
- **1993** : NTFS apparaît avec Windows NT. **2005** : Sun publie **ZFS** (Jeff Bonwick, Matt Ahrens) ; **2008** : ext4 entre dans Linux. **2017** : Apple déploie APFS.
- **2011** : NVMe 1.0 ; **2013** : Backblaze commence à publier les statistiques de panne de ses disques.

Ressources : [Documentation fio](https://fio.readthedocs.io/), [smartmontools](https://www.smartmontools.org/), [Backblaze Drive Stats](https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data), [OpenZFS](https://openzfs.github.io/openzfs-docs/), [A Case for RAID (1987, PDF)](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1987/CSD-87-391.pdf).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Interfaces | SATA/AHCI ≈ 550 Mo/s ; NVMe (PCIe x4, files massives) de 3,5 à 14 Go/s ; eMMC et UFS dans les téléphones |
| Performances | débit (séquentiel), IOPS (aléatoire, petits blocs), latence (p99) ; IOPS ≈ profondeur de file / latence ; fio avec `--direct=1` |
| Santé | SMART : secteurs réalloués (disque dur), `Percentage Used` et erreurs (NVMe) ; TBW et DWPD |
| RAID | 0 (aucune tolérance), 1, 5 (parité XOR), 6, 10 ; reconstruction risquée ; **le RAID n'est pas une sauvegarde** |
| Systèmes de fichiers | NTFS, exFAT, ext4, XFS, APFS, ZFS, Btrfs ; copie à l'écriture et instantanés ; sommes de contrôle |
| Sauvegarde | 3-2-1, copie immuable hors site, restaurations testées |

## 🔗 Voir aussi

- **Matière** : [[Cours/stockage/Index Stockage|Index Stockage]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/stockage/md/0-hdd-flash-controleur|Disque dur, mémoire flash et contrôleur de SSD]]
- **Liens** : [[Cours/virtualisation/md/1-gerer-vm-reseau-stockage|Snapshots et sauvegardes]] · [[Cours/big-data/Index Big Data|Big Data]] · [[Cours/maintenance/Index Diagnostic & réparation|Diagnostic & réparation]]
