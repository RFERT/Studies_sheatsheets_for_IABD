---
title: Cryptographie appliquée — asymétrique, signatures, certificats et TLS
subtitle: Échanger une clé avec un inconnu, prouver qui on est, et comprendre ce que fait le cadenas du navigateur.
domains: DATA, IA
tags: cryptographie asymétrique, RSA, Diffie-Hellman, courbes elliptiques, X25519, Ed25519, signature numérique, certificat, X.509, autorité de certification, PKI, TLS 1.3, confidentialité persistante, post-quantique, ML-KEM
niveau: Intermédiaire à avancé
duree: 80 min
objectifs: Expliquer le principe de la cryptographie à clé publique et sa justification mathématique (RSA, Diffie-Hellman) ; utiliser correctement signatures (Ed25519) et échanges de clés (X25519) ; lire un certificat X.509 et une chaîne de confiance ; décrire la poignée de main TLS 1.3 ; connaître l'impact des ordinateurs quantiques et la migration post-quantique.
---

::: goal Prérequis
- **Module précédent** : hachage, HMAC, AES-GCM, dérivation de clés.
- Arithmétique modulaire : \(a \bmod n\), inverse modulaire, petit théorème de Fermat (rappelé ici).
- **Réseaux — Module 2** : la séquence DNS → TCP → TLS → HTTP.
:::

## 1. Le problème de la distribution des clés

Le chiffrement symétrique exige que les deux parties partagent **déjà** une clé secrète. Comment ton navigateur partage-t-il une clé avec un site qu'il n'a jamais vu, à travers un réseau espionnable ? Avec \(n\) participants, il faudrait \(\binom{n}{2}\) clés secrètes. La **cryptographie asymétrique** (1976-1977) résout ce problème : chaque participant possède une **paire** de clés, une **publique** (diffusable) et une **privée** (gardée secrète).

| Usage | Ce qu'on utilise | Exemple |
| --- | --- | --- |
| **Échange de clé** | Diffie-Hellman (X25519) | établir la clé AES d'une session TLS |
| **Signature** | clé privée pour signer, clé publique pour vérifier | certificats, mises à jour logicielles, commits Git signés |
| **Chiffrement** | clé publique pour chiffrer, privée pour déchiffrer | chiffrer une petite clé symétrique (RSA-OAEP) |

L'asymétrique est **lent** (des milliers de fois plus qu'AES) : on s'en sert pour établir une clé ou signer une empreinte, puis on chiffre les données en **symétrique**. C'est le schéma **hybride** de TLS, PGP, Signal.

## 2. RSA : la factorisation comme cadenas

Construction (Rivest, Shamir, Adleman, 1977) :

1. choisir deux grands nombres premiers \(p, q\) ; \(n = pq\) ;
2. \(\varphi(n) = (p-1)(q-1)\) (indicatrice d'Euler, vue en combinatoire) ;
3. choisir \(e\) premier avec \(\varphi(n)\) (en pratique 65 537) ; calculer \(d = e^{-1} \bmod \varphi(n)\) ;
4. clé publique \((n, e)\), clé privée \(d\).

Chiffrer : \(c = m^e \bmod n\). Déchiffrer : \(m = c^d \bmod n\). Cela marche car \(ed \equiv 1 \pmod{\varphi(n)}\) et, par le théorème d'Euler, \(m^{\varphi(n)} \equiv 1 \pmod n\) pour \(m\) premier avec \(n\) : \(m^{ed} = m^{1 + k\varphi(n)} \equiv m\). La sécurité repose sur la difficulté de **factoriser** \(n\) : qui connaît \(p\) et \(q\) calcule \(\varphi(n)\) puis \(d\).

```python
# RSA « de manuel » avec de TOUT PETITS nombres : pédagogique, jamais à utiliser tel quel
p, q = 61, 53
n = p * q                        # 3233
phi = (p - 1) * (q - 1)          # 3120
e = 17
d = pow(e, -1, phi)              # inverse modulaire (Python 3.8+) : 2753
print(n, phi, d)

m = 65                           # message (un nombre < n)
c = pow(m, e, n)                 # chiffrement avec la clé publique
print(c, pow(c, d, n))           # 2790 65 : on retrouve le message avec la clé privée

signature = pow(m, d, n)         # signer = « chiffrer » avec la clé privée
print(pow(signature, e, n) == m) # True : n'importe qui vérifie avec la clé publique

# Pourquoi la taille compte : factoriser n par essais de divisions
facteur = next(k for k in range(2, n) if n % k == 0)
print(facteur, n // facteur)     # 53 61 : clé privée retrouvée instantanément
```

::: warn RSA « de manuel » n'est pas sûr
Tel quel, RSA est **déterministe** (le même message donne le même chiffré : on devine les messages probables) et **malléable** (\(c \cdot 2^e\) se déchiffre en \(2m\)). En pratique : chiffrement avec **OAEP** (remplissage aléatoire), signatures avec **PSS**, clés d'au moins **3 072 bits** (ANSSI : 2 048 bits minimum jusqu'en 2030), et de préférence les courbes elliptiques, plus compactes et plus rapides.
:::

## 3. Diffie-Hellman : se mettre d'accord en public

Alice et Bob conviennent publiquement d'un grand nombre premier \(p\) et d'un générateur \(g\). Alice choisit un secret \(a\) et publie \(A = g^a \bmod p\) ; Bob choisit \(b\) et publie \(B = g^b \bmod p\). Chacun calcule le **même** secret : \(B^a = A^b = g^{ab} \bmod p\). Un espion voit \(p, g, A, B\), mais retrouver \(a\) depuis \(A\) (le **logarithme discret**) est difficile.

```python
p, g = 23, 5                       # paramètres publics (minuscules ici)
a, b = 6, 15                       # secrets d'Alice et de Bob
A, B = pow(g, a, p), pow(g, b, p)  # valeurs publiées
print(A, B)                        # 8 19
print(pow(B, a, p), pow(A, b, p))  # 2 2 : secret commun, jamais transmis
```

En pratique, on utilise **X25519** (Diffie-Hellman sur la courbe elliptique Curve25519) : 32 octets de clé publique pour une sécurité d'environ 128 bits, là où RSA demande 3 072 bits.

::: def Confidentialité persistante (forward secrecy)
Si la session utilise des clés Diffie-Hellman **éphémères** (nouvelles à chaque connexion, effacées ensuite), le vol **ultérieur** de la clé privée du serveur ne permet pas de déchiffrer les échanges passés enregistrés. TLS 1.3 impose ce mode. Avec l'ancien échange de clé « RSA » de TLS 1.2, une clé privée volée déchiffrait tout l'historique capturé.
:::

## 4. Les outils modernes en pratique

```python
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
import os

# 1) Signature Ed25519 : publier un modèle et prouver qu'il vient bien de l'équipe
cle_signature = Ed25519PrivateKey.generate()
publique = cle_signature.public_key()
modele = b"poids du modele v14 ..."
sig = cle_signature.sign(modele)
publique.verify(sig, modele)                              # silencieux : signature valide
try:
    publique.verify(sig, modele + b" modifie")
except InvalidSignature:
    print("signature invalide : le fichier a été altéré")
print(len(sig), "octets de signature")                    # 64

# 2) Échange X25519 + dérivation HKDF + AES-GCM : un mini canal chiffré
alice, bob = X25519PrivateKey.generate(), X25519PrivateKey.generate()
secret_alice = alice.exchange(bob.public_key())
secret_bob = bob.exchange(alice.public_key())
print(secret_alice == secret_bob)                          # True

cle_session = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"demo canal v1").derive(secret_alice)
nonce = os.urandom(12)
chiffre = AESGCM(cle_session).encrypt(nonce, b"rapport confidentiel", None)
cle_bob = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"demo canal v1").derive(secret_bob)
print(AESGCM(cle_bob).decrypt(nonce, chiffre, None))       # b'rapport confidentiel'
```

Le secret Diffie-Hellman n'est **pas** utilisé directement comme clé : il passe par une **dérivation** (HKDF), qui produit des clés uniformes et distinctes pour chaque usage. Mais attention : ce mini canal ne vérifie pas **qui** est en face. Un attaquant au milieu (*man-in-the-middle*) pourrait faire un échange avec chacun. Il manque l'**authentification** des clés publiques : c'est le rôle des certificats.

## 5. Certificats et infrastructure à clés publiques

Un **certificat X.509** associe une **clé publique** à une **identité** (un nom de domaine), et cette association est **signée** par une **autorité de certification** (AC). Ton navigateur fait confiance à une centaine d'AC racines installées dans le système ; il vérifie une **chaîne** :

```text
Certificat racine (AC racine, auto-signé, dans le magasin du système)
   └── signe ── Certificat intermédiaire (AC intermédiaire)
                   └── signe ── Certificat du serveur : CN/SAN = api.exemple.fr, clé publique, validité
```

Le navigateur vérifie : chaque signature de la chaîne, la **période de validité**, que le nom demandé figure dans le champ **SAN** (*Subject Alternative Name*), et que le certificat n'est pas **révoqué**.

```python
import datetime
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID

cle = ec.generate_private_key(ec.SECP256R1())
nom = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "api.exemple.local")])
maintenant = datetime.datetime.now(datetime.timezone.utc)
cert = (x509.CertificateBuilder()
        .subject_name(nom).issuer_name(nom)                    # auto-signé : sujet = émetteur
        .public_key(cle.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(maintenant)
        .not_valid_after(maintenant + datetime.timedelta(days=90))
        .add_extension(x509.SubjectAlternativeName([x509.DNSName("api.exemple.local")]), critical=False)
        .sign(cle, hashes.SHA256()))

print(cert.subject.rfc4514_string())                          # CN=api.exemple.local
print((cert.not_valid_after_utc - cert.not_valid_before_utc).days, "jours de validité")   # 90
print(cert.extensions.get_extension_for_class(x509.SubjectAlternativeName).value.get_values_for_type(x509.DNSName))
cle.public_key().verify(cert.signature, cert.tbs_certificate_bytes, ec.ECDSA(hashes.SHA256()))   # signature valide
print("signature du certificat vérifiée")
```

Un certificat **auto-signé** chiffre aussi bien, mais n'**authentifie** rien pour un tiers : le navigateur affiche un avertissement, car n'importe qui peut en fabriquer un pour n'importe quel nom. **Let's Encrypt** (2015) délivre gratuitement et automatiquement des certificats (protocole ACME, `certbot`, cert-manager dans Kubernetes) ; la durée de vie maximale des certificats publics diminue progressivement (règles du CA/Browser Forum : 200 jours depuis mars 2026, puis 47 jours en 2029), ce qui rend l'**automatisation** du renouvellement obligatoire.

## 6. TLS 1.3 de bout en bout

```text
Client                                                         Serveur
  │ ClientHello : versions, suites (AES-GCM, ChaCha20),          │
  │   part de clé X25519 éphémère, SNI = api.exemple.fr  ───────► │
  │                                                               │ choisit la suite, calcule le secret DH
  │ ◄─── ServerHello : part de clé X25519 éphémère                │
  │ ◄─── {Certificat, signature de la poignée de main, Finished} (déjà chiffrés)
  │ vérifie la chaîne, le nom, la signature ; dérive les clés (HKDF)
  │ ── {Finished} ──────────────────────────────────────────────► │
  │ ◄════════ données applicatives chiffrées en AES-GCM ════════► │
```

- Un seul aller-retour avant les données (contre deux en TLS 1.2).
- Échange de clé **toujours éphémère** (confidentialité persistante) ; algorithmes faibles supprimés (RC4, CBC, SHA-1, RSA statique).
- Le serveur **signe** la transcription de la poignée de main avec la clé de son certificat : c'est ce qui empêche l'homme du milieu.
- **mTLS** (TLS mutuel) : le client présente aussi un certificat ; utilisé entre microservices (maillages de services comme Istio ou Linkerd) et pour des API B2B.

## 7. L'ordinateur quantique et la migration post-quantique

L'**algorithme de Shor** (1994) factoriserait et calculerait des logarithmes discrets en temps polynomial sur un ordinateur quantique suffisamment grand : RSA, Diffie-Hellman et les courbes elliptiques seraient cassés. La cryptographie **symétrique** et le hachage ne sont qu'affaiblis (Grover : sécurité divisée par 2 en bits, compensée par AES-256 et SHA-384/512).

Aucun ordinateur quantique actuel n'en est capable, mais la menace « **enregistrer maintenant, déchiffrer plus tard** » (*harvest now, decrypt later*) concerne dès aujourd'hui les données qui doivent rester confidentielles longtemps (santé, défense, secrets industriels). Le NIST a publié en août 2024 les premiers standards post-quantiques : **ML-KEM** (FIPS 203, échange de clés, ex-Kyber), **ML-DSA** (FIPS 204, signatures, ex-Dilithium) et **SLH-DSA** (FIPS 205, signatures fondées sur le hachage). Les navigateurs et Cloudflare utilisent déjà un échange **hybride** X25519 + ML-KEM-768 ; l'ANSSI recommande cette approche hybride pendant la transition.

::: quiz Quiz 2.1 — Que signe-t-on ?
Pour signer un fichier de 4 Go avec Ed25519 ou RSA-PSS, que fait réellement la bibliothèque ?

- [ ] Elle chiffre les 4 Go avec la clé privée
- [x] Elle signe une empreinte (hachage) du fichier
- [ ] Elle chiffre le fichier avec la clé publique du destinataire
- [ ] Elle compresse puis chiffre le fichier
  > Les opérations asymétriques sont lentes et portent sur de petites valeurs : on hache le contenu (SHA-256/SHA-512) et l'on signe l'empreinte. D'où l'importance d'une fonction de hachage résistante aux collisions : deux fichiers de même empreinte auraient la même signature.
:::

::: quiz Quiz 2.2 — Certificat expiré, clé volée
Un attaquant a enregistré tout le trafic TLS 1.3 d'un serveur pendant un an, puis vole la clé privée du certificat. Que peut-il faire ?

- [ ] Déchiffrer tout le trafic enregistré
- [x] Se faire passer pour le serveur à l'avenir (tant que le certificat n'est pas révoqué), mais pas déchiffrer le trafic passé
- [ ] Rien du tout
- [ ] Déchiffrer seulement le trafic de la dernière semaine
  > En TLS 1.3, les clés de session viennent d'échanges Diffie-Hellman **éphémères** : la clé du certificat ne sert qu'à **signer**. Sa compromission permet l'usurpation future (d'où la révocation), pas le déchiffrement du passé (confidentialité persistante).
:::

::: exo Exercice 1 — RSA à la main
Avec \(p = 11\), \(q = 17\), \(e = 7\) : calcule \(n\), \(\varphi(n)\), \(d\). Chiffre \(m = 42\), puis déchiffre. Vérifie avec Python. Pourquoi \(e = 4\) serait-il impossible ?
?? Voir la solution
\(n = 187\), \(\varphi(n) = 10 \times 16 = 160\). On cherche \(d\) tel que \(7d \equiv 1 \pmod{160}\) : \(7 \times 23 = 161 = 160 + 1\), donc \(d = 23\). Chiffrement : \(42^7 \bmod 187 = 15\). Déchiffrement : \(15^{23} \bmod 187 = 42\).

```python
p, q, e = 11, 17, 7
n, phi = p * q, (p - 1) * (q - 1)
d = pow(e, -1, phi)
c = pow(42, e, n)
print(n, phi, d, c, pow(c, d, n))   # 187 160 23 15 42
```

\(e = 4\) est impossible car \(\gcd(4, 160) = 4 \ne 1\) : 4 n'a pas d'inverse modulo 160, donc aucune clé privée \(d\) n'existe (et le chiffrement ne serait pas injectif).
:::

::: exo Exercice 2 — Diagnostiquer une erreur TLS
Un script Python d'ingestion échoue avec `SSLCertVerificationError: certificate verify failed: unable to get local issuer certificate` en appelant l'API interne `https://data.interne.entreprise`. Un collègue propose `requests.get(url, verify=False)`. Que se passe-t-il, pourquoi sa solution est-elle dangereuse, et que faire ?
?? Voir la solution
Le certificat de l'API est émis par l'**AC interne** de l'entreprise, absente du magasin de confiance utilisé par Python (`certifi` pour `requests`) : la chaîne ne remonte à aucune racine connue. `verify=False` **désactive l'authentification du serveur** : le chiffrement reste, mais n'importe qui sur le chemin (proxy compromis, Wi-Fi piégé) peut présenter son propre certificat et lire ou modifier les données (homme du milieu) ; c'est l'équivalent de supprimer la moitié de TLS.

Correction : récupérer le certificat de l'AC interne (fichier PEM fourni par l'équipe sécurité) et l'indiquer explicitement : `requests.get(url, verify="/etc/ssl/ac-entreprise.pem")`, ou la variable d'environnement `REQUESTS_CA_BUNDLE` ; dans une image Docker, l'ajouter au magasin du système (`update-ca-certificates`). Vérifier aussi l'heure de la machine (un certificat « pas encore valide » à cause d'une horloge fausse donne une erreur voisine) et que le nom appelé figure dans le SAN du certificat.
:::

::: culture Repères
- **Whitfield Diffie et Martin Hellman** publient *New Directions in Cryptography* en 1976 ; **Rivest, Shamir et Adleman** inventent RSA en 1977. On a appris en 1997 que les Britanniques **James Ellis, Clifford Cocks et Malcolm Williamson** (GCHQ) avaient découvert ces idées dès 1970-1974, en secret.
- **Neal Koblitz et Victor Miller** proposent indépendamment la cryptographie sur courbes elliptiques en 1985 ; **Daniel J. Bernstein** publie Curve25519 en 2006.
- **SSL** (Netscape, 1995) devient **TLS** (1999) ; TLS 1.3 est publié en 2018 (RFC 8446). **Let's Encrypt** (2015) a fait passer le Web majoritairement en HTTPS.
- **Peter Shor** publie son algorithme quantique en 1994 ; le NIST lance en 2016 le concours de standardisation post-quantique, conclu par les FIPS 203, 204 et 205 en août 2024.

Ressources : [NIST — cryptographie post-quantique](https://csrc.nist.gov/projects/post-quantum-cryptography), [The Illustrated TLS 1.3 Connection](https://tls13.xargs.org/), [Let's Encrypt — comment ça marche](https://letsencrypt.org/how-it-works/), [ANSSI — avis sur la migration post-quantique](https://cyber.gouv.fr/publications/avis-de-lanssi-sur-la-migration-vers-la-cryptographie-post-quantique).
:::

## Synthèse

| Besoin | Outil moderne | À retenir |
| --- | --- | --- |
| Établir une clé | X25519 (éphémère) + HKDF | confidentialité persistante ; hybride avec ML-KEM pour le post-quantique |
| Signer | Ed25519, ECDSA, RSA-PSS | on signe une empreinte ; clé privée en coffre/HSM |
| Chiffrer avec une clé publique | RSA-OAEP (petites données) ou schéma hybride (HPKE) | jamais de RSA « de manuel » |
| Authentifier un serveur | certificat X.509 + chaîne vers une AC de confiance | vérifier nom (SAN), dates, révocation ; jamais `verify=False` |
| Sécuriser un canal | TLS 1.3 (mTLS entre services) | 1 RTT, DH éphémère, AEAD |
| Anticiper le quantique | ML-KEM, ML-DSA, SLH-DSA | « enregistrer maintenant, déchiffrer plus tard » |

## 🔗 Voir aussi

- **Matière** : [[Cours/cryptographie/Index Cryptographie|Index Cryptographie appliquée]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/cryptographie/md/0-hachage-symetrique|Hachage, intégrité et chiffrement symétrique]]
- **Liens** : [[Cours/reseaux/md/1-transport-dns-http-diagnostic|Réseaux — HTTPS]] · [[Cours/combinatoire-complexite/md/0-denombrement-avance|Indicatrice d'Euler]] · [[Cours/combinatoire-complexite/md/2-complexite-calculatoire|Complexité — factorisation]]
