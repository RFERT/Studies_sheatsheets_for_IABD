---
title: Agile — Manifeste, cycle en V et Scrum
subtitle: Pourquoi les projets logiciels ont abandonné le « tout planifier d'avance », et comment Scrum organise le travail en cycles courts.
domains: DATA, IA
tags: agile, Manifeste agile, cycle en V, cascade, itératif, incrémental, Scrum, Guide Scrum 2020, Product Owner, Scrum Master, Developers, sprint, sprint planning, daily scrum, sprint review, rétrospective, product backlog, sprint backlog, incrément, Definition of Done, objectif de sprint, empirisme
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Expliquer les limites du cycle en V face à l'incertitude ; citer les 4 valeurs du Manifeste agile et en interpréter les principes ; décrire Scrum selon le Guide 2020 (3 responsabilités, 5 événements, 3 artefacts et leurs engagements) ; reconnaître les dérives courantes ; adapter Scrum à un projet data/IA.
---

::: goal Prérequis
- Avoir participé à un projet en équipe (même scolaire).
- Utile : [[Cours/git/Index Git|Git]] et [[Cours/revue-de-code/Index Revue de code|Revue de code]], pour la pratique quotidienne.
:::

## 1. Le cycle en V et ses limites

Le **cycle en V** (et son ancêtre, le modèle en **cascade**) découpe un projet en phases **séquentielles** : chaque phase de conception a sa phase de vérification symétrique.

```text
 Expression du besoin ─────────────────────────────────── Recette (validation client)
     Spécifications ───────────────────────────────── Tests de validation
         Conception générale ──────────────────── Tests d'intégration
             Conception détaillée ─────────── Tests unitaires
                          Codage
 (temps →)
```

| Forces | Faiblesses |
| --- | --- |
| clair, contractualisable, documenté | le client ne voit le produit qu'**à la fin** |
| adapté quand le besoin est **stable** et bien connu (génie civil, systèmes critiques certifiés) | une erreur de spécification se découvre à la recette, quand elle coûte le plus cher |
| | l'**effet tunnel** : des mois sans retour réel ; le besoin a changé entre-temps |

En logiciel, et plus encore en data et en IA, le besoin est **incertain** : on ne sait pas d'avance si les données permettront d'atteindre la performance visée, ni ce que les utilisateurs feront vraiment du produit. D'où l'idée de livrer **petit**, **souvent**, et d'**apprendre** de chaque livraison.

| | Cycle en V | Agile |
| --- | --- | --- |
| Périmètre | fixé au départ | **variable**, réévalué à chaque cycle |
| Délai et budget | estimés au départ | **fixés** par cycles (timebox) |
| Livraison | une, à la fin | **incréments** fréquents et utilisables |
| Changement | coûteux (avenant) | attendu et accueilli |
| Mesure de l'avancement | documents produits, phases terminées | **logiciel qui fonctionne** |

## 2. Le Manifeste agile

En février **2001**, dix-sept praticiens (dont Kent Beck, Ken Schwaber, Jeff Sutherland, Martin Fowler, Ward Cunningham) réunis à Snowbird (Utah) rédigent le **Manifeste pour le développement agile de logiciels**. Ses **quatre valeurs** :

> Nous valorisons :
> - **les individus et leurs interactions** plus que les processus et les outils ;
> - **des logiciels opérationnels** plus qu'une documentation exhaustive ;
> - **la collaboration avec les clients** plus que la négociation contractuelle ;
> - **l'adaptation au changement** plus que le suivi d'un plan.
>
> Nous reconnaissons la valeur des seconds éléments, mais privilégions les premiers.

La dernière phrase est essentielle : l'agilité ne supprime **ni** la documentation, **ni** les plans, **ni** les contrats. Elle fixe des **priorités** quand ils entrent en conflit.

Les **douze principes** précisent ces valeurs. Les plus structurants :

| Principe (résumé) | Traduction concrète |
| --- | --- |
| satisfaire le client par des **livraisons rapides et régulières** de logiciel utile | des incréments toutes les 1 à 4 semaines |
| **accueillir le changement**, même tard | le backlog est réordonné en permanence |
| le **logiciel opérationnel** est la principale mesure d'avancement | « terminé » veut dire utilisable, pas « codé à 90 % » |
| métier et développeurs travaillent **ensemble quotidiennement** | un Product Owner disponible |
| un **rythme soutenable** indéfiniment | pas de « crunch » permanent |
| **excellence technique** et bonne conception | tests, revue, refactoring : sans eux, la vitesse s'effondre |
| la **simplicité**, l'art de maximiser le travail **non fait** | YAGNI (voir le cours Clean code) |
| l'équipe **réfléchit régulièrement** à son fonctionnement et s'ajuste | la rétrospective |

## 3. Scrum

**Scrum** est le cadre agile le plus utilisé. Il est défini par un document court et gratuit, le **Guide Scrum** (Ken Schwaber et Jeff Sutherland), dont la version actuelle date de **novembre 2020**. Scrum repose sur l'**empirisme** : **transparence**, **inspection**, **adaptation**.

### Trois responsabilités

| Responsabilité | Rôle | Ce qu'elle n'est pas |
| --- | --- | --- |
| **Product Owner** (une personne) | maximise la **valeur** du produit ; gère et **ordonne** le Product Backlog ; décide de ce qui est fait | un simple secrétaire des demandes ; un comité |
| **Scrum Master** | garant de la **bonne application** de Scrum ; aide l'équipe à s'améliorer ; lève les obstacles | un chef de projet qui distribue les tâches |
| **Developers** | toutes les personnes qui créent l'incrément (développeurs, data scientists, data engineers, testeurs…) ; décident **comment** faire le travail | des exécutants à qui l'on assigne des tickets |

L'équipe Scrum compte généralement **10 personnes ou moins**, sans sous-équipes ni hiérarchie interne ; elle est **pluridisciplinaire** (toutes les compétences pour livrer) et **autogérée**.

### Cinq événements

```text
 ┌──────────────────────────────── Sprint (≤ 1 mois, souvent 2 semaines) ────────────────────────────────┐
 │ Sprint Planning ──► travail quotidien + Daily Scrum (15 min) ──► Sprint Review ──► Sprint Retrospective │
 └────────────────────────────────────────────────────────────────────────────────────────────────────────┘
        └──── le Sprint suivant commence immédiatement ────►
```

| Événement | Durée maximale (sprint d'un mois) | Question |
| --- | --- | --- |
| **Sprint** | 1 mois | conteneur de tous les autres ; durée fixe ; produit au moins un incrément utilisable |
| **Sprint Planning** | 8 h | **pourquoi** ce sprint a-t-il de la valeur (objectif de sprint) ? **quoi** faire ? **comment** ? |
| **Daily Scrum** | 15 min | où en est-on par rapport à l'**objectif de sprint**, et que fait-on aujourd'hui ? (réunion **des Developers**) |
| **Sprint Review** | 4 h | inspecter l'incrément **avec les parties prenantes** et adapter le Product Backlog |
| **Sprint Retrospective** | 3 h | comment améliorer **notre façon de travailler** (qualité, outils, relations) ? |

Pour des sprints plus courts, les durées sont généralement réduites en proportion. Le Guide 2020 a supprimé les « trois questions » du Daily Scrum (« qu'ai-je fait hier ? »…) : l'équipe choisit son format, du moment qu'il sert l'objectif de sprint.

### Trois artefacts et leurs engagements

| Artefact | Contenu | Engagement associé |
| --- | --- | --- |
| **Product Backlog** | liste **ordonnée** et évolutive de tout ce qui pourrait améliorer le produit | **objectif de produit** (*Product Goal*) : la cible à long terme |
| **Sprint Backlog** | l'objectif de sprint, les éléments choisis et le plan pour les réaliser ; appartient aux Developers | **objectif de sprint** (*Sprint Goal*) : la raison d'être du sprint, qui donne de la souplesse sur le détail |
| **Incrément** | un pas concret vers l'objectif de produit, **utilisable** | **Definition of Done** : les critères de qualité qu'un élément doit remplir pour être « terminé » |

```text
Definition of Done — équipe data « scoring churn » (exemple)
- Code relu et fusionné ; CI verte (tests, ruff, mypy)
- Tests unitaires des fonctions de features ; tests de non-régression des métriques
- Métriques comparées à la baseline et au modèle en production, consignées dans MLflow
- Pas de fuite de données vérifiée (split temporel)
- Documentation mise à jour (README, carte du modèle)
- Déployé en recette ; tableau de bord de suivi à jour
```

La Definition of Done rend « terminé » **objectif** : sans elle, « c'est fini » cache souvent « il reste les tests et le déploiement ».

::: warn Les dérives courantes
- **Scrum de façade** (*Dark Scrum*, « Scrum-but ») : les rituels sans l'empirisme. Daily Scrum transformé en rapport au manager, rétrospectives sans aucune action, sprints qui ne livrent rien d'utilisable.
- **Product Owner absent** ou sans pouvoir de décision : l'équipe devine les priorités.
- **Sprint surchargé** puis « reporté » systématiquement : l'estimation et la Definition of Done ne sont pas prises au sérieux.
- **Vélocité comme indicateur de performance** : on gonfle les estimations (voir le module suivant).
- **Pas d'excellence technique** : sans tests ni refactoring, la dette ralentit chaque sprint davantage. Agile ne veut pas dire « vite et mal ».
:::

## 4. Agile et projets data/IA

Un projet de data science contient beaucoup d'**exploration** à l'issue incertaine : « ce signal est-il prédictif ? », « peut-on atteindre un rappel de 80 % ? ». Quelques adaptations :

| Difficulté | Pratique |
| --- | --- |
| on ne sait pas estimer une recherche | **spike** : une tâche d'exploration **limitée dans le temps** (*timebox*, par exemple 3 jours), dont le livrable est une **réponse** (« oui/non, avec ces éléments ») et non un modèle |
| l'incrément n'est pas toujours un logiciel | rapport d'analyse, jeu de données nettoyé et documenté, prototype comparé à une baseline : un incrément doit être **inspectable** par les parties prenantes |
| le modèle « parfait » n'arrive jamais | livrer d'abord une **baseline simple** de bout en bout (même une règle métier), puis l'améliorer de sprint en sprint |
| cycle propre au data mining | **CRISP-DM** (compréhension métier, compréhension des données, préparation, modélisation, évaluation, déploiement) est **itératif** et se combine bien avec des sprints |

::: quiz Quiz 1.1 — Manifeste
Que signifie la valeur « des logiciels opérationnels plus qu'une documentation exhaustive » ?

- [ ] Il ne faut pas écrire de documentation
- [x] Quand il faut choisir, livrer quelque chose qui fonctionne prime sur une documentation complète ; la documentation utile reste précieuse
- [ ] La documentation doit être écrite après la fin du projet
- [ ] Seul le client écrit la documentation
  > Le Manifeste le dit explicitement : « nous reconnaissons la valeur des seconds éléments ». Il s'agit de priorités, pas d'interdictions. Un README juste et des ADR restent de la documentation très « agile » (voir le cours Documentation).
:::

::: quiz Quiz 1.2 — Rôles Scrum
Qui décide de l'**ordre** du Product Backlog ?

- [ ] Le Scrum Master
- [ ] Les Developers, par vote
- [x] Le Product Owner, en tenant compte des parties prenantes
- [ ] Le directeur technique
  > Le Product Owner est **responsable** du Product Backlog et de son ordre ; il peut déléguer une partie du travail, mais il reste redevable. Les Developers décident, eux, de **la manière** de réaliser le travail et de la quantité qu'ils prennent dans un sprint.
:::

::: quiz Quiz 1.3 — Événements
À quoi sert la Sprint Review ?

- [ ] À évaluer individuellement les membres de l'équipe
- [ ] À valider formellement que le code est sans bug
- [x] À présenter l'incrément aux parties prenantes, recueillir leurs retours et adapter le Product Backlog en conséquence
- [ ] À planifier le sprint suivant en détail
  > La Review inspecte le **produit** (avec les parties prenantes) ; la Retrospective inspecte le **fonctionnement** de l'équipe. La planification détaillée a lieu au Sprint Planning suivant.
:::

::: exo Exercice 1 — Organiser un projet de prévision des ventes en Scrum
Une enseigne veut prévoir les ventes hebdomadaires de 300 magasins pour optimiser ses stocks. L'équipe : 2 data scientists, 1 data engineer, 1 développeur front, une responsable supply chain côté métier. Les données sont dispersées (caisses, météo, promotions) et leur qualité est inconnue.

1. Qui tient quel rôle Scrum ?
2. Propose l'objectif de produit et l'objectif des trois premiers sprints de deux semaines.
3. Propose 5 critères pour la Definition of Done.
?? Voir la solution
1. **Product Owner** : la responsable supply chain (elle connaît la valeur métier et peut arbitrer), à condition qu'elle ait du temps et le pouvoir de décider. **Developers** : les deux data scientists, le data engineer et le développeur front. **Scrum Master** : un membre formé de l'équipe (par exemple un data scientist, à temps partiel) ou un coach partagé entre équipes. Pas de chef de projet qui assigne les tâches.
2. **Objectif de produit** : « Réduire de 15 % les ruptures de stock en fournissant chaque lundi une prévision par magasin et par famille de produits. »
   - **Sprint 1** : « Disposer d'une prévision naïve (même semaine de l'an dernier) de bout en bout pour 10 magasins pilotes, visible par la supply chain. » C'est la **baseline** et le squelette technique (ingestion, calcul, affichage).
   - **Sprint 2** : « Savoir si les données de promotion sont exploitables » (spike de 3 jours) et « améliorer la prévision des magasins pilotes avec un premier modèle, mesurée contre la baseline (MAPE) ».
   - **Sprint 3** : « Étendre aux 300 magasins avec un rafraîchissement hebdomadaire automatique (Airflow) et un suivi de l'erreur. »
3. **Definition of Done** : code relu et CI verte ; pipeline reproductible (versions des données et du modèle tracées) ; métrique comparée à la baseline sur une période de test **postérieure** à l'entraînement ; résultats visibles par le Product Owner dans le tableau de bord ; documentation mise à jour (sources de données, limites connues).
:::

::: culture Repères
- **1970** : Winston Royce décrit le modèle en cascade… en signalant qu'il est « risqué et propice aux échecs » et en recommandant des itérations ; l'article est souvent cité à contresens. Le **cycle en V** est formalisé en Allemagne (V-Modell, 1986-1997).
- **1986** : Hirotaka Takeuchi et Ikujiro Nonaka publient *The New New Product Development Game*, qui compare les équipes produit à une mêlée (*scrum*) de rugby. **1995** : Ken Schwaber et Jeff Sutherland présentent Scrum à la conférence OOPSLA.
- **2001** : le Manifeste agile. **2020** : nouvelle version, plus courte et moins centrée sur le logiciel, du Guide Scrum.

Ressources : [Manifeste agile (FR)](https://agilemanifesto.org/iso/fr/manifesto.html), [Principes du Manifeste (FR)](https://agilemanifesto.org/iso/fr/principles.html), [Le Guide Scrum 2020 (FR)](https://scrumguides.org/), [CRISP-DM (présentation)](https://www.datascience-pm.com/crisp-dm-2/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Cycle en V | phases séquentielles, contractualisable ; effet tunnel, erreurs découvertes tard ; adapté aux besoins stables |
| Agile | périmètre variable, délais fixés par cycles, incréments fréquents, changement accueilli |
| Manifeste | 4 valeurs (individus, logiciel opérationnel, collaboration, adaptation) et 12 principes ; des priorités, pas des interdictions |
| Scrum | empirisme ; Product Owner, Scrum Master, Developers ; Sprint, Planning, Daily, Review, Retrospective ; Product Backlog, Sprint Backlog, Incrément |
| Engagements | objectif de produit, objectif de sprint, Definition of Done |
| Data/IA | spikes limités dans le temps, baseline de bout en bout d'abord, incréments inspectables, CRISP-DM itératif |

## 🔗 Voir aussi

- **Matière** : [[Cours/agile/Index Agile|Index Gestion de projet Agile]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/agile/md/1-kanban-stories-estimation|Kanban, user stories, estimation et outils]]
- **Liens** : [[Cours/revue-de-code/Index Revue de code|Revue de code]] · [[Cours/uml/md/0-cas-utilisation-classes|Besoins et cas d'utilisation]] · [[Cours/mlops/Index MLOps|MLOps]]
