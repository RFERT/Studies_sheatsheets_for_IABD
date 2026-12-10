---
title: UML — séquence, activité et du modèle au schéma de données
subtitle: Décrire les interactions et les processus, puis transformer un modèle conceptuel en tables SQL correctes.
domains: DATA, IA
tags: UML, diagramme de séquence, ligne de vie, message synchrone, message asynchrone, fragments combinés, alt, opt, loop, diagramme d'activité, décision, fork, join, couloirs, MCD, MLD, Merise, cardinalités, règles de passage, clé étrangère, table d'association, héritage en base, normalisation, formes normales, PlantUML, Mermaid
niveau: Intermédiaire
duree: 80 min
objectifs: Lire et écrire un diagramme de séquence (messages synchrones et asynchrones, fragments alt/opt/loop) et un diagramme d'activité (décisions, parallélisme, couloirs) ; passer d'un modèle conceptuel (classes ou MCD) à un schéma relationnel avec les règles de passage ; choisir une stratégie pour l'héritage ; vérifier la normalisation ; écrire ces diagrammes en PlantUML ou Mermaid.
---

::: goal Prérequis
- [[Cours/uml/md/0-cas-utilisation-classes|Module 1]] : cas d'utilisation et diagrammes de classes.
- [[Cours/sql/Index SQL|SQL]] : tables, clés primaires et étrangères, jointures.
:::

## 1. Le diagramme de séquence

Il montre, pour **un scénario précis**, les **messages** échangés entre participants **dans l'ordre chronologique** (le temps s'écoule de haut en bas).

```text
 Analyste        API              Cache          Modèle          Base
    │  GET /score/42 │               │               │              │
    │───────────────►│ get(42)       │               │              │
    │                │──────────────►│               │              │
    │                │◄ ─ ─ absent ─ │               │              │
    │                │ SELECT features WHERE id=42   │              │
    │                │─────────────────────────────────────────────►│
    │                │◄ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ features │
    │                │ predict(features)             │              │
    │                │──────────────────────────────►│              │
    │                │◄ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ 0.73 │              │
    │                │set(42, 0.73) ▷│ (asynchrone)  │              │
    │◄ ─ 200 {0.73} ─│               │               │              │
```

| Élément | Notation | Sens |
| --- | --- | --- |
| **ligne de vie** | participant + trait vertical pointillé | un objet ou un système qui participe |
| **message synchrone** | flèche pleine, pointe pleine | l'appelant **attend** la réponse |
| **message asynchrone** | flèche à pointe ouverte | l'appelant **n'attend pas** (file de messages, événement) |
| **retour** | flèche pointillée | réponse d'un appel synchrone |
| **activation** | rectangle fin sur la ligne de vie | période pendant laquelle le participant travaille |
| **fragment combiné** | cadre étiqueté | `alt` (si/sinon), `opt` (optionnel), `loop` (répétition), `par` (en parallèle) |

Le diagramme de séquence est idéal pour **concevoir une API** ou **expliquer un bug** d'intégration : il révèle les appels en cascade, les allers-retours superflus (requêtes N+1) et les points de défaillance (que se passe-t-il si la base ne répond pas ?).

En **PlantUML** (texte rendu en image par un serveur ou une extension VS Code) :

```text
@startuml
actor Analyste
participant API
database Redis
participant Modele
Analyste -> API : GET /score/42
API -> Redis : get(42)
alt score en cache
  Redis --> API : 0.73
else absent
  API -> Modele : predict(features)
  Modele --> API : 0.73
  API ->> Redis : set(42, 0.73)
end
API --> Analyste : 200 {"score": 0.73}
@enduml
```

(La syntaxe Mermaid `sequenceDiagram` est présentée dans le cours Documentation technique.)

## 2. Le diagramme d'activité

Il décrit un **processus** : un enchaînement d'actions, avec décisions, boucles et parallélisme. C'est le « logigramme » d'UML, adapté aux processus métier et aux **pipelines de données**.

```text
        ● début
        │
   [Extraire les ventes du jour]
        │
        ◇── données vides ? ──oui──► [Alerter l'équipe] ──► ◉ fin
        │ non
   ═════╪═════  fork (parallélisme)
   │          │
 [Valider   [Calculer les
  le schéma]  features]
   │          │
   ═════╪═════  join (attendre les deux branches)
        │
   [Charger dans l'entrepôt]
        │
        ◉ fin
```

| Élément | Notation | Sens |
| --- | --- | --- |
| nœud initial / final | ● / ◉ | début et fin du processus |
| action | rectangle arrondi | une étape |
| décision / fusion | losange | branchement selon une condition `[garde]`, puis regroupement |
| fork / join | barre épaisse | départ de branches **parallèles** / attente de **toutes** les branches |
| couloirs (*swimlanes*) | colonnes | qui réalise quelle action (métier, système, équipe) |

Un DAG Airflow (voir le cours Airflow) est un diagramme d'activité exécutable : les tâches sont les actions, les dépendances les flèches, et les tâches parallèles correspondent au fork/join.

## 3. Du modèle conceptuel au schéma relationnel

La modélisation des données suit trois niveaux (hérités de la méthode française **Merise**) :

| Niveau | Contenu | Outil |
| --- | --- | --- |
| **conceptuel** (MCD, ou diagramme de classes) | entités, associations, cardinalités : le **sens métier**, sans technique | Merise, UML, diagramme entité-association |
| **logique** (MLD) | tables, colonnes, clés primaires et étrangères | règles de passage |
| **physique** (MPD) | types précis, index, partitions, contraintes du SGBD choisi | `CREATE TABLE` |

::: warn Cardinalités Merise et multiplicités UML : lecture inversée
En **UML**, la multiplicité se lit du côté **opposé** : `Client "1" ── "0..*" Commande` signifie qu'un client a de 0 à n commandes (le `0..*` est écrit près de `Commande`). En **Merise**, la cardinalité est écrite près de l'entité **qu'elle concerne** : `CLIENT (0,n) ── passer ── (1,1) COMMANDE` signifie qu'un client passe de 0 à n commandes, et qu'une commande est passée par exactement un client. Même information, places inversées : source classique d'erreurs.
:::

### Les règles de passage

| Association conceptuelle | Traduction relationnelle |
| --- | --- |
| **un-à-plusieurs** (Client 1 — 0..* Commande) | la table du côté « plusieurs » reçoit une **clé étrangère** : `commande.client_id → client.id` (`NOT NULL` si la multiplicité est `1`, nullable si `0..1`) |
| **plusieurs-à-plusieurs** (Étudiant * — * Cours) | une **table d'association** dont la clé primaire combine les deux clés étrangères : `inscription(etudiant_id, cours_id)`, plus les attributs propres au lien (date, progression) |
| **un-à-un** (Utilisateur 1 — 0..1 Profil) | clé étrangère **unique** du côté optionnel : `profil.utilisateur_id UNIQUE` |
| **composition** (Commande ◆ Ligne) | clé étrangère avec `ON DELETE CASCADE` ; souvent une clé primaire composée `(commande_id, numero_ligne)` |
| **héritage** (Client ▷ ClientPro) | trois stratégies, ci-dessous |

### Trois stratégies pour l'héritage

| Stratégie | Schéma | Avantages | Inconvénients |
| --- | --- | --- | --- |
| **table unique** (*single table*) | `client(id, email, type, siret NULL, remise NULL)` | une seule table, requêtes simples et rapides | colonnes souvent `NULL`, contraintes difficiles (`siret` obligatoire seulement pour les pros) |
| **une table par classe** (*joined*) | `client(id, email)` + `client_pro(id PK FK → client, siret, remise)` | normalisé, contraintes précises | jointures pour reconstituer un objet |
| **une table par classe concrète** | `client_particulier(...)` et `client_pro(...)`, chacune avec toutes les colonnes | pas de jointure | requêtes « tous les clients » par `UNION`, unicité des identifiants à gérer |

### Mise en pratique, vérifiée avec SQLite

```python
import sqlite3

ddl = """
PRAGMA foreign_keys = ON;                                  -- SQLite : clés étrangères à activer explicitement

CREATE TABLE client (
    id               INTEGER PRIMARY KEY,
    email            TEXT NOT NULL UNIQUE,
    date_inscription TEXT NOT NULL
);
CREATE TABLE client_pro (                                  -- héritage « une table par classe »
    id     INTEGER PRIMARY KEY REFERENCES client(id) ON DELETE CASCADE,
    siret  TEXT NOT NULL UNIQUE CHECK (length(siret) = 14),
    remise REAL NOT NULL DEFAULT 0.1 CHECK (remise BETWEEN 0 AND 0.5)
);
CREATE TABLE commande (                                    -- 1 client ── 0..* commandes
    id        INTEGER PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES client(id),
    date      TEXT NOT NULL
);
CREATE TABLE ligne_commande (                              -- composition : disparaît avec la commande
    commande_id   INTEGER NOT NULL REFERENCES commande(id) ON DELETE CASCADE,
    numero        INTEGER NOT NULL,
    produit       TEXT NOT NULL,
    quantite      INTEGER NOT NULL CHECK (quantite > 0),
    prix_unitaire REAL NOT NULL CHECK (prix_unitaire >= 0),
    PRIMARY KEY (commande_id, numero)
);
"""
db = sqlite3.connect(":memory:")
db.executescript(ddl)
db.execute("INSERT INTO client VALUES (1, 'achat@societe.fr', '2024-09-01')")
db.execute("INSERT INTO client_pro VALUES (1, '12345678900011', 0.15)")
db.execute("INSERT INTO commande VALUES (10, 1, '2026-03-02')")
db.executemany("INSERT INTO ligne_commande VALUES (10, ?, ?, ?, ?)", [(1, "clavier", 3, 49.9), (2, "souris", 1, 19.5)])

print(db.execute("""
    SELECT c.email, p.remise, SUM(l.quantite * l.prix_unitaire) AS total_ht
    FROM client c JOIN client_pro p USING (id)
    JOIN commande o ON o.client_id = c.id
    JOIN ligne_commande l ON l.commande_id = o.id
    GROUP BY c.id
""").fetchall())

for requete in ["INSERT INTO commande VALUES (11, 99, '2026-03-03')",          # client inexistant
                "INSERT INTO ligne_commande VALUES (10, 3, 'écran', 0, 189)"]:  # quantité nulle
    try:
        db.execute(requete)
    except sqlite3.IntegrityError as e:
        print("refusé :", e)

db.execute("DELETE FROM commande WHERE id = 10")
print("lignes restantes :", db.execute("SELECT COUNT(*) FROM ligne_commande").fetchone()[0])   # 0 : cascade
```

Les contraintes (`NOT NULL`, `UNIQUE`, `CHECK`, clés étrangères) **traduisent** les multiplicités et les règles métier du modèle : la base refuse elle-même les données incohérentes, quel que soit le programme qui écrit.

### Vérifier la normalisation

| Forme normale | Règle | Contre-exemple |
| --- | --- | --- |
| **1NF** | valeurs **atomiques**, pas de liste dans une colonne | `produits = "clavier, souris"` |
| **2NF** | 1NF + chaque attribut non clé dépend de **toute** la clé (cas des clés composées) | `ligne_commande(commande_id, numero, date_commande)` : la date ne dépend que de `commande_id` |
| **3NF** | 2NF + aucun attribut non clé ne dépend d'un **autre** attribut non clé | `client(id, code_postal, ville)` : la ville dépend du code postal (en simplifiant) |

Un modèle conceptuel bien construit (une classe par concept, associations explicites) donne naturellement un schéma en 3NF. En **analytique** (entrepôt de données), on **dénormalise** volontairement (schéma en étoile : une table de faits entourée de dimensions) pour accélérer les agrégations : c'est un choix conscient, pas un oubli (voir le cours Big Data).

::: quiz Quiz 2.1 — Séquence
Dans un diagramme de séquence, une flèche à **pointe ouverte** de l'API vers une file Kafka signifie :

- [ ] Un retour de fonction
- [x] Un message asynchrone : l'API n'attend pas de réponse pour continuer
- [ ] Un héritage
- [ ] Une erreur
  > La pointe pleine désigne un appel **synchrone** (l'appelant attend), la flèche pointillée un **retour**, et la pointe ouverte un message **asynchrone**, typique de la publication d'un événement.
:::

::: quiz Quiz 2.2 — Règle de passage
Un `Etudiant` suit plusieurs `Cours`, un cours a plusieurs étudiants, et l'on veut stocker la note finale. Quel schéma relationnel ?

- [ ] Une colonne `cours_ids` (liste) dans `etudiant`
- [ ] Une clé étrangère `etudiant_id` dans `cours`
- [x] Une table `inscription(etudiant_id, cours_id, note)` avec la clé primaire `(etudiant_id, cours_id)` et deux clés étrangères
- [ ] Fusionner les deux tables
  > Une association plusieurs-à-plusieurs devient une **table d'association**. La note dépend du **couple** (étudiant, cours) : c'est un attribut de l'association, donc de cette table. Une liste dans une colonne viole la 1NF, et une seule clé étrangère ne permettrait qu'un étudiant par cours.
:::

::: quiz Quiz 2.3 — Lecture Merise
En Merise, `AUTEUR (1,n) ── écrire ── (1,n) LIVRE` signifie :

- [ ] Un auteur écrit exactement un livre
- [x] Un auteur écrit au moins un livre, un livre a au moins un auteur : association plusieurs-à-plusieurs, donc une table d'association en relationnel
- [ ] Un livre a exactement un auteur
- [ ] Il faut une clé étrangère `auteur_id` dans `livre`
  > Chaque cardinalité se lit depuis l'entité à côté de laquelle elle est écrite : un auteur participe 1 à n fois à « écrire », un livre aussi. Les deux maxima valant n, la règle de passage impose une table `ecrire(auteur_id, livre_id)`.
:::

::: exo Exercice 2 — Du besoin au schéma
Une clinique vétérinaire veut gérer ses **propriétaires** (nom, téléphone), leurs **animaux** (nom, espèce, date de naissance ; un animal a un seul propriétaire), les **consultations** (date, motif, vétérinaire ; une consultation concerne un animal) et les **médicaments** prescrits lors d'une consultation (une consultation peut prescrire plusieurs médicaments avec une posologie ; un médicament figure dans de nombreuses consultations).

1. Écris le schéma relationnel (tables, clés primaires et étrangères, contraintes utiles).
2. Écris la requête SQL qui liste, pour chaque animal, le nombre de consultations et la date de la dernière.
?? Voir la solution
```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
PRAGMA foreign_keys = ON;
CREATE TABLE proprietaire (
    id        INTEGER PRIMARY KEY,
    nom       TEXT NOT NULL,
    telephone TEXT NOT NULL
);
CREATE TABLE animal (                               -- 1 propriétaire ── 0..* animaux
    id               INTEGER PRIMARY KEY,
    proprietaire_id  INTEGER NOT NULL REFERENCES proprietaire(id),
    nom              TEXT NOT NULL,
    espece           TEXT NOT NULL CHECK (espece IN ('chien', 'chat', 'NAC', 'cheval', 'autre')),
    date_naissance   TEXT
);
CREATE TABLE veterinaire (id INTEGER PRIMARY KEY, nom TEXT NOT NULL);
CREATE TABLE consultation (                         -- 1 animal ── 0..* consultations
    id             INTEGER PRIMARY KEY,
    animal_id      INTEGER NOT NULL REFERENCES animal(id),
    veterinaire_id INTEGER NOT NULL REFERENCES veterinaire(id),
    date           TEXT NOT NULL,
    motif          TEXT NOT NULL
);
CREATE TABLE medicament (id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE);
CREATE TABLE prescription (                         -- consultation * ── * médicament, avec attribut
    consultation_id INTEGER NOT NULL REFERENCES consultation(id) ON DELETE CASCADE,
    medicament_id   INTEGER NOT NULL REFERENCES medicament(id),
    posologie       TEXT NOT NULL,
    PRIMARY KEY (consultation_id, medicament_id)
);
INSERT INTO proprietaire VALUES (1, 'Durand', '0601020304');
INSERT INTO animal VALUES (1, 1, 'Rex', 'chien', '2019-05-02'), (2, 1, 'Mina', 'chat', NULL);
INSERT INTO veterinaire VALUES (1, 'Dr Martin');
INSERT INTO consultation VALUES (1, 1, 1, '2026-01-10', 'vaccin'), (2, 1, 1, '2026-03-02', 'boiterie');
INSERT INTO medicament VALUES (1, 'anti-inflammatoire');
INSERT INTO prescription VALUES (2, 1, '1 comprimé par jour pendant 5 jours');
""")
print(db.execute("""
    SELECT a.nom, COUNT(c.id) AS nb_consultations, MAX(c.date) AS derniere
    FROM animal a LEFT JOIN consultation c ON c.animal_id = a.id
    GROUP BY a.id
    ORDER BY a.nom
""").fetchall())     # [('Mina', 0, None), ('Rex', 2, '2026-03-02')]
```

Points clés :

- le **vétérinaire** devient une table (et non un simple texte dans `consultation`) : sinon on répète son nom et on ne peut pas lister ses consultations de façon fiable (3NF) ;
- **prescription** est la table d'association, et la **posologie** lui appartient, puisqu'elle dépend du couple consultation/médicament ;
- la requête utilise un **`LEFT JOIN`** pour garder les animaux **sans** consultation (Mina, 0) ; avec un `JOIN` simple, ils disparaîtraient, et `COUNT(c.id)` (et non `COUNT(*)`) compte bien 0 ;
- la liste fermée d'espèces passe par un `CHECK` ; dans un vrai système, une table de référence `espece` serait plus souple.
:::

::: culture Repères
- **1970** : Edgar F. Codd (IBM) publie le **modèle relationnel** ; il définit la 1NF, puis les 2NF et 3NF (1971). **1976** : Peter Chen propose le modèle **entité-association**.
- **1978-1979** : la méthode **Merise** naît en France (Hubert Tardieu, Arnold Rochfeld, René Colletti), à l'initiative du ministère de l'Industrie.
- **2009** : Arnaud Roques publie **PlantUML**, qui génère des diagrammes UML à partir de texte.

Ressources : [PlantUML : diagramme de séquence](https://plantuml.com/fr/sequence-diagram), [PlantUML : diagramme d'activité](https://plantuml.com/fr/activity-diagram-beta), [Mermaid : sequenceDiagram](https://mermaid.js.org/syntax/sequenceDiagram.html), [SQLite : clés étrangères](https://www.sqlite.org/foreignkeys.html), [Codd (1970), *A Relational Model of Data for Large Shared Data Banks*](https://dl.acm.org/doi/10.1145/362384.362685).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Séquence | un scénario, ordre chronologique ; synchrone (pointe pleine), asynchrone (pointe ouverte), retour (pointillé) ; fragments `alt`, `opt`, `loop`, `par` |
| Activité | processus : actions, décisions, fork/join, couloirs ; un DAG Airflow en est une version exécutable |
| Niveaux | conceptuel (MCD, classes) → logique (tables, clés) → physique (types, index) ; Merise et UML lisent les cardinalités à des places inversées |
| Passage | 1-n → clé étrangère côté n ; n-n → table d'association (attributs du lien) ; 1-1 → clé étrangère unique ; composition → `ON DELETE CASCADE` |
| Héritage | table unique, une table par classe, une table par classe concrète : compromis simplicité/contraintes/jointures |
| Qualité | contraintes en base (`NOT NULL`, `UNIQUE`, `CHECK`, FK) ; 1NF, 2NF, 3NF ; dénormalisation volontaire en analytique |

## 🔗 Voir aussi

- **Matière** : [[Cours/uml/Index UML|Index UML]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/uml/md/0-cas-utilisation-classes|Besoins, cas d'utilisation et diagrammes de classes]]
- **Liens** : [[Cours/sql/Index SQL|SQL]] · [[Cours/airflow/Index Airflow|Airflow]] · [[Cours/documentation/md/1-schemas-adr-api|Schémas Mermaid]] · [[Cours/big-data/Index Big Data|Big Data]]
