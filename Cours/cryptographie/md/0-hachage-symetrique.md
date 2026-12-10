---
title: Cryptographie appliquée — hachage, intégrité et chiffrement symétrique
subtitle: Les primitives qui protègent tes données, et les erreurs d'utilisation qui les rendent inutiles.
domains: DATA, IA
tags: cryptographie, fonction de hachage, SHA-256, effet avalanche, paradoxe des anniversaires, HMAC, chiffrement symétrique, AES, GCM, AEAD, nonce, ECB, dérivation de clé, aléa cryptographique
niveau: Intermédiaire
duree: 75 min
objectifs: Énoncer les propriétés d'une fonction de hachage cryptographique et l'effet de la taille d'empreinte (paradoxe des anniversaires) ; authentifier un message avec HMAC ; chiffrer et déchiffrer avec AES-GCM ; expliquer pourquoi le mode ECB et la réutilisation de nonce sont catastrophiques ; générer de l'aléa et dériver des clés correctement.
---

::: goal Prérequis
- **Mathématiques** : puissances de 2, probabilités élémentaires (Module 3), arithmétique modulaire de base.
- **Combinatoire & complexité — Module 1** : dénombrement (paradoxe des anniversaires).
- **Sécurité applicative — Module 2** : stockage des mots de passe (complété ici).
- Python : `bytes`, modules `hashlib`, `hmac`, `secrets` ; bibliothèque `cryptography`.
:::

::: warn Règle n° 1 : ne jamais inventer sa cryptographie
On utilise des **algorithmes standards** via des **bibliothèques éprouvées** (`cryptography`, libsodium/PyNaCl), avec leurs réglages recommandés. Les failles réelles viennent presque toujours d'une **mauvaise utilisation** (mode, nonce, aléa, comparaison) plutôt que d'une cassure de l'algorithme. Ce module explique les mécanismes pour savoir les **utiliser** correctement, pas pour les réimplémenter.
:::

## 1. Les objectifs de la cryptographie

| Objectif | Question | Outil |
| --- | --- | --- |
| **Confidentialité** | qui peut lire ? | chiffrement |
| **Intégrité** | le message a-t-il été modifié ? | hachage, MAC |
| **Authenticité** | qui l'a envoyé ? | MAC (secret partagé), signature (module suivant) |
| **Non-répudiation** | l'expéditeur peut-il nier ? | signature numérique |

Principe de **Kerckhoffs** (1883) : la sécurité doit reposer sur le **secret de la clé**, pas sur celui de l'algorithme. Un algorithme public, analysé par des milliers de chercheurs pendant des années, est plus sûr qu'un algorithme secret.

## 2. Fonctions de hachage cryptographiques

Une fonction de hachage \(H\) transforme une entrée de taille quelconque en une **empreinte** de taille fixe (256 bits pour SHA-256). Elle est **cryptographique** si :

1. **résistance à la préimage** : connaissant \(h\), impossible en pratique de trouver \(x\) tel que \(H(x) = h\) ;
2. **résistance à la seconde préimage** : connaissant \(x\), impossible de trouver \(x' \ne x\) avec \(H(x') = H(x)\) ;
3. **résistance aux collisions** : impossible de trouver **deux** entrées quelconques de même empreinte.

```python
import hashlib

def bits_differents(a: bytes, b: bytes) -> int:
    return sum(bin(x ^ y).count("1") for x, y in zip(a, b))

h1 = hashlib.sha256(b"virement de 100 euros").digest()
h2 = hashlib.sha256(b"virement de 900 euros").digest()     # un seul caractère change
print(h1.hex()[:32], "…")
print(h2.hex()[:32], "…")
print(bits_differents(h1, h2), "bits différents sur 256")   # environ la moitié : effet avalanche
```

L'**effet avalanche** : changer un bit de l'entrée change environ la moitié des bits de l'empreinte, de façon imprévisible. Usages : vérifier l'intégrité d'un fichier téléchargé, identifier un contenu (Git nomme chaque objet par son empreinte, les data lakes dédupliquent par empreinte), signatures numériques (on signe l'empreinte), preuve de travail.

### 2.1 Le paradoxe des anniversaires

Combien d'empreintes faut-il calculer pour avoir une chance raisonnable de trouver **une** collision sur \(n\) bits ? Pas \(2^n\), mais environ \(\sqrt{2^n} = 2^{n/2}\) : parmi \(k\) valeurs aléatoires, il y a \(\binom{k}{2} \approx k^2/2\) **paires**, chacune en collision avec probabilité \(2^{-n}\).

\[ P(\text{collision}) \approx 1 - e^{-k^2/2^{n+1}} \quad\Rightarrow\quad k_{50\,\%} \approx 1{,}18 \cdot 2^{n/2} \]

```python
import hashlib

def premiere_collision(bits, graine):
    vus = set()
    i = 0
    while True:
        donnee = f"{graine}-{i}".encode()
        h = int.from_bytes(hashlib.sha256(donnee).digest(), "big") >> (256 - bits)   # empreinte tronquée à `bits` bits
        if h in vus:
            return i + 1
        vus.add(h)
        i += 1

for bits in (16, 24, 32):
    essais = [premiere_collision(bits, g) for g in range(20)]
    moyenne = sum(essais) / len(essais)
    print(f"{bits} bits : collision après {moyenne:>9,.0f} empreintes en moyenne ; théorie ≈ {1.25 * 2 ** (bits / 2):,.0f}")
# 16 bits : collision après       333 empreintes en moyenne ; théorie ≈ 320
# 24 bits : collision après     5,327 empreintes en moyenne ; théorie ≈ 5,120
# 32 bits : collision après    70,010 empreintes en moyenne ; théorie ≈ 81,920
```

Sur 20 essais, les moyennes mesurées sont du même ordre que la théorie (l'écart de 15 % à 32 bits vient du petit nombre d'essais) : environ 70 000 empreintes suffisent pour une collision sur 32 bits, alors qu'il y a 4,3 milliards de valeurs possibles.

(La moyenne théorique du nombre de tirages avant la première collision vaut \(\sqrt{\pi/2}\cdot 2^{n/2} \approx 1{,}25 \cdot 2^{n/2}\) ; la médiane, \(1{,}18 \cdot 2^{n/2}\).)

D'où la règle : une empreinte de \(n\) bits offre au mieux \(n/2\) bits de sécurité contre les collisions. SHA-256 → \(2^{128}\) opérations, hors de portée. **MD5** (128 bits, collisions trouvées en secondes depuis 2004) et **SHA-1** (collision publique « SHAttered » en 2017) ne doivent plus servir à la sécurité — ils restent acceptables comme simples sommes de contrôle contre la corruption accidentelle.

::: warn Hachage ≠ chiffrement ≠ anonymisation
Un hachage n'est **pas réversible**, mais un hachage de données **à faible entropie** se « devine » : l'empreinte SHA-256 d'un numéro de téléphone français se retrouve en testant les 10⁸ numéros possibles, en quelques minutes. Hacher des identifiants n'est donc qu'une **pseudonymisation** au sens du RGPD, pas une anonymisation. Avec une clé secrète (HMAC), la pseudonymisation devient robuste.
:::

## 3. Authentifier un message : HMAC

Une empreinte seule ne prouve pas l'authenticité : un attaquant qui modifie le message recalcule l'empreinte. Un **MAC** (*Message Authentication Code*) utilise une **clé secrète partagée** : seul le détenteur de la clé peut produire le bon code.

```python
import hashlib
import hmac
import secrets

cle = secrets.token_bytes(32)                     # 256 bits d'aléa cryptographique
message = b'{"commande": 42, "montant": 19.90}'
tag = hmac.new(cle, message, hashlib.sha256).hexdigest()

def verifier(cle, message, tag_recu):
    attendu = hmac.new(cle, message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(attendu, tag_recu)  # comparaison en temps constant

print(verifier(cle, message, tag))                                         # True
print(verifier(cle, b'{"commande": 42, "montant": 0.01}', tag))            # False : message modifié
print(verifier(secrets.token_bytes(32), message, tag))                     # False : mauvaise clé
```

Usages : signatures de **webhooks** (GitHub, Stripe envoient un en-tête HMAC du corps), jetons et cookies signés, intégrité de messages entre services, pseudonymisation par clé. Ne pas écrire `sha256(cle + message)` à la main : SHA-256 est vulnérable à l'**extension de longueur**, que la construction HMAC neutralise.

## 4. Chiffrement symétrique : AES-GCM

En chiffrement **symétrique**, la **même clé** chiffre et déchiffre. Le standard est **AES** (blocs de 128 bits, clés de 128, 192 ou 256 bits), accéléré en matériel sur tous les processeurs modernes (instructions AES-NI). Un algorithme de bloc ne s'utilise jamais seul : il faut un **mode d'opération**.

### 4.1 Pourquoi pas ECB

Le mode **ECB** chiffre chaque bloc de 16 octets indépendamment : deux blocs identiques donnent deux blocs chiffrés identiques. La **structure** des données reste visible.

```python
import os
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

cle = os.urandom(32)
donnees = b"SALAIRE=3000EUR!" * 4 + b"SALAIRE=9000EUR!"          # 5 blocs de 16 octets
ecb = Cipher(algorithms.AES(cle), modes.ECB()).encryptor()
chiffre = ecb.update(donnees) + ecb.finalize()
blocs = [chiffre[i:i + 16].hex()[:8] for i in range(0, len(chiffre), 16)]
print(blocs)                     # les 4 premiers blocs chiffrés sont IDENTIQUES : on voit qui gagne pareil
print(len(set(blocs)))           # 2 valeurs distinctes seulement
```

C'est le célèbre « pingouin ECB » : une image chiffrée en ECB laisse voir les contours de l'image d'origine.

### 4.2 Le bon choix : un mode authentifié (AEAD)

**AES-GCM** (et ChaCha20-Poly1305) fournit en une seule opération la **confidentialité** et l'**intégrité** : le déchiffrement **échoue** si un seul bit du chiffré, du nonce ou des données associées a été modifié.

```python
import os
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

cle = AESGCM.generate_key(bit_length=256)
aead = AESGCM(cle)
nonce = os.urandom(12)                                   # 96 bits, UNIQUE pour chaque message avec cette clé
contexte = b"patient_id=1234"                            # données associées : authentifiées mais pas chiffrées
chiffre = aead.encrypt(nonce, b"diagnostic : grippe saisonniere", contexte)
print(len(chiffre))                                      # 47 = 31 octets de message + 16 octets de tag d'authentification
print(aead.decrypt(nonce, chiffre, contexte))            # b'diagnostic : grippe saisonniere'

altere = bytearray(chiffre)
altere[0] ^= 1                                           # un seul bit modifié
try:
    aead.decrypt(nonce, bytes(altere), contexte)
except InvalidTag:
    print("modification détectée : déchiffrement refusé")
try:
    aead.decrypt(nonce, chiffre, b"patient_id=9999")     # chiffré recollé sur un autre dossier
except InvalidTag:
    print("contexte différent : refusé")
```

::: warn Ne jamais réutiliser un nonce avec la même clé
En GCM, chiffrer deux messages avec la même clé **et** le même nonce révèle le XOR des deux messages clairs et permet de **forger** des messages authentifiés : la sécurité s'effondre complètement. Solutions : nonce aléatoire de 96 bits (le NIST limite alors à \(2^{32}\) messages par clé, à cause… du paradoxe des anniversaires), compteur strictement croissant, ou modes résistants à la réutilisation (AES-GCM-SIV). Le nonce n'est pas secret : on le stocke à côté du chiffré.
:::

## 5. Aléa, clés et dérivation

- **Aléa cryptographique** : `secrets.token_bytes()`, `os.urandom()`. **Jamais** `random` (Mersenne Twister) : après 624 sorties de 32 bits observées, tout l'état interne est reconstruit et les valeurs futures prédites.
- **Taille de clé** : 128 bits de sécurité suffisent face aux attaques classiques ; on choisit souvent AES-256 pour garder de la marge face aux ordinateurs quantiques (l'algorithme de Grover réduit de moitié la sécurité symétrique exprimée en bits).
- **Dériver une clé d'un mot de passe** : Argon2id ou scrypt (lents, coûteux en mémoire, avec sel) — le même principe que le stockage des mots de passe.
- **Dériver plusieurs clés d'une clé maîtresse** : **HKDF** (une clé pour chiffrer, une autre pour authentifier, une par client…), jamais la même clé pour deux usages.
- **Gérer les clés** : c'est la partie difficile. Les clés vivent dans un **KMS** ou un **HSM** (module matériel) ; on chiffre les données avec une clé de données, elle-même chiffrée par une clé maîtresse du KMS (**chiffrement par enveloppe**), ce qui permet la rotation et la révocation (cours Cloud).

::: quiz Quiz 1.1 — Taille d'empreinte
Une application identifie des documents par les 64 premiers bits de leur SHA-256. À partir de combien de documents faut-il s'attendre à une collision accidentelle ?

- [ ] Environ \(2^{64} \approx 1{,}8\cdot10^{19}\)
- [x] Environ \(2^{32} \approx 4\) milliards
- [ ] Environ 64
- [ ] Jamais, SHA-256 n'a pas de collision
  > Paradoxe des anniversaires : une empreinte de \(n\) bits donne des collisions vers \(2^{n/2}\) éléments. Avec quelques milliards de documents (un gros data lake), une collision devient probable : il faut garder au moins 128 bits pour un identifiant de contenu.
:::

::: quiz Quiz 1.2 — Choisir l'outil
Un service reçoit des notifications d'un partenaire par HTTP et doit vérifier qu'elles viennent bien de lui et n'ont pas été modifiées. Ils partagent un secret. Quel outil ?

- [ ] SHA-256 du corps de la requête
- [x] Un HMAC-SHA256 du corps avec le secret partagé, vérifié en temps constant
- [ ] Chiffrer le corps en AES-ECB
- [ ] Encoder le corps en base64
  > Une empreinte sans clé peut être recalculée par n'importe qui ; base64 n'est qu'un encodage ; ECB ne garantit pas l'intégrité. Le HMAC prouve la possession du secret et détecte toute modification — c'est le mécanisme des webhooks GitHub et Stripe.
:::

::: exo Exercice 1 — Pseudonymiser un jeu de données
Une équipe doit transmettre à un prestataire un fichier de transactions où la colonne `email` doit être remplacée par un identifiant stable (le même e-mail donne toujours le même identifiant, pour compter les clients récurrents), sans que le prestataire puisse retrouver les e-mails. Compare SHA-256 simple et HMAC, et implémente la bonne solution.
?? Voir la solution
**SHA-256 simple** : stable, mais le prestataire peut hacher une liste d'e-mails connus (fuites publiques, annuaires) et retrouver les correspondances : attaque par dictionnaire. **HMAC avec une clé secrète** conservée par l'équipe : stable, et impossible à inverser ou à tester par dictionnaire sans la clé.

```python
import hashlib
import hmac
import secrets

CLE_PSEUDO = secrets.token_bytes(32)          # stockée dans un coffre, jamais transmise

def pseudonyme(email: str) -> str:
    normalise = email.strip().lower().encode()
    return hmac.new(CLE_PSEUDO, normalise, hashlib.sha256).hexdigest()[:32]   # 128 bits : pas de collision en pratique

lignes = [("Ada@exemple.fr", 19.9), ("ada@exemple.fr ", 5.0), ("bob@exemple.fr", 12.0)]
for email, montant in lignes:
    print(pseudonyme(email)[:12], montant)
print(pseudonyme("Ada@exemple.fr") == pseudonyme(" ada@exemple.fr"))   # True : normalisation avant hachage
```

Au sens du RGPD, c'est une **pseudonymisation** (réversible pour qui détient la clé et une liste d'e-mails) : les données restent personnelles, mais le risque est fortement réduit. La normalisation (minuscules, espaces) évite qu'un même client ait deux pseudonymes.
:::

::: exo Exercice 2 — Trouver les erreurs
Relève les erreurs de ce code de chiffrement de fichiers de sauvegarde et corrige-le.

```python
import random
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

CLE = b"maCleSecrete1234maCleSecrete1234"      # 32 octets, dans le code source
NONCE = b"000000000000"

def chiffrer(donnees):
    return AESGCM(CLE).encrypt(NONCE, donnees, None)

def identifiant_sauvegarde():
    return random.randint(0, 2**32)
```

?? Voir la solution
1. **Clé en dur dans le code** (et faible : texte lisible) → générée aléatoirement, stockée dans un KMS ou un coffre, chargée à l'exécution.
2. **Nonce constant** → réutilisation catastrophique dès le deuxième fichier. Nonce aléatoire de 12 octets **par** chiffrement, stocké avec le chiffré.
3. **`random`** pour un identifiant → prévisible ; et 32 bits donnent des collisions vers \(2^{16} \approx 65\,000\) sauvegardes. Utiliser `secrets.token_hex(16)` (128 bits).

```python
import os
import secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def charger_cle() -> bytes:
    return AESGCM.generate_key(bit_length=256)      # en production : récupérée depuis le KMS / coffre

def chiffrer(cle: bytes, donnees: bytes, contexte: bytes) -> bytes:
    nonce = os.urandom(12)
    return nonce + AESGCM(cle).encrypt(nonce, donnees, contexte)     # le nonce voyage avec le chiffré

def dechiffrer(cle: bytes, blob: bytes, contexte: bytes) -> bytes:
    return AESGCM(cle).decrypt(blob[:12], blob[12:], contexte)

cle = charger_cle()
ident = secrets.token_hex(16)
blob = chiffrer(cle, b"contenu de la sauvegarde", ident.encode())
print(dechiffrer(cle, blob, ident.encode()))                       # b'contenu de la sauvegarde'
```

Utiliser l'identifiant de la sauvegarde comme **données associées** empêche de faire passer une sauvegarde chiffrée pour une autre.
:::

::: culture Repères
- **Auguste Kerckhoffs** énonce ses principes en 1883 dans *La cryptographie militaire*. **Claude Shannon** fonde la cryptographie mathématique en 1949.
- **AES** (algorithme Rijndael des Belges **Joan Daemen et Vincent Rijmen**) est choisi par le NIST en 2000 au terme d'un concours public international, puis normalisé en 2001 (FIPS 197). **SHA-3** (Keccak, dont Daemen est co-auteur) en 2015.
- **Xiaoyun Wang** publie des collisions MD5 en 2004 ; Google et le CWI produisent la première collision SHA-1 (**SHAttered**) en 2017. HMAC est défini par Bellare, Canetti et Krawczyk en 1996.

Ressources : [Documentation de la bibliothèque cryptography](https://cryptography.io/), [ANSSI — mécanismes cryptographiques](https://cyber.gouv.fr/publications/mecanismes-cryptographiques), [Cryptopals (exercices pratiques)](https://cryptopals.com/), [Crypto 101 — L. Van Houtven (livre libre)](https://www.crypto101.io/).
:::

## Synthèse

| Besoin | Outil | Piège |
| --- | --- | --- |
| Intégrité accidentelle, identifiant de contenu | SHA-256 (≥ 128 bits gardés) | MD5/SHA-1 pour la sécurité ; empreintes trop courtes |
| Intégrité + authenticité (secret partagé) | HMAC-SHA256, `compare_digest` | `sha256(cle + msg)`, comparaison `==` |
| Confidentialité + intégrité | AES-GCM ou ChaCha20-Poly1305 | ECB ; nonce réutilisé ; chiffrer sans authentifier |
| Aléa | `secrets`, `os.urandom` | `random` |
| Clé depuis un mot de passe | Argon2id, scrypt | hachage rapide |
| Plusieurs clés | HKDF, KMS, chiffrement par enveloppe | clé en dur, même clé pour tout |

## 🔗 Voir aussi

- **Matière** : [[Cours/cryptographie/Index Cryptographie|Index Cryptographie appliquée]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/cryptographie/md/1-asymetrique-tls-pki|Cryptographie asymétrique, signatures, certificats et TLS]]
- **Liens** : [[Cours/securite-applicative/md/1-acces-auth-secrets-dependances|Sécurité applicative — mots de passe]] · [[Cours/rgpd/md/0-rgpd-donnees-personnelles|RGPD — pseudonymisation]]
