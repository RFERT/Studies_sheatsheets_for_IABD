---
title: Antisèche Cryptographie
subtitle: Hachage, HMAC, AES-GCM, aléa et dérivation de clés, RSA, Diffie-Hellman, signatures, certificats, TLS 1.3 et post-quantique — l'essentiel sur une page.
domains: DATA, IA
tags: cryptographie, confidentialité, intégrité, authenticité, SHA-256, paradoxe des anniversaires, HMAC, AES, GCM, AEAD, nonce, ECB, secrets, Argon2, HKDF, KMS, RSA, OAEP, Diffie-Hellman, X25519, Ed25519, certificat, X.509, PKI, TLS 1.3, ML-KEM, post-quantique
niveau: Révision express
---

Fiche de révision des deux modules : primitives symétriques, puis asymétrique, PKI et TLS.

## Objectifs

**Confidentialité** (personne ne lit) · **intégrité** (rien n'est modifié) · **authenticité** (qui a écrit) · non-répudiation (signature). Principe de **Kerckhoffs** : la sécurité repose sur la **clé**, pas sur le secret de l'algorithme.

## Quel outil pour quel besoin ?

| Besoin | Outil | Piège |
| --- | --- | --- |
| empreinte, identifiant de contenu | **SHA-256** | MD5 / SHA-1 pour la sécurité ; empreinte tronquée trop courte |
| intégrité + authenticité (secret partagé) | **HMAC-SHA256** + `compare_digest` | `sha256(cle + msg)` ; comparaison `==` |
| confidentialité + intégrité | **AES-GCM** ou ChaCha20-Poly1305 | mode ECB ; **nonce réutilisé** ; chiffrer sans authentifier |
| aléa | `secrets`, `os.urandom` | `random` (prévisible) |
| clé depuis un mot de passe | **Argon2id**, scrypt | hachage rapide |
| plusieurs clés | HKDF, KMS, chiffrement par enveloppe | clé en dur, une clé pour tout |

```python
import hashlib, hmac, secrets
print(hashlib.sha256(b"bonjour").hexdigest()[:16])          # effet avalanche : 1 bit change tout
cle = secrets.token_bytes(32)
tag = hmac.new(cle, b"montant=100", hashlib.sha256).hexdigest()
ok = hmac.compare_digest(tag, hmac.new(cle, b"montant=100", hashlib.sha256).hexdigest())
falsifie = hmac.compare_digest(tag, hmac.new(cle, b"montant=900", hashlib.sha256).hexdigest())
print(ok, falsifie, secrets.token_urlsafe(16))
```

## Paradoxe des anniversaires

Collision probable après environ \(2^{n/2}\) essais pour une empreinte de \(n\) bits : une empreinte tronquée à 128 bits ne résiste qu'à ~\(2^{64}\) essais, SHA-256 complet à ~\(2^{128}\). Ne pas tronquer une empreinte en dessous de 128 bits, et la garder entière quand la résistance aux collisions compte.

## Chiffrement symétrique

AES est un chiffrement **par blocs** ; le **mode** compte. **ECB** chiffre les blocs identiques de la même façon (le « pingouin » reste visible). **GCM** est un mode **AEAD** : chiffre et authentifie ; nonce de 96 bits **unique par clé**.

## Asymétrique

- **RSA** : sécurité fondée sur la difficulté de factoriser \(n = pq\) ; chiffrer avec **OAEP**, signer avec **PSS**, jamais de RSA « de manuel ».
- **Diffie-Hellman** (X25519) : deux parties s'accordent sur un secret en public ; **éphémère** → confidentialité persistante.
- Signatures : **Ed25519**, ECDSA, RSA-PSS ; on signe une **empreinte**.
- Chiffrement hybride : clé symétrique aléatoire chiffrée avec la clé publique (HPKE).

## Certificats et TLS 1.3

- Certificat **X.509** = clé publique + identité (noms **SAN**) + dates, signé par une **autorité de certification** ; chaîne jusqu'à une racine de confiance.
- Vérifier nom, dates, révocation ; **jamais `verify=False`**.
- TLS 1.3 : 1 aller-retour, DH éphémère obligatoire, chiffrement AEAD uniquement ; **mTLS** pour authentifier aussi le client entre services.

## Post-quantique

L'algorithme de Shor casserait RSA et les courbes elliptiques. Menace actuelle : **« enregistrer maintenant, déchiffrer plus tard »**. Standards NIST (2024) : **ML-KEM** (échange de clés), **ML-DSA** et **SLH-DSA** (signatures) ; déploiement en **hybride** (X25519 + ML-KEM).

::: warn
Ne jamais inventer son propre algorithme ou protocole : utiliser des bibliothèques éprouvées (`cryptography`, libsodium) avec leurs réglages par défaut.
:::

::: quiz Auto-test — AES-GCM
Que se passe-t-il si l'on réutilise le même nonce avec la même clé en AES-GCM ?
- [ ] Rien, le nonce n'est qu'un compteur
- [x] La confidentialité et l'authenticité s'effondrent : XOR des clairs révélé et falsification possible
- [ ] Le déchiffrement échoue
> GCM repose sur un mode compteur : même nonce + même clé = même flux de clé.
:::

::: culture Ressources
- [Bibliothèque cryptography](https://cryptography.io/) · [Crypto 101](https://www.crypto101.io/) · [NIST : standards post-quantiques](https://csrc.nist.gov/projects/post-quantum-cryptography) · [RFC 8446 (TLS 1.3)](https://www.rfc-editor.org/rfc/rfc8446)
:::
