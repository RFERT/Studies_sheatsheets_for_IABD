---
title: Antisèche API & FastAPI
subtitle: HTTP, REST, codes de statut, FastAPI, Pydantic, authentification, servir un modèle et tester — l'essentiel sur une page.
domains: DATA, IA
tags: API, HTTP, REST, méthodes, codes de statut, idempotence, pagination, versionnement, FastAPI, Pydantic, validation, Depends, clé d'API, JWT, TestClient, lifespan, modèle ML
niveau: Révision express
---

Fiche de révision des deux modules : concevoir une API HTTP, puis la coder et servir un modèle avec FastAPI.

## HTTP en bref

Requête = **méthode** + chemin + en-têtes + corps ; réponse = **code de statut** + en-têtes + corps. HTTP est **sans état**.

| Méthode | Rôle | Idempotente |
| --- | --- | --- |
| `GET` | lire | oui |
| `POST` | créer | **non** |
| `PUT` | remplacer | oui |
| `PATCH` | modifier en partie | pas forcément |
| `DELETE` | supprimer | oui |

## Codes de statut

| Code | Sens |
| --- | --- |
| 200 / 201 / 204 | OK / créé / pas de contenu |
| 400 | requête mal formée |
| **401** | non authentifié (qui es-tu ?) |
| **403** | authentifié mais interdit |
| 404 | ressource absente |
| 409 | conflit |
| **422** | données invalides (validation) |
| 429 | trop de requêtes |
| 500 / 503 | erreur serveur / indisponible |

## Concevoir en REST

- Des **ressources** au pluriel : `GET /v1/clients/42/commandes`, pas de verbe (`/getClient`).
- Filtrer et paginer par paramètres : `?statut=paye&limit=50&offset=100` (ou curseur).
- Erreurs au **format constant** : `{"detail": "...", "code": "..."}`.
- Versionner (`/v1`) ; côté client : **timeout**, réessais seulement sur l'idempotent, clé d'idempotence pour un POST sensible.

## FastAPI + Pydantic

```python
from typing import Literal
from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()

class Demande(BaseModel):
    surface: float = Field(gt=0, le=1000)          # sinon 422 automatique
    type_bien: Literal["appartement", "maison"]

class Reponse(BaseModel):
    prix: float
    version_modele: str

def pagination(limit: int = 20, offset: int = 0):  # dépendance réutilisable
    return {"limit": min(limit, 100), "offset": offset}

@app.post("/v1/predictions", response_model=Reponse)
def predire(d: Demande):
    if d.type_bien == "maison" and d.surface < 15:
        raise HTTPException(status_code=422, detail="surface incohérente")
    return Reponse(prix=4000 * d.surface, version_modele="1.2.0")

@app.get("/v1/biens")
def lister(p: dict = Depends(pagination)):
    return {"items": [], **p}
```

Documentation interactive automatique : `/docs`. `response_model` **filtre** la sortie.

## Authentification

- **Clé d'API** (en-tête `X-API-Key`) : service à service, simple.
- **JWT** (`Authorization: Bearer …`) : utilisateurs ; **signé, pas chiffré** (lisible par tous) ; expiration courte.
- Secrets dans l'environnement, **HTTPS** obligatoire.

## Servir un modèle

- Charger le modèle **une seule fois** au démarrage (`lifespan`), pas à chaque requête.
- Sérialiser le **Pipeline complet** (prétraitement + modèle), versions de bibliothèques épinglées.
- Renvoyer la **version du modèle** ; proposer une route de prédiction **par lot**.
- Déployer en conteneur avec plusieurs workers (`uvicorn --workers 4` ou équivalent).

## Tester

```python
from fastapi.testclient import TestClient
client = TestClient(app)
assert client.post("/v1/predictions", json={"surface": 50, "type_bien": "appartement"}).status_code == 200
assert client.post("/v1/predictions", json={"surface": -5, "type_bien": "appartement"}).status_code == 422
assert client.get("/v1/biens?limit=500").json()["limit"] == 100
```

::: quiz Auto-test — codes
Un utilisateur connecté tente de supprimer la ressource d'un autre. Quel code ?
- [ ] 401
- [x] 403
- [ ] 404
> 401 = non authentifié ; ici l'identité est connue mais l'action est interdite. (Certaines API renvoient 404 pour ne pas révéler l'existence de la ressource.)
:::

::: culture Ressources
- [MDN : HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP) · [FastAPI](https://fastapi.tiangolo.com/) · [Pydantic](https://docs.pydantic.dev/) · [RFC 9110 (sémantique HTTP)](https://www.rfc-editor.org/rfc/rfc9110)
:::
