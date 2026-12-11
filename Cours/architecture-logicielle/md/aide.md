---
title: Antisèche Architecture logicielle
subtitle: Cohésion et couplage, monolithe modulaire, microservices, couches, hexagonale, synchrone et asynchrone, résilience, scalabilité, cache, loi de Little, CAP, architectures data/IA et ADR — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: architecture logicielle, cohésion, couplage, monolithe, monolithe modulaire, microservices, couches, hexagonale, ports et adaptateurs, Conway, synchrone, asynchrone, file de messages, idempotence, outbox, saga, timeout, retry, circuit breaker, scalabilité, répartiteur de charge, cache, loi de Little, CAP, lambda, kappa, ADR
niveau: Révision express
---

Fiche de révision des deux modules : structurer une application, puis la faire communiquer et passer à l'échelle.

## L'architecture

Les décisions **coûteuses à changer** (découpage, communication, stockage). On arbitre entre qualités non fonctionnelles : performance, disponibilité, évolutivité, sécurité, coût, simplicité. Regrouper ce qui change ensemble (**cohésion**), découpler le reste (**couplage** faible).

## Monolithe ou microservices ?

| | Monolithe modulaire | Microservices |
| --- | --- | --- |
| déploiement | un seul | indépendant par service |
| frontières | modules internes nets | réseau |
| cohérence | transactions locales | **éventuelle**, sagas |
| exploitation | simple | lourde (observabilité, CI/CD, réseau) |
| quand | **point de départ recommandé** | grandes équipes, besoins de scalabilité différents |

**Loi de Conway** : l'architecture reflète la structure de communication des équipes.

## Couches et hexagonale

- **Couches** : présentation → métier → persistance. Simple, mais le métier dépend souvent de la base.
- **Hexagonale** (ports et adaptateurs) : le **domaine au centre** définit des **ports** (interfaces) ; les **adaptateurs** (HTTP, base, fichiers) les implémentent. Les dépendances pointent **vers le centre** → domaine testable sans base.

```python
from typing import Protocol

class DepotClients(Protocol):                    # port défini par le domaine
    def solde(self, client_id: int) -> float: ...

def peut_emprunter(depot: DepotClients, client_id: int, montant: float) -> bool:   # domaine pur
    return depot.solde(client_id) >= montant * 0.2

class DepotMemoire:                              # adaptateur de test (en prod : PostgreSQL)
    def __init__(self, soldes): self.soldes = soldes
    def solde(self, client_id): return self.soldes[client_id]

print(peut_emprunter(DepotMemoire({1: 5000}), 1, 20000), peut_emprunter(DepotMemoire({1: 1000}), 1, 20000))
```

## Synchrone ou asynchrone ?

- **Synchrone** (HTTP) : simple, réponse immédiate, mais **couplage temporel** ; les disponibilités se **multiplient** (3 services à 99,9 % → ~99,7 %).
- **Asynchrone** (file, bus d'événements) : découplage, absorption des pics ; livraison **au moins une fois** → consommateurs **idempotents** ; *outbox* pour publier de façon fiable ; **saga** pour une transaction distribuée.
- Résilience : **timeout toujours**, retry avec **backoff + jitter**, **circuit breaker**.

## Scalabilité et cache

- **Horizontale** : services **sans état** derrière un répartiteur de charge avec health checks.
- **Cache-aside** + TTL ; données périmées assumées ; attention à l'effet de ruée (*stampede*) à l'expiration.

## Dimensionner

**Loi de Little** : \(L = \lambda W\) (requêtes en cours = débit × temps de séjour). 200 req/s × 0,25 s = **50** requêtes simultanées en moyenne.

**CAP** : en cas de **partition** réseau, choisir entre cohérence et disponibilité ; hors partition, le compromis est **latence contre cohérence** (PACELC).

## Data et IA

Batch, en ligne, streaming ; architecture **lambda** (batch + vitesse) contre **kappa** (tout en flux) ; éviter le **training/serving skew** (mêmes transformations à l'entraînement et en service, *feature store*).

## ADR

*Architecture Decision Record* : **Statut**, **Contexte**, **Décision**, **Conséquences**. Court, versionné avec le code, jamais réécrit (on le remplace par un nouvel ADR).

::: quiz Auto-test — asynchrone
Un consommateur de messages reçoit deux fois « débiter 50 € » à cause d'une relivraison. Quelle propriété manque ?
- [ ] La scalabilité
- [x] L'idempotence (identifiant de message déjà traité)
- [ ] Le cache
> Les files garantissent généralement « au moins une fois » : le traitement doit produire le même effet s'il est rejoué.
:::

::: culture Ressources
- [martinfowler.com/architecture](https://martinfowler.com/architecture/) · [Microservices.io](https://microservices.io/) · [ADR (adr.github.io)](https://adr.github.io/) · [Alistair Cockburn : Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture)
:::
