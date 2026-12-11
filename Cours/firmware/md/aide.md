---
title: Antisèche Firmware & sécurité du démarrage
subtitle: Séquence de démarrage, BIOS et UEFI, MBR et GPT, Secure Boot, TPM 2.0, démarrage mesuré, chiffrement de disque, enclaves, démarrage d'un téléphone et mises à jour de firmware — l'essentiel sur une page.
domains: DATA
tags: firmware, démarrage, POST, BIOS, UEFI, CSM, MBR, GPT, ESP, NVRAM, Secure Boot, PK, KEK, db, dbx, shim, MOK, BlackLotus, TPM 2.0, fTPM, Pluton, PCR, démarrage mesuré, scellement, attestation, BitLocker, LUKS, FileVault, clé de récupération, Secure Enclave, TrustZone, dm-verity, microcode, fwupd
niveau: Révision express
---

Fiche de révision des deux modules : démarrer et vérifier, puis mesurer, chiffrer et mettre à jour.

## La séquence de démarrage

Mise sous tension → **vecteur de réinitialisation** → firmware (initialisation de la mémoire, **POST**) → chargeur d'amorçage → noyau → processus init. Codes POST / LED de diagnostic pour localiser une panne.

## BIOS ou UEFI ?

| | BIOS | UEFI |
| --- | --- | --- |
| mode | 16 bits | 32/64 bits |
| démarrage | code dans le MBR | **fichiers `.efi`** sur la partition **ESP** (FAT32) |
| entrées | ordre des disques | entrées dans la **NVRAM** |
| sécurité | aucune | **Secure Boot** |

Phases UEFI : SEC → PEI → DXE → BDS. Le **CSM** (compatibilité BIOS) disparaît des machines récentes.

## MBR ou GPT ?

| | MBR | GPT |
| --- | --- | --- |
| taille max (secteurs de 512 o) | **2 Tio** | immense |
| partitions | 4 primaires | **128** par défaut |
| robustesse | une seule table | table **en double** + **CRC** |

```python
print(f"MBR : 2^32 secteurs × 512 o = {2**32 * 512 / 2**40:.0f} Tio adressables")
```

## Secure Boot

Chaîne de **signatures** vérifiées : **PK** (clé du fabricant) → **KEK** → **db** (signatures autorisées) / **dbx** (révoquées). Linux : **shim** signé par Microsoft + **MOK** (clés du propriétaire). Révocations après des failles (BootHole 2020, BlackLotus 2023) ; certificats Microsoft de **2011** remplacés par ceux de **2023** (les premiers expirent en 2026).

## TPM 2.0

Puce dédiée ou fonction du processeur (**fTPM**, **Pluton**). Génère et protège des clés, fournit de l'aléa. **Démarrage mesuré** : chaque étape **étend** un **PCR** avec l'empreinte de la suivante :

\[ \text{PCR}_{\text{nouveau}} = H(\text{PCR}_{\text{ancien}} \,\|\, H(\text{composant})) \]

```python
import hashlib
pcr = bytes(32)
for composant in [b"firmware v1.2", b"bootloader", b"noyau 6.8"]:
    pcr = hashlib.sha256(pcr + hashlib.sha256(composant).digest()).digest()
print("PCR final :", pcr.hex()[:16], "… (un seul octet modifié dans la chaîne change tout)")
```

**Scellement** : une clé n'est libérée que si les PCR ont les valeurs attendues. **Attestation** : prouver à distance l'état de démarrage.

## Chiffrement de disque

BitLocker (Windows), FileVault (macOS), **LUKS** (Linux). TPM seul = transparent ; **TPM + PIN** = protège aussi contre le vol de la machine allumée/éteinte. Sauvegarder la **clé de récupération hors de la machine** (sinon, perte totale après une mise à jour du firmware ou une panne de carte mère).

## Enclaves sécurisées

Secure Enclave (Apple), **TrustZone/TEE** (ARM), Titan M2 (Pixel), Secure Element (paiement) : la biométrie et les clés **ne sortent jamais**. Informatique confidentielle côté serveur : SGX, **SEV**, **TDX** (mémoire chiffrée de la VM).

## Démarrage d'un téléphone

ROM de démarrage (immuable) → chargeurs signés → noyau → **dm-verity** (vérifie la partition système bloc par bloc). **Anti-retour arrière** (pas de version vulnérable réinstallée) ; déverrouiller le bootloader **efface** les données.

## Mises à jour

Firmware et **microcode** corrigent failles (Spectre, Downfall…), bugs et problèmes de stabilité. Linux : **fwupd/LVFS** ; Windows Update ; outils UEFI du fabricant. **Jamais de coupure de courant** pendant le flash (portable sur secteur).

::: quiz Auto-test — BitLocker
Après une mise à jour du firmware, BitLocker demande la clé de récupération. Pourquoi ?
- [ ] Le disque est corrompu
- [x] Les mesures (PCR) ont changé, donc le TPM refuse de desceller la clé
- [ ] Le TPM a été effacé par Windows
> C'est le comportement voulu du démarrage mesuré ; on suspend BitLocker avant une mise à jour de firmware pour l'éviter.
:::

::: culture Ressources
- [UEFI Forum : spécifications](https://uefi.org/specifications) · [Trusted Computing Group : TPM](https://trustedcomputinggroup.org/resource/tpm-library-specification/) · [LVFS / fwupd](https://fwupd.org/) · [ANSSI : sécurité du démarrage](https://cyber.gouv.fr/publications)
:::
