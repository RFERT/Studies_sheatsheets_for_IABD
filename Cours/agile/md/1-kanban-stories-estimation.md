---
title: Agile — Kanban, user stories, estimation et outils
subtitle: Visualiser et fluidifier le travail, écrire des besoins testables, estimer sans se mentir, et prévoir avec des données plutôt qu'avec des promesses.
domains: DATA, IA
tags: agile, Kanban, flux, limite de travail en cours, WIP, lead time, cycle time, débit, loi de Little, diagramme de flux cumulé, user story, INVEST, critères d'acceptation, Gherkin, Given When Then, backlog, affinage, découpage, estimation, story points, planning poker, Fibonacci, vélocité, Monte-Carlo, Jira, GitHub Projects
niveau: Intermédiaire
duree: 75 min
objectifs: Mettre en place un tableau Kanban avec des limites de travail en cours ; mesurer lead time, cycle time et débit et les relier par la loi de Little ; écrire des user stories INVEST avec critères d'acceptation en Gherkin ; découper une story trop grosse ; estimer en points avec le planning poker ; prévoir une date par simulation de Monte-Carlo ; organiser le travail dans Jira ou GitHub Projects.
---

::: goal Prérequis
- [[Cours/agile/md/0-manifeste-scrum|Module 1]] : Manifeste agile et Scrum.
- Notions de probabilités (percentiles) ; la loi de Little est aussi vue dans le cours Architecture logicielle.
:::

## 1. Kanban : visualiser et limiter

**Kanban** (« étiquette » en japonais) vient du système de production de **Toyota** (Taiichi Ohno, années 1950) ; David J. Anderson l'adapte au travail intellectuel dans les années 2000. Contrairement à Scrum, Kanban ne prescrit **ni** rôles **ni** sprints : il part du processus existant et l'améliore par trois pratiques.

1. **Visualiser** le flux de travail : une colonne par étape, une carte par élément.
2. **Limiter le travail en cours** (*WIP limits*, *Work In Progress*) : chaque colonne a un maximum de cartes.
3. **Gérer et mesurer le flux**, puis l'améliorer en continu.

```text
 À faire        │ Analyse (2) │ En cours (3)        │ Revue (2)   │ Terminé
────────────────┼─────────────┼─────────────────────┼─────────────┼──────────
 [Export CSV]   │ [Dérive]    │ [Features météo]    │ [API v2]    │ [Baseline]
 [Alerte SLO]   │             │ [Tests pipeline]    │ [Doc ADR]   │ [Ingestion]
 [Carte modèle] │             │ [Tableau de bord]   │   ← PLEIN   │
                                     ↑ 3/3 : PLEIN : on ne commence rien de nouveau,
                                       on aide à vider « Revue »
```

> « Arrêtez de commencer, commencez à terminer. »

Pourquoi limiter ? Commencer dix sujets en parallèle donne l'**impression** d'avancer, mais chacun attend : changements de contexte, revues qui s'accumulent, rien n'est livré. Une limite atteinte rend le **goulot** visible : si la colonne « Revue » est pleine, l'équipe va relire au lieu d'ouvrir de nouvelles branches.

### Les métriques de flux

| Métrique | Définition | Usage |
| --- | --- | --- |
| **Lead time** | de la **demande** à la livraison | ce que vit le client |
| **Cycle time** | du **début** du travail à la livraison | efficacité du processus |
| **Débit** (*throughput*) | nombre d'éléments terminés par période | capacité de l'équipe, prévisions |
| **WIP** | nombre d'éléments en cours | à limiter |

Ces grandeurs sont reliées par la **loi de Little** (sur un système stable) : \(\text{cycle time moyen} = \dfrac{\text{WIP moyen}}{\text{débit moyen}}\). Avec 12 éléments en cours et un débit de 4 éléments par semaine, un élément met en moyenne 3 semaines à traverser le système. **Réduire le WIP** à débit constant réduit **mécaniquement** le délai de livraison.

Le **diagramme de flux cumulé** (CFD) trace, jour après jour, le nombre cumulé d'éléments dans chaque colonne : l'épaisseur verticale d'une bande est le WIP de l'étape, la distance horizontale entre deux courbes approxime le temps de traversée. Une bande qui s'élargit signale un goulot.

| | Scrum | Kanban |
| --- | --- | --- |
| Cadence | sprints de durée fixe | flux continu |
| Rôles | Product Owner, Scrum Master, Developers | aucun imposé |
| Engagement | objectif de sprint | limites de WIP, délais cibles |
| Changement en cours de route | protégé pendant le sprint | possible à tout moment (dans les limites de WIP) |
| Adapté à | développement produit avec planification régulière | maintenance, support, ops, équipes data recevant des demandes en continu |

Beaucoup d'équipes combinent les deux (**Scrumban**) : sprints et rituels de Scrum, tableau avec limites de WIP et métriques de flux.

## 2. Les user stories

Une **user story** exprime un besoin du point de vue de l'utilisateur :

> En tant que **responsable des stocks**, je veux **recevoir chaque lundi la prévision de ventes de mes magasins**, afin de **passer mes commandes sans rupture ni surstock**.

C'est une **promesse de conversation** (Ron Jeffries : *Card, Conversation, Confirmation*) : la carte est courte, les détails émergent des échanges, et la **confirmation** passe par des **critères d'acceptation** testables.

### Les critères INVEST

| Lettre | Critère | Signe d'alerte |
| --- | --- | --- |
| **I**ndépendante | peut être réalisée et livrée seule | « à faire après les stories 12, 13 et 15 » |
| **N**égociable | le *quoi* est fixé, le *comment* se discute | spécification technique détaillée imposée |
| **V**aleur | apporte de la valeur à un utilisateur | « créer la table PostgreSQL » (tâche technique) |
| **E**stimable | l'équipe comprend assez pour estimer | trop floue : « améliorer le modèle » |
| **S**mall (petite) | tient dans un sprint, idéalement quelques jours | « refaire la plateforme » (c'est une *épopée*) |
| **T**estable | on peut vérifier qu'elle est terminée | « l'interface doit être conviviale » |

### Critères d'acceptation en Gherkin

Le format **Given / When / Then** (Étant donné / Quand / Alors), issu du *Behavior-Driven Development*, rend les critères précis, et automatisables (outils `behave` ou `pytest-bdd` en Python) :

```gherkin
# language: fr
Fonctionnalité: Prévision hebdomadaire des ventes

  Scénario: Envoi de la prévision le lundi
    Étant donné un magasin "Lyon-3" avec 104 semaines d'historique
    Quand le traitement du lundi 6 h se termine
    Alors la responsable reçoit la prévision des 4 prochaines semaines par famille de produits
    Et chaque prévision est accompagnée d'un intervalle à 80 %

  Scénario: Magasin récent sans historique suffisant
    Étant donné un magasin ouvert depuis 5 semaines
    Quand le traitement du lundi se termine
    Alors la prévision utilise la moyenne des magasins comparables
    Et elle est signalée comme « estimation de démarrage »
```

### Découper une story trop grosse

Une story trop grosse se **découpe verticalement** : chaque morceau traverse toutes les couches (données, modèle, interface) et apporte une **valeur** visible, plutôt qu'un découpage horizontal par couche technique (« d'abord toute la base, puis tout le modèle, puis toute l'interface »), qui ne livre rien d'utilisable avant la fin.

| Technique de découpage | Exemple |
| --- | --- |
| par **sous-ensemble de données** | 10 magasins pilotes, puis tous |
| par **règle métier** | sans promotions d'abord, puis avec |
| par **scénario** | cas nominal, puis cas d'erreur et magasins récents |
| par **qualité** | prévision naïve de bout en bout, puis modèle, puis intervalles |
| par **interface** | export CSV, puis tableau de bord |

## 3. Estimer

### Story points et planning poker

Les **story points** estiment l'**effort relatif** (complexité, volume, incertitude), pas des heures : on compare à des stories de référence (« celle-ci est environ deux fois plus grosse que l'export CSV, qui valait 3 »). On utilise une échelle à écarts croissants, souvent une suite de **Fibonacci** modifiée (1, 2, 3, 5, 8, 13, 20, 40, 100), car l'incertitude grandit avec la taille : distinguer 13 de 14 n'a pas de sens.

Le **planning poker** : chaque membre choisit une carte **en secret**, tout le monde révèle **en même temps** (pour éviter l'effet d'ancrage sur la première personne qui parle), puis les extrêmes expliquent leur raisonnement, et l'on revote. L'écart est l'information la plus utile : il révèle un malentendu ou un risque que seul l'un des membres a vu.

La **vélocité** est le nombre de points terminés par sprint (selon la Definition of Done). Elle sert à **l'équipe** pour calibrer sa planification, jamais à comparer les équipes (leurs échelles de points diffèrent) ni à évaluer leur performance : sinon les estimations gonflent et l'outil perd tout son sens (loi de Goodhart).

::: tip #NoEstimates
Un courant (Woody Zuill, Vasco Duarte) propose de remplacer l'estimation par le **découpage** : si toutes les stories sont petites et de taille comparable, il suffit de **compter** les éléments terminés (le débit) pour prévoir. Les données historiques de débit sont souvent plus fiables que les estimations… à condition de découper soigneusement.
:::

### Prévoir par simulation de Monte-Carlo

« Quand aurons-nous fini les 40 éléments restants ? » Plutôt qu'une date unique (toujours fausse), on répond par une **distribution** en rejouant au hasard les débits **observés** :

```python
import random

debits_hebdo = [3, 5, 2, 6, 4, 4, 1, 5, 3, 4, 6, 2]   # éléments terminés chaque semaine (historique réel)
restant = 40

def semaines_necessaires(restant, historique, rng):
    semaines, fait = 0, 0
    while fait < restant:
        fait += rng.choice(historique)                  # une semaine « tirée » au hasard dans l'historique
        semaines += 1
    return semaines

rng = random.Random(42)
simulations = sorted(semaines_necessaires(restant, debits_hebdo, rng) for _ in range(10_000))

def percentile(valeurs_triees, p):
    return valeurs_triees[min(len(valeurs_triees) - 1, int(p / 100 * len(valeurs_triees)))]

moyenne_naive = restant / (sum(debits_hebdo) / len(debits_hebdo))
print(f"calcul naïf : {moyenne_naive:.1f} semaines")
for p in (50, 85, 95):
    print(f"{p} % de chances de finir en {percentile(simulations, p)} semaines ou moins")
```

On communique alors : « 50 % de chances d'avoir fini en 11 semaines, 85 % en 13, 95 % en 14 », là où le calcul naïf (reste ÷ débit moyen ≈ 10,7) donnait une date unique et optimiste, qu'on rate une fois sur deux. La **probabilité** rend explicite le risque ; le métier choisit son niveau de confiance. On relance la simulation chaque semaine avec les nouvelles données. Hypothèses à garder en tête : le futur ressemble au passé (même équipe, même type de travail) et la liste des éléments restants peut **grandir** (découvertes, nouvelles demandes), qu'il faut suivre aussi.

## 4. Les outils

| Outil | Points forts | Remarque |
| --- | --- | --- |
| **Jira** (Atlassian) | très complet : épopées, sprints, tableaux Scrum et Kanban, rapports (burndown, vélocité, CFD), automatisations | lourd à configurer ; risque de transformer l'agilité en bureaucratie de tickets |
| **GitHub Projects** | tableaux et tables reliés aux **issues et pull requests**, champs personnalisés (estimation, itération), vues filtrées, automatisations | idéal quand le code est sur GitHub ; une PR qui contient `Closes #42` ferme l'issue à la fusion |
| **GitLab** (tableaux d'issues, épopées) | équivalent intégré à GitLab | — |
| **Trello**, **Notion**, un tableau blanc | simples | suffisants pour une petite équipe ; le tableau physique reste très efficace en présentiel |

L'outil sert le processus, pas l'inverse : commencer **simple**, et ajouter des champs ou des règles seulement quand un besoin réel apparaît.

::: quiz Quiz 2.1 — Loi de Little
Une équipe data a en moyenne 15 demandes en cours et en termine 5 par semaine. Elle limite son WIP à 10 sans changer son débit. Que devient le cycle time moyen ?

- [ ] Il reste à 3 semaines
- [x] Il passe de 3 à 2 semaines
- [ ] Il passe à 5 semaines
- [ ] On ne peut pas le savoir
  > Cycle time = WIP / débit : 15 / 5 = 3 semaines, puis 10 / 5 = 2 semaines. Moins de travail commencé, c'est un délai plus court pour chaque élément, sans travailler plus.
:::

::: quiz Quiz 2.2 — INVEST
« En tant que développeur, je veux créer les tables PostgreSQL du projet. » Quel critère INVEST cette « story » viole-t-elle le plus clairement ?

- [ ] Estimable
- [ ] Petite
- [x] Valeur : c'est une tâche technique sans valeur visible pour un utilisateur
- [ ] Testable
  > Une story décrit un **résultat** pour un utilisateur. La création des tables est une **tâche** au service d'une story verticale (« la responsable consulte la prévision de ses 10 magasins pilotes »), qui inclut juste ce qu'il faut de base de données.
:::

::: quiz Quiz 2.3 — Estimation
Au planning poker, cinq personnes votent 3, 3, 5, 3 et 20. Que faire ?

- [ ] Prendre la moyenne, soit 6,8
- [ ] Retenir 3, la majorité
- [x] Demander à la personne qui a voté 20 (et à celle qui a voté 5) d'expliquer, puis revoter
- [ ] Exclure le vote 20
  > Un écart important signale une information que les autres n'ont pas (une dépendance, une donnée de mauvaise qualité, une contrainte réglementaire) ou un malentendu sur le périmètre. La discussion est la vraie valeur de l'exercice ; l'estimation n'en est que le sous-produit.
:::

::: exo Exercice 2 — Préparer un backlog et une prévision
Pour le projet de prévision des ventes du module 1 :

1. Découpe l'épopée « Prévision hebdomadaire pour tous les magasins » en 5 stories verticales, dont une au format Gherkin.
2. L'équipe a terminé 4, 6, 3, 5, 5 et 2 éléments lors des six dernières semaines ; il reste 26 éléments. Adapte la simulation de Monte-Carlo et donne une prévision à 85 %.
?? Voir la solution
**1. Stories verticales**

1. En tant que responsable des stocks, je veux une prévision **naïve** (ventes de la même semaine l'an dernier) pour **10 magasins pilotes**, dans un **CSV** envoyé le lundi, afin de comparer avec mes commandes actuelles.
2. … la même prévision, issue d'un **modèle** qui bat la baseline (MAPE), pour les 10 magasins pilotes.
3. … **avec un intervalle** à 80 %, afin de dimensionner mes stocks de sécurité.
4. … pour **les 300 magasins**, avec un traitement automatique chaque lundi.
5. … dans un **tableau de bord** filtrable par magasin et par famille, à la place du CSV.

```gherkin
Scénario: Prévision des magasins pilotes avec intervalle
  Étant donné les 10 magasins pilotes avec au moins 52 semaines d'historique
  Quand la prévision du lundi est produite
  Alors chaque ligne contient magasin, famille, semaine, prévision, borne basse et borne haute
  Et sur les 8 semaines de test, au moins 75 % des ventes réelles tombent dans l'intervalle à 80 %
```

**2. Prévision**

```python
import random

debits = [4, 6, 3, 5, 5, 2]
restant = 26
rng = random.Random(7)

def semaines(restant):
    fait = n = 0
    while fait < restant:
        fait += rng.choice(debits)
        n += 1
    return n

resultats = sorted(semaines(restant) for _ in range(10_000))
p85 = resultats[int(0.85 * len(resultats))]
p50 = resultats[len(resultats) // 2]
print(f"médiane : {p50} semaines ; 85 % : {p85} semaines ou moins")
```

On annonce par exemple : « 85 % de chances de finir en 7 semaines ou moins ». Six semaines d'historique, c'est **peu** : l'incertitude est forte, il faut relancer la simulation chaque semaine. Si de nouvelles stories apparaissent, on suit aussi la croissance du backlog (sinon la date « recule » sans que la simulation le prévoie).
:::

::: culture Repères
- **Années 1950** : Taiichi Ohno met au point le système Kanban chez Toyota (production « juste à temps »). **1961** : John Little démontre sa loi sur les files d'attente.
- **1999-2001** : Kent Beck introduit les user stories dans l'Extreme Programming ; Ron Jeffries propose *Card, Conversation, Confirmation* (2001) ; Bill Wake formule **INVEST** (2003). **2002** : James Grenning invente le **planning poker**, popularisé par Mike Cohn.
- **2010** : David J. Anderson publie *Kanban: Successful Evolutionary Change for Your Technology Business*. **2006** : Dan North présente le **BDD** et le format Given/When/Then.

Ressources : [Kanban Guide (Kanban University)](https://kanban.university/kanban-guide/), [The Kanban Guide (ProKanban)](https://www.prokanban.org/the-kanban-guide), [Bill Wake : INVEST](https://xp123.com/invest-in-good-stories-and-smart-tasks/), [Gherkin (Cucumber)](https://cucumber.io/docs/gherkin/reference/), [GitHub Projects](https://docs.github.com/fr/issues/planning-and-tracking-with-projects), [Daniel Vacanti, *Actionable Agile Metrics*](https://actionableagile.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Kanban | visualiser, **limiter le WIP**, gérer le flux ; « arrêtez de commencer, commencez à terminer » |
| Métriques | lead time, cycle time, débit, WIP ; loi de Little (cycle time = WIP / débit) ; diagramme de flux cumulé |
| Scrum ou Kanban | sprints et rôles contre flux continu ; Scrumban |
| User stories | « En tant que… je veux… afin de… » ; INVEST ; critères d'acceptation Given/When/Then ; découpage **vertical** |
| Estimation | points relatifs, Fibonacci, planning poker (révélation simultanée) ; vélocité pour l'équipe seulement ; #NoEstimates |
| Prévision | Monte-Carlo sur le débit historique : une probabilité, pas une date ; relancer chaque semaine |
| Outils | Jira, GitHub Projects (issues, PR, itérations), GitLab, tableau physique ; l'outil sert le processus |

## 🔗 Voir aussi

- **Matière** : [[Cours/agile/Index Agile|Index Gestion de projet Agile]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/agile/md/0-manifeste-scrum|Manifeste, cycle en V et Scrum]]
- **Liens** : [[Cours/architecture-logicielle/md/1-communication-scalabilite|Loi de Little (architecture)]] · [[Cours/tests/Index Tests|Tests]] · [[Cours/revue-de-code/Index Revue de code|Revue de code]] · [[Cours/mathematiques/Index Mathématiques|Probabilités]]
