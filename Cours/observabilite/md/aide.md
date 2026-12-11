---
title: Antisèche Observabilité
subtitle: Logs structurés, métriques et percentiles, cardinalité, traces, RED et USE, SLI/SLO/SLA, budget d'erreur, alertes, incidents et surveillance des modèles — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: observabilité, monitoring, logs, JSON, corrélation, métriques, compteur, jauge, histogramme, percentile, Prometheus, PromQL, rate, cardinalité, traces, span, OpenTelemetry, RED, USE, SLI, SLO, SLA, budget d'erreur, burn rate, alerte, runbook, incident, post-mortem, MTTR, dérive, PSI
niveau: Révision express
---

Fiche de révision des deux modules : les trois signaux, puis objectifs, alertes, incidents et ML.

## Surveiller ou observer ?

**Monitoring** : répondre aux questions prévues (le service est-il up ?). **Observabilité** : pouvoir répondre aux questions **imprévues** à partir des signaux émis : **logs**, **métriques**, **traces**.

## Logs

```python
import json, logging, sys, uuid

class FormatJSON(logging.Formatter):
    def format(self, r):
        return json.dumps({"niveau": r.levelname, "message": r.getMessage(), **getattr(r, "contexte", {})},
                          ensure_ascii=False)

h = logging.StreamHandler(sys.stdout)          # sortie standard : le collecteur s'en charge
h.setFormatter(FormatJSON())
log = logging.getLogger("api")
log.addHandler(h)
log.setLevel(logging.INFO)
log.info("prediction servie", extra={"contexte": {"request_id": str(uuid.uuid4())[:8], "latence_ms": 42, "modele": "1.4.2"}})
```

Structurés (JSON), **niveaux** (DEBUG, INFO, WARNING, ERROR), **identifiant de corrélation**, jamais de mot de passe ni de donnée personnelle inutile.

## Métriques

| Type | Exemple |
| --- | --- |
| **compteur** (ne fait que croître) | requêtes totales → `rate(http_requests_total[5m])` |
| **jauge** | mémoire utilisée, file d'attente |
| **histogramme** | latences → percentiles |
| résumé | percentiles calculés côté client |

**La moyenne ment** : raisonner en **p50, p95, p99**. Piège de la **cardinalité** : un label ne prend qu'un petit nombre de valeurs (méthode, code de statut), jamais `user_id` ou `request_id` (ceux-ci vont dans les logs et traces).

**RED** par service : *Rate*, *Errors*, *Duration*. **USE** par ressource : *Utilization*, *Saturation*, *Errors*.

## Traces

Une **trace** = arbre de **spans** (opération, début, durée, attributs) à travers les services, propagée par l'en-tête `traceparent` (W3C). **OpenTelemetry** : standard ouvert pour instrumenter logs, métriques et traces. Échantillonner pour maîtriser le volume.

## SLI, SLO, SLA

| | Définition | Exemple |
| --- | --- | --- |
| **SLI** | mesure vécue par l'utilisateur | % de requêtes < 300 ms et sans erreur |
| **SLO** | objectif interne | 99,9 % sur 30 jours |
| **SLA** | engagement contractuel | remboursement si < 99,5 % |

**Budget d'erreur** = \((1 - \text{SLO}) \times \text{période}\) : 99,9 % sur 30 jours → **43,2 min**. Jamais 100 %.

```python
for slo in (0.99, 0.999, 0.9999):
    print(f"SLO {slo:.2%} : {(1 - slo) * 30 * 24 * 60:.1f} min d'indisponibilité par 30 jours")
```

## Alertes

Alerter sur des **symptômes** visibles par l'utilisateur, **actionnables**, avec un **runbook**. Alerter sur le **taux de consommation** du budget (*burn rate*), multi-fenêtres : un taux de 14,4 sur 1 h consomme 2 % du budget mensuel en une heure.

## Incidents

Un **commandant** d'incident ; **atténuer d'abord** (rollback), comprendre ensuite ; communiquer régulièrement ; **post-mortem sans blâme** avec actions correctives. Indicateurs : MTTD (détection), MTTR (rétablissement).

## Surveiller un modèle

Qualité des entrées (nulls, schéma) · dérive des entrées et des prédictions (**PSI** : < 0,1 stable, > 0,25 importante ; test de **Kolmogorov-Smirnov**) · performance réelle quand les **étiquettes** arrivent · version du modèle dans chaque log.

::: quiz Auto-test — cardinalité
Pourquoi ne pas mettre `user_id` en label d'une métrique Prometheus ?
- [ ] Parce que c'est une donnée personnelle seulement
- [x] Parce que chaque valeur crée une série temporelle : des millions de séries saturent le stockage et les requêtes
- [ ] Parce que Prometheus refuse les nombres
> L'identifiant va dans les logs et les traces ; les métriques gardent des labels à faible cardinalité.
:::

::: culture Ressources
- [Google SRE Book](https://sre.google/sre-book/table-of-contents/) · [OpenTelemetry](https://opentelemetry.io/docs/) · [Prometheus](https://prometheus.io/docs/) · [W3C Trace Context](https://www.w3.org/TR/trace-context/)
:::
