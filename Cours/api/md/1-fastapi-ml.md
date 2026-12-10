---
title: FastAPI — de la route au modèle de ML en production
subtitle: Écrire une API typée et documentée automatiquement, la sécuriser, et servir un modèle scikit-learn de façon fiable.
domains: DATA, IA
tags: FastAPI, Pydantic, validation, OpenAPI, Swagger, dépendances, clé d'API, OAuth2, JWT, uvicorn, TestClient, servir un modèle
niveau: Intermédiaire
duree: 75 min
objectifs: Créer des routes FastAPI avec paramètres de chemin, de requête et corps validés par Pydantic ; exploiter la documentation automatique ; protéger une API par clé ou JWT ; charger un modèle une seule fois et l'exposer ; tester l'API avec TestClient.
---

::: goal Ce que tu sauras faire à la fin
- Écrire une API dont les entrées sont **validées automatiquement** et documentées dans `/docs`.
- Protéger des routes par clé d'API ou jeton JWT.
- Servir un pipeline scikit-learn entraîné, avec validation, versionnement et tests.
:::

## 1. Première API

```python
# main.py
from fastapi import FastAPI

app = FastAPI(title="API Démo", version="1.0.0")

@app.get("/sante")
def sante():
    return {"statut": "ok"}                       # dict → JSON automatiquement

@app.get("/produits/{produit_id}")
def lire_produit(produit_id: int, details: bool = False):
    # produit_id : paramètre de CHEMIN (converti et validé en int)
    # details    : paramètre de REQUÊTE optionnel (?details=true)
    return {"id": produit_id, "details": details}
```

```bash
pip install "fastapi[standard]"
fastapi dev main.py                # ou : uvicorn main:app --reload
# http://127.0.0.1:8000/docs   → documentation interactive (Swagger UI)
```

Appeler `/produits/abc` renvoie automatiquement une erreur **422** expliquant que `produit_id` doit être un entier : les **annotations de type** Python servent à la conversion, à la validation et à la documentation.

## 2. Valider les corps avec Pydantic

```python
from pydantic import BaseModel, Field
from typing import Literal

class Logement(BaseModel):
    surface: float = Field(gt=0, le=1000, description="Surface en m²")
    pieces: int = Field(ge=1, le=20)
    ville: Literal["Paris", "Lyon", "Marseille", "Bordeaux"]
    balcon: bool = False                         # champ optionnel avec valeur par défaut

class Estimation(BaseModel):
    prix_estime: float
    modele: str

@app.post("/v1/estimations", response_model=Estimation, status_code=201)
def estimer(logement: Logement):
    prix = 3500 * logement.surface + 8000 * logement.pieces   # (modèle factice pour l'instant)
    return Estimation(prix_estime=round(prix, -2), modele="v0-regle")
```

Une requête avec `"surface": -12` ou `"ville": "Tokyo"` reçoit une **422** détaillant le champ fautif — sans une ligne de validation écrite à la main. `response_model` filtre et documente la réponse (utile pour ne jamais renvoyer un champ interne par erreur).

::: tip Pourquoi c'est précieux en ML
La plupart des incidents d'un modèle en production viennent d'**entrées inattendues** : unité différente, catégorie inconnue, valeur manquante. Valider à l'entrée de l'API transforme ces bugs silencieux (prédictions absurdes) en erreurs explicites.
:::

## 3. Erreurs et dépendances

```python
from fastapi import HTTPException, Depends, status

FAUX_STOCK = {1: {"nom": "clavier", "stock": 3}}

@app.get("/produits/{produit_id}/stock")
def stock(produit_id: int):
    produit = FAUX_STOCK.get(produit_id)
    if produit is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Produit inconnu")
    return {"stock": produit["stock"]}

def pagination(page: int = 1, taille: int = 20):
    if taille > 100:
        raise HTTPException(400, "taille maximale : 100")
    return {"offset": (page - 1) * taille, "limit": taille}

@app.get("/produits")
def lister(p: dict = Depends(pagination)):       # dépendance réutilisable
    return {"pagination": p, "items": []}
```

Le système de **dépendances** (`Depends`) factorise ce qui se répète : pagination, connexion à la base, utilisateur courant, vérification de clé d'API.

## 4. Authentification

### Clé d'API (service à service, usage simple)

```python
import os, secrets
from fastapi.security import APIKeyHeader

api_key_header = APIKeyHeader(name="X-API-Key")

def verifier_cle(cle: str = Depends(api_key_header)):
    attendue = os.environ["API_KEY"]                   # jamais en dur dans le code
    if not secrets.compare_digest(cle, attendue):      # comparaison à temps constant
        raise HTTPException(status_code=401, detail="Clé d'API invalide")

@app.post("/v1/estimations", dependencies=[Depends(verifier_cle)])
def estimer_protege(logement: Logement): ...
```

### Jetons JWT (utilisateurs)

Le flux classique **OAuth2 « password »** : l'utilisateur envoie identifiant et mot de passe à `/token`, reçoit un **JWT** signé (durée de vie courte), puis l'envoie dans `Authorization: Bearer <jeton>` à chaque requête.

| Élément d'un JWT | Contenu |
|---|---|
| en-tête | algorithme de signature (HS256, RS256) |
| charge utile (*payload*) | `sub` (utilisateur), `exp` (expiration), rôles… — **lisible par tous** (base64) |
| signature | prouve que le serveur a émis le jeton et qu'il n'a pas été modifié |

::: warn Ce qu'un JWT n'est pas
Un JWT est **signé**, pas **chiffré** : n'y mets jamais de donnée secrète. Toujours en **HTTPS**. Mots de passe stockés **hachés** (bcrypt, Argon2), jamais en clair. Les expirations courtes limitent l'impact d'un jeton volé.
:::

## 5. Servir un modèle de ML

```python
# serve.py
from contextlib import asynccontextmanager
import joblib, pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Literal

MODELE = {}

@asynccontextmanager
async def lifespan(app: FastAPI):
    MODELE["pipe"] = joblib.load("models/prix_v2.joblib")   # chargé UNE fois au démarrage
    MODELE["version"] = "prix-v2.3"
    yield
    MODELE.clear()

app = FastAPI(title="API d'estimation", lifespan=lifespan)

class Logement(BaseModel):
    surface: float = Field(gt=0, le=1000)
    pieces: int = Field(ge=1, le=20)
    ville: Literal["Paris", "Lyon", "Marseille", "Bordeaux"]

class Estimation(BaseModel):
    prix_estime: float
    modele: str

@app.post("/v1/estimations", response_model=list[Estimation])
def estimer(logements: list[Logement]):                    # prédiction par lot
    X = pd.DataFrame([l.model_dump() for l in logements])  # mêmes colonnes qu'à l'entraînement
    y = MODELE["pipe"].predict(X)
    return [Estimation(prix_estime=float(v), modele=MODELE["version"]) for v in y]
```

::: warn Les pièges du service de modèle
- **Charger le modèle à chaque requête** : des centaines de millisecondes perdues, voire des secondes. Le charger une fois (`lifespan`).
- **Prétraitement différent** entre entraînement et production (*training-serving skew*) : sauvegarder le **Pipeline complet** (imputation, encodage, scaler, modèle), pas seulement le modèle.
- **Version des bibliothèques** : un fichier joblib/pickle n'est fiable qu'avec la même version de scikit-learn → épingler les versions (et conteneuriser).
- **Pickle exécute du code** au chargement : ne jamais charger un fichier de modèle d'origine inconnue.
- Renvoyer la **version du modèle** dans chaque réponse et journaliser entrées/sorties (pour le monitoring, cours MLOps).
:::

::: info Lot ou une par une ?
La route accepte une **liste** de logements et renvoie une liste d'estimations (`response_model=list[Estimation]`). Prédire par lot est bien plus efficace (vectorisation) qu'un appel HTTP par logement.
:::

## 6. Tester l'API

```python
# test_api.py — lancer avec : pytest -q
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_sante():
    r = client.get("/sante")
    assert r.status_code == 200 and r.json() == {"statut": "ok"}

def test_estimation_valide():
    r = client.post("/v1/estimations", json={"surface": 50, "pieces": 2, "ville": "Lyon"})
    assert r.status_code == 201
    assert r.json()["prix_estime"] > 0

def test_surface_negative_refusee():
    r = client.post("/v1/estimations", json={"surface": -5, "pieces": 2, "ville": "Lyon"})
    assert r.status_code == 422
```

## 7. Déployer

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4   # plusieurs processus
```

En production : conteneur Docker (cours Docker), plusieurs *workers*, un reverse proxy (HTTPS, limites de débit), une route `/sante` pour l'orchestrateur, des journaux structurés, et des tests dans la CI.

::: quiz Quiz 2.1 — Validation
Un client envoie `{"surface": "cinquante", "pieces": 2, "ville": "Lyon"}` à une route dont le corps est `Logement`. Que se passe-t-il ?
- [ ] La fonction reçoit surface = "cinquante" et plante
- [x] FastAPI répond 422 avec le détail de l'erreur, sans appeler la fonction
- [ ] FastAPI répond 500
> Pydantic tente de convertir "cinquante" en float, échoue, et FastAPI renvoie une 422 décrivant le champ et l'erreur. La fonction n'est jamais exécutée avec des données invalides. Une 500 signalerait une erreur du serveur, ce qui n'est pas le cas.
:::

::: quiz Quiz 2.2 — Servir un modèle
Les prédictions en production sont absurdes alors que le modèle était excellent en validation. Les entrées semblent correctes. Quelle cause est la plus probable ?
- [ ] Le serveur est trop lent
- [x] Le prétraitement en production diffère de celui de l'entraînement (scaler non appliqué, colonnes dans un autre ordre, encodage différent)
- [ ] FastAPI arrondit les nombres
> C'est le training-serving skew. Sauvegarder et charger le Pipeline scikit-learn complet (prétraitement + modèle) et construire le DataFrame avec les mêmes noms de colonnes élimine la plupart de ces écarts.
:::

::: exo Exercice 1 — Écrire une route
Écris une route `GET /v1/villes/{ville}/stats` qui renvoie le prix moyen et le nombre d'annonces d'une ville à partir d'un dictionnaire en mémoire, avec : 404 si la ville est inconnue, un paramètre optionnel `pieces_min` (entier ≥ 1), et un modèle de réponse Pydantic.
?? Voir la solution
```python
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

app = FastAPI()
ANNONCES = {"lyon": [(250000, 3), (180000, 2), (320000, 4)]}   # (prix, pièces)

class Stats(BaseModel):
    ville: str
    prix_moyen: float
    nb_annonces: int

@app.get("/v1/villes/{ville}/stats", response_model=Stats)
def stats(ville: str, pieces_min: int = Query(default=1, ge=1)):
    annonces = ANNONCES.get(ville.lower())
    if annonces is None:
        raise HTTPException(404, f"Ville inconnue : {ville}")
    retenues = [p for p, n in annonces if n >= pieces_min]
    if not retenues:
        return Stats(ville=ville, prix_moyen=0, nb_annonces=0)
    return Stats(ville=ville, prix_moyen=sum(retenues) / len(retenues), nb_annonces=len(retenues))
```
Un `pieces_min=0` est refusé automatiquement en 422 grâce à `ge=1`.
:::

::: exo Exercice 2 — Revue de code
Que reprocherais-tu à ce code ?
```python
@app.get("/predict")
def predict(surface: float, ville: str):
    model = joblib.load("model.pkl")
    return {"prix": model.predict([[surface, ville]])[0]}
```
?? Voir la solution
(1) `GET` pour une action de calcul avec des données métier en paramètres d'URL : préférer `POST /v1/estimations` avec un corps validé. (2) Le modèle est **rechargé à chaque requête**. (3) Aucune validation : surface négative, ville inconnue passent. (4) `[[surface, ville]]` : un tableau sans noms de colonnes, qui suppose l'ordre et l'encodage — risque de *training-serving skew* ; passer un DataFrame au **Pipeline** complet. (5) Pas de version du modèle dans la réponse. (6) `predict` renvoie un type NumPy (`numpy.float64`) : le convertir en `float`. (7) Pas d'authentification ni de route versionnée.
:::

::: culture Culture & histoire
- **2017** — Samuel Colvin crée **Pydantic** (validation par annotations de type) ; **2023** — Pydantic v2, réécrit en Rust, beaucoup plus rapide.
- **2018** — Sebastián Ramírez publie **FastAPI**, construit sur **Starlette** (serveur ASGI asynchrone) et Pydantic ; il devient en quelques années l'un des frameworks web Python les plus utilisés, notamment pour servir des modèles de ML.
- **2011–2015** — la spécification **Swagger**, renommée **OpenAPI** en 2016, standardise la description d'API REST : FastAPI la génère automatiquement.
- **2015** — RFC 7519 : le format **JWT**.
- [Documentation FastAPI (FR)](https://fastapi.tiangolo.com/fr/)
- [Documentation Pydantic](https://docs.pydantic.dev/)
- [OWASP API Security Top 10](https://owasp.org/API-Security/)
:::

## Synthèse

::: note À retenir
- FastAPI : les **annotations de type** donnent conversion, validation et documentation (`/docs`).
- Corps validés par **Pydantic** (`Field(gt=…)`, `Literal`) → 422 automatique ; `response_model` filtre la sortie.
- `HTTPException` pour les erreurs, `Depends` pour factoriser (pagination, auth, base).
- Clé d'API (service) ou JWT (utilisateurs) ; secrets dans l'environnement ; HTTPS ; JWT signé ≠ chiffré.
- Modèle : chargé **une fois** (`lifespan`), **Pipeline complet**, versions épinglées, version renvoyée, prédiction par lot.
- Tests avec `TestClient` ; déploiement conteneurisé avec plusieurs workers.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/api/Index API|Index API]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/api/md/0-http-rest|HTTP et conception d'une API REST]]
- **Mise en production** : [[Cours/mlops/md/1-deploiement-monitoring|Déployer et surveiller un modèle]] · [[Cours/tests/md/0-pytest|Tester avec pytest]]
