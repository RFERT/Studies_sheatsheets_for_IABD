---
title: Architecture logicielle — monolithe, microservices, couches et hexagonale
subtitle: Découper un système pour qu'il reste compréhensible, testable et évolutif.
domains: DATA, IA, BIG DATA
tags: architecture, monolithe, monolithe modulaire, microservices, couplage, cohésion, architecture en couches, hexagonale, ports et adaptateurs, inversion de dépendances, loi de Conway, DDD, bounded context
niveau: Intermédiaire
duree: 75 min
objectifs: Définir couplage et cohésion ; comparer monolithe, monolithe modulaire et microservices avec leurs coûts réels ; structurer une application en couches ; appliquer l'architecture hexagonale (ports et adaptateurs) et l'inversion de dépendances en Python ; relier architecture et organisation d'équipe (loi de Conway).
---

::: goal Prérequis
- **Python orienté objet** : classes, interfaces, injection par le constructeur.
- Notions d'**API REST** et de **bases de données**.
- Utile : [[Cours/tests/Index Tests|Tests logiciels]], car une bonne architecture se reconnaît à la facilité de ses tests.
:::

## 1. Qu'est-ce que l'architecture ?

L'architecture d'un logiciel, ce sont les **décisions difficiles à changer** : comment le système est découpé, comment les parties communiquent, où vivent les données. Le but n'est pas l'élégance : c'est de garder un **coût de modification** faible quand le projet grandit.

Deux forces guident tous les découpages :

| Notion | Définition | Objectif |
| --- | --- | --- |
| **Cohésion** | les éléments d'un module servent une **même responsabilité** | forte |
| **Couplage** | degré de dépendance entre modules (connaître les détails internes de l'autre, partager une base, appels synchrones en chaîne) | faible |

::: def Caractéristiques d'architecture (« -ilities »)
Ce sont les qualités **non fonctionnelles** qu'on arbitre : **performance**, **scalabilité**, **disponibilité**, **maintenabilité**, **testabilité**, **sécurité**, **coût**, **déployabilité**. On ne peut pas toutes les maximiser : choisir une architecture revient à **prioriser** deux ou trois d'entre elles et à assumer les compromis.
:::

## 2. Monolithe, monolithe modulaire, microservices

```text
 Monolithe "big ball of mud"      Monolithe modulaire              Microservices
 ┌─────────────────────────┐      ┌─────────────────────────┐      ┌───────┐  ┌───────┐  ┌───────┐
 │ tout dépend de tout     │      │ ┌──────┐┌──────┐┌─────┐ │      │Comman-│  │Catalo-│  │Factu- │
 │  ↕   ↕   ↕   ↕   ↕      │      │ │Cmdes ││Catal.││Fact.│ │      │ des   │  │ gue   │  │ ration│
 │ une base partagée       │      │ └──┬───┘└──┬───┘└──┬──┘ │      └──┬────┘  └──┬────┘  └──┬────┘
 └─────────────────────────┘      │  interfaces explicites  │         DB         DB         DB
   1 déploiement                  └─────────────────────────┘     réseau (HTTP, gRPC, messages)
                                    1 déploiement                  N déploiements indépendants
```

| Critère | Monolithe (modulaire) | Microservices |
| --- | --- | --- |
| Déploiement | une seule unité | indépendant par service |
| Appel entre parties | appel de fonction (ns, fiable) | appel réseau (ms, **peut échouer**) |
| Transactions | ACID dans une base | cohérence **éventuelle**, sagas |
| Scalabilité | on réplique tout le bloc | on réplique **seulement** le service chargé |
| Technologies | une pile commune | une pile par service possible |
| Observabilité | une trace de pile | **traçage distribué** indispensable |
| Coût d'exploitation | faible | élevé (CI/CD, Kubernetes, monitoring, contrats d'API) |
| Adapté à | petite ou moyenne équipe, domaine encore mouvant | grandes organisations, domaines stables, besoins de scalabilité très différents |

::: warn Le monolithe distribué
Le pire des deux mondes : des « microservices » qui **partagent une base de données** ou doivent être **déployés ensemble** parce qu'ils s'appellent en chaîne. On paie la complexité du réseau sans gagner l'indépendance. Test simple : « peut-on déployer ce service seul, un mardi après-midi, sans prévenir les autres équipes ? »
:::

La recommandation actuelle de nombreux praticiens (Martin Fowler, « MonolithFirst ») : commencer par un **monolithe modulaire** aux frontières propres, puis **extraire** un service quand un besoin concret l'impose (scalabilité très différente, équipe autonome, cycle de livraison distinct).

### Loi de Conway

> « Les organisations qui conçoivent des systèmes produisent des architectures qui copient leur structure de communication. » (Melvin Conway, 1968)

Trois équipes donnent souvent trois services. La **manœuvre de Conway inverse** consiste à organiser les équipes selon l'architecture visée. En DDD (*Domain-Driven Design*, Eric Evans, 2003), on découpe selon des **bounded contexts** : des zones du métier où un même mot a un sens précis (un « client » n'a pas les mêmes attributs pour la facturation et pour le support).

## 3. Architecture en couches

Le découpage le plus répandu. Chaque couche ne dépend que de celle du dessous :

```text
┌──────────────────────────────┐
│ Présentation (API, UI, CLI)  │  reçoit la requête, valide le format, sérialise
├──────────────────────────────┤
│ Application / services       │  orchestre un cas d'usage (« passer commande »)
├──────────────────────────────┤
│ Domaine (règles métier)      │  calculs, invariants, entités
├──────────────────────────────┤
│ Persistance (accès données)  │  SQL, ORM, fichiers, API externes
└──────────────────────────────┘
```

Le problème : le **domaine dépend de la persistance**. Les règles métier importent l'ORM, et on ne peut pas les tester sans base de données ; changer de stockage touche le cœur du code.

## 4. Architecture hexagonale (ports et adaptateurs)

Proposée par **Alistair Cockburn** (2005), elle **inverse** cette dépendance : le domaine est au centre, ne dépend de **rien** de technique, et déclare des **ports** (interfaces) que l'extérieur implémente avec des **adaptateurs**.

```text
        Adaptateurs entrants                       Adaptateurs sortants
   (API FastAPI, CLI, job Airflow)            (PostgreSQL, S3, modèle ML, e-mail)
              │                                              ▲
              ▼                                              │ implémente
        ┌───────────── port entrant ──────────────┐   port sortant
        │        DOMAINE + cas d'usage            │──────────┘
        │   (Python pur, aucun import technique)  │
        └─────────────────────────────────────────┘
   Les dépendances pointent TOUJOURS vers le centre.
```

C'est le **principe d'inversion des dépendances** (le D de SOLID) : les modules de haut niveau ne dépendent pas des détails, ce sont les détails qui dépendent d'abstractions. Les variantes « Clean Architecture » (Robert C. Martin, 2012) et « Onion Architecture » (Jeffrey Palermo, 2008) suivent la même idée.

```python
from dataclasses import dataclass
from typing import Protocol

# ---------- Domaine : aucune dépendance technique ----------
@dataclass(frozen=True)
class Demande:
    client_id: str
    montant: float
    revenu_mensuel: float

class ScoreurRisque(Protocol):            # port sortant : « j'ai besoin d'un score »
    def score(self, d: Demande) -> float: ...

class Historique(Protocol):               # port sortant : « j'ai besoin de mémoriser »
    def enregistrer(self, d: Demande, accord: bool) -> None: ...

class DecisionCredit:                     # cas d'usage (port entrant)
    def __init__(self, scoreur: ScoreurRisque, historique: Historique, seuil: float = 0.3):
        self.scoreur, self.historique, self.seuil = scoreur, historique, seuil

    def decider(self, d: Demande) -> bool:
        if d.montant > 10 * d.revenu_mensuel:          # règle métier pure
            accord = False
        else:
            accord = self.scoreur.score(d) < self.seuil
        self.historique.enregistrer(d, accord)
        return accord

# ---------- Adaptateurs : les détails techniques ----------
class ScoreurModeleML:                    # en production : charge un modèle scikit-learn
    def __init__(self, modele): self.modele = modele
    def score(self, d): return float(self.modele.predict_proba([[d.montant, d.revenu_mensuel]])[0][1])

class ScoreurFactice:                     # pour les tests : déterministe, instantané
    def score(self, d): return 0.1 if d.revenu_mensuel > 2000 else 0.9

class HistoriqueMemoire:
    def __init__(self): self.lignes = []
    def enregistrer(self, d, accord): self.lignes.append((d.client_id, accord))

# ---------- Test du domaine, sans base ni modèle ----------
hist = HistoriqueMemoire()
service = DecisionCredit(ScoreurFactice(), hist)
print(service.decider(Demande("c1", 5000, 3000)))    # True
print(service.decider(Demande("c2", 5000, 1500)))    # False : score 0.9
print(service.decider(Demande("c3", 50000, 3000)))   # False : règle des 10 mois
print(hist.lignes)
```

`typing.Protocol` permet un typage **structurel** : `ScoreurFactice` n'hérite de rien, il suffit qu'il ait la bonne méthode (et mypy le vérifie). Changer de modèle, de base ou de framework web ne touche que des adaptateurs.

::: tip Proportionner l'architecture
Un script d'analyse de 200 lignes n'a pas besoin de ports et d'adaptateurs. L'hexagonale se justifie quand le **cœur métier** est riche et durable, et que les technologies autour changent (modèle ML remplacé, migration de base, nouvelle interface). Dans un projet de data science, la règle minimale utile : **isoler les entrées/sorties** (lecture de fichiers, appels réseau) des **fonctions de transformation pures**.
:::

::: quiz Quiz 1.1 — Microservices
Deux « microservices » `commandes` et `facturation` lisent et écrivent dans les **mêmes tables** PostgreSQL. Quel est le problème principal ?

- [ ] Les performances, car PostgreSQL ne gère pas deux connexions
- [x] Ils sont couplés par le schéma : on ne peut plus faire évoluer l'un sans risquer de casser l'autre, ni les déployer indépendamment
- [ ] Aucun, c'est la pratique recommandée
- [ ] Il faut forcément passer à MongoDB
  > Partager une base, c'est partager un contrat **implicite** (le schéma). Chaque service devrait posséder ses données et exposer une API ou publier des événements. Sinon, on obtient un monolithe distribué.
:::

::: quiz Quiz 1.2 — Sens des dépendances
Dans une architecture hexagonale, quel import est **interdit** dans le module `domaine/decision.py` ?

- [ ] `from dataclasses import dataclass`
- [ ] `from typing import Protocol`
- [x] `from sqlalchemy.orm import Session`
- [ ] `import math`
  > Le domaine ne connaît que la bibliothèque standard et ses propres abstractions. SQLAlchemy est un **détail d'infrastructure** : il appartient à un adaptateur qui implémente le port `Historique`.
:::

::: exo Exercice 1 — Refactoriser vers ports et adaptateurs
Ce code mélange règle métier et détails techniques :

```text
def alerte_stock(produit_id):
    conn = psycopg.connect("postgresql://prod")
    stock = conn.execute("SELECT qte FROM stock WHERE id=%s", (produit_id,)).fetchone()[0]
    if stock < 10:
        requests.post("https://hooks.slack.com/...", json={"text": f"Stock bas : {produit_id}"})
```

1. Identifie les deux ports sortants.
2. Réécris le cas d'usage pour qu'il soit testable sans base ni réseau, et écris le test.
?? Voir la solution
Ports : **lire le stock** (`DepotStock`) et **notifier** (`Notifieur`). Les adaptateurs seront `DepotStockPostgres` (psycopg) et `NotifieurSlack` (requests).

```python
from typing import Protocol

class DepotStock(Protocol):
    def quantite(self, produit_id: str) -> int: ...

class Notifieur(Protocol):
    def notifier(self, message: str) -> None: ...

class AlerteStock:
    def __init__(self, depot: DepotStock, notifieur: Notifieur, seuil: int = 10):
        self.depot, self.notifieur, self.seuil = depot, notifieur, seuil

    def verifier(self, produit_id: str) -> bool:
        if self.depot.quantite(produit_id) < self.seuil:
            self.notifieur.notifier(f"Stock bas : {produit_id}")
            return True
        return False

# Test : des doublures en mémoire remplacent la base et Slack
class DepotFaux:
    def __init__(self, stocks): self.stocks = stocks
    def quantite(self, pid): return self.stocks[pid]

class NotifieurEspion:
    def __init__(self): self.messages = []
    def notifier(self, m): self.messages.append(m)

espion = NotifieurEspion()
alerte = AlerteStock(DepotFaux({"A": 3, "B": 50}), espion)
assert alerte.verifier("A") and not alerte.verifier("B")
assert espion.messages == ["Stock bas : A"]
print("tests OK")
```

Bénéfices : le seuil devient un paramètre, le test s'exécute en quelques millisecondes, et passer de Slack à Teams ne demande qu'un nouvel adaptateur. L'assemblage (créer `AlerteStock(DepotStockPostgres(...), NotifieurSlack(...))`) se fait à un seul endroit, le **point d'entrée** de l'application (*composition root*).
:::

::: culture Repères
- **1968** : Melvin Conway formule sa loi. **1972** : David Parnas, *On the Criteria To Be Used in Decomposing Systems into Modules*, fonde le **masquage d'information**.
- **2003** : Eric Evans publie *Domain-Driven Design*. **2005** : Alistair Cockburn décrit l'architecture hexagonale.
- **2014** : James Lewis et Martin Fowler popularisent le terme **microservices**. **2023** : l'équipe Prime Video d'Amazon raconte avoir regroupé un système de surveillance vidéo distribué en un seul processus, réduisant ses coûts d'infrastructure de 90 % : un rappel que l'architecture dépend du contexte.

Ressources : [Martin Fowler : Microservices](https://martinfowler.com/articles/microservices.html), [MonolithFirst](https://martinfowler.com/bliki/MonolithFirst.html), [Alistair Cockburn : Hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/), [Conway's Law](https://www.melconway.com/Home/Conways_Law.html).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| Architecture | décisions coûteuses à changer ; arbitrage entre qualités non fonctionnelles |
| Cohésion / couplage | regrouper ce qui change ensemble, découpler le reste |
| Monolithe modulaire | point de départ recommandé : un déploiement, des frontières internes nettes |
| Microservices | déploiement et scalabilité indépendants, mais coût réseau, cohérence éventuelle, exploitation lourde |
| Couches | simple, mais le domaine dépend souvent de la persistance |
| Hexagonale | domaine au centre, ports (interfaces) et adaptateurs ; dépendances vers le centre ; tests faciles |
| Conway | l'architecture reflète l'organisation des équipes |

## 🔗 Voir aussi

- **Matière** : [[Cours/architecture-logicielle/Index Architecture logicielle|Index Architecture logicielle]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/architecture-logicielle/md/1-communication-scalabilite|Communication, scalabilité et choix d'architecture]]
- **Liens** : [[Cours/api/Index API|APIs REST]] · [[Cours/tests/Index Tests|Tests]] · [[Cours/kubernetes/Index Kubernetes|Kubernetes]]
