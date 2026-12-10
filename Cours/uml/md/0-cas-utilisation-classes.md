---
title: UML — besoins, cas d'utilisation et diagrammes de classes
subtitle: Modéliser un système avant de le coder : qui fait quoi, et quels objets existent avec quelles relations.
domains: DATA, IA
tags: UML, modélisation, conception, besoins fonctionnels, besoins non fonctionnels, user story, cas d'utilisation, acteur, include, extend, diagramme de classes, attribut, opération, visibilité, association, multiplicité, agrégation, composition, héritage, généralisation, interface, dataclass
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Distinguer besoins fonctionnels et non fonctionnels ; produire un diagramme de cas d'utilisation (acteurs, include, extend) et décrire un cas sous forme textuelle ; lire et dessiner un diagramme de classes (attributs, opérations, visibilité, associations, multiplicités, agrégation, composition, héritage) ; traduire un diagramme de classes en code Python.
---

::: goal Prérequis
- **Programmation orientée objet** : classes, attributs, méthodes, héritage.
- Utile : [[Cours/sql/Index SQL|SQL]] (tables, clés), pour le module suivant.
:::

## 1. Pourquoi modéliser ?

Modéliser, c'est représenter un système de façon **simplifiée** pour raisonner dessus avant de coder : vérifier qu'on a compris le besoin, communiquer avec le métier et l'équipe, repérer les incohérences tant qu'elles ne coûtent qu'un coup de gomme.

**UML** (*Unified Modeling Language*) est un langage graphique normalisé par l'OMG (version 2.5.1 en 2017). Il définit 14 types de diagrammes ; en pratique, quatre suffisent dans la plupart des projets :

| Diagramme | Question | Moment |
| --- | --- | --- |
| **Cas d'utilisation** | qui utilise le système, pour quoi faire ? | recueil des besoins |
| **Classes** | quels objets, quelles données, quelles relations ? | conception |
| **Séquence** | qui appelle qui, dans quel ordre, pour un scénario ? | conception détaillée (module 2) |
| **Activité** | quel est le déroulement d'un processus, avec ses décisions ? | processus métier, pipelines (module 2) |

::: tip UML sans dogmatisme
Les méthodes agiles ont remis en cause la modélisation exhaustive « tout dessiner avant de coder ». Le bon usage aujourd'hui : des diagrammes **légers**, pour **réfléchir et communiquer**, dessinés au tableau ou écrits en texte (PlantUML, Mermaid) et versionnés avec le code. Un diagramme qui n'aide personne à comprendre ou décider n'a pas à exister.
:::

## 2. Les besoins

| Type | Définition | Exemple (plateforme de prédiction de churn) |
| --- | --- | --- |
| **fonctionnel** | ce que le système **fait** | « Un analyste peut consulter le score de churn d'un client » |
| **non fonctionnel** | **comment** il le fait : qualité, contraintes | « Le score est disponible en moins de 300 ms (p95) » ; « Les données personnelles sont pseudonymisées » ; « Disponibilité de 99,5 % » |

Les besoins non fonctionnels (performance, sécurité, disponibilité, conformité RGPD, coût) sont les plus souvent **oubliés** et ce sont eux qui dictent l'architecture (voir le cours Architecture logicielle). Un besoin doit être **vérifiable** : « rapide » ne l'est pas, « p95 < 300 ms sous 200 requêtes/s » l'est.

En agile, on exprime souvent les besoins en **user stories** : « En tant qu'**analyste CRM**, je veux **la liste des clients à risque de la semaine** afin de **les appeler en priorité**. », assorties de **critères d'acceptation** testables (voir le cours Gestion de projet Agile).

## 3. Le diagramme de cas d'utilisation

Il montre les **acteurs** (rôles externes : humains ou systèmes) et les **cas d'utilisation** (services rendus par le système, chacun produisant un résultat utile pour un acteur), à l'intérieur de la **frontière** du système.

```text
                 ┌──────────────── Plateforme churn ─────────────────┐
                 │                                                    │
  Analyste ──────┼──── ( Consulter le score d'un client ) ──┐         │
   CRM     ──────┼──── ( Exporter la liste à risque )       │ «include»
     △           │                                          ▼         │
     │           │                         ( S'authentifier )         │
  Responsable ───┼──── ( Valider un nouveau modèle )                  │
   data          │            ▲ «extend» (si dérive détectée)         │
                 │     ( Comparer les modèles )                       │
                 │                                                    │
  Airflow ───────┼──── ( Calculer les scores nocturnes )              │
 (système)       └────────────────────────────────────────────────────┘
```

| Relation | Sens | Exemple |
| --- | --- | --- |
| **association** (trait) | l'acteur participe au cas | Analyste — Consulter le score |
| **«include»** | le cas de base **inclut toujours** le cas inclus (factorisation) | Consulter le score «include» S'authentifier |
| **«extend»** | le cas d'extension **s'ajoute parfois**, sous condition, au cas de base | Comparer les modèles «extend» Valider un modèle (si dérive détectée) |
| **généralisation** d'acteurs (flèche à triangle) | l'acteur spécialisé hérite des cas du général | Responsable data hérite des cas d'Analyste CRM |

Le diagramme est un **sommaire**. La valeur est dans la **description textuelle** de chaque cas :

```text
Cas : Exporter la liste des clients à risque
Acteur principal : Analyste CRM
Préconditions : l'analyste est authentifié ; les scores du jour sont calculés.
Scénario nominal :
  1. L'analyste choisit une période et un seuil de risque (0,6 par défaut).
  2. Le système affiche le nombre de clients concernés.
  3. L'analyste confirme l'export.
  4. Le système génère un CSV sans données sensibles (identifiant, segment, score) et journalise l'export.
Scénarios alternatifs :
  2a. Aucun client au-dessus du seuil : le système l'indique et propose d'abaisser le seuil.
  4a. Plus de 50 000 lignes : l'export est préparé en tâche de fond et envoyé par lien.
Postconditions : l'export est tracé (qui, quand, combien de lignes) pour l'audit RGPD.
```

## 4. Le diagramme de classes

C'est le diagramme le plus utilisé : il décrit la **structure statique** du système.

```text
┌────────────────────────────┐
│ Client                     │   ← nom de la classe
├────────────────────────────┤
│ - id : int                 │   ← attributs : visibilité nom : type
│ - email : str              │
│ - date_inscription : date  │
├────────────────────────────┤
│ + anciennete_mois() : int  │   ← opérations
│ + est_actif() : bool       │
└────────────────────────────┘
```

Visibilité : `+` public, `-` privé, `#` protégé, `~` paquet. Un attribut souligné est **statique** (de classe), une classe en italique ou marquée `{abstract}` est **abstraite**.

### Les relations

```text
Client "1" ───────────── "0..*" Commande          association avec multiplicités
Commande "1" ◆────────── "1..*" LigneCommande     composition : la ligne n'existe pas sans sa commande
Equipe "0..1" ◇───────── "0..*" Analyste           agrégation : l'analyste existe sans l'équipe
ClientPro ──────────────▷ Client                  héritage (généralisation) : un ClientPro EST un Client
ModeleChurn - - - - - - ▷ «interface» Predicteur  réalisation : la classe implémente l'interface
Rapport - - - - - - - - > Exporteur               dépendance : Rapport utilise Exporteur ponctuellement
```

| Relation | Signification | Test mental |
| --- | --- | --- |
| **association** | deux classes sont liées durablement | « un client **passe** des commandes » |
| **multiplicité** | combien d'objets à chaque extrémité : `1`, `0..1`, `0..*` (ou `*`), `1..*`, `2..5` | « une commande appartient à **exactement un** client » |
| **agrégation** (losange vide) | relation tout/partie **faible** : la partie peut exister seule ou être partagée | supprimer l'équipe ne supprime pas l'analyste |
| **composition** (losange plein) | relation tout/partie **forte** : la partie appartient à un seul tout et disparaît avec lui | supprimer la commande supprime ses lignes |
| **héritage** | « est un » : la sous-classe hérite attributs et opérations | un `ClientPro` est un `Client` (substitution de Liskov) |
| **réalisation** | la classe respecte le contrat d'une interface | `ModeleChurn` implémente `Predicteur` |

::: warn Les erreurs classiques
- **Héritage au lieu de rôle** : `Analyste` et `Administrateur` comme sous-classes de `Utilisateur`, alors qu'une même personne peut avoir les deux rôles et en changer. Mieux : une association `Utilisateur "*" — "*" Role`.
- **Attribut qui devrait être une association** : `Commande.nom_client : str` duplique une information au lieu de lier `Commande` à `Client`.
- **Multiplicités oubliées** : sans elles, impossible de savoir si un client peut avoir zéro commande, ce qui change le schéma de base de données et le code.
- **Trop de détails** : getters, setters et types techniques encombrent le modèle conceptuel ; on ne montre que ce qui aide à comprendre.
:::

### Du diagramme au code

```python
from __future__ import annotations
from dataclasses import dataclass, field
from datetime import date
from typing import Protocol

@dataclass
class LigneCommande:                        # partie d'une composition : créée par la commande
    produit: str
    quantite: int
    prix_unitaire: float

    def total(self) -> float:
        return self.quantite * self.prix_unitaire

@dataclass
class Commande:
    id: int
    date: date
    lignes: list[LigneCommande] = field(default_factory=list)   # composition 1 ◆── 1..*

    def ajouter(self, produit: str, quantite: int, prix: float) -> None:
        self.lignes.append(LigneCommande(produit, quantite, prix))   # la commande crée ses lignes

    def total(self) -> float:
        return sum(l.total() for l in self.lignes)

@dataclass
class Client:
    id: int
    email: str
    date_inscription: date
    commandes: list[Commande] = field(default_factory=list)        # association 1 ── 0..*

    def anciennete_mois(self, aujourd_hui: date) -> int:
        return (aujourd_hui.year - self.date_inscription.year) * 12 + aujourd_hui.month - self.date_inscription.month

@dataclass
class ClientPro(Client):                    # héritage : un ClientPro EST un Client
    siret: str = ""
    remise: float = 0.1

class Predicteur(Protocol):                 # interface
    def score(self, client: Client) -> float: ...

class ModeleChurn:                          # réalisation (typage structurel : pas besoin d'hériter)
    def score(self, client: Client) -> float:
        return 0.8 if not client.commandes else 0.2

c = ClientPro(1, "achat@societe.fr", date(2024, 9, 1), siret="12345678900011")
cmd = Commande(10, date(2026, 3, 2))
cmd.ajouter("clavier", 3, 49.9)
c.commandes.append(cmd)
print(c.anciennete_mois(date(2026, 3, 15)), round(cmd.total(), 2), ModeleChurn().score(c))   # 18 149.7 0.2
```

Correspondances : classe → `class` ; attribut → champ typé ; opération → méthode ; association `0..*` → liste ; composition → l'objet **crée et possède** ses parties ; héritage → sous-classe ; interface → `Protocol` ou classe abstraite (`abc.ABC`).

::: quiz Quiz 1.1 — include ou extend
« Payer en ligne » nécessite **toujours** « Vérifier l'identité » ; « Appliquer un code promo » se produit **parfois** pendant « Payer en ligne ». Quelles relations ?

- [ ] Payer «extend» Vérifier ; Code promo «include» Payer
- [x] Payer «include» Vérifier l'identité ; Appliquer un code promo «extend» Payer
- [ ] Deux «include»
- [ ] Deux héritages
  > «include» : comportement **obligatoire** factorisé (la flèche part du cas de base vers le cas inclus). «extend» : comportement **optionnel** et conditionnel (la flèche part de l'extension vers le cas de base).
:::

::: quiz Quiz 1.2 — Composition ou agrégation
Entre `Playlist` et `Morceau` (un morceau peut figurer dans plusieurs playlists et existe indépendamment d'elles), quelle relation ?

- [ ] Composition
- [x] Agrégation (ou simple association) avec multiplicités `*` des deux côtés
- [ ] Héritage
- [ ] Réalisation
  > Le test de la composition : la partie appartient à **un seul** tout et **disparaît** avec lui. Supprimer une playlist ne supprime pas les morceaux, qui peuvent être partagés : ce n'est pas une composition. Beaucoup d'équipes utilisent simplement une association, l'agrégation n'ayant pas de sémantique précise en UML.
:::

::: quiz Quiz 1.3 — Multiplicité
Que signifie `Commande "0..*" ── "1" Client`, lu du côté client ?

- [ ] Un client a exactement une commande
- [x] Une commande est liée à exactement un client, et un client peut avoir zéro ou plusieurs commandes
- [ ] Une commande peut n'avoir aucun client
- [ ] Un client a au moins une commande
  > La multiplicité placée **à côté** d'une classe indique combien d'objets de **cette** classe sont associés à **un** objet de l'autre. Le `1` près de `Client` : chaque commande a un client. Le `0..*` près de `Commande` : un client a de zéro à plusieurs commandes. En base, cela donne une clé étrangère `client_id NOT NULL` dans `commande`.
:::

::: exo Exercice 1 — Modéliser une plateforme de cours en ligne
Une plateforme propose des **cours** composés de **modules** ordonnés ; un module n'a de sens que dans son cours. Des **étudiants** s'**inscrivent** à des cours (date d'inscription, progression en %) ; un **formateur** peut animer plusieurs cours, et un cours peut avoir plusieurs formateurs. Étudiants et formateurs sont des **utilisateurs** (nom, e-mail). Certains modules contiennent un **quiz**.

1. Donne trois cas d'utilisation, dont une relation «include».
2. Dessine (en texte) le diagramme de classes avec multiplicités, en justifiant composition et héritage.
?? Voir la solution
**Cas d'utilisation** : l'Étudiant « Suivre un module », « Passer un quiz » ; le Formateur « Publier un cours » ; « Suivre un module » «include» « S'authentifier » ; « Obtenir un certificat » «extend» « Passer un quiz » (si c'est le dernier quiz et qu'il est réussi).

**Diagramme de classes** :

```text
              ┌─────────────┐
              │ Utilisateur │  {abstract}
              │ nom, email  │
              └──────△──────┘
          ┌──────────┴──────────┐
   ┌──────┴─────┐         ┌─────┴─────┐
   │  Etudiant  │         │ Formateur │
   └──────┬─────┘         └─────┬─────┘
          │ 1                   │ 1..*
          │                     │ anime
          │ 0..*                │ 0..*
   ┌──────┴──────┐   0..*  1 ┌──┴─────┐ 1 ◆──── 1..* ┌──────────┐ 1 ◆── 0..1 ┌──────┐
   │ Inscription ├───────────┤ Cours  ├───────────────┤  Module  ├────────────┤ Quiz │
   │ date        │           │ titre  │   {ordonné}   │ titre    │            └──────┘
   │ progression │           └────────┘               │ rang     │
   └─────────────┘                                    └──────────┘
```

- **Inscription** est une **classe d'association** entre Étudiant et Cours : elle porte des données propres au lien (date, progression), qui n'appartiennent ni à l'étudiant ni au cours.
- **Cours ◆ Module** est une **composition** : un module n'existe que dans son cours et disparaît avec lui ; la contrainte `{ordonné}` traduit l'ordre des modules.
- **Module ◆ Quiz** (`0..1`) : composition, puisqu'un quiz appartient à un module.
- **Formateur — Cours** : association plusieurs-à-plusieurs (`1..*` formateurs par cours, `0..*` cours par formateur).
- L'**héritage** depuis Utilisateur se justifie si les rôles sont stables et exclusifs. Si un formateur peut aussi être étudiant, mieux vaut une association avec des rôles (voir l'encadré sur les erreurs classiques).
:::

::: culture Repères
- **1994-1995** : Grady Booch, James Rumbaugh puis Ivar Jacobson (les « trois amigos », chez Rational Software) fusionnent leurs méthodes. Jacobson avait inventé les **cas d'utilisation** en 1987.
- **1997** : l'OMG adopte UML 1.1. **2005** : UML 2.0. **2017** : UML 2.5.1, version actuelle ; UML est aussi la norme ISO/IEC 19501 (version 1.4.2) puis 19505.
- En France, la méthode **Merise** (fin des années 1970) a longtemps dominé la modélisation des données ; on en retrouve le MCD et le MLD au module suivant.

Ressources : [OMG : spécification UML](https://www.omg.org/spec/UML/), [PlantUML : diagramme de classes](https://plantuml.com/fr/class-diagram), [Mermaid : class diagrams](https://mermaid.js.org/syntax/classDiagram.html), [Martin Fowler, *UML Distilled*](https://martinfowler.com/books/uml.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Pourquoi | réfléchir et communiquer avant de coder ; diagrammes légers, en texte, versionnés |
| Besoins | fonctionnels (quoi) et non fonctionnels (comment : performance, sécurité, RGPD), toujours vérifiables |
| Cas d'utilisation | acteurs, cas, frontière ; «include» obligatoire, «extend» conditionnel ; description textuelle avec scénarios alternatifs |
| Classes | attributs, opérations, visibilité `+ - # ~` ; association et multiplicités ; agrégation ◇ ; composition ◆ ; héritage ▷ ; réalisation |
| Pièges | héritage au lieu de rôle, attribut au lieu d'association, multiplicités absentes, trop de détails |
| Vers le code | dataclasses, listes pour `0..*`, la composition crée ses parties, `Protocol` pour les interfaces |

## 🔗 Voir aussi

- **Matière** : [[Cours/uml/Index UML|Index UML]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/uml/md/1-sequence-activite-donnees|Séquence, activité et du modèle au schéma de données]]
- **Liens** : [[Cours/design-patterns/Index Design patterns|Design patterns]] · [[Cours/documentation/md/1-schemas-adr-api|Schémas Mermaid]] · [[Cours/sql/Index SQL|SQL]]
