---
title: Firmware — TPM, chiffrement, enclaves sécurisées, démarrage des téléphones et mises à jour
subtitle: La puce qui mesure le démarrage et garde les clés, le chiffrement de disque qui en dépend, les coffres-forts matériels des téléphones, et pourquoi il faut mettre à jour firmware et microcode.
domains: DATA, IA
tags: firmware, TPM 2.0, fTPM, Pluton, PCR, démarrage mesuré, scellement, attestation, BitLocker, FileVault, LUKS, clé de récupération, chiffrement de disque, enclave sécurisée, Secure Enclave, TrustZone, TEE, Titan M2, démarrage vérifié, Android Verified Boot, dm-verity, bootloader verrouillé, anti-retour arrière, microcode, fwupd, LVFS, mise à jour du firmware
niveau: Intermédiaire
duree: 65 min
objectifs: Expliquer le rôle du TPM 2.0 (registres PCR, démarrage mesuré, scellement de clés, attestation) ; relier TPM et chiffrement de disque (BitLocker, FileVault, LUKS) et gérer les clés de récupération ; décrire les enclaves sécurisées (Secure Enclave, TrustZone, Titan M2) ; comprendre la chaîne de confiance d'un téléphone et le déverrouillage du bootloader ; savoir pourquoi et comment mettre à jour firmware et microcode.
---

::: goal Prérequis
- [[Cours/firmware/md/0-demarrage-uefi-secure-boot|Module 1]] : démarrage, UEFI, Secure Boot.
- [[Cours/cryptographie/Index Cryptographie|Hachage et chiffrement]].
:::

## 1. Le TPM 2.0

Le **TPM** (*Trusted Platform Module*) est un petit composant de sécurité, normalisé par le Trusted Computing Group : une **puce dédiée** sur la carte mère, ou plus souvent une fonction **intégrée** au processeur (fTPM chez AMD, PTT chez Intel, **Pluton** de Microsoft dans certains processeurs récents). Windows 11 l'exige en version **2.0**.

| Fonction | Principe |
| --- | --- |
| **stockage de clés** | des clés générées dans le TPM n'en sortent jamais en clair |
| **générateur aléatoire** matériel | pour la cryptographie |
| **démarrage mesuré** | chaque composant du démarrage est **haché** et la mesure est accumulée dans des registres **PCR** |
| **scellement** | une clé n'est libérée que si les PCR ont **exactement** les valeurs attendues (démarrage non modifié) |
| **attestation** | prouver à distance, par une signature, l'état du démarrage de la machine (accès conditionnel en entreprise) |
| protection contre les essais | le code PIN du TPM est protégé contre la force brute (blocage progressif) |

### Mesurer le démarrage

Un registre **PCR** ne peut pas être écrit directement : on ne peut que l'**étendre**, c'est-à-dire le remplacer par le hachage de son ancienne valeur concaténée à la nouvelle mesure. Sa valeur finale résume donc **toute** la séquence, dans l'ordre, et il est impossible de la « remettre » à une valeur choisie sans redémarrer.

```python
import hashlib

def etendre(pcr: bytes, composant: bytes) -> bytes:
    mesure = hashlib.sha256(composant).digest()
    return hashlib.sha256(pcr + mesure).digest()           # PCR ← H(PCR || H(composant))

def demarrage(composants):
    pcr = bytes(32)                                          # remis à zéro au redémarrage
    for c in composants:
        pcr = etendre(pcr, c)
    return pcr.hex()[:16]

normal = [b"firmware UEFI v1.42", b"shim 15.8", b"grub 2.12", b"noyau 6.8"]
piege = [b"firmware UEFI v1.42", b"shim 15.8", b"grub 2.12 MODIFIE", b"noyau 6.8"]
reordonne = [b"firmware UEFI v1.42", b"grub 2.12", b"shim 15.8", b"noyau 6.8"]

reference = demarrage(normal)
for nom, seq in [("démarrage normal", normal), ("chargeur modifié", piege), ("ordre modifié", reordonne)]:
    valeur = demarrage(seq)
    print(f"{nom:18}: PCR = {valeur}… → {'clé libérée' if valeur == reference else 'clé SCELLÉE, refus'}")
```

C'est ce mécanisme qui permet au chiffrement de disque de se déverrouiller **automatiquement** au démarrage d'une machine intacte, et de **refuser** si quelqu'un a modifié le chargeur d'amorçage ou démarré sur un autre système.

## 2. Le chiffrement de disque

Le **chiffrement intégral du disque** protège les données si la machine est **perdue** ou **volée** (et protège contre l'extraction du disque) : sans la clé, le contenu est illisible.

| Système | Outil | Déverrouillage typique |
| --- | --- | --- |
| Windows | **BitLocker** (et « chiffrement de l'appareil » sur les éditions Famille) | TPM seul (transparent), TPM + PIN (recommandé pour les données sensibles), clé de récupération de 48 chiffres |
| macOS | **FileVault** | mot de passe de session, avec la Secure Enclave des puces Apple |
| Linux | **LUKS** (dm-crypt) | phrase secrète au démarrage, ou TPM via `systemd-cryptenroll` |
| Android, iOS | chiffrement par fichier, activé d'office | code de verrouillage + enclave sécurisée |

::: warn La clé de récupération
Une mise à jour du firmware, un changement de carte mère, la réinitialisation du TPM, une modification des réglages de Secure Boot ou de l'ordre de démarrage changent les mesures : BitLocker demande alors la **clé de récupération**. Sans elle, les données sont **définitivement** perdues. Il faut la sauvegarder **hors** de la machine (compte Microsoft, annuaire de l'entreprise, coffre de mots de passe, papier en lieu sûr), et suspendre BitLocker avant une mise à jour du firmware si l'outil du fabricant le recommande.
:::

Le mode « TPM seul » est transparent mais laisse la machine démarrer jusqu'à l'écran de connexion : des attaques matérielles avancées (écoute du bus entre une puce TPM séparée et le processeur, en 2021-2023) ont montré qu'un **code PIN** au démarrage renforce nettement la protection. Les TPM intégrés au processeur (fTPM, Pluton) suppriment ce bus exposé.

## 3. Les enclaves sécurisées

Une **enclave sécurisée** est un environnement d'exécution **isolé** du système principal, avec sa propre mémoire chiffrée, qui garde les secrets les plus sensibles : clés de chiffrement, données biométriques, clés de paiement.

| Technologie | Où | Rôle |
| --- | --- | --- |
| **Secure Enclave** (Apple) | coprocesseur dans les puces A et M | empreintes et visage (Touch ID, Face ID), clés de FileVault et du trousseau, Apple Pay ; même un noyau compromis n'y accède pas |
| **TrustZone** / **TEE** (ARM) | mode « monde sécurisé » du processeur ARM, avec un petit système dédié (OP-TEE, Trusty) | clés, DRM, biométrie sur Android |
| **Titan M2** (Google), puces sécurisées dédiées | puce séparée dans les Pixel | stockage de clés résistant aux attaques physiques, vérification du démarrage, anti-retour arrière |
| **Secure Element** | puce certifiée (souvent avec la NFC) | paiement sans contact, clés de voiture numériques |
| **SGX, SEV, TDX** (Intel, AMD) | processeurs de serveurs | **informatique confidentielle** : chiffrer la mémoire d'une VM ou d'un programme même vis-à-vis de l'hébergeur cloud |

Les empreintes digitales et modèles de visage ne **quittent jamais** l'enclave : le système reçoit seulement la réponse « correspondance : oui ou non ».

## 4. Le démarrage d'un téléphone

Un téléphone applique une chaîne de confiance encore plus stricte que le PC :

```text
 ROM de démarrage (gravée dans la puce, immuable) ── contient la clé publique du fabricant
   └─vérifie─► chargeur(s) d'amorçage ──vérifie─► noyau ──vérifie─► partition système (dm-verity)
 Chaque étape REFUSE de continuer si la signature est invalide.
 Un compteur anti-retour arrière (rollback) interdit de réinstaller une ancienne version vulnérable.
```

Sous Android, c'est l'**Android Verified Boot** : la partition système est vérifiée **bloc par bloc** pendant l'utilisation (**dm-verity**), si bien qu'une modification ultérieure est détectée. L'iPhone applique une chaîne équivalente depuis sa Boot ROM.

**Déverrouiller le bootloader** d'un téléphone Android (pour installer un système alternatif ou obtenir les droits root) est possible sur beaucoup de modèles, mais :

- cela **efface** toutes les données (pour éviter qu'un voleur ne déverrouille un téléphone pour lire son contenu) ;
- le téléphone signale au démarrage qu'il n'est plus vérifié, et certaines applications (banque, paiement) refusent de fonctionner (attestation d'intégrité) ;
- la sécurité repose alors sur l'utilisateur. Voir aussi le cours Android & iOS.

## 5. Mettre à jour firmware et microcode

Le **firmware** (UEFI, contrôleurs de SSD, cartes réseau, docks, périphériques) et le **microcode** du processeur (un code interne qui corrige le comportement de certaines instructions) contiennent aussi des bugs et des failles.

| Pourquoi mettre à jour | Exemples |
| --- | --- |
| failles de sécurité | microcode contre Spectre et ses variantes ; failles de l'UEFI (LogoFAIL, 2023) ; révocations Secure Boot |
| stabilité et compatibilité | prise en charge de processeurs ou barrettes récents, corrections de bugs de SSD (certains firmwares de SSD ont provoqué des pertes de données) |
| performance et énergie | profils de gestion d'énergie, compatibilité mémoire |
| fiabilité | microcode corrigeant une dégradation de certains processeurs (Intel, 2024) |

Comment :

- **Linux** : `fwupd` et le service **LVFS** distribuent les firmwares de nombreux fabricants : `fwupdmgr refresh`, `fwupdmgr get-updates`, `fwupdmgr update` ; le microcode du processeur arrive avec les paquets `intel-microcode` / `amd64-microcode` (appliqué à chaque démarrage).
- **Windows** : Windows Update distribue de plus en plus de firmwares et le microcode ; sinon, l'outil ou le site du fabricant.
- **Cartes mères de PC montés** : fichier téléchargé et outil intégré à l'UEFI (EZ Flash, Q-Flash, M-Flash), ou **BIOS Flashback** (voir le cours Carte mère).

Précautions : **ne jamais couper le courant** pendant une mise à jour du firmware (portable sur secteur, batterie chargée) ; noter ses réglages UEFI (la mise à jour les réinitialise souvent) ; suspendre BitLocker si recommandé ; ne télécharger que depuis le site officiel du fabricant.

::: quiz Quiz 2.1 — PCR
Pourquoi un registre PCR du TPM ne peut-il qu'être « étendu », et pas écrit directement ?

- [ ] Pour économiser de la mémoire
- [x] Pour qu'un logiciel malveillant chargé plus tard dans le démarrage ne puisse pas effacer la trace de ce qui a été exécuté : la valeur finale dépend de toute la séquence, dans l'ordre
- [ ] Parce que le TPM est en lecture seule
- [ ] Parce que SHA-256 ne permet pas l'écriture
  > \(PCR \leftarrow H(PCR \| H(m))\) : impossible de choisir la valeur finale sans casser la fonction de hachage. Seul un redémarrage remet les PCR à zéro, et il faut alors refaire tout le démarrage mesuré.
:::

::: quiz Quiz 2.2 — BitLocker
Après la mise à jour du firmware d'un portable, BitLocker demande une clé de récupération de 48 chiffres. Pourquoi ?

- [ ] Le disque est défectueux
- [x] La mise à jour a modifié les mesures du démarrage (PCR) : le TPM refuse de libérer la clé scellée et BitLocker demande la clé de récupération
- [ ] Le mot de passe Windows a expiré
- [ ] BitLocker a été désactivé
  > C'est exactement le comportement attendu face à un démarrage modifié. On évite cela en suspendant BitLocker avant la mise à jour ; et on doit toujours avoir sauvegardé la clé de récupération hors de la machine.
:::

::: quiz Quiz 2.3 — Téléphone
Pourquoi le déverrouillage du bootloader d'un téléphone Android efface-t-il toutes les données ?

- [ ] Pour libérer de l'espace
- [x] Pour empêcher qu'un voleur ne déverrouille le bootloader afin de démarrer un système modifié et de lire les données de l'utilisateur
- [ ] Parce que la batterie doit être recalibrée
- [ ] Parce que le nouveau système est plus gros
  > Sans effacement, le déverrouillage serait une porte d'entrée vers les données. Le système avertit aussi à chaque démarrage que la chaîne de confiance est rompue.
:::

::: exo Exercice 2 — Sécuriser une flotte de portables de data scientists
Une entreprise équipe 30 data scientists de portables Windows 11 qui contiennent des extraits de données clients. Propose une politique couvrant : chiffrement, démarrage, clés de récupération, mises à jour du firmware, et perte ou vol d'une machine.
?? Voir la solution
1. **Chiffrement** : BitLocker activé sur tous les volumes, en mode **TPM + PIN** au démarrage pour ces postes sensibles (les extraits de données clients relèvent du RGPD) ; algorithme XTS-AES 256.
2. **Démarrage** : UEFI natif, **Secure Boot** activé, CSM désactivé, mot de passe administrateur du firmware, démarrage sur USB désactivé par défaut ; TPM 2.0 (de préférence intégré au processeur ou Pluton).
3. **Clés de récupération** : sauvegardées **automatiquement** dans l'annuaire de l'entreprise (Entra ID / Active Directory), jamais seulement sur la machine ; procédure documentée et journalisée pour les communiquer à un utilisateur.
4. **Mises à jour** : firmware et microcode déployés par l'outil de gestion de flotte (Windows Update for Business, Intune, outil du fabricant), **après** test sur quelques machines pilotes ; suspension automatique de BitLocker pour un redémarrage pendant la mise à jour ; mise à jour régulière de la dbx.
5. **Attestation** : accès aux données et aux services de l'entreprise conditionné à l'état de santé de l'appareil (démarrage sécurisé attesté, chiffrement actif, système à jour), dans une logique **zero trust** (voir le cours Cybersécurité).
6. **Perte ou vol** : déclaration immédiate, révocation des accès et des certificats de l'appareil, effacement à distance si possible ; grâce au chiffrement, la perte n'entraîne en général pas de violation de données à notifier à la CNIL, à documenter néanmoins dans le registre des incidents.
7. **Minimisation** : mieux encore, ne pas stocker d'extraits de données clients sur les portables : travailler sur des environnements distants (serveurs, notebooks hébergés) et des données pseudonymisées (voir le cours RGPD).
:::

::: culture Repères
- **2003** : le Trusted Computing Group est fondé ; **2009** : le TPM devient une norme ISO/IEC 11889 ; **2014** : TPM 2.0. **2007** : Windows Vista introduit BitLocker ; **2021** : Windows 11 exige un TPM 2.0.
- **2004** : ARM présente TrustZone ; **2013** : l'iPhone 5s introduit la Secure Enclave avec Touch ID ; **2018** : la puce Titan M de Google.
- **2017** : Android 8 rend obligatoire l'Android Verified Boot 2.0 avec protection anti-retour arrière.

Ressources : [Trusted Computing Group : TPM 2.0](https://trustedcomputinggroup.org/resource/tpm-library-specification/), [Microsoft : BitLocker](https://learn.microsoft.com/fr-fr/windows/security/operating-system-security/data-protection/bitlocker/), [Apple : sécurité des plateformes](https://support.apple.com/fr-fr/guide/security/welcome/web), [Android Verified Boot](https://source.android.com/docs/security/features/verifiedboot), [fwupd / LVFS](https://fwupd.org/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| TPM 2.0 | puce ou fonction du processeur (fTPM, Pluton) ; clés, aléa, PCR étendus (démarrage mesuré), scellement, attestation |
| Chiffrement | BitLocker, FileVault, LUKS ; TPM seul (transparent) ou TPM + PIN ; clé de récupération sauvegardée **hors** de la machine |
| Enclaves | Secure Enclave, TrustZone/TEE, Titan M2, Secure Element ; biométrie qui ne sort jamais ; informatique confidentielle (SGX, SEV, TDX) |
| Téléphones | ROM de démarrage → chargeurs → noyau → dm-verity ; anti-retour arrière ; déverrouillage = effacement |
| Mises à jour | firmware et microcode corrigent failles, bugs, dégradations ; fwupd/LVFS, Windows Update, outils UEFI ; jamais de coupure de courant |

## 🔗 Voir aussi

- **Matière** : [[Cours/firmware/Index Firmware|Index Firmware, démarrage & sécurité matérielle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/firmware/md/0-demarrage-uefi-secure-boot|Démarrage, UEFI, GPT et Secure Boot]]
- **Liens** : [[Cours/cryptographie/Index Cryptographie|Cryptographie]] · [[Cours/cybersecurite/Index Cybersécurité|Cybersécurité]] · [[Cours/mobile-os/Index Android & iOS|Android & iOS]] · [[Cours/rgpd/Index RGPD|RGPD]]
