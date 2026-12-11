---
title: Firmware — séquence de démarrage, UEFI, GPT et Secure Boot
subtitle: Ce qui se passe entre l'appui sur le bouton et l'écran de connexion, pourquoi l'UEFI a remplacé le BIOS, comment un disque est partitionné, et comment Secure Boot empêche le démarrage de code non signé.
domains: DATA, IA
tags: firmware, démarrage, boot, POST, BIOS, UEFI, phases SEC PEI DXE BDS, chargeur d'amorçage, bootloader, GRUB, Windows Boot Manager, noyau, systemd, MBR, GPT, partition, ESP, FAT32, Secure Boot, signature, clés PK KEK db dbx, shim, CSM, mode legacy, réglages UEFI
niveau: Intermédiaire
duree: 65 min
objectifs: Décrire la séquence de démarrage d'un PC, de la mise sous tension au système d'exploitation ; comparer BIOS et UEFI ; comprendre MBR et GPT et leurs limites ; expliquer le rôle de la partition système EFI et du chargeur d'amorçage ; expliquer Secure Boot (chaîne de signatures, bases de clés, révocation) et ses implications pour Linux et le double démarrage.
---

::: goal Prérequis
- [[Cours/carte-mere/md/1-chipset-pcie-controleurs|Puce de firmware et pile CMOS]] ; [[Cours/cryptographie/Index Cryptographie|signatures numériques]].
:::

## 1. La séquence de démarrage

```text
 1. Bouton → l'alimentation stabilise ses tensions et envoie le signal « Power Good »
 2. Le processeur sort de réinitialisation et exécute la première instruction à une adresse fixe,
    qui pointe vers la puce de firmware (flash SPI)
    (sur les processeurs récents, un microcontrôleur de sécurité vérifie d'abord le firmware lui-même)
 3. FIRMWARE (UEFI) : initialise la RAM (« training » des barrettes), le processeur, le PCIe, l'USB…
    → POST (Power-On Self-Test) : vérifications, bips ou codes de diagnostic en cas d'échec
 4. Le firmware choisit un périphérique de démarrage (ordre configuré) et lance le CHARGEUR D'AMORÇAGE
    (Windows Boot Manager, GRUB, systemd-boot) depuis la partition système EFI
 5. Le chargeur charge le NOYAU (et un disque mémoire initial, initramfs sous Linux)
 6. Le noyau initialise les pilotes, monte le système de fichiers racine, lance le premier processus
    (systemd sous Linux, les services de session sous Windows) → écran de connexion
```

Le premier démarrage après un changement de mémoire est souvent **long** (une à plusieurs minutes, écran noir) : le firmware « entraîne » la DDR5, c'est-à-dire qu'il calibre finement les délais de chaque signal. Il ne faut **pas** couper le courant pendant cette phase (voir le cours Monter un PC).

Les **codes POST** (deux chiffres hexadécimaux sur un afficheur de la carte mère) ou les **LED de diagnostic** (CPU, DRAM, VGA, BOOT) indiquent l'étape où le démarrage s'arrête : c'est le premier outil de diagnostic d'un PC qui ne démarre pas (voir le cours Diagnostic).

## 2. Du BIOS à l'UEFI

| | **BIOS** (historique, depuis 1981) | **UEFI** (actuel) |
| --- | --- | --- |
| Mode du processeur | 16 bits « réel », 1 Mio de mémoire adressable au départ | 32 ou 64 bits, toute la mémoire |
| Démarrage | lit le **premier secteur** (512 octets) du disque et l'exécute | lit des **fichiers** exécutables (`.efi`) sur une partition FAT32 dédiée |
| Disques | table **MBR**, limite de 2 Tio | table **GPT**, disques gigantesques |
| Interface | texte, clavier | graphique, souris, réseau possible |
| Sécurité | aucune vérification du code de démarrage | **Secure Boot** |
| Pilotes | rudimentaires | pilotes UEFI modulaires (réseau, NVMe, graphique) |

L'**UEFI** (*Unified Extensible Firmware Interface*) se déroule en phases : **SEC** (sécurité, premier code), **PEI** (initialisation de la mémoire et du processeur), **DXE** (chargement des pilotes), **BDS** (sélection du périphérique de démarrage). Par habitude, on parle encore de « BIOS » pour désigner l'écran de réglages du firmware (touche Suppr, F2 ou F12 au démarrage).

Le **CSM** (*Compatibility Support Module*) permettait à l'UEFI d'émuler un BIOS pour les anciens systèmes ; il disparaît des machines récentes, qui exigent l'UEFI natif (et Windows 11 l'exige aussi).

## 3. Partitionner : MBR et GPT

La **table de partitions** décrit comment le disque est découpé en partitions.

```python
taille_secteur = 512
mbr_limite = 2**32 * taille_secteur            # adresses de secteurs sur 32 bits dans le MBR
gpt_limite = 2**64 * taille_secteur            # adresses sur 64 bits dans la GPT
print(f"MBR : {mbr_limite / 2**40:.0f} Tio maximum ; GPT : {gpt_limite / 2**70:.0f} Zio maximum")

# Un disque de 20 To en MBR : seule une partie est utilisable
disque = 20e12
print(f"disque de 20 To en MBR : {min(disque, mbr_limite) / 1e12:.1f} To utilisables sur 20")
```

| | **MBR** (*Master Boot Record*, 1983) | **GPT** (*GUID Partition Table*) |
| --- | --- | --- |
| Taille maximale | **2 Tio** (secteurs de 512 octets) | pratiquement illimitée |
| Partitions | 4 primaires (ou 3 + une étendue contenant des partitions logiques) | 128 par défaut |
| Robustesse | une seule copie, au premier secteur | table **en double** (début et fin du disque), sommes de contrôle CRC32 |
| Identification | numéros de type | identifiants uniques (GUID) pour chaque partition et son type |
| Démarrage | BIOS | UEFI (une GPT contient aussi un « MBR protecteur » pour que les vieux outils ne l'écrasent pas) |

Un PC moderne démarre en UEFI sur un disque GPT, avec typiquement :

| Partition | Contenu |
| --- | --- |
| **ESP** (*EFI System Partition*), 100 Mo à 1 Go, FAT32 | les chargeurs d'amorçage : `\EFI\Microsoft\Boot\bootmgfw.efi`, `\EFI\ubuntu\shimx64.efi`… |
| partition réservée Microsoft (MSR), 16 Mo | réservée par Windows |
| partition du système (NTFS, ext4, APFS) | le système d'exploitation et les données |
| partition de récupération | environnement de réparation |

Les entrées de démarrage (quel fichier `.efi` lancer, dans quel ordre) sont stockées dans la **NVRAM** du firmware : `efibootmgr -v` sous Linux, `bcdedit /enum firmware` sous Windows.

## 4. Secure Boot

Une attaque redoutable consiste à infecter le **code de démarrage** (*bootkit*) : il s'exécute **avant** le système d'exploitation et l'antivirus, et peut les compromettre sans être vu. **Secure Boot** empêche le firmware d'exécuter un chargeur d'amorçage qui n'est pas **signé** par une clé de confiance.

```text
 Clés stockées dans le firmware :
   PK  (Platform Key) : la clé du fabricant de la machine, racine de confiance ; autorise les modifications de KEK
   KEK (Key Exchange Keys) : autorisent les mises à jour de db et dbx (Microsoft, le fabricant)
   db  : signatures et certificats AUTORISÉS (Microsoft Windows, Microsoft UEFI CA pour les tiers…)
   dbx : signatures RÉVOQUÉES (chargeurs vulnérables connus) : liste noire mise à jour par Windows Update

 Chaîne : firmware ─vérifie─► chargeur (signé, présent dans db, absent de dbx)
          ─vérifie─► noyau ─vérifie─► pilotes du noyau
```

Pour **Linux**, la plupart des distributions utilisent **shim** : un petit chargeur signé par l'autorité tierce de Microsoft (Microsoft UEFI CA), qui vérifie ensuite GRUB et le noyau, signés par la distribution. On peut aussi inscrire ses propres clés (**MOK**, *Machine Owner Keys*) pour signer un noyau ou des pilotes compilés soi-même (pilotes NVIDIA, modules VirtualBox). Désactiver Secure Boot reste possible sur un PC, mais affaiblit la sécurité, et certains logiciels (anti-triche, certaines fonctions de Windows 11) l'exigent.

::: warn La liste de révocation et les certificats
La **dbx** doit être mise à jour quand une faille est découverte dans un chargeur signé (par exemple « BootHole » dans GRUB en 2020, ou le bootkit **BlackLotus**, premier bootkit capable de contourner Secure Boot sur un Windows 11 à jour, en 2023). Les certificats Microsoft de **2011** utilisés par Secure Boot arrivent à expiration en **2026** ; des certificats de **2023** les remplacent via les mises à jour du système et du firmware : des machines jamais mises à jour peuvent rencontrer des problèmes de démarrage de supports récents. Garder le firmware à jour fait partie de l'hygiène de sécurité.
:::

::: quiz Quiz 1.1 — MBR ou GPT
On veut utiliser entièrement un disque de 8 To comme disque de démarrage d'un PC récent. Quelle combinaison choisir ?

- [ ] MBR et BIOS legacy
- [x] GPT et UEFI
- [ ] MBR et UEFI
- [ ] Aucune, il faut deux disques de 4 To
  > Le MBR ne peut adresser que 2 Tio (adresses de secteurs sur 32 bits) ; la GPT n'a pas cette limite, et l'UEFI démarre nativement sur GPT. Windows 11 et les PC récents l'exigent de toute façon.
:::

::: quiz Quiz 1.2 — Secure Boot
Qu'empêche principalement Secure Boot ?

- [ ] Le vol du disque dur
- [x] L'exécution au démarrage d'un chargeur d'amorçage ou d'un noyau non signé par une clé de confiance (bootkit)
- [ ] Les virus dans les documents
- [ ] L'utilisation de Linux
  > Secure Boot vérifie la chaîne de démarrage. Il ne chiffre rien (c'est le rôle de BitLocker ou LUKS, module 2) et Linux démarre avec Secure Boot grâce à shim, signé par l'autorité tierce de Microsoft.
:::

::: quiz Quiz 1.3 — Rôle de l'ESP
Que contient la partition système EFI (ESP) ?

- [ ] Toutes les données utilisateur
- [ ] Le fichier d'échange de Windows
- [x] Les chargeurs d'amorçage au format `.efi` (Windows Boot Manager, shim/GRUB…) dans un système de fichiers FAT32 que le firmware sait lire
- [ ] Le firmware UEFI lui-même
  > Le firmware est dans la puce flash de la carte mère ; il lit l'ESP pour trouver les chargeurs. Supprimer ou formater l'ESP rend le système non démarrable.
:::

::: exo Exercice 1 — Double démarrage Windows et Linux
Tu veux installer Ubuntu à côté de Windows 11 sur le SSD de 1 To d'un portable récent (UEFI, Secure Boot activé, disque en GPT, BitLocker actif). Décris les étapes et les précautions, de la sauvegarde au premier démarrage.
?? Voir la solution
1. **Sauvegarder** les données (le repartitionnement comporte toujours un risque).
2. **Noter la clé de récupération BitLocker** (compte Microsoft ou `manage-bde -protectors -get C:`), voire **suspendre** BitLocker : modifier la séquence de démarrage peut déclencher une demande de clé de récupération (voir le module 2 : le TPM mesure le démarrage).
3. Sous Windows, **réduire** la partition système avec la Gestion des disques pour libérer de l'espace (100 Go et plus).
4. Créer une clé USB d'installation d'Ubuntu ; **laisser Secure Boot activé** : Ubuntu démarre grâce à **shim**, signé par Microsoft.
5. Démarrer sur la clé (menu de démarrage, souvent F12), choisir « Installer à côté de Windows » ou partitionner à la main dans l'espace libre (ext4 pour `/`), en **réutilisant l'ESP existante** (ne pas la formater !).
6. Au redémarrage, **GRUB** propose Ubuntu et Windows ; l'entrée UEFI d'Ubuntu est ajoutée dans la NVRAM (`efibootmgr -v` pour vérifier).
7. Pour des pilotes propriétaires non signés (carte graphique), Ubuntu propose d'**inscrire une clé MOK** au redémarrage suivant.

Précautions : ne pas activer le CSM (mode legacy) ; désactiver le « démarrage rapide » de Windows (il laisse le volume NTFS dans un état hibernation, risqué à monter depuis Linux) ; si l'on préfère éviter toute interaction, installer Linux dans une VM ou utiliser WSL (voir le cours PowerShell).
:::

::: culture Repères
- **1975** : Gary Kildall crée le concept de BIOS pour CP/M ; **1981** : le BIOS de l'IBM PC, cloné par Phoenix et AMI dès 1984, ce qui permet les « compatibles PC ».
- **1998-2000** : Intel développe l'EFI pour l'Itanium ; **2005** : création de l'**UEFI Forum** ; **2012** : Windows 8 impose l'UEFI et Secure Boot sur les PC certifiés.
- **2020** : faille BootHole dans GRUB ; **2023** : bootkit BlackLotus, et nouveaux certificats Secure Boot de Microsoft.

Ressources : [UEFI Forum : spécifications](https://uefi.org/specifications), [Arch Wiki : UEFI et Secure Boot](https://wiki.archlinux.org/title/Unified_Extensible_Firmware_Interface/Secure_Boot), [Microsoft : Secure Boot](https://learn.microsoft.com/fr-fr/windows-hardware/design/device-experiences/oem-secure-boot), [Ubuntu : Secure Boot](https://wiki.ubuntu.com/UEFI/SecureBoot).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Démarrage | alimentation → vecteur de réinitialisation → firmware (initialisation mémoire, POST) → chargeur → noyau → init ; codes POST |
| BIOS et UEFI | BIOS 16 bits et MBR ; UEFI 64 bits, fichiers `.efi`, phases SEC/PEI/DXE/BDS, pilotes, Secure Boot ; fin du CSM |
| Partitions | MBR (2 Tio, 4 primaires) contre GPT (en double, CRC, 128 partitions) ; ESP FAT32 ; entrées dans la NVRAM |
| Secure Boot | PK, KEK, db, dbx ; chaîne de signatures ; shim et MOK pour Linux ; révocations (BootHole, BlackLotus) ; certificats 2011 → 2023 |

## 🔗 Voir aussi

- **Matière** : [[Cours/firmware/Index Firmware|Index Firmware, démarrage & sécurité matérielle]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/firmware/md/1-tpm-enclaves-mises-a-jour|TPM, chiffrement, enclaves, téléphones et mises à jour]]
- **Liens** : [[Cours/carte-mere/Index Carte mère|Carte mère]] · [[Cours/cryptographie/Index Cryptographie|Cryptographie]] · [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]]
