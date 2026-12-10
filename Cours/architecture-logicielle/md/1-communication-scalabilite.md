---
title: Architecture logicielle — communication, scalabilité et architectures data/IA
subtitle: Synchrone ou asynchrone, files de messages, cache, répartition de charge, et architecture d'un système de ML.
domains: DATA, IA, BIG DATA
tags: architecture, synchrone, asynchrone, REST, gRPC, file de messages, Kafka, événements, idempotence, outbox, saga, scalabilité, stateless, load balancer, cache, cache-aside, TTL, loi de Little, CAP, inférence batch, inférence en ligne, lambda, kappa, ADR
niveau: Intermédiaire
duree: 80 min
objectifs: Choisir entre communication synchrone et asynchrone ; rendre un consommateur idempotent et des appels résilients (timeouts, retries avec backoff) ; concevoir la scalabilité horizontale (stateless, répartiteur de charge, cache-aside) ; dimensionner avec la loi de Little ; choisir une architecture de service de ML (batch, en ligne, streaming) et documenter la décision dans un ADR.
---

::: goal Prérequis
- [[Cours/architecture-logicielle/md/0-monolithe-couches-hexagonale|Module 1]] : couplage, microservices, hexagonale.
- Notions de **HTTP**, de **bases de données** et de **Kafka** (vu en Big Data).
:::

## 1. Synchrone ou asynchrone ?

| | **Synchrone** (requête/réponse) | **Asynchrone** (messages, événements) |
| --- | --- | --- |
| Exemples | REST, gRPC, GraphQL | RabbitMQ, Kafka, SQS, Pub/Sub |
| L'appelant | **attend** la réponse | dépose un message et **continue** |
| Couplage temporel | fort : si B est en panne, A échoue | faible : le message attend que B revienne |
| Latence perçue | somme des appels en chaîne | réponse immédiate (« demande acceptée ») |
| Cohérence | immédiate | **éventuelle** |
| Difficultés | pannes en cascade, timeouts | doublons, ordre, débogage, schémas de messages |

**Disponibilité en chaîne** : si une requête traverse 4 services synchrones disponibles chacun à 99,9 %, la disponibilité de l'ensemble vaut \(0{,}999^4 \approx 99{,}6\,\%\), soit environ 35 heures d'indisponibilité par an au lieu de 9. Chaque dépendance synchrone **multiplie** les risques.

```text
Commande ──HTTP──► Paiement ──HTTP──► Stock ──HTTP──► E-mail      (synchrone : tout ou rien)

Commande ──► [ topic "commande.creee" ] ──► Stock     (asynchrone : chacun consomme
                                         ├─► E-mail    à son rythme, on ajoute des
                                         └─► Analytics consommateurs sans toucher Commande)
```

::: def Commande ou événement ?
- Une **commande** demande une action à un destinataire précis : `ReserverStock`. Elle peut être refusée.
- Un **événement** constate un fait passé, au passé composé : `CommandeCreee`. L'émetteur ne sait pas qui l'écoute.

L'architecture **orientée événements** découple fortement les services, mais le flux métier n'est plus lisible à un seul endroit : il faut le documenter et le tracer.
:::

### Livraison « au moins une fois » et idempotence

Les systèmes de messages garantissent en pratique une livraison **au moins une fois** : après une panne ou un timeout, un message peut être redélivré. Le consommateur doit donc être **idempotent** : traiter deux fois le même message doit produire le même effet qu'une seule fois.

```python
class ConsommateurPaiement:
    def __init__(self):
        self.deja_traites = set()          # en production : une table avec contrainte UNIQUE
        self.soldes = {"alice": 100}

    def traiter(self, message):
        if message["id"] in self.deja_traites:     # clé d'idempotence
            return "ignoré (doublon)"
        self.soldes[message["client"]] -= message["montant"]
        self.deja_traites.add(message["id"])        # même transaction que la mise à jour !
        return "débité"

c = ConsommateurPaiement()
msg = {"id": "evt-42", "client": "alice", "montant": 30}
print(c.traiter(msg), c.traiter(msg), c.soldes)    # débité ignoré (doublon) {'alice': 70}
```

Deux patterns complètent ce dispositif :

- **Transactional outbox** : pour ne jamais « enregistrer en base sans publier l'événement » (ou l'inverse), on écrit l'événement dans une table `outbox` **dans la même transaction** que la donnée ; un processus séparé publie ensuite cette table vers Kafka.
- **Saga** : une transaction métier répartie entre services est découpée en étapes locales ; en cas d'échec, on exécute des **actions de compensation** (rembourser, libérer le stock), puisqu'il n'y a pas de transaction ACID globale.

### Appels synchrones résilients

```python
import random

def appeler_avec_retries(appel, tentatives=4, base=0.2, plafond=5.0):
    """Retry avec backoff exponentiel et jitter complet ; à réserver aux erreurs transitoires."""
    for i in range(tentatives):
        try:
            return appel()
        except TimeoutError:
            if i == tentatives - 1:
                raise
            attente = random.uniform(0, min(plafond, base * 2 ** i))
            print(f"tentative {i + 1} échouée, nouvel essai dans {attente:.2f} s")
            # time.sleep(attente) en vrai

reponses = iter([TimeoutError(), TimeoutError(), "200 OK"])
def appel_instable():
    r = next(reponses)
    if isinstance(r, Exception):
        raise r
    return r

random.seed(0)
print(appeler_avec_retries(appel_instable))
```

| Mécanisme | Rôle |
| --- | --- |
| **Timeout** | ne jamais attendre indéfiniment ; toujours en fixer un |
| **Retry + backoff + jitter** | absorber les erreurs passagères sans synchroniser les clients (sinon : *thundering herd*) |
| **Circuit breaker** | après N échecs, couper les appels pendant un temps pour laisser le service récupérer |
| **Idempotence** | condition pour retenter sans risque (`PUT`, clé d'idempotence sur `POST`) |

## 2. Scalabilité

- **Verticale** (*scale up*) : une machine plus grosse. Simple, mais plafonnée et chère.
- **Horizontale** (*scale out*) : plus de machines identiques derrière un **répartiteur de charge**. Elle exige des services **sans état** (*stateless*) : session, fichiers téléversés et cache partagé vont dans des services externes (Redis, S3, base de données).

### Répartition de charge

| Algorithme | Principe | Quand |
| --- | --- | --- |
| Round robin | à tour de rôle | requêtes homogènes |
| Least connections | serveur le moins occupé | durées de requête variables (inférence ML) |
| Hachage (IP, clé) | même client → même serveur | affinité, caches locaux ; hachage **cohérent** pour limiter les remaniements |

On distingue la couche **L4** (TCP, rapide, aveugle au contenu) et la couche **L7** (HTTP : routage par chemin, en-têtes, terminaison TLS). Le répartiteur s'appuie sur des **health checks** pour retirer les instances malades.

::: viz hachage Hachage cohérent : ajouter un nœud ne déplace qu'une fraction des clés
methode: coherent
noeuds: 4
cles: 24
:::

### Cache

Le **cache-aside** (ou *lazy loading*) est le schéma le plus courant : lire dans le cache ; en cas d'absence (*miss*), lire la source, puis remplir le cache avec une durée de vie (**TTL**).

```python
import time

class CacheTTL:
    def __init__(self, ttl):
        self.ttl, self.donnees, self.hits, self.miss = ttl, {}, 0, 0

    def obtenir(self, cle, charger):
        entree = self.donnees.get(cle)
        if entree and entree[1] > time.monotonic():
            self.hits += 1
            return entree[0]
        self.miss += 1
        valeur = charger(cle)                                   # appel lent : base, API, modèle
        self.donnees[cle] = (valeur, time.monotonic() + self.ttl)
        return valeur

def profil_client(cle):
    return {"id": cle, "segment": "premium"}                    # imagine 80 ms de SQL ici

cache = CacheTTL(ttl=60)
for cle in ["c1", "c2", "c1", "c1", "c3", "c2"]:
    cache.obtenir(cle, profil_client)
print(f"hits={cache.hits} miss={cache.miss} taux={cache.hits / 6:.0%}")   # hits=3 miss=3 taux=50%
```

::: warn Les deux choses difficiles
« Il n'y a que deux choses difficiles en informatique : l'invalidation de cache et nommer les choses » (Phil Karlton). Un cache sert des données **potentiellement périmées** pendant le TTL : c'est un choix métier (un catalogue peut avoir 5 minutes de retard, un solde bancaire non). Attention aussi au **cache stampede** : quand une clé très demandée expire, mille requêtes chargent la source en même temps. Remèdes : verrou par clé, TTL avec une part aléatoire, rafraîchissement anticipé.
:::

### Dimensionner : la loi de Little

Pour un système stable : \(L = \lambda \times W\), où \(L\) est le nombre moyen de requêtes **en cours**, \(\lambda\) le **débit** (requêtes/s) et \(W\) le **temps moyen** passé dans le système.

Exemple : une API de prédiction reçoit 200 req/s et chaque inférence dure 50 ms. Il y a donc en moyenne \(200 \times 0{,}05 = 10\) requêtes simultanées. Si une instance traite 4 requêtes en parallèle sans dégradation, il faut au moins 3 instances ; on en prévoit 4 ou 5 pour absorber les pics et la perte d'une instance.

### Le théorème CAP, sans contresens

En cas de **partition réseau** (P), un système distribué doit choisir entre **cohérence** (C : toutes les lectures voient la dernière écriture) et **disponibilité** (A : chaque requête reçoit une réponse). Hors partition, le vrai compromis porte sur la **latence** contre la cohérence (formulation PACELC de Daniel Abadi). Les choix courants : base relationnelle avec réplica synchrone (CP), Cassandra ou DynamoDB en lecture éventuelle (AP, cohérence réglable).

## 3. Architectures pour la data et l'IA

| Mode de service d'un modèle | Principe | Exemple | Points d'attention |
| --- | --- | --- | --- |
| **Inférence batch** | un job planifié (Airflow) score tout le monde, résultats en table | score de churn chaque nuit | simple et peu cher ; prédictions vieilles de quelques heures |
| **Inférence en ligne** | API synchrone (FastAPI) appelée à la demande | scoring de fraude au paiement | latence (p99), mise à l'échelle, mêmes features qu'à l'entraînement |
| **Inférence streaming** | consommateur Kafka qui score chaque événement | détection d'anomalies IoT | état, ordre, exactement-une-fois coûteux |
| **Embarquée** | le modèle tourne sur l'appareil | clavier de smartphone | taille du modèle, mises à jour |

Pour les pipelines de données :

- **Architecture lambda** (Nathan Marz, 2011) : une couche **batch** (exacte, lente) et une couche **vitesse** (approximative, temps réel), fusionnées à la lecture. Défaut : deux codes à maintenir pour la même logique.
- **Architecture kappa** (Jay Kreps, 2014) : **tout est flux** ; pour recalculer, on rejoue le journal Kafka. Un seul code.
- **Lakehouse** : un lac de données (S3) avec un format de tables transactionnelles (Delta Lake, Apache Iceberg) qui sert à la fois la BI et le ML.

::: tip Le piège du training/serving skew
Si les features sont calculées en SQL pour l'entraînement et réécrites en Python pour l'API, les deux versions divergent tôt ou tard, et le modèle se dégrade silencieusement en production. Remèdes : **un seul code** de transformation (par exemple un `Pipeline` scikit-learn sérialisé avec le modèle), ou un **feature store** (Feast) qui sert les mêmes features hors ligne et en ligne.
:::

### Documenter la décision : l'ADR

Un **ADR** (*Architecture Decision Record*, Michael Nygard, 2011) est un court fichier Markdown versionné avec le code :

```markdown
# ADR 007 — Servir le score de churn en batch quotidien

## Statut
Accepté (2026-03-15)

## Contexte
Le CRM consulte le score une fois par jour ; 2 M de clients ; pas d'exigence temps réel.

## Décision
Job Airflow nocturne qui écrit les scores dans la table `scores_churn` ; pas d'API en ligne.

## Conséquences
+ Coût et complexité faibles, recalcul complet facile.
− Les nouveaux clients n'ont pas de score avant J+1 (accepté par le métier).
```

::: quiz Quiz 2.1 — Idempotence
Un consommateur Kafka crédite un compte à chaque message `VirementRecu`. Après un redémarrage, certains messages sont relus. Que faut-il mettre en place ?

- [ ] Désactiver les retries côté producteur
- [x] Enregistrer l'identifiant de chaque message traité, dans la même transaction que le crédit, et ignorer les doublons
- [ ] Traiter les messages deux fois plus vite
- [ ] Utiliser HTTP au lieu de Kafka
  > La livraison « au moins une fois » est la garantie réaliste. On rend le traitement **idempotent** grâce à une clé unique et une contrainte d'unicité en base. Si l'enregistrement de l'identifiant n'est pas dans la même transaction que le crédit, une panne entre les deux recrée le problème.
:::

::: quiz Quiz 2.2 — Loi de Little
Une API traite 500 requêtes par seconde avec un temps de réponse moyen de 120 ms. Combien de requêtes sont en cours en moyenne ?

- [ ] 4
- [ ] 6
- [x] 60
- [ ] 600
  > \(L = \lambda W = 500 \times 0{,}12 = 60\). Si le temps de réponse double (base lente), le nombre de requêtes simultanées double aussi : c'est pourquoi une dépendance lente sature les pools de connexions et les threads.
:::

::: quiz Quiz 2.3 — Choisir un mode d'inférence
Une banque veut bloquer une transaction frauduleuse **avant** de l'accepter, en moins de 100 ms. Quel mode de service convient ?

- [ ] Inférence batch nocturne
- [x] Inférence en ligne synchrone, avec des features précalculées disponibles à faible latence
- [ ] Architecture lambda avec recalcul hebdomadaire
- [ ] Envoi des transactions par e-mail à un analyste
  > La décision doit précéder la réponse : c'est un appel synchrone. Pour tenir 100 ms, les features coûteuses (historique du client) sont précalculées et servies par un store rapide (Redis, feature store en ligne). Un batch arriverait trop tard.
:::

::: exo Exercice 2 — Concevoir un service de recommandation
Un site de e-commerce (1 M de visiteurs/jour, pic de 300 pages/s) veut afficher des recommandations personnalisées sur la page d'accueil. Le modèle de filtrage collaboratif met 2 heures à s'entraîner sur tout l'historique ; une inférence pour un utilisateur prend 30 ms.

Propose une architecture : mode d'inférence, cache, comportement en cas de panne, et une décision à consigner dans un ADR.
?? Voir la solution
Une proposition raisonnable (d'autres sont défendables si elles sont argumentées) :

1. **Entraînement** : job Airflow quotidien qui réentraîne le modèle et le publie dans un registre de modèles (MLflow).
2. **Précalcul batch** : après l'entraînement, on calcule le top 20 des produits pour chaque utilisateur actif et on l'écrit dans Redis (`reco:<user_id>`). La page d'accueil ne fait qu'une **lecture clé-valeur** (< 5 ms).
3. **En ligne seulement pour les cas manquants** : nouvel utilisateur ou clé absente → appel à une API d'inférence (30 ms) ou, plus simple, recommandations **populaires** du moment.
4. **Dimensionnement** : avec la loi de Little, \(300 \times 0{,}005 = 1{,}5\) lectures Redis simultanées en moyenne : trivial. Même si 10 % des requêtes passent par l'API, \(30 \times 0{,}03 \approx 1\) inférence simultanée en moyenne : 2 instances suffisent, plus une marge.
5. **Panne** : si Redis ou l'API sont indisponibles, timeout court (50 ms) puis **dégradation gracieuse** vers la liste des best-sellers, mise en cache localement. La page d'accueil ne doit jamais tomber à cause des recommandations.
6. **ADR** : « Recommandations précalculées en batch plutôt que calculées en ligne ». Contexte : charge, coût, fraîcheur acceptable de 24 h. Conséquence : les clics du jour ne sont pas pris en compte ; à réévaluer si le métier demande de la réactivité (on passerait alors à un réordonnancement en ligne à partir des événements de navigation).
:::

::: culture Repères
- **1961** : John Little démontre la loi \(L = \lambda W\). **2000** : Eric Brewer énonce la conjecture CAP, démontrée en 2002 par Seth Gilbert et Nancy Lynch.
- **2007** : Michael Nygard publie *Release It!*, qui popularise le **circuit breaker** et la conception pour la panne.
- **2011** : Nathan Marz décrit l'architecture lambda ; LinkedIn ouvre le code de **Kafka**. **2014** : Jay Kreps propose l'architecture kappa (*Questioning the Lambda Architecture*).

Ressources : [Martin Fowler : Circuit Breaker](https://martinfowler.com/bliki/CircuitBreaker.html), [microservices.io : Saga, Outbox](https://microservices.io/patterns/data/saga.html), [AWS : Exponential backoff and jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), [Jay Kreps : Questioning the Lambda Architecture](https://www.oreilly.com/radar/questioning-the-lambda-architecture/), [ADR (adr.github.io)](https://adr.github.io/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Synchrone | simple et cohérent, mais couplage temporel ; disponibilités qui se multiplient |
| Asynchrone | découplage, absorption des pics ; au moins une fois → idempotence ; outbox, saga |
| Résilience | timeout toujours, retry avec backoff et jitter, circuit breaker |
| Scalabilité | horizontale = services stateless + répartiteur + health checks |
| Cache | cache-aside + TTL ; données périmées assumées ; attention au stampede |
| Dimensionnement | loi de Little \(L = \lambda W\) ; CAP en cas de partition, latence contre cohérence sinon |
| Data/IA | batch, en ligne, streaming ; lambda vs kappa ; éviter le training/serving skew ; décisions dans des ADR |

## 🔗 Voir aussi

- **Matière** : [[Cours/architecture-logicielle/Index Architecture logicielle|Index Architecture logicielle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/architecture-logicielle/md/0-monolithe-couches-hexagonale|Monolithe, microservices, couches et hexagonale]]
- **Liens** : [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/airflow/Index Airflow|Airflow]] · [[Cours/kubernetes/Index Kubernetes|Kubernetes]] · [[Cours/observabilite/Index Observabilité|Observabilité]]
