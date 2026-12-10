---
title: Documentation — schémas Mermaid, ADR et documentation d'API
subtitle: Dessiner l'architecture en texte versionné, tracer les décisions, et documenter une API avec OpenAPI.
domains: DATA, IA
tags: documentation, Mermaid, diagrammes en texte, flowchart, diagramme de séquence, diagramme entité-association, modèle C4, ADR, Architecture Decision Record, MADR, OpenAPI, Swagger UI, ReDoc, FastAPI, Pydantic, code-first, design-first, CHANGELOG, Keep a Changelog, CONTRIBUTING
niveau: Intermédiaire
duree: 70 min
objectifs: Écrire des diagrammes Mermaid (flux, séquence, entité-association) versionnés avec le code ; structurer les vues d'architecture avec le modèle C4 ; rédiger et faire vivre des ADR ; produire une documentation OpenAPI riche avec FastAPI (descriptions, exemples, réponses d'erreur) ; tenir un CHANGELOG et un CONTRIBUTING.
---

::: goal Prérequis
- [[Cours/documentation/md/0-readme-docstrings-generation|Module 1]] : README, docstrings, documentation générée.
- [[Cours/api/Index API|APIs REST & FastAPI]] pour la dernière partie.
:::

## 1. Des schémas en texte : Mermaid

Un schéma dessiné dans un outil graphique et exporté en PNG est **périmé** dès la première modification : personne ne retrouve le fichier source, et les différences sont impossibles à relire. Les **diagrammes en texte** (*diagrams as code*) se versionnent avec Git, se relisent en revue de code et se mettent à jour dans la même PR que le code.

**Mermaid** est le format le plus répandu : GitHub, GitLab, Obsidian, Notion et MkDocs Material le dessinent directement à partir d'un bloc de code ` ```mermaid `. (Dans ce portail, les blocs Mermaid s'affichent en texte brut ; ouvre le fichier dans Obsidian ou sur GitHub pour les voir dessinés.)

### Diagramme de flux : un pipeline de données

```mermaid
flowchart LR
    A[(PostgreSQL<br/>ventes)] -->|extraction nocturne| B[Airflow : extract]
    S3[(S3 : logs web)] --> B
    B --> C{Contrôles qualité}
    C -->|OK| D[dbt : transformations]
    C -->|échec| E[Alerte Slack]
    D --> F[(Entrepôt<br/>tables marts)]
    F --> G[Tableau de bord]
    F --> H[Entraînement du modèle]
```

Syntaxe : `flowchart LR` (gauche → droite ; `TD` de haut en bas), des nœuds `A[texte]` (rectangle), `B{texte}` (losange de décision), `C[(texte)]` (base de données), et des flèches `-->` avec étiquette facultative `-->|texte|`.

### Diagramme de séquence : un appel d'API

```mermaid
sequenceDiagram
    autonumber
    participant C as Client (web)
    participant A as API FastAPI
    participant R as Redis (cache)
    participant M as Modèle
    C->>A: POST /predict {client_id: 42}
    A->>R: GET features:42
    alt features en cache
        R-->>A: features
    else absentes
        A->>A: calcul des features
        A->>R: SET features:42 (TTL 1 h)
    end
    A->>M: predict_proba(features)
    M-->>A: 0.73
    A-->>C: 200 {proba_churn: 0.73}
```

### Diagramme entité-association : un schéma de données

```mermaid
erDiagram
    CLIENT ||--o{ COMMANDE : passe
    COMMANDE ||--|{ LIGNE_COMMANDE : contient
    PRODUIT ||--o{ LIGNE_COMMANDE : "apparaît dans"
    CLIENT {
        int id PK
        string email
        date date_inscription
    }
    COMMANDE {
        int id PK
        int client_id FK
        datetime date
    }
```

Les cardinalités se lisent avec la notation « pied de corbeau » : `||` exactement un, `o{` zéro ou plusieurs, `|{` un ou plusieurs (voir le cours UML pour la modélisation elle-même).

### Le modèle C4

Pour l'architecture, le **modèle C4** (Simon Brown) propose quatre niveaux de zoom, comme une carte : on choisit le niveau selon le public.

| Niveau | Montre | Public |
| --- | --- | --- |
| 1. **Contexte** | le système, ses utilisateurs et les systèmes externes | tout le monde, y compris le métier |
| 2. **Conteneurs** | les applications et stockages déployables (API, base, job, front) et leurs échanges | équipe technique, exploitation |
| 3. **Composants** | les grands blocs à l'intérieur d'un conteneur | développeurs |
| 4. **Code** | classes, tables | rarement dessiné à la main (généré si besoin) |

Les niveaux 1 et 2 suffisent dans la plupart des projets ; ce sont eux qui manquent le plus souvent.

## 2. Tracer les décisions : les ADR

Six mois après un choix (« pourquoi Parquet et pas Delta Lake ? », « pourquoi un batch et pas une API ? »), plus personne ne se souvient des raisons, et l'on risque de refaire le débat ou d'annuler une décision justifiée. Un **ADR** (*Architecture Decision Record*, Michael Nygard, 2011) est un court fichier Markdown, **numéroté** et **versionné** dans le dépôt (`docs/adr/`), qui consigne **une** décision importante.

```markdown
# ADR 0004 — Stocker les données intermédiaires en Parquet partitionné

- Statut : accepté
- Date : 2026-03-15
- Décideurs : équipe data (Alice, Bob, Chloé)

## Contexte
Les CSV intermédiaires (40 Go/jour) ralentissent les jobs (lecture complète, types perdus)
et coûtent cher en stockage S3. Les requêtes filtrent presque toujours par date et par pays.

## Options envisagées
1. CSV compressé (gzip) : simple, mais lecture séquentielle et types perdus.
2. Parquet partitionné par `date` et `pays` : colonnes, compression, types conservés.
3. Delta Lake : transactions ACID et voyage dans le temps, mais une dépendance de plus
   et une équipe qui ne le connaît pas encore.

## Décision
Option 2, Parquet partitionné par `date` puis `pays`, compression zstd.

## Conséquences
+ Lectures 8 à 10 fois plus rapides sur les requêtes filtrées (mesure sur une semaine de données).
+ Stockage divisé par environ 6.
− Pas de mise à jour transactionnelle : une réécriture de partition doit être atomique côté job.
− À réévaluer si l'on a besoin de corrections fréquentes (Delta Lake ou Iceberg) : voir ADR futur.
```

| Règle | Pourquoi |
| --- | --- |
| un ADR par décision, court (une page) | il doit se lire en 2 minutes |
| **ne jamais réécrire** un ADR accepté | on en crée un nouveau qui le **remplace** (statut « remplacé par ADR 0009 ») : l'historique du raisonnement est conservé |
| écrire les **options rejetées** et pourquoi | évite de rouvrir le débat sans élément nouveau |
| écrire les conséquences **négatives** | une décision sans inconvénient est une décision mal analysée |
| proposer l'ADR dans une **PR** | la discussion de revue fait partie de la décision |

Le gabarit **MADR** (*Markdown Any Decision Records*) est une variante plus détaillée (critères de décision, avantages et inconvénients par option). L'ADR complète le schéma C4 : le schéma montre **ce qui est**, l'ADR explique **pourquoi**.

## 3. Documenter une API : OpenAPI

**OpenAPI** (anciennement Swagger) est le standard de description des API REST : un document JSON ou YAML qui liste les routes, paramètres, corps de requête, réponses et schémas de données. À partir de lui, on obtient une documentation interactive (**Swagger UI**, **ReDoc**), des clients générés dans de nombreux langages, des tests de contrat et des serveurs simulés (*mocks*).

Deux approches :

| Approche | Principe | Quand |
| --- | --- | --- |
| **code-first** | le framework **génère** la spécification à partir du code (FastAPI, à partir des annotations et des modèles Pydantic) | équipe qui possède à la fois l'API et ses clients |
| **design-first** | on écrit d'abord la spécification, validée avec les consommateurs, puis on code | API publique, plusieurs équipes, contrat à négocier avant le développement |

FastAPI produit automatiquement `/openapi.json`, Swagger UI sur `/docs` et ReDoc sur `/redoc`. La qualité de cette documentation dépend de ce qu'on lui **donne** :

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(
    title="API de scoring churn",
    version="1.3.0",
    description="Probabilité de départ d'un client à 30 jours. Modèle `churn-v3` (AUC 0,87 sur le test de mars 2026).",
)

class Features(BaseModel):
    anciennete_mois: int = Field(ge=0, le=600, description="Ancienneté du contrat, en mois.", examples=[18])
    panier_moyen: float = Field(ge=0, description="Panier moyen des 90 derniers jours, en euros TTC.", examples=[54.5])
    nb_reclamations: int = Field(default=0, ge=0, description="Réclamations ouvertes sur 12 mois.")

class Prediction(BaseModel):
    proba_churn: float = Field(ge=0, le=1, description="Probabilité de départ à 30 jours.")
    version_modele: str = Field(examples=["churn-v3"])

class Erreur(BaseModel):
    detail: str

@app.post(
    "/predict",
    response_model=Prediction,
    summary="Prédire le churn d'un client",
    tags=["scoring"],
    responses={422: {"description": "Features invalides (bornes, types)."},
               503: {"model": Erreur, "description": "Modèle indisponible (rechargement en cours)."}},
)
def predire(features: Features) -> Prediction:
    """Calcule la probabilité de départ d'un client.

    Le score est **déterministe** pour des features identiques. Au-delà de 0,6,
    l'équipe CRM déclenche une relance (voir ADR 0007).
    """
    if features.nb_reclamations > 50:
        raise HTTPException(status_code=503, detail="Modèle indisponible")
    p = min(1.0, 0.1 + 0.02 * features.nb_reclamations + 0.004 * max(0, 24 - features.anciennete_mois))
    return Prediction(proba_churn=round(p, 3), version_modele="churn-v3")

# Le schéma OpenAPI est un simple dictionnaire : on peut le versionner, le comparer, le valider en CI
schema = app.openapi()
print(schema["openapi"], schema["info"]["title"], list(schema["paths"]))
print(schema["components"]["schemas"]["Features"]["properties"]["panier_moyen"]["description"])
```

| Élément | Effet dans la documentation |
| --- | --- |
| `title`, `version`, `description` de l'application | en-tête de la page `/docs` |
| `Field(description=…, examples=…, ge=…, le=…)` | description de chaque champ, exemple pré-rempli, contraintes affichées **et** vérifiées |
| `summary`, `tags`, docstring de la route | titre, regroupement et description longue (Markdown) de la route |
| `responses={…}` | documente les erreurs, et pas seulement le cas nominal |
| `version` de l'API | à incrémenter selon SemVer ; une rupture de contrat impose une nouvelle version (`/v2/…`) |

::: tip Tester le contrat
On peut **exporter** `app.openapi()` dans un fichier `openapi.json` versionné, et faire échouer la CI si une PR modifie le schéma de façon **incompatible** (champ supprimé ou rendu obligatoire, type changé) sans changer de version majeure. Des outils comme `oasdiff` comparent deux spécifications et signalent les ruptures.
:::

## 4. CHANGELOG et CONTRIBUTING

Le **CHANGELOG** raconte aux **utilisateurs** ce qui change d'une version à l'autre. Le format **Keep a Changelog** est le plus courant :

```markdown
# Changelog
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; versions : SemVer.

## [Non publié]
### Ajouté
- Route `GET /clients/{id}/explication` (valeurs SHAP des 5 features principales).

## [1.3.0] - 2026-03-15
### Modifié
- Modèle `churn-v3` (AUC 0,84 → 0,87).
### Corrigé
- Division par zéro du panier moyen pour les clients sans commande (#142).
### Déprécié
- Champ `score` : utiliser `proba_churn` ; suppression prévue en 2.0.0.
```

Le **CONTRIBUTING.md** explique aux **contributeurs** comment participer : installation de l'environnement de développement, lancement des tests, conventions de branche et de commit, processus de revue, où poser ses questions. GitHub l'affiche automatiquement lors de l'ouverture d'une PR.

::: quiz Quiz 2.1 — ADR
Un ADR accepté il y a un an a choisi Airflow ; l'équipe migre aujourd'hui vers Dagster. Que faire de l'ancien ADR ?

- [ ] Le supprimer, il est obsolète
- [ ] Le réécrire pour qu'il décrive Dagster
- [x] Le conserver, passer son statut à « remplacé par ADR 0012 », et écrire l'ADR 0012 qui explique la migration
- [ ] Ne rien faire
  > Les ADR forment un **journal** : on ne réécrit pas l'histoire. Le lecteur futur doit comprendre pourquoi Airflow avait été choisi **et** pourquoi on l'a quitté, pour ne pas refaire les mêmes erreurs.
:::

::: quiz Quiz 2.2 — Mermaid
Dans `flowchart LR`, que représente `C{Contrôles qualité}` ?

- [ ] Une base de données
- [x] Un nœud de décision (losange)
- [ ] Un sous-graphe
- [ ] Un commentaire
  > Les crochets définissent la forme : `[ ]` rectangle, `{ }` losange de décision, `[( )]` cylindre (base de données), `(( ))` cercle. `LR` signifie « de gauche à droite ».
:::

::: quiz Quiz 2.3 — OpenAPI
Que gagne-t-on en déclarant `panier_moyen: float = Field(ge=0, description="…", examples=[54.5])` dans un modèle Pydantic utilisé par FastAPI ?

- [ ] Uniquement un commentaire pour les développeurs
- [x] La contrainte est **vérifiée** à chaque requête (erreur 422 sinon) **et** apparaît, avec la description et l'exemple, dans la documentation OpenAPI
- [ ] Une conversion automatique en euros
- [ ] Rien tant qu'on n'a pas écrit le fichier YAML à la main
  > En approche code-first, la même déclaration sert à la **validation** et à la **documentation** : les deux ne peuvent pas diverger. C'est le principal argument de FastAPI.
:::

::: exo Exercice 2 — Documenter un petit système
Ton projet comprend : un job Airflow qui lit des CSV déposés sur S3, les valide, les convertit en Parquet, entraîne chaque semaine un modèle de prévision des ventes, et une API FastAPI qui sert les prévisions à un tableau de bord.

1. Écris le diagramme Mermaid de **niveau conteneurs** (C4 niveau 2).
2. Écris l'ADR « Prévisions servies par API plutôt qu'en table » en 10 lignes maximum, avec au moins une conséquence négative.
?? Voir la solution
```mermaid
flowchart LR
    U([Analyste ventes]) -->|consulte| TB[Tableau de bord<br/>Superset]
    TB -->|HTTPS / JSON| API[API prévisions<br/>FastAPI]
    API -->|lit le modèle| REG[(Registre de modèles<br/>MLflow)]
    API -->|lit l'historique récent| DL[(Data lake S3<br/>Parquet)]
    SRC[Systèmes de caisse] -->|dépôt CSV quotidien| RAW[(S3 : brut)]
    AF[Airflow<br/>DAG ingestion + entraînement] -->|lit| RAW
    AF -->|écrit Parquet| DL
    AF -->|publie le modèle hebdo| REG
```

```markdown
# ADR 0003 — Servir les prévisions par API plutôt que par table précalculée
Statut : accepté (2026-03-15)
Contexte : le tableau de bord doit afficher des prévisions pour des combinaisons magasin × produit ×
horizon choisies à la volée (≈ 2 M combinaisons possibles, < 1 % consultées).
Décision : API FastAPI qui calcule à la demande, avec un cache de 24 h.
Conséquences :
+ pas de précalcul massif inutile ; nouvelles combinaisons disponibles immédiatement.
− une dépendance en ligne : si l'API tombe, le tableau de bord n'a plus de prévisions
  (mitigation : cache, message de dégradation) ; latence à surveiller (SLO p95 < 300 ms).
Alternative rejetée : table complète recalculée chaque semaine (coût, 99 % jamais lus).
```

Le schéma montre **qui parle à qui** et par quel moyen (protocole, format), au niveau des éléments **déployables**. L'ADR explique un choix que le schéma ne peut pas justifier à lui seul, avec son prix.
:::

::: culture Repères
- **2011** : Michael Nygard publie *Documenting Architecture Decisions*, qui lance les ADR. **2014** : Knut Sveidqvist crée **Mermaid** ; GitHub le rend nativement en 2022.
- **2011** : Swagger est créé chez Wordnik (Tony Tam) ; en **2015**, la spécification est donnée à la Linux Foundation et devient **OpenAPI** (3.0 en 2017, 3.1 en 2021, alignée sur JSON Schema).
- Le **modèle C4** est élaboré par Simon Brown entre 2006 et 2011 lors de ses formations à l'architecture, puis popularisé par le site c4model.com (2018).

Ressources : [Documentation Mermaid](https://mermaid.js.org/), [Mermaid Live Editor](https://mermaid.live/), [Modèle C4](https://c4model.com/), [ADR (adr.github.io)](https://adr.github.io/), [MADR](https://adr.github.io/madr/), [Spécification OpenAPI](https://spec.openapis.org/oas/latest.html), [FastAPI : métadonnées et docs](https://fastapi.tiangolo.com/fr/tutorial/metadata/), [Keep a Changelog (FR)](https://keepachangelog.com/fr/1.1.0/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Diagrammes en texte | Mermaid versionné avec le code, relu en PR ; flowchart, séquence, entité-association |
| C4 | contexte, conteneurs, composants, code ; les niveaux 1 et 2 sont les plus utiles |
| ADR | une décision par fichier : contexte, options, décision, conséquences (+ et −) ; jamais réécrit, remplacé |
| OpenAPI | standard de description des API ; FastAPI génère `/openapi.json`, `/docs`, `/redoc` ; descriptions, exemples, contraintes et erreurs |
| Contrat | versionner le schéma, détecter les ruptures en CI, SemVer |
| CHANGELOG, CONTRIBUTING | pour les utilisateurs (Keep a Changelog) et pour les contributeurs |

## 🔗 Voir aussi

- **Matière** : [[Cours/documentation/Index Documentation|Index Documentation technique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/documentation/md/0-readme-docstrings-generation|README, docstrings et documentation générée]]
- **Liens** : [[Cours/api/Index API|APIs REST & FastAPI]] · [[Cours/architecture-logicielle/Index Architecture logicielle|Architecture logicielle]] · [[Cours/uml/Index UML|UML]] · [[Cours/revue-de-code/Index Revue de code|Revue de code]]
