---
title: Observabilité — logs, métriques et traces
subtitle: Comprendre ce qui se passe dans un système en production, à partir de ce qu'il émet.
domains: DATA, IA, BIG DATA
tags: observabilité, monitoring, logs structurés, niveaux de log, identifiant de corrélation, métriques, compteur, jauge, histogramme, percentile, Prometheus, PromQL, cardinalité, traces distribuées, span, OpenTelemetry, RED, USE
niveau: Intermédiaire
duree: 70 min
objectifs: Distinguer surveillance et observabilité et les trois signaux (logs, métriques, traces) ; produire des logs structurés et corrélables sans données sensibles ; choisir le bon type de métrique ; raisonner en percentiles plutôt qu'en moyenne ; éviter l'explosion de cardinalité ; instrumenter une trace distribuée avec OpenTelemetry ; appliquer les méthodes RED et USE.
---

::: goal Prérequis
- **API** (FastAPI) et **Docker** ; **Kubernetes** (conseillé) pour le contexte de déploiement.
- **Statistiques** : moyenne, médiane, quantiles, distributions asymétriques (Mathématiques — Module 4).
- Python : module `logging`, décorateurs, dictionnaires.
:::

## 1. Surveiller ou observer ?

La **surveillance** (*monitoring*) répond à des questions **prévues** : « le CPU dépasse-t-il 90 % ? », « le service répond-il ? ». L'**observabilité** est la capacité à répondre à des questions **imprévues** à partir des signaux émis : « pourquoi les clients de Lyon sur l'application mobile ont-ils des prédictions lentes depuis la mise en production de 14 h ? ». Dans un système distribué (microservices, files de messages, modèles servis séparément), les pannes sont rarement celles qu'on avait anticipées.

| Signal | Ce que c'est | Force | Coût / limite |
| --- | --- | --- | --- |
| **Logs** | événements horodatés et détaillés | contexte riche, débogage précis | volume énorme, coûteux à stocker et chercher |
| **Métriques** | valeurs numériques agrégées dans le temps | bon marché, tableaux de bord, alertes | peu de détail, attention à la cardinalité |
| **Traces** | parcours d'une requête à travers les services | où est passé le temps, qui appelle qui | instrumentation, échantillonnage |

Les trois se complètent : une **métrique** déclenche l'alerte (latence p99 en hausse), une **trace** montre quel service ralentit, les **logs** de ce service expliquent pourquoi.

## 2. Des logs utiles

### 2.1 Structurés, pas des phrases

Un log `"Prédiction faite pour le client 42 en 37 ms"` est lisible par un humain mais difficile à filtrer à grande échelle. Un log **structuré** (JSON, une ligne par événement) se requête comme une table : « toutes les prédictions de plus de 500 ms du modèle v14 ».

```python
import json
import logging
import sys
import time
import uuid

class FormatJSON(logging.Formatter):
    def format(self, record):
        evenement = {
            "ts": time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(record.created)),
            "niveau": record.levelname,
            "service": "api-scoring",
            "message": record.getMessage(),
        }
        evenement.update(getattr(record, "champs", {}))      # champs métier passés via extra=
        return json.dumps(evenement, ensure_ascii=False)

log = logging.getLogger("api")
gestionnaire = logging.StreamHandler(sys.stdout)
gestionnaire.setFormatter(FormatJSON())
log.addHandler(gestionnaire)
log.setLevel(logging.INFO)

id_requete = str(uuid.uuid4())                               # identifiant de corrélation
log.info("prediction", extra={"champs": {"request_id": id_requete, "modele": "v14", "duree_ms": 37, "score_classe": "faible"}})
log.debug("détail interne non émis en production")           # filtré : niveau INFO
log.warning("latence élevée", extra={"champs": {"request_id": id_requete, "duree_ms": 812}})
```

### 2.2 Les règles d'un bon log

- **Niveaux** : `DEBUG` (développement), `INFO` (événements normaux significatifs), `WARNING` (anomalie récupérée), `ERROR` (échec d'une opération), `CRITICAL` (le service ne peut plus fonctionner). En production, on émet INFO et au-dessus.
- **Identifiant de corrélation** (`request_id`, `trace_id`) propagé de service en service : il permet de reconstituer tout le parcours d'une requête.
- **Pas de données sensibles** : ni mots de passe, ni jetons, ni données personnelles inutiles (RGPD) ; masquer ou pseudonymiser (HMAC, cours de cryptographie).
- Écrire sur la **sortie standard** dans un conteneur : la plateforme (Kubernetes, Docker) collecte et achemine vers un système central (Loki, Elasticsearch/OpenSearch, Cloud Logging).
- Logger les **erreurs avec leur contexte** (`log.exception(...)` ajoute la trace de pile) et **une seule fois**, là où on les traite.

## 3. Métriques

### 3.1 Les quatre types

| Type | Comportement | Exemples |
| --- | --- | --- |
| **Compteur** (*counter*) | ne fait qu'augmenter (remis à zéro au redémarrage) | requêtes servies, erreurs, octets envoyés |
| **Jauge** (*gauge*) | monte et descend | mémoire utilisée, taille d'une file, connexions ouvertes |
| **Histogramme** | répartit les observations dans des intervalles (*buckets*) | durées de requêtes, tailles de réponses |
| **Résumé** (*summary*) | quantiles calculés côté client | (non agrégeable entre instances : préférer l'histogramme) |

Un compteur brut est peu parlant ; on regarde son **taux** : `rate(http_requests_total[5m])` en **PromQL** donne le nombre de requêtes par seconde sur les 5 dernières minutes, et gère les remises à zéro.

### 3.2 La moyenne ment : raisonner en percentiles

Les latences ont une distribution **asymétrique** : la plupart des requêtes sont rapides, quelques-unes très lentes. La moyenne masque ces dernières, que vivent pourtant de vrais utilisateurs.

```python
import random
import statistics

rng = random.Random(0)
# 98 % de requêtes rapides (~40 ms), 2 % très lentes (~2 s, ex. cache froid ou ramasse-miettes)
latences = [rng.gauss(40, 8) if rng.random() < 0.98 else rng.gauss(2000, 300) for _ in range(100_000)]

def percentile(valeurs, p):
    s = sorted(valeurs)
    return s[min(len(s) - 1, int(p / 100 * len(s)))]

print(f"moyenne {statistics.mean(latences):7.1f} ms")
for p in (50, 95, 99, 99.9):
    print(f"p{p:<5} {percentile(latences, p):7.1f} ms")
# moyenne    78.9 ms
# p50       40.2 ms
# p95       55.0 ms
# p99     1996.8 ms
# p99.9   2493.5 ms
```

La moyenne (≈ 80 ms) ne correspond à **aucune** requête réelle ; la médiane (p50 ≈ 40 ms) décrit l'expérience typique ; le **p99** (≈ 2 s) décrit ce que vit 1 requête sur 100. Un utilisateur qui charge une page appelant 20 services a de bonnes chances de subir au moins un p99 : \(1 - 0{,}99^{20} \approx 18\,\%\). On suit donc p50, p95 et p99, calculés à partir d'**histogrammes** (agrégeables entre instances).

### 3.3 Prometheus et le piège de la cardinalité

**Prometheus** (CNCF) **récupère** (*pull*) les métriques que chaque service expose en texte sur `/metrics`, toutes les 15 à 30 secondes, et les stocke en séries temporelles. Chaque combinaison unique de **labels** crée une série distincte.

```python
# Nombre de séries temporelles pour un histogramme de latence avec ses labels
buckets = 12                               # intervalles de l'histogramme (+ _sum et _count)
methodes, routes, codes = 4, 25, 6
instances = 30
series_ok = (buckets + 2) * methodes * routes * codes * instances
print(f"{series_ok:,} séries")             # 252,000 : gérable

utilisateurs = 200_000                     # ajouter user_id comme label…
print(f"{series_ok * utilisateurs:,} séries")   # 50,400,000,000 : la base explose
```

::: warn Jamais d'identifiant en label
Un label ne doit prendre qu'un **petit nombre** de valeurs (méthode, route **générique** `/clients/{id}` et non `/clients/42`, code HTTP, version du modèle). Un identifiant d'utilisateur, de requête ou une URL brute multiplie les séries par des millions : mémoire saturée, requêtes impossibles, facture qui explose chez un fournisseur facturant à la série. Ce qui est propre à une requête va dans les **logs** et les **traces**.
:::

### 3.4 Que mesurer : RED et USE

- **RED** (pour chaque **service**) : **R**ate (requêtes/s), **E**rrors (taux d'erreurs), **D**uration (distribution des latences). Les trois « signaux d'or » de Google ajoutent la **saturation**.
- **USE** (pour chaque **ressource** : CPU, mémoire, disque, réseau) : **U**tilisation, **S**aturation (file d'attente, pression), **E**rreurs.
- Pour un **modèle de ML** en plus : volume de prédictions, distribution des scores, part de valeurs manquantes en entrée, version du modèle, latence d'inférence (module suivant).

## 4. Traces distribuées

Une **trace** suit une requête de bout en bout. Elle est composée de **spans** : chacun représente une opération (appel HTTP, requête SQL, inférence) avec un début, une durée, un parent et des attributs. Les identifiants voyagent entre services dans l'en-tête **W3C `traceparent`**.

```text
trace 4bf92f35…  POST /predict                              ├──────────────────── 312 ms ─┤
  span  api-gateway : authentifier                          ├─ 8 ms
  span  api-scoring : charger les features (feature store)     ├────── 180 ms ──────┤   ← le coupable
  span  api-scoring : inférence modèle v14                                            ├─ 45 ms
  span  api-scoring : écrire la prédiction (Kafka)                                         ├─ 12 ms
```

**OpenTelemetry** (OTel) est le standard ouvert (CNCF) pour produire logs, métriques et traces avec une API unique, puis les envoyer vers n'importe quel outil (Jaeger, Grafana Tempo, Datadog, Honeycomb…). Beaucoup de bibliothèques sont instrumentées automatiquement (FastAPI, requests, SQLAlchemy).

```python
# pip install opentelemetry-sdk — trace locale affichée dans la console
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, SimpleSpanProcessor

fournisseur = TracerProvider()
fournisseur.add_span_processor(SimpleSpanProcessor(ConsoleSpanExporter()))
trace.set_tracer_provider(fournisseur)
traceur = trace.get_tracer("api-scoring")

with traceur.start_as_current_span("predict") as racine:
    racine.set_attribute("modele.version", "v14")
    with traceur.start_as_current_span("charger_features"):
        pass                                       # appel au feature store
    with traceur.start_as_current_span("inference"):
        pass                                       # model.predict(...)
```

En production, on **échantillonne** les traces (par exemple 1 % des requêtes normales, 100 % des erreurs et des requêtes lentes, grâce à l'échantillonnage en fin de trace) pour maîtriser le volume.

::: quiz Quiz 1.1 — Quel signal ?
Tu veux savoir **quel service** fait perdre 2 secondes à certaines requêtes de prédiction qui traversent 5 microservices. Quel signal est le plus adapté ?

- [ ] Une métrique de CPU par nœud
- [x] Les traces distribuées
- [ ] Le nombre total de requêtes
- [ ] Les logs d'un seul service
  > Une trace montre la répartition du temps entre les spans de chaque service pour une même requête. Les métriques indiquent qu'il y a un problème, les logs d'un service n'ont que sa partie de l'histoire.
:::

::: quiz Quiz 1.2 — Cardinalité
Quel label est acceptable sur une métrique Prometheus de latence ?

- [ ] `user_id`
- [ ] `url` complète (avec identifiants et paramètres)
- [x] `route` générique (`/clients/{id}`), `methode`, `code`
- [ ] `request_id`
  > Les labels doivent avoir un ensemble de valeurs petit et borné. Les identifiants et URL brutes créent une série par valeur : des millions de séries. Ils ont leur place dans les logs et les traces.
:::

::: exo Exercice 1 — Instrumenter une API de prédiction
Pour une API FastAPI qui sert un modèle, liste les métriques (nom, type, labels), les logs et les spans que tu ajouterais. Donne aussi deux choses à **ne pas** faire.
?? Voir la solution
**Métriques** (méthode RED + ML) :
- `http_requests_total` (compteur ; labels `route`, `methode`, `code`) → débit et taux d'erreurs ;
- `http_request_duration_seconds` (histogramme ; `route`) → p50/p95/p99 ;
- `predictions_total` (compteur ; `modele_version`, `classe_predite`) → volume et répartition des prédictions ;
- `prediction_score` (histogramme ; `modele_version`) → dérive de la distribution des scores ;
- `features_manquantes_total` (compteur ; `feature`) → qualité des entrées ;
- `modele_charge_info` (jauge à 1 ; `version`) → quelle version tourne où.

**Logs** structurés : un événement par prédiction **en erreur** ou anormale (avec `request_id`, version, durée), démarrage/chargement du modèle, erreurs avec trace de pile. **Spans** : requête entrante, lecture des features, prétraitement, inférence, écriture du résultat.

**À ne pas faire** : mettre `client_id` ou le texte d'entrée en label de métrique ; journaliser les entrées complètes du modèle (données personnelles, volume) ; logger chaque requête réussie en INFO à très fort trafic sans échantillonnage.
:::

::: culture Repères
- Le terme **observabilité** vient de la théorie du contrôle (**Rudolf Kálmán**, 1960) : un système est observable si son état interne se déduit de ses sorties.
- **Dapper** (Google, article de 2010) inspire Zipkin (Twitter, 2012) et Jaeger (Uber, 2015). **Prometheus** naît chez SoundCloud en 2012, inspiré de Borgmon (Google), et devient le 2e projet de la CNCF en 2016. **OpenTelemetry** (2019) fusionne OpenTracing et OpenCensus.
- Les méthodes **USE** (Brendan Gregg, 2012) et **RED** (Tom Wilkie, 2015), et les « quatre signaux d'or » du livre *Site Reliability Engineering* de Google (2016).

Ressources : [OpenTelemetry — documentation Python](https://opentelemetry.io/docs/languages/python/), [Prometheus — bonnes pratiques de nommage et labels](https://prometheus.io/docs/practices/naming/), [Google SRE Book — Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| Observabilité | répondre aux questions imprévues ; logs + métriques + traces |
| Logs | structurés (JSON), niveaux, identifiant de corrélation, pas de données sensibles, sortie standard |
| Métriques | compteur, jauge, histogramme ; `rate()` ; percentiles plutôt que moyenne |
| Cardinalité | labels à petit nombre de valeurs ; identifiants dans les logs et traces |
| Traces | spans, `traceparent`, OpenTelemetry, échantillonnage |
| Quoi mesurer | RED par service, USE par ressource, + signaux spécifiques au modèle |

## 🔗 Voir aussi

- **Matière** : [[Cours/observabilite/Index Observabilité|Index Observabilité]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/observabilite/md/1-slo-alertes-incidents|SLI, SLO, alertes, incidents et surveillance des modèles]]
- **Liens** : [[Cours/mlops/md/1-deploiement-monitoring|MLOps — monitoring]] · [[Cours/kubernetes/Index Kubernetes|Kubernetes]] · [[Cours/api/md/1-fastapi-ml|API — FastAPI et ML]]
