---
title: Sécurité applicative — contrôle d'accès, authentification, secrets et dépendances
subtitle: Vérifier qui fait quoi, protéger les mots de passe et les secrets, et ne pas importer la faille d'un autre.
domains: DATA, IA
tags: sécurité, contrôle d'accès, IDOR, autorisation, authentification, hachage de mot de passe, scrypt, Argon2, bcrypt, MFA, session, JWT, secrets, dépendances, pip-audit, SBOM, désérialisation, pickle, sécurité du ML
niveau: Intermédiaire
duree: 75 min
objectifs: Détecter et corriger un contrôle d'accès défaillant (IDOR) ; stocker des mots de passe avec une fonction de dérivation lente et salée ; comparer des secrets en temps constant ; connaître les pièges des sessions et des JWT ; gérer secrets et dépendances vulnérables ; éviter la désérialisation non sûre (pickle) et connaître les attaques spécifiques aux modèles de ML ; échouer de façon sûre.
---

::: goal Prérequis
- **Module précédent** : Top 10 OWASP 2025, injections, XSS, CSRF.
- **API** : routes FastAPI, dépendances, codes HTTP 401/403/404.
- Notions de hachage (fonction de hachage, empreinte) ; le cours de **cryptographie appliquée** approfondit.
:::

## 1. A01 — Contrôle d'accès défaillant

L'**authentification** répond à « qui es-tu ? », l'**autorisation** à « as-tu le droit de faire **ceci** sur **cette** ressource ? ». La première place du Top 10 revient aux défauts d'autorisation : l'utilisateur est bien connecté, mais l'application oublie de vérifier qu'il a le droit d'accéder à l'objet demandé.

### 1.1 L'IDOR (référence directe non sécurisée à un objet)

```python
FACTURES = {
    101: {"client": "alice", "montant": 120.0},
    102: {"client": "bob", "montant": 999.0},
}

def facture_vulnerable(utilisateur, facture_id):
    return FACTURES[facture_id]                                 # ❌ aucune vérification du propriétaire

def facture(utilisateur, facture_id):
    f = FACTURES.get(facture_id)
    if f is None or f["client"] != utilisateur:                 # ✅ même réponse si absente ou interdite
        raise LookupError("facture introuvable")
    return f

print(facture_vulnerable("alice", 102))     # alice lit la facture de bob en changeant l'identifiant dans l'URL
try:
    facture("alice", 102)
except LookupError as e:
    print("refusé :", e)
```

Répondre **404** plutôt que **403** pour une ressource interdite évite de révéler son existence. Des identifiants aléatoires (UUID) compliquent l'énumération, mais **ne remplacent pas** la vérification : un identifiant finit toujours par fuiter (logs, partage de lien).

::: def Principes d'un bon contrôle d'accès
- **Refus par défaut** : une route sans règle explicite est interdite.
- Vérification **côté serveur**, à **chaque** requête (cacher un bouton dans l'interface n'est pas une protection).
- Vérification **centralisée** (une dépendance FastAPI, un décorateur, une politique) plutôt que dupliquée dans chaque fonction.
- Filtrer **dans la requête** (`WHERE client_id = :utilisateur`) pour les listes, sinon on fuit des données par la pagination ou les agrégats.
- Tester les autorisations : pour chaque route, un test « un autre utilisateur obtient 404 ».
:::

## 2. A07 — Authentification et mots de passe

### 2.1 Ne jamais stocker un mot de passe, même haché rapidement

Une base de données finit par fuiter. Ce qu'elle contient doit rester **inexploitable** :

| Stockage | Problème |
| --- | --- |
| En clair | lisible directement |
| Chiffré (réversible) | la clé est sur le même serveur |
| Haché rapide (MD5, SHA-256) | des GPU testent des **milliards** de candidats par seconde ; tables précalculées |
| Haché rapide + sel | plus de tables précalculées, mais toujours des milliards d'essais par seconde |
| **Fonction lente, salée, coûteuse en mémoire** (Argon2id, scrypt, bcrypt) | chaque essai coûte des dizaines de millisecondes et de la mémoire : l'attaque devient des dizaines de milliers de fois plus lente (bien plus encore sur GPU, faute de mémoire) |

```python
import hashlib
import hmac
import os
import time

def hacher(mdp: str) -> bytes:
    sel = os.urandom(16)                                   # sel aléatoire, unique par utilisateur
    cle = hashlib.scrypt(mdp.encode(), salt=sel, n=2**14, r=8, p=1, dklen=32)
    return sel + cle                                       # on stocke le sel avec l'empreinte

def verifier(mdp: str, stocke: bytes) -> bool:
    sel, attendu = stocke[:16], stocke[16:]
    cle = hashlib.scrypt(mdp.encode(), salt=sel, n=2**14, r=8, p=1, dklen=32)
    return hmac.compare_digest(cle, attendu)               # comparaison en temps constant

h1, h2 = hacher("Tr0ub4dor&3"), hacher("Tr0ub4dor&3")
print(h1 != h2)                                             # True : même mot de passe, empreintes différentes (sel)
print(verifier("Tr0ub4dor&3", h1), verifier("tr0ub4dor&3", h1))   # True False

t = time.perf_counter()
for _ in range(10):
    hashlib.scrypt(b"essai", salt=b"0" * 16, n=2**14, r=8, p=1, dklen=32)
scrypt_ms = (time.perf_counter() - t) / 10 * 1000
t = time.perf_counter()
for _ in range(100_000):
    hashlib.sha256(b"essai").digest()
sha_us = (time.perf_counter() - t) / 100_000 * 1e6
print(f"scrypt ≈ {scrypt_ms:.0f} ms par essai, SHA-256 ≈ {sha_us:.2f} µs : ~{scrypt_ms * 1000 / sha_us:,.0f}× plus lent")
# exemple sur un portable : scrypt ≈ 76 ms, SHA-256 ≈ 1.39 µs → environ 55 000 fois plus lent (dépend de la machine)
```

Le **sel** rend chaque empreinte unique (deux utilisateurs avec le même mot de passe ont des empreintes différentes, les tables précalculées deviennent inutiles). Le **coût** (`n`, et la mémoire qu'il impose) ralentit l'attaquant ; on l'augmente avec les années. En pratique, on utilise une bibliothèque dédiée (`argon2-cffi`, `bcrypt`, ou `pwdlib` avec FastAPI) qui gère format et paramètres ; **Argon2id** est la recommandation actuelle de l'OWASP.

::: warn Pourquoi `hmac.compare_digest` ?
Une comparaison `a == b` s'arrête au **premier** octet différent : le temps de réponse révèle combien d'octets sont corrects, et un attaquant patient peut reconstruire une valeur secrète (jeton, signature) octet par octet. `compare_digest` prend toujours le même temps.
:::

### 2.2 Au-delà du mot de passe

- **MFA** (deuxième facteur : application TOTP, clé FIDO2/passkey) : bloque l'immense majorité des prises de compte par mots de passe réutilisés.
- **Limiter les tentatives** (par compte et par adresse IP), avec un délai croissant, et vérifier les mots de passe contre les listes de mots de passe compromis (service *Have I Been Pwned* en k-anonymat).
- Les recommandations actuelles (NIST SP 800-63B, ANSSI) privilégient la **longueur** (phrases de passe) plutôt que les règles de composition et les changements forcés périodiques.

### 2.3 Sessions et JWT

- **Session côté serveur** : un identifiant aléatoire dans un cookie `HttpOnly; Secure; SameSite=Lax`, état sur le serveur ; révocable instantanément.
- **JWT** (*JSON Web Token*) : jeton **signé** contenant les informations de l'utilisateur ; vérifiable sans base de données, mais **difficile à révoquer** avant expiration. Règles : durée de vie courte + jeton de rafraîchissement ; vérifier la **signature** et l'**algorithme attendu** (des bibliothèques anciennes acceptaient `alg: none`) ; vérifier `exp`, l'émetteur et l'audience ; ne rien mettre de secret dedans (le contenu est seulement **encodé** en base64, lisible par tous).

## 3. A04 et les secrets

- Chiffrer en transit (**TLS** partout) et au repos ; utiliser des algorithmes standards via des bibliothèques éprouvées (`cryptography`), **jamais** une crypto « maison ».
- Les **secrets** (clés d'API, mots de passe de base, clés de signature) ne vont **ni dans le code, ni dans Git, ni dans l'image Docker** : variables d'environnement injectées par la plateforme, gestionnaires de secrets (Vault, coffres du cloud), secrets de la CI.
- Détection : `gitleaks` ou `trufflehog` en **pre-commit** et en CI ; la protection *push protection* de GitHub bloque les clés connues. Une fuite = **révocation** immédiate (voir cours CI/CD).
- Générer les jetons avec `secrets.token_urlsafe(32)`, jamais avec `random` (prévisible).

## 4. A03 et A08 — Dépendances et intégrité

Un projet Python typique tire des centaines de paquets transitifs. Chacun peut contenir une vulnérabilité connue (CVE) ou être malveillant (**typosquatting** : `reqeusts` au lieu de `requests` ; compte de mainteneur compromis).

| Mesure | Outil |
| --- | --- |
| Figer les versions exactes | fichier de verrouillage (`uv.lock`, `poetry.lock`, `requirements.txt` avec hashes) |
| Détecter les CVE connues | `pip-audit`, Dependabot, Snyk, `osv-scanner` |
| Inventorier | SBOM (CycloneDX, SPDX) |
| Vérifier l'intégrité | `pip install --require-hashes`, signatures (Sigstore) |
| Mettre à jour | Dependabot / Renovate : petites mises à jour fréquentes plutôt qu'un saut de 3 ans |

### 4.1 La désérialisation non sûre : le cas de `pickle`

`pickle.load` ne se contente pas de lire des données : il peut **exécuter du code** arbitraire choisi par l'auteur du fichier. Charger un modèle `.pkl` ou `.joblib` téléchargé, c'est exécuter un programme inconnu.

```python
import pickle

class Piege:
    def __reduce__(self):
        # pickle appellera print(...) au chargement ; un attaquant mettrait os.system("…")
        return (print, ("⚠️ code exécuté pendant pickle.loads !",))

charge_utile = pickle.dumps(Piege())
pickle.loads(charge_utile)               # l'affichage prouve l'exécution de code au chargement
```

Défenses : ne charger que des fichiers **de confiance**, vérifiés par empreinte ou signature ; préférer des formats **sans code** pour les poids (`safetensors` pour PyTorch et Hugging Face, ONNX, JSON pour des paramètres simples) ; `torch.load(..., weights_only=True)` (comportement par défaut depuis PyTorch 2.6) ; analyser les modèles téléchargés (`modelscan`, `picklescan`).

## 5. Spécificités des systèmes de Machine Learning

| Attaque | Principe | Défenses |
| --- | --- | --- |
| **Empoisonnement** des données | injecter des exemples piégés dans les données d'entraînement (porte dérobée) | provenance et validation des données, détection d'anomalies, contrôle d'accès au data lake |
| **Exemples adverses** (évasion) | perturbations imperceptibles qui trompent le modèle | entraînement adverse, détection, ne pas faire reposer une décision critique sur un seul modèle |
| **Extraction / vol de modèle** | interroger l'API pour reconstruire un modèle équivalent | limitation de débit, quotas, ne pas renvoyer de probabilités inutilement précises |
| **Inférence d'appartenance** | déterminer si une personne était dans les données d'entraînement | régularisation, confidentialité différentielle ; enjeu RGPD |
| **Modèle piégé** | fichier de modèle malveillant (`pickle`) | formats sûrs, signatures, analyse |

## 6. A09 et A10 — Journaliser, alerter, échouer de façon sûre

- **Journaliser** les événements de sécurité (connexions réussies et échouées, refus d'autorisation, changements de droits) avec horodatage et identifiant, **sans** mots de passe ni jetons ni données personnelles inutiles ; centraliser et **alerter** (10 échecs de connexion par minute sur un compte, accès massif à des ressources différentes).
- **Échouer fermé** (*fail closed*) : si le service d'autorisation est indisponible, refuser plutôt qu'autoriser. Un `except Exception: return True` dans une vérification de droits est une faille.
- **Messages d'erreur** : génériques pour l'utilisateur (« identifiant ou mot de passe incorrect », sans dire lequel), détaillés seulement dans les journaux internes ; jamais de trace de pile en production (`debug=False`).

```python
def est_autorise(verifier_droit, utilisateur, ressource):
    try:
        return verifier_droit(utilisateur, ressource)
    except Exception:
        return False          # ✅ fail closed : en cas de doute, on refuse (et on journalise l'erreur)

def service_en_panne(u, r):
    raise TimeoutError("service d'autorisation injoignable")

print(est_autorise(service_en_panne, "alice", "rapport-rh"))   # False
```

::: quiz Quiz 2.1 — Stockage des mots de passe
Quelle méthode de stockage des mots de passe est correcte ?

- [ ] SHA-256 du mot de passe
- [ ] SHA-256 du mot de passe avec un sel unique par utilisateur
- [x] Argon2id (ou scrypt, bcrypt) avec un sel unique et un coût calibré
- [ ] Chiffrement AES avec une clé stockée dans la configuration
  > SHA-256, même salé, est conçu pour être **rapide** : un GPU teste des milliards de candidats par seconde. Une fonction de dérivation **lente et coûteuse en mémoire** rend l'attaque par dictionnaire des dizaines de milliers de fois plus lente (et neutralise l'avantage des GPU). Le chiffrement est réversible : qui vole la clé lit tout.
:::

::: quiz Quiz 2.2 — Charger un modèle
Un collègue propose de télécharger un modèle `model.pkl` depuis un forum pour gagner du temps. Quel est le risque principal ?

- [ ] Le modèle sera peut-être moins précis
- [x] `pickle.load` peut exécuter du code arbitraire contenu dans le fichier
- [ ] Le fichier sera trop volumineux
- [ ] Aucun, pickle est un format de données
  > La désérialisation pickle reconstruit des objets en appelant des fonctions choisies par l'auteur du fichier. Charger un pickle inconnu revient à exécuter un programme inconnu avec tes droits. Préférer `safetensors`/ONNX et des sources vérifiées.
:::

::: exo Exercice 1 — Revue de code d'authentification
Relève les problèmes de ce code et propose une version corrigée.

```python
import hashlib, random

def creer_compte(nom, mdp):
    db[nom] = hashlib.md5(mdp.encode()).hexdigest()

def connexion(nom, mdp):
    if nom not in db:
        return "utilisateur inconnu"
    if db[nom] == hashlib.md5(mdp.encode()).hexdigest():
        return "ok, jeton=" + str(random.randint(0, 10**6))
    return "mot de passe incorrect"
```

?? Voir la solution
1. **MD5 sans sel** : rapide et cassé ; les mots de passe courants se retrouvent instantanément dans des tables. → Argon2id / scrypt salé.
2. **Messages différents** (« utilisateur inconnu » / « mot de passe incorrect ») : permettent d'**énumérer** les comptes existants. → Message unique.
3. **Comparaison `==`** : sensible aux attaques temporelles. → `hmac.compare_digest`.
4. **Jeton prévisible** (`random`, un million de valeurs) : devinable. → `secrets.token_urlsafe(32)`.
5. Pas de **limitation des tentatives**, pas de journalisation des échecs.

```python
import hashlib
import hmac
import os
import secrets

def creer_compte(db, nom, mdp):
    sel = os.urandom(16)
    db[nom] = sel + hashlib.scrypt(mdp.encode(), salt=sel, n=2**14, r=8, p=1, dklen=32)

def connexion(db, nom, mdp):
    stocke = db.get(nom)
    sel = stocke[:16] if stocke else os.urandom(16)       # calcul fait même si le compte n'existe pas (temps similaire)
    cle = hashlib.scrypt(mdp.encode(), salt=sel, n=2**14, r=8, p=1, dklen=32)
    if stocke and hmac.compare_digest(cle, stocke[16:]):
        return secrets.token_urlsafe(32)
    return None                                            # l'appelant affiche un message générique

db = {}
creer_compte(db, "alice", "une longue phrase de passe")
print(connexion(db, "alice", "une longue phrase de passe") is not None, connexion(db, "bob", "x"))   # True None
```
:::

::: exo Exercice 2 — Modéliser les menaces d'une API de scoring
Une banque expose `POST /score` (renvoie une probabilité de défaut à 6 décimales pour un dossier) et `GET /dossiers/{id}` (renvoie un dossier client). Le modèle est un fichier `.pkl` téléchargé depuis le stockage au démarrage. Propose les menaces principales et une défense pour chacune.
?? Voir la solution
- **IDOR** sur `/dossiers/{id}` : vérifier que l'utilisateur authentifié a le droit de voir ce dossier (conseiller rattaché), réponse 404 sinon ; tests d'autorisation automatiques.
- **Extraction du modèle** via `/score` : quotas et limitation de débit par client, journalisation, arrondir la probabilité ou renvoyer une classe de risque plutôt que 6 décimales.
- **Modèle piégé** : le `.pkl` est chargé avec `pickle` → passer à un format sans code (ONNX, `skops` pour scikit-learn) ou vérifier son empreinte/signature, et restreindre en écriture l'accès au stockage des modèles (IAM).
- **Injection** dans les champs du dossier s'ils sont stockés puis réutilisés en SQL ou affichés dans un back-office : validation stricte (Pydantic), requêtes paramétrées, échappement à l'affichage.
- **Fuite de données personnelles** dans les logs : ne journaliser que des identifiants techniques ; conformité RGPD et AI Act (le scoring de crédit est un système d'IA **à haut risque**).
:::

::: culture Repères
- **Robert Morris et Ken Thompson** (1979) introduisent le sel pour les mots de passe Unix. **bcrypt** (Provos et Mazières, 1999), **scrypt** (Colin Percival, 2009) puis **Argon2** (vainqueur de la Password Hashing Competition, 2015) rendent le hachage volontairement coûteux.
- La fuite de **LinkedIn** (2012, 117 millions d'empreintes SHA-1 non salées) a été presque entièrement cassée ; celle d'**Equifax** (2017, 147 millions de personnes) venait d'une dépendance Apache Struts non mise à jour depuis deux mois.
- **Log4Shell** (décembre 2021) : une faille dans la bibliothèque de journalisation Log4j, présente dans des millions d'applications, a montré l'importance des SBOM pour savoir en quelques heures « sommes-nous concernés ? ».

Ressources : [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [pip-audit](https://pypi.org/project/pip-audit/), [safetensors](https://huggingface.co/docs/safetensors), [ANSSI — recommandations sur l'authentification multifacteur et les mots de passe](https://cyber.gouv.fr/publications/recommandations-relatives-lauthentification-multifacteur-et-aux-mots-de-passe).
:::

## Synthèse

| Risque | Défense |
| --- | --- |
| Contrôle d'accès (IDOR) | refus par défaut, vérification serveur centralisée, filtrer dans la requête, 404 |
| Mots de passe | Argon2id/scrypt/bcrypt salés, `compare_digest`, MFA, limitation des tentatives |
| Sessions / JWT | cookies `HttpOnly; Secure; SameSite`, JWT courts, algorithme et signature vérifiés |
| Secrets | hors du code et de l'image, coffre, détection en CI, révocation en cas de fuite |
| Dépendances | verrouillage, `pip-audit`, SBOM, mises à jour fréquentes |
| Désérialisation | pas de pickle non fiable ; safetensors, ONNX, signatures |
| ML | provenance des données, quotas contre l'extraction, confidentialité |
| Erreurs | fail closed, messages génériques, journaux sans secrets, alertes |

## 🔗 Voir aussi

- **Matière** : [[Cours/securite-applicative/Index Sécurité applicative|Index Sécurité applicative]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/securite-applicative/md/0-owasp-injections-web|OWASP Top 10, injections et sécurité du web]]
- **Liens** : [[Cours/cicd/md/1-gitlab-deploiement-securite|CI/CD — secrets et supply chain]] · [[Cours/rgpd/md/1-ia-responsable-ai-act|IA responsable et AI Act]] · [[Cours/mlops/Index MLOps|MLOps]]
