---
title: Antisèche Sécurité applicative
subtitle: OWASP Top 10, injections, XSS, CSRF, SSRF, injection de prompt, contrôle d'accès, mots de passe, sessions, secrets, dépendances, désérialisation et journalisation — l'essentiel sur une page.
domains: DATA, IA
tags: sécurité applicative, OWASP, injection SQL, requête paramétrée, injection de commande, traversée de chemin, XSS, CSP, CSRF, SameSite, SSRF, injection de prompt, IDOR, contrôle d'accès, Argon2, bcrypt, MFA, JWT, secrets, pip-audit, SBOM, pickle, safetensors, fail closed
niveau: Révision express
---

Fiche de révision des deux modules : les injections et failles web, puis accès, authentification, secrets et dépendances.

## La règle d'or

**Toute entrée est hostile** (formulaire, URL, en-tête, fichier, réponse d'API, document lu par un LLM) : on **valide** en entrée, on **encode** en sortie selon le contexte, et on vérifie **côté serveur**.

## Injections et failles web

| Faille | Cause | Défense |
| --- | --- | --- |
| injection SQL | entrée concaténée dans la requête | **requêtes paramétrées** ; liste blanche pour noms de colonnes |
| injection de commande | `shell=True`, `os.system` | liste d'arguments sans shell ; bibliothèques Python |
| traversée de chemin | `../../etc/passwd` | `resolve()` puis vérifier l'inclusion dans la racine |
| **XSS** | sortie HTML non échappée | échappement automatique, **CSP**, cookies `HttpOnly` |
| **CSRF** | cookies envoyés automatiquement | `SameSite`, jeton anti-CSRF, pas d'effet de bord en GET |
| **SSRF** | le serveur appelle une URL fournie | liste blanche, blocage des IP internes et des métadonnées cloud |
| injection de prompt | instructions cachées dans des données | sortie du LLM **non fiable**, moindre privilège des outils, validation humaine |

```python
import sqlite3
from pathlib import Path

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (nom TEXT, role TEXT)")
db.executemany("INSERT INTO users VALUES (?, ?)", [("ada", "admin"), ("bob", "user")])
entree = "x' OR '1'='1"
print(db.execute(f"SELECT * FROM users WHERE nom = '{entree}'").fetchall())    # VULNÉRABLE : tout sort
print(db.execute("SELECT * FROM users WHERE nom = ?", (entree,)).fetchall())   # paramétrée : []

racine = Path("/srv/fichiers").resolve()
def chemin_sur(nom):
    p = (racine / nom).resolve()
    if not p.is_relative_to(racine):
        raise PermissionError("traversée de chemin")
    return p
try:
    chemin_sur("../../etc/passwd")
except PermissionError as e:
    print("bloqué :", e)
```

## Contrôle d'accès (A01)

**IDOR** : `GET /factures/1043` renvoie la facture d'un autre client si l'on ne vérifie que l'authentification. Défense : **refus par défaut**, vérification **serveur centralisée**, filtrer dans la requête (`WHERE id = ? AND client_id = ?`), répondre 404.

## Mots de passe et sessions

- Jamais en clair ni avec un hachage rapide (MD5, SHA-256 seul) : **Argon2id**, scrypt ou bcrypt, **salés**.
- Comparaison en temps constant (`hmac.compare_digest`), **MFA**, limitation des tentatives.
- Cookies `HttpOnly; Secure; SameSite` ; JWT **courts**, algorithme imposé et signature vérifiée.

## Secrets et dépendances

- Secrets hors du code et de l'image, dans un **coffre** ; détection en CI ; **révocation** en cas de fuite.
- Dépendances **verrouillées**, `pip-audit`, **SBOM**, mises à jour fréquentes ; attention au *typosquatting*.
- **pickle** exécute du code au chargement : jamais de modèle non fiable ; préférer **safetensors** ou ONNX, et vérifier signatures ou empreintes.

## ML et journalisation

- ML : provenance des données (empoisonnement), quotas contre l'**extraction** de modèle, fuite de données d'entraînement.
- **Fail closed** (en cas d'erreur, refuser), messages d'erreur génériques, journaux **sans secrets**, alertes sur les anomalies.

::: quiz Auto-test — XSS
Un commentaire contenant `<script>` s'exécute chez les autres visiteurs. Quelle est la défense principale ?
- [ ] Une requête SQL paramétrée
- [x] L'échappement contextuel de la sortie HTML (complété par une CSP)
- [ ] Un jeton anti-CSRF
> Le XSS est une faille de sortie : le navigateur interprète comme du code ce qui aurait dû être du texte.
:::

::: culture Ressources
- [OWASP Top 10](https://owasp.org/Top10/) · [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) · [OWASP Top 10 for LLM Applications](https://genai.owasp.org/) · [pip-audit](https://github.com/pypa/pip-audit)
:::
