---
title: Observabilité — SLI, SLO, alertes, incidents et surveillance des modèles
subtitle: Définir ce que « marcher » veut dire, être réveillé pour les bonnes raisons, et détecter qu'un modèle se dégrade en silence.
domains: DATA, IA, BIG DATA
tags: SLI, SLO, SLA, budget d'erreur, disponibilité, taux de consommation, burn rate, alertes, astreinte, incident, post-mortem, dérive des données, PSI, Kolmogorov-Smirnov, surveillance des modèles
niveau: Intermédiaire à avancé
duree: 75 min
objectifs: Définir SLI, SLO et SLA et calculer un budget d'erreur ; concevoir des alertes sur les symptômes avec des taux de consommation ; organiser la réponse à incident et rédiger un post-mortem sans blâme ; surveiller un modèle de ML en production (dérive des entrées, des prédictions, performance avec étiquettes tardives) avec PSI et test de Kolmogorov-Smirnov.
---

::: goal Prérequis
- **Module précédent** : logs, métriques, percentiles, traces.
- **Statistiques** : distributions, tests d'hypothèse (Mathématiques — Module 4). **ML — Évaluation** : métriques de classification.
- **MLOps** (conseillé) : cycle de vie d'un modèle en production.
:::

## 1. SLI, SLO, SLA

| Terme | Définition | Exemple |
| --- | --- | --- |
| **SLI** (*indicator*) | une mesure de la qualité vécue par l'utilisateur, souvent un ratio « bons événements / total » | part des requêtes `/predict` réussies **et** servies en moins de 300 ms |
| **SLO** (*objective*) | la cible interne sur un SLI, sur une fenêtre | 99,5 % sur 28 jours glissants |
| **SLA** (*agreement*) | un engagement **contractuel** envers un client, avec pénalités | 99 % par mois, sinon avoir de 10 % |

On fixe le SLO **plus strict** que le SLA (marge de sécurité), et **jamais à 100 %** : chaque « 9 » supplémentaire coûte beaucoup plus cher (redondance, astreintes, lenteur des déploiements), et les utilisateurs ne perçoivent pas la différence au-delà de la fiabilité de leur propre connexion.

### Le budget d'erreur

Le complément du SLO est le **budget d'erreur** : ce qu'on a le **droit** de rater.

```python
def indisponibilite_autorisee(slo, jours=30):
    minutes = jours * 24 * 60
    return (1 - slo) * minutes

for slo in (0.99, 0.995, 0.999, 0.9999):
    m = indisponibilite_autorisee(slo)
    print(f"SLO {slo:.2%} : {m:7.1f} min/mois ({m / 60:.1f} h)")
# SLO 99.00% :   432.0 min/mois (7.2 h)
# SLO 99.50% :   216.0 min/mois (3.6 h)
# SLO 99.90% :    43.2 min/mois (0.7 h)
# SLO 99.99% :     4.3 min/mois (0.1 h)

# Pour un SLO exprimé en requêtes : 99,9 % de 50 millions de requêtes par mois
print(f"{(1 - 0.999) * 50_000_000:,.0f} requêtes en échec autorisées ce mois-ci")   # 50,000
```

Le budget devient un outil de **décision** partagé entre développement et exploitation : tant qu'il reste du budget, on déploie et on expérimente ; s'il est épuisé, on gèle les nouveautés et on investit dans la fiabilité. Il remplace le débat « vitesse contre stabilité » par un chiffre.

## 2. Des alertes qui méritent de réveiller quelqu'un

::: def Bonne alerte
Une alerte doit être **urgente** (il faut agir maintenant), **actionnable** (on sait quoi faire), et porter sur un **symptôme** vécu par l'utilisateur (taux d'erreur, latence, fraîcheur des données) plutôt que sur une **cause** possible (CPU à 90 % : peut-être sans aucun impact). Tout le reste va dans un tableau de bord ou un ticket, pas dans le téléphone d'astreinte.
:::

L'excès d'alertes est dangereux : la **fatigue d'alerte** fait ignorer la vraie quand elle arrive. Chaque alerte doit avoir une **procédure** (*runbook*) liée.

### Alerter sur le taux de consommation du budget

Plutôt qu'un seuil fixe (« plus de 1 % d'erreurs »), on mesure la **vitesse** à laquelle on consomme le budget : le **taux de consommation** (*burn rate*) vaut 1 si l'on consomme le budget exactement en 30 jours.

\[ \text{burn rate} = \frac{\text{taux d'erreur observé}}{1 - \text{SLO}} \qquad \text{part du budget consommée} = \text{burn rate} \times \frac{\text{durée de la fenêtre}}{\text{période du SLO}} \]

```python
SLO, PERIODE_H = 0.999, 30 * 24

def burn_rate(taux_erreur):
    return taux_erreur / (1 - SLO)

def budget_consomme(taux_erreur, heures):
    return burn_rate(taux_erreur) * heures / PERIODE_H

print(round(burn_rate(0.0144), 1), f"{budget_consomme(0.0144, 1):.0%}")   # 14.4 2%  : 2 % du budget mensuel en 1 heure
print(round(burn_rate(0.006), 1), f"{budget_consomme(0.006, 6):.0%}")     # 6.0 5%   : 5 % en 6 heures
print(f"budget épuisé en {PERIODE_H / burn_rate(0.0144):.0f} h à ce rythme")   # 50 h
```

La pratique recommandée par Google SRE : alerter (**page**) si le taux de consommation dépasse **14,4** sur 1 heure (2 % du budget en une heure) **et** sur 5 minutes (pour confirmer que c'est toujours en cours) ; ouvrir un **ticket** pour une consommation lente mais durable (taux ~1 sur 3 jours). Cela détecte vite les pannes franches sans réveiller l'astreinte pour une erreur isolée.

## 3. Gérer un incident

1. **Détecter** (alerte, signalement) et **déclarer** l'incident : un canal dédié, un **commandant d'incident** qui coordonne (il ne débogue pas lui-même), un responsable de la communication.
2. **Atténuer d'abord, comprendre ensuite** : revenir à la version précédente (*rollback*), basculer le trafic, désactiver une fonctionnalité par un drapeau. Rétablir le service prime sur la recherche de la cause racine.
3. **Communiquer** régulièrement (page de statut, parties prenantes), avec des faits.
4. **Résoudre**, puis rédiger un **post-mortem sans blâme** : chronologie, impact (en budget d'erreur consommé), causes (techniques **et** organisationnelles), ce qui a bien marché, actions correctives **avec responsables et dates**.

::: tip Pourquoi « sans blâme » ?
Si chercher le coupable est la règle, les gens cachent les erreurs et l'organisation n'apprend rien. Un post-mortem demande « comment le système a-t-il permis cette erreur ? » (pas de garde-fou, revue absente, alerte manquante) plutôt que « qui s'est trompé ? ». On mesure aussi le **MTTD** (délai de détection) et le **MTTR** (délai de rétablissement) pour suivre les progrès.
:::

## 4. Surveiller un modèle de Machine Learning

Un modèle peut se dégrader **sans aucune erreur technique** : le service répond en 40 ms avec un code 200… et des prédictions de plus en plus fausses. Les métriques RED ne le voient pas.

| Type de changement | Ce qui change | Exemple |
| --- | --- | --- |
| **Dérive des données** (*data drift*, covariate shift) | la distribution des entrées \(P(X)\) | nouvelle clientèle plus jeune, nouveau capteur |
| **Dérive de concept** (*concept drift*) | la relation \(P(y \mid X)\) | les fraudeurs changent de méthode, crise économique |
| **Problème de données** | pipeline amont cassé | colonne vide, unité changée (euros → centimes), valeur par défaut |
| **Dérive des prédictions** | la distribution des scores | part de « fraude » prédite qui triple |

**Ce qu'on surveille, du plus rapide au plus fiable :**
1. **Qualité des entrées** : valeurs manquantes, hors domaine, types (immédiat).
2. **Distribution des entrées** et **des prédictions** comparées à une référence (le jeu d'entraînement ou une période saine) — disponible sans attendre les vraies étiquettes.
3. **Performance réelle** (précision, rappel, calibration) quand les **étiquettes** arrivent — souvent avec retard (une fraude est confirmée des semaines plus tard, un défaut de crédit des mois plus tard).

### Mesurer une dérive : PSI et Kolmogorov-Smirnov

Le **PSI** (*Population Stability Index*) compare deux distributions découpées en intervalles (définis sur la référence) :

\[ \text{PSI} = \sum_{i} (p_i - q_i)\,\ln\frac{p_i}{q_i} \]

où \(q_i\) est la part de la référence et \(p_i\) celle de la période observée dans l'intervalle \(i\). Seuils usuels (empiriques, issus du scoring de crédit) : < 0,1 stable ; 0,1–0,25 à surveiller ; > 0,25 dérive importante.

```python
import math
import random

def psi(reference, observe, nb_intervalles=10):
    s = sorted(reference)
    bornes = [s[int(len(s) * k / nb_intervalles)] for k in range(1, nb_intervalles)]   # quantiles de la référence
    def parts(valeurs):
        compte = [0] * nb_intervalles
        for v in valeurs:
            compte[sum(v > b for b in bornes)] += 1
        return [max(c / len(valeurs), 1e-6) for c in compte]                          # évite log(0)
    q, p = parts(reference), parts(observe)
    return sum((pi - qi) * math.log(pi / qi) for pi, qi in zip(p, q))

def ks(a, b):
    """Statistique de Kolmogorov-Smirnov : écart maximal entre les fonctions de répartition empiriques."""
    a, b = sorted(a), sorted(b)
    i = j = 0
    d = 0.0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            i += 1
        else:
            j += 1
        d = max(d, abs(i / len(a) - j / len(b)))
    return d

rng = random.Random(0)
age_entrainement = [rng.gauss(42, 12) for _ in range(20_000)]
semaine_normale = [rng.gauss(42, 12) for _ in range(5_000)]
semaine_campagne = [rng.gauss(33, 10) for _ in range(5_000)]         # campagne marketing ciblant les jeunes

for nom, obs in (("semaine normale", semaine_normale), ("campagne jeunes", semaine_campagne)):
    print(f"{nom:16s} PSI = {psi(age_entrainement, obs):.3f}   KS = {ks(age_entrainement, obs):.3f}")
# semaine normale  PSI = 0.001   KS = 0.016   ← stable
# campagne jeunes  PSI = 0.755   KS = 0.333   ← dérive majeure (PSI > 0,25)
```

Le test de **Kolmogorov-Smirnov** fournit aussi une p-valeur (`scipy.stats.ks_2samp`), mais attention : avec des dizaines de milliers d'observations, **la moindre** différence devient « statistiquement significative ». On raisonne donc sur la **taille de l'effet** (PSI, statistique KS) et sur l'**impact métier**, pas sur la seule p-valeur. Les bibliothèques **Evidently** et **NannyML** (qui estime même la performance sans étiquettes) automatisent ces rapports.

::: warn Une dérive n'implique pas toujours un réentraînement
Une dérive sur une variable peu importante pour le modèle peut n'avoir aucun effet ; à l'inverse, une dérive de concept peut ruiner la performance sans que les entrées bougent. Le bon réflexe : alerte sur les problèmes de **données** (bloquants), surveillance des dérives pondérée par l'importance des variables, et décision de réentraînement fondée sur la **performance** dès que les étiquettes sont disponibles.
:::

::: quiz Quiz 2.1 — Budget d'erreur
Un service a un SLO de disponibilité de 99,9 % sur 30 jours. Un incident l'a rendu indisponible 30 minutes. Quelle part du budget mensuel a été consommée ?

- [ ] 0,1 %
- [ ] 30 %
- [x] Environ 69 %
- [ ] 100 %
  > Le budget vaut \(0{,}001 \times 43\,200 = 43{,}2\) minutes. \(30 / 43{,}2 \approx 69\,\%\). Il reste environ 13 minutes pour le reste du mois : c'est le moment de ralentir les déploiements risqués.
:::

::: quiz Quiz 2.2 — Modèle silencieusement dégradé
Un modèle de détection de fraude répond toujours en 40 ms sans erreur, mais la part de transactions signalées est passée de 0,8 % à 0,1 % en une semaine. Que surveiller pour le détecter automatiquement ?

- [ ] Le CPU des serveurs
- [ ] Le taux d'erreurs HTTP
- [x] La distribution des prédictions et des entrées, comparée à une période de référence
- [ ] Le nombre de redémarrages des pods
  > Les signaux techniques sont normaux. Une dérive de la distribution des prédictions (ici une chute brutale des alertes) est le premier indice disponible, bien avant les étiquettes de fraude confirmées. Ensuite : vérifier les entrées (pipeline amont cassé ?) et la performance quand les étiquettes arrivent.
:::

::: exo Exercice 1 — Définir les SLO d'une API de scoring
Une API de scoring de crédit est appelée par l'application des conseillers bancaires (heures ouvrées), environ 2 millions de fois par mois. Propose deux SLI, leurs SLO, le budget d'erreur correspondant, une alerte rapide et une alerte lente.
?? Voir la solution
- **SLI 1 — disponibilité** : part des requêtes `/score` avec un code non 5xx. **SLO** : 99,9 % sur 28 jours. Budget : \(0{,}1\,\% \times 2\cdot10^6 \approx 2\,000\) requêtes en échec par mois (au prorata de 28 jours).
- **SLI 2 — latence** : part des requêtes servies en moins de 500 ms. **SLO** : 99 % (le p99 doit rester sous 500 ms). Budget : 20 000 requêtes lentes.
- **Alerte rapide (page)** : taux de consommation > 14,4 sur 1 h **et** sur 5 min, pour l'un ou l'autre SLI.
- **Alerte lente (ticket)** : taux de consommation > 1 sur 3 jours.
- En complément, non urgents : tableau de bord de la distribution des scores et du PSI des variables principales (dérive), avec revue hebdomadaire ; alerte bloquante si une variable d'entrée devient massivement manquante.
:::

::: exo Exercice 2 — Lire un rapport de dérive
Le rapport hebdomadaire indique : PSI de `revenu` = 0,31 ; PSI de `age` = 0,04 ; part de `revenu` manquant passée de 2 % à 35 % ; distribution des scores stable ; performance inconnue (étiquettes dans 3 mois). Que conclure et que faire ?
?? Voir la solution
Le PSI élevé de `revenu` est très probablement **causé** par l'explosion des valeurs manquantes (les manquants, remplacés par une valeur par défaut, forment un pic dans un intervalle) : c'est un **problème de données**, pas une évolution de la clientèle. Priorité : enquêter sur le pipeline amont (changement de formulaire, d'API, de jointure) et corriger à la source, car le modèle prédit actuellement sur des données dégradées pour un tiers des dossiers. La stabilité des scores peut être trompeuse (l'imputation peut masquer le problème). En attendant : alerte bloquante sur le taux de manquants, éventuellement **repli** (règle métier ou modèle sans `revenu`) pour les dossiers concernés, et pas de réentraînement sur ces données corrompues.
:::

::: culture Repères
- Les notions de **SLO** et de **budget d'erreur** ont été formalisées par l'équipe **Site Reliability Engineering** de Google (créée par Ben Treynor Sloss en 2003) et popularisées par les livres *Site Reliability Engineering* (2016) et *The Site Reliability Workbook* (2018), qui détaille les alertes par taux de consommation.
- La culture du **post-mortem sans blâme** vient de l'aéronautique et de la médecine ; John Allspaw (Etsy) l'a popularisée dans le logiciel (2012).
- La surveillance des modèles s'est structurée avec l'essor du MLOps (article *Hidden Technical Debt in Machine Learning Systems*, Google, 2015).

Ressources : [Google SRE Workbook — Alerting on SLOs](https://sre.google/workbook/alerting-on-slos/), [Google SRE Book — Postmortem Culture](https://sre.google/sre-book/postmortem-culture/), [Evidently — documentation](https://docs.evidentlyai.com/), [NannyML](https://www.nannyml.com/).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| SLI / SLO / SLA | mesure vécue / cible interne / contrat ; jamais 100 % |
| Budget d'erreur | \((1 - \text{SLO}) \times\) période ; 99,9 % = 43,2 min / 30 jours ; outil de décision |
| Alertes | symptômes, actionnables, runbook ; taux de consommation multi-fenêtres (14,4 sur 1 h) |
| Incidents | commandant, atténuer d'abord, communiquer, post-mortem sans blâme, MTTD/MTTR |
| ML | qualité des entrées, dérive des entrées et des prédictions (PSI, KS), performance quand les étiquettes arrivent |

## 🔗 Voir aussi

- **Matière** : [[Cours/observabilite/Index Observabilité|Index Observabilité]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/observabilite/md/0-logs-metriques-traces|Logs, métriques et traces]]
- **Liens** : [[Cours/mlops/md/1-deploiement-monitoring|MLOps — déploiement et monitoring]] · [[Cours/machine-learning/md/4-evaluation|ML — évaluation]] · [[Cours/mathematiques/md/module-4-statistiques|Mathématiques — statistiques]]
