---
title: Antisèche Agile
subtitle: Cycle en V, Manifeste agile, Scrum, Kanban, métriques de flux, user stories, INVEST, Gherkin, estimation, planning poker et prévision Monte-Carlo — l'essentiel sur une page.
domains: DATA, IA
tags: agile, cycle en V, Manifeste agile, Scrum, Product Owner, Scrum Master, sprint, daily, review, rétrospective, backlog, Definition of Done, Kanban, WIP, lead time, cycle time, débit, loi de Little, user story, INVEST, Gherkin, story points, planning poker, vélocité, Monte-Carlo, CRISP-DM
niveau: Révision express
---

Fiche de révision des deux modules : valeurs et Scrum, puis Kanban, stories et estimation.

## Cycle en V ou agile ?

| | Cycle en V | Agile |
| --- | --- | --- |
| fixé | **périmètre** | **délais** (cycles), budget |
| variable | délais, coûts | périmètre |
| livraison | à la fin (effet **tunnel**) | incréments fréquents |
| changement | coûteux | accueilli |
| adapté à | besoins stables, réglementés | incertitude, découverte |

## Le Manifeste agile (2001)

Quatre valeurs : **les individus et leurs interactions** plutôt que processus et outils · **un logiciel opérationnel** plutôt qu'une documentation exhaustive · **la collaboration avec le client** plutôt que la négociation contractuelle · **l'adaptation au changement** plutôt que le suivi d'un plan. Les éléments de droite gardent de la valeur : ce sont des **priorités**. Plus 12 principes.

## Scrum

Fondé sur l'**empirisme** : transparence, inspection, adaptation.

| Responsabilités | Événements | Artefacts → engagement |
| --- | --- | --- |
| **Product Owner** (valeur, backlog) | **Sprint** (≤ 1 mois) | Product Backlog → **objectif de produit** |
| **Scrum Master** (efficacité, obstacles) | Sprint Planning | Sprint Backlog → **objectif de sprint** |
| **Developers** (incrément) | Daily Scrum (15 min) | Incrément → **Definition of Done** |
| | Sprint Review, Retrospective | |

**Data/IA** : *spikes* limités dans le temps pour l'exploration, **baseline de bout en bout** d'abord, incréments inspectables (rapport, métrique), CRISP-DM itératif.

## Kanban

Visualiser le flux · **limiter le WIP** (travail en cours) · gérer le flux. « Arrêtez de commencer, commencez à terminer. »

| Métrique | Définition |
| --- | --- |
| lead time | demande → livraison |
| cycle time | début du travail → livraison |
| débit | éléments terminés par période |

**Loi de Little** : cycle time moyen = WIP moyen / débit. 12 tâches en cours, 4 terminées par semaine → **3 semaines** par tâche en moyenne.

## User stories

« **En tant que** <rôle>, **je veux** <action> **afin de** <bénéfice>. » **INVEST** : Indépendante, Négociable, avec de la Valeur, Estimable, Small (petite), Testable. Découpage **vertical** (une fine tranche de bout en bout), pas par couche technique.

```text
Scénario : alerte de stock bas
  Étant donné un produit avec 3 unités en stock et un seuil de 5
  Quand le rapport du matin est généré
  Alors le produit apparaît dans la liste « à réapprovisionner »
```

## Estimer et prévoir

Points **relatifs** sur une échelle de Fibonacci (1, 2, 3, 5, 8, 13…), **planning poker** (révélation simultanée pour éviter l'ancrage). La **vélocité** sert à l'équipe, pas à comparer des équipes. Courant **#NoEstimates** : compter les éléments.

```python
import random
random.seed(1)
debit_historique = [3, 5, 2, 4, 6, 3, 4, 5]           # éléments terminés par semaine
def semaines_pour(n_elements, essais=10_000):
    resultats = []
    for _ in range(essais):
        restant, semaines = n_elements, 0
        while restant > 0:
            restant -= random.choice(debit_historique); semaines += 1
        resultats.append(semaines)
    resultats.sort()
    return {p: resultats[int(p / 100 * essais) - 1] for p in (50, 85, 95)}
print("30 éléments → semaines (percentile : valeur) :", semaines_pour(30))
```

Une **probabilité**, pas une date ; relancer chaque semaine.

## Outils

Jira, GitHub Projects (issues, PR, itérations), GitLab, tableau physique : l'outil sert le processus, pas l'inverse.

::: quiz Auto-test — WIP
Une équipe a 20 tickets « en cours » et livre lentement. Le premier levier Kanban ?
- [ ] Ajouter des colonnes
- [x] Limiter le WIP pour finir avant de commencer
- [ ] Estimer plus précisément
> Par la loi de Little, à débit constant, réduire le WIP réduit le cycle time ; on voit aussi apparaître les goulots.
:::

::: culture Ressources
- [Manifeste agile](https://agilemanifesto.org/iso/fr/manifesto.html) · [Scrum Guide 2020](https://scrumguides.org/) · [Kanban Guide](https://kanbanguides.org/) · [Gherkin](https://cucumber.io/docs/gherkin/reference/)
:::
