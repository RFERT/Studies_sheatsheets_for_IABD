---
title: Antisèche UML & modélisation
subtitle: Besoins, cas d'utilisation, diagramme de classes et relations, séquence, activité, passage au relationnel, héritage en base et normalisation — l'essentiel sur une page.
domains: DATA
tags: UML, modélisation, besoins fonctionnels, besoins non fonctionnels, cas d'utilisation, acteur, include, extend, diagramme de classes, visibilité, association, multiplicité, agrégation, composition, héritage, réalisation, séquence, activité, MCD, Merise, schéma relationnel, clé étrangère, table d'association, normalisation, 3NF
niveau: Révision express
---

Fiche de révision des deux modules : besoins et structure, puis comportement et passage à la base de données.

## Pourquoi modéliser ?

Réfléchir et **communiquer** avant de coder. Diagrammes **légers**, en texte (Mermaid, PlantUML), versionnés avec le code. Besoins **fonctionnels** (quoi) et **non fonctionnels** (performance, sécurité, RGPD), toujours **vérifiables** (« < 300 ms au p95 », pas « rapide »).

## Cas d'utilisation

**Acteurs** (rôles, hors du système), **cas** (objectifs de l'acteur), **frontière** du système. `«include»` : toujours exécuté (factorisation) ; `«extend»` : conditionnel. Chaque cas a une **description textuelle** : préconditions, scénario nominal, scénarios alternatifs.

## Diagramme de classes

Visibilité : `+` public, `-` privé, `#` protégé, `~` paquet.

| Relation | Notation | Sens |
| --- | --- | --- |
| association | trait + multiplicités (`1`, `0..1`, `0..*`, `1..*`) | se connaissent |
| agrégation | losange **vide** ◇ | « a des », parties partageables |
| **composition** | losange **plein** ◆ | parties détruites avec le tout |
| héritage | flèche à triangle vide ▷ | « est un » |
| réalisation | pointillé + triangle | implémente une interface |

Pièges : héritage là où il faut un **rôle**, attribut là où il faut une **association**, multiplicités absentes, trop de détails.

```python
from dataclasses import dataclass, field

@dataclass
class LigneCommande:                    # partie d'une composition
    produit: str
    quantite: int

@dataclass
class Commande:
    numero: int
    lignes: list[LigneCommande] = field(default_factory=list)   # 1 commande ◆— 0..* lignes
    def ajouter(self, produit, quantite):
        self.lignes.append(LigneCommande(produit, quantite))     # le tout crée ses parties

c = Commande(1)
c.ajouter("clavier", 2)
print(c)
```

## Séquence et activité

- **Séquence** : un scénario dans le temps ; message synchrone (pointe **pleine**), asynchrone (pointe **ouverte**), retour (**pointillé**) ; fragments `alt`, `opt`, `loop`, `par`.
- **Activité** : un processus ; actions, décisions, **fork/join** (parallélisme), couloirs ; un DAG Airflow en est une version exécutable.

## Du modèle au schéma relationnel

Conceptuel (MCD, classes) → logique (tables, clés) → physique (types, index). Attention : Merise et UML placent les cardinalités à des endroits **inversés**.

| Association | Traduction |
| --- | --- |
| 1-n | clé étrangère **côté n** |
| n-n | **table d'association** (avec les attributs du lien) |
| 1-1 | clé étrangère **unique** |
| composition | `ON DELETE CASCADE` |

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
PRAGMA foreign_keys = ON;
CREATE TABLE etudiant (id INTEGER PRIMARY KEY, nom TEXT NOT NULL);
CREATE TABLE cours (id INTEGER PRIMARY KEY, titre TEXT NOT NULL UNIQUE);
CREATE TABLE inscription (                      -- n-n avec un attribut du lien
  etudiant_id INTEGER REFERENCES etudiant(id) ON DELETE CASCADE,
  cours_id INTEGER REFERENCES cours(id),
  note REAL CHECK (note BETWEEN 0 AND 20),
  PRIMARY KEY (etudiant_id, cours_id));
INSERT INTO etudiant VALUES (1, 'Ada'); INSERT INTO cours VALUES (1, 'SQL');
INSERT INTO inscription VALUES (1, 1, 17.5);
""")
try:
    db.execute("INSERT INTO inscription VALUES (1, 99, 12)")
except sqlite3.IntegrityError as e:
    print("refusé :", e)
```

**Héritage** en base : table unique (simple, beaucoup de `NULL`), une table par classe (contraintes propres, jointures), une table par classe concrète (pas de jointure, requêtes polymorphes difficiles).

**Normalisation** : 1NF (valeurs atomiques), 2NF (pas de dépendance à une partie de la clé), 3NF (pas de dépendance entre attributs non clés). Dénormaliser **volontairement** en analytique (schéma en étoile).

::: quiz Auto-test — composition
Une `Commande` et ses `LigneCommande` : quand on supprime la commande, les lignes doivent disparaître. Quelle relation UML ?
- [ ] agrégation (losange vide)
- [x] composition (losange plein)
- [ ] héritage
> La composition exprime une dépendance de cycle de vie ; en base, elle se traduit souvent par `ON DELETE CASCADE`.
:::

::: culture Ressources
- [Spécification UML (OMG)](https://www.omg.org/spec/UML/) · [PlantUML](https://plantuml.com/fr/) · [Mermaid : classDiagram](https://mermaid.js.org/syntax/classDiagram.html)
:::
