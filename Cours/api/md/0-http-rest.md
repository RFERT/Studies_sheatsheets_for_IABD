---
title: HTTP et conception d'une API REST
subtitle: Comprendre ce qui circule entre un client et un serveur, et concevoir des routes claires, prévisibles et faciles à faire évoluer.
domains: DATA, IA
tags: HTTP, méthodes, codes de statut, en-têtes, JSON, REST, ressources, idempotence, pagination, versionnement, curl
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Décrire une requête et une réponse HTTP ; choisir la bonne méthode et le bon code de statut ; concevoir des routes REST orientées ressources ; gérer pagination, filtres, erreurs et versions ; tester une API avec curl et Python.
---

::: goal Ce que tu sauras faire à la fin
- Lire une requête et une réponse HTTP brutes.
- Concevoir les routes d'une API de prédiction ou de catalogue sans verbes dans les URL.
- Répondre `201`, `400`, `404`, `422` ou `500` à bon escient.
:::

## 1. Une API, c'est un contrat

Une **API** (*Application Programming Interface*) web permet à des programmes de communiquer à travers le réseau : un front-end interroge un back-end, un service de paiement prévient une boutique, une application mobile demande une prédiction à un modèle de ML. Le contrat précise **quelles URL** existent, **quelles données** envoyer, **quelles réponses** attendre. Le protocole est presque toujours **HTTP**, le format **JSON**.

## 2. Anatomie d'un échange HTTP

```text
POST /api/v1/predictions HTTP/1.1          ← méthode, chemin, version
Host: api.exemple.fr                        ← en-têtes
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
                                            ← ligne vide
{"surface": 54, "pieces": 3, "ville": "Lyon"}   ← corps
```

```text
HTTP/1.1 201 Created                        ← code de statut
Content-Type: application/json
Location: /api/v1/predictions/8f3a

{"id": "8f3a", "prix_estime": 231500, "modele": "v2.3"}
```

HTTP est **sans état** : chaque requête doit contenir tout ce dont le serveur a besoin (dont l'authentification). C'est ce qui permet de répartir les requêtes sur plusieurs serveurs identiques.

### Les méthodes

| Méthode | Sens | Corps | Sûre (ne modifie rien) | Idempotente |
|---|---|---|---|---|
| `GET` | lire | non | oui | oui |
| `POST` | créer / déclencher un traitement | oui | non | **non** |
| `PUT` | remplacer entièrement | oui | non | oui |
| `PATCH` | modifier partiellement | oui | non | non (en général) |
| `DELETE` | supprimer | non | non | oui |

::: def Idempotence
Une requête est **idempotente** si l'envoyer une ou dix fois laisse le serveur dans le **même état**. `DELETE /clients/42` deux fois : le client est supprimé (la 2e renvoie 404, mais l'état est le même). `POST /commandes` deux fois : **deux** commandes. C'est essentiel quand un client réessaie après une coupure réseau.
:::

### Les codes de statut

| Famille | Codes à connaître |
|---|---|
| **2xx** succès | `200 OK`, `201 Created` (avec `Location`), `204 No Content` |
| **3xx** redirection | `301` / `308` déplacé définitivement, `304 Not Modified` (cache) |
| **4xx** erreur du **client** | `400 Bad Request`, `401 Unauthorized` (non authentifié), `403 Forbidden` (authentifié mais pas autorisé), `404 Not Found`, `409 Conflict`, `422 Unprocessable Content` (données invalides), `429 Too Many Requests` |
| **5xx** erreur du **serveur** | `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout` |

::: warn 200 pour tout, la mauvaise idée
Répondre `200` avec `{"erreur": "client introuvable"}` oblige chaque client à analyser le corps pour savoir si ça a marché, et trompe les outils (caches, supervision, réessais automatiques). Le code de statut **est** l'information principale ; le corps donne les détails.
:::

::: quiz Quiz 1.1 — Codes de statut
Un utilisateur connecté tente de supprimer la commande d'un autre client. Quel code renvoyer ?
- [ ] 401 Unauthorized
- [x] 403 Forbidden
- [ ] 404 Not Found
> 401 signifie « je ne sais pas qui tu es » (authentification absente ou invalide). Ici l'utilisateur est identifié mais n'a pas le droit : 403. Certaines API renvoient volontairement 404 pour ne pas révéler l'existence de la ressource — c'est un choix de sécurité défendable, mais 403 est la réponse sémantique.
:::

### En-têtes utiles

| En-tête | Rôle |
|---|---|
| `Content-Type` | format du corps envoyé (`application/json`) |
| `Accept` | format souhaité en réponse |
| `Authorization` | jeton d'authentification (`Bearer …`) |
| `Cache-Control`, `ETag` | mise en cache |
| `Location` | URL de la ressource créée |
| `Retry-After` | quand réessayer (avec 429 ou 503) |

## 3. REST : penser en ressources

**REST** (*Representational State Transfer*) organise une API autour de **ressources** (des noms) manipulées par les méthodes HTTP (les verbes).

| Action | ❌ Style RPC | ✅ Style REST |
|---|---|---|
| lister les clients | `GET /getClients` | `GET /clients` |
| lire un client | `GET /getClient?id=42` | `GET /clients/42` |
| créer | `POST /createClient` | `POST /clients` |
| modifier | `POST /updateClient` | `PATCH /clients/42` |
| supprimer | `GET /deleteClient?id=42` | `DELETE /clients/42` |
| commandes d'un client | `GET /getOrdersOfClient?id=42` | `GET /clients/42/commandes` |

Conventions : noms **au pluriel**, en minuscules avec tirets (`/lignes-de-commande`), identifiants dans le chemin, filtres en paramètres de requête.

::: tip Et les actions qui ne sont pas des ressources ?
Une prédiction, un entraînement, un envoi d'e-mail : on les modélise comme la **création d'une ressource** — `POST /predictions` crée une prédiction (qu'on peut éventuellement relire via `GET /predictions/8f3a`), `POST /entrainements` lance un entraînement (qui a un statut : en cours, terminé).
:::

## 4. Listes, filtres, erreurs et versions

```text
GET /api/v1/produits?categorie=livres&prix_max=30&tri=-date&page=2&taille=50
```

- **Filtres et tri** en paramètres de requête (`?categorie=…`, `tri=-date` pour décroissant).
- **Pagination** obligatoire sur les listes : un `GET /produits` qui renvoie 2 millions de lignes fait tomber le serveur. Par numéro de page (`page`, `taille`) ou par **curseur** (`?apres=<id>`), plus robuste quand les données changent.
- **Erreurs** dans un format constant :

```json
{
  "type": "validation_error",
  "message": "Le champ 'surface' doit être positif.",
  "details": [{"champ": "surface", "valeur": -12}]
}
```

- **Versionner** dès le départ (`/api/v1/…`) : quand un changement casse le contrat (champ renommé, type modifié), on publie `/v2` et on laisse `/v1` vivre le temps que les clients migrent.

::: quiz Quiz 1.2 — Conception
Quelle route est la plus conforme à REST pour obtenir les 20 dernières prédictions du modèle « prix » ?
- [ ] `POST /getLastPredictions` avec `{"model": "prix", "n": 20}`
- [x] `GET /modeles/prix/predictions?tri=-date&taille=20`
- [ ] `GET /predictionsDuModelePrix20`
> Une lecture utilise GET ; la ressource (les prédictions du modèle prix) est désignée par le chemin ; tri et taille sont des paramètres. POST pour une lecture empêche la mise en cache et brouille l'intention ; la 3e route encode des paramètres dans le nom.
:::

## 5. Tester une API

```bash
curl -i https://api.exemple.fr/api/v1/clients/42                 # -i : afficher les en-têtes
curl -X POST https://api.exemple.fr/api/v1/predictions \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"surface": 54, "pieces": 3, "ville": "Lyon"}'
```

```python
import requests

r = requests.post("https://api.exemple.fr/api/v1/predictions",
                  json={"surface": 54, "pieces": 3, "ville": "Lyon"},
                  headers={"Authorization": f"Bearer {token}"},
                  timeout=10)                    # toujours un timeout
r.raise_for_status()                             # exception si 4xx/5xx
print(r.status_code, r.json()["prix_estime"])
```

::: warn Toujours un timeout
Sans `timeout`, `requests` peut attendre **indéfiniment** une réponse : un service lent bloque alors tout ton programme. Combiner timeout, réessais limités (avec attente croissante) et seulement sur les requêtes idempotentes.
:::

::: exo Exercice 1 — Concevoir une API
Une bibliothèque veut une API : consulter le catalogue avec recherche par auteur, consulter un livre, emprunter un livre, rendre un livre, voir les emprunts d'un adhérent. Propose méthodes, routes et codes de statut (succès et principales erreurs).
?? Voir la solution
| Action | Requête | Succès | Erreurs typiques |
|---|---|---|---|
| catalogue | `GET /v1/livres?auteur=Hugo&page=1&taille=20` | 200 | 400 (paramètre invalide) |
| un livre | `GET /v1/livres/{isbn}` | 200 | 404 |
| emprunter | `POST /v1/emprunts` corps `{"isbn": …, "adherent": …}` | 201 + `Location` | 404 (livre), 409 (déjà emprunté), 422 (données invalides), 403 (adhérent suspendu) |
| rendre | `PATCH /v1/emprunts/{id}` corps `{"rendu_le": "2025-06-01"}` | 200 | 404, 409 (déjà rendu) |
| emprunts d'un adhérent | `GET /v1/adherents/{id}/emprunts?en_cours=true` | 200 | 404, 403 (un adhérent ne voit que les siens) |

Un emprunt est une **ressource** à part entière (elle a une date, un statut), d'où `POST /emprunts` plutôt que `POST /livres/{isbn}/emprunter`.
:::

::: exo Exercice 2 — Réessayer sans risque
Un client mobile envoie `POST /paiements` ; la connexion coupe avant la réponse. Le client ne sait pas si le paiement a été enregistré. Que proposes-tu côté API pour qu'il puisse réessayer sans débiter deux fois ?
?? Voir la solution
Rendre l'opération **idempotente** grâce à une **clé d'idempotence** : le client génère un identifiant unique (UUID) et l'envoie dans un en-tête `Idempotency-Key`. Le serveur enregistre la clé avec le résultat ; s'il reçoit la même clé, il renvoie la **même réponse** sans refaire le paiement. C'est la méthode utilisée par les API de paiement (Stripe, notamment).
:::

::: culture Culture & histoire
- **1989–1991** — Tim Berners-Lee invente le **Web** au CERN : HTTP, HTML et les URL.
- **2000** — Roy Fielding, l'un des auteurs de la spécification HTTP, définit le style **REST** dans sa thèse de doctorat (UC Irvine).
- **2001–2006** — **JSON** est popularisé par Douglas Crockford, et remplace progressivement XML/SOAP dans les API web.
- **2015** — HTTP/2 (multiplexage) ; **2022** — HTTP/3 sur QUIC (UDP) ; la même année, la RFC 9110 consolide la sémantique de HTTP.
- [MDN — HTTP (FR)](https://developer.mozilla.org/fr/docs/Web/HTTP)
- [Codes de statut HTTP (MDN)](https://developer.mozilla.org/fr/docs/Web/HTTP/Status)
- [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines)
:::

## Synthèse

::: note À retenir
- HTTP : méthode + chemin + en-têtes + corps ; réponse = **code de statut** + en-têtes + corps ; sans état.
- `GET` lire, `POST` créer, `PUT` remplacer, `PATCH` modifier, `DELETE` supprimer ; GET/PUT/DELETE idempotents.
- 2xx succès, 4xx faute du client (401 ≠ 403, 422 données invalides), 5xx faute du serveur.
- REST : des **ressources** (noms au pluriel), pas de verbes dans les URL ; actions = création de ressource.
- Paginer, filtrer par paramètres, erreurs au format constant, versionner (`/v1`).
- Côté client : timeouts, réessais sur l'idempotent, clé d'idempotence pour les POST sensibles.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/api/Index API|Index API]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/api/md/1-fastapi-ml|FastAPI — de la route au modèle de ML en production]]
