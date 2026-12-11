---
title: Vulgarisation — connaître son public, simplifier sans trahir, choisir ses analogies
subtitle: Expliquer la data et l'IA à des non-spécialistes sans les noyer ni leur mentir : partir de ce qu'ils savent et de ce dont ils ont besoin.
domains: DATA, IA
tags: vulgarisation, communication, public, persona, malédiction du savoir, niveau de détail, pyramide inversée, message clé, simplification, incertitude, probabilités, fréquences naturelles, analogies, métaphores, jargon, lisibilité, ordres de grandeur
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Analyser son public (connaissances, besoins, décisions à prendre) ; formuler un message clé et organiser l'information en pyramide inversée ; simplifier sans introduire d'erreur (ce qu'on peut omettre, ce qu'on ne doit jamais déformer) ; communiquer une incertitude et des probabilités compréhensibles ; choisir des analogies utiles et repérer les analogies trompeuses.
---

::: goal Prérequis
- Aucun. Utile : avoir déjà présenté un projet de data ou d'IA (voir le cours Soutenance & prise de parole).
:::

## 1. Pourquoi c'est difficile : la malédiction du savoir

Une fois qu'on maîtrise un sujet, on **n'arrive plus à imaginer** ce que c'est de ne pas le connaître : c'est la **malédiction du savoir**. En 1990, la psychologue Elizabeth Newton demandait à des participants de tapoter du doigt le rythme d'une chanson connue ; ils prédisaient que les auditeurs reconnaîtraient environ la moitié des chansons, et ceux-ci en ont reconnu moins de 3 %. Celui qui tapote « entend » la mélodie dans sa tête ; l'auditeur n'entend que des coups secs.

En data et en IA, nous « entendons la mélodie » de mots comme *feature*, *overfitting*, AUC, intervalle de confiance ou *embedding*. Notre public n'entend que des coups secs. Vulgariser, c'est **reconstruire la mélodie** pour lui.

## 2. Connaître son public

Avant de rédiger une ligne ou une diapositive, on répond à quatre questions :

| Question | Exemple : présenter un modèle de prévision de la demande |
| --- | --- |
| **Qui** est-ce ? Que sait-il déjà ? | la directrice logistique : experte de ses entrepôts, pas des statistiques |
| **Qu'est-ce qui l'intéresse** ? | moins de ruptures de stock, moins de surstock, des coûts maîtrisés |
| **Quelle décision** doit-il prendre ? | généraliser ou non le modèle à tous les entrepôts |
| **Que doit-il retenir**, en une phrase ? | « Le modèle réduit les ruptures de 30 % sur les 3 entrepôts pilotes ; on recommande de l'étendre en deux mois. » |

| Public | Il attend | Niveau de détail |
| --- | --- | --- |
| décideur, direction | l'**impact**, le **risque**, la **recommandation**, le coût | conclusion d'abord, détails en annexe |
| métier (utilisateurs) | comment cela change **son travail**, quand se fier au résultat | exemples concrets de leur quotidien |
| équipe technique d'un autre domaine | comment cela s'**intègre** (API, données, contraintes) | architecture, interfaces |
| grand public | **pourquoi** c'est intéressant ou important pour lui, sans jargon | histoires, exemples, ordres de grandeur |
| expert du domaine | la **méthode**, les **limites**, la comparaison à l'état de l'art | complet, rigoureux |

Le même projet se raconte donc de plusieurs façons. Un bon réflexe : écrire une **phrase de « pourquoi ça vous concerne »** pour chaque public.

## 3. Le message clé et la pyramide inversée

Le public non spécialiste a une attention limitée et lit souvent **le début** seulement. On applique la **pyramide inversée** des journalistes : **conclusion d'abord**, puis les éléments qui la justifient, puis les détails.

```text
       ┌───────────────────────────────────────────┐
       │ MESSAGE CLÉ : conclusion, recommandation  │  ← ce que chacun doit retenir
       └───────────────────────────────────────────┘
          ┌─────────────────────────────────────┐
          │ 2 ou 3 éléments qui le justifient   │  ← chiffres clés, exemples
          └─────────────────────────────────────┘
               ┌───────────────────────────┐
               │ méthode, limites, détails │  ← pour ceux qui veulent creuser (annexe)
               └───────────────────────────┘
```

C'est l'inverse de l'ordre **chronologique** d'un rapport d'étudiant (« nous avons d'abord nettoyé les données, puis… ») : le lecteur ne veut pas revivre le projet, il veut savoir **ce qu'il doit en conclure**. La méthode **SCQA** (Barbara Minto, *The Pyramid Principle*) aide à introduire le message : **S**ituation, **C**omplication, **Q**uestion, **A**nswer (réponse).

> **S** : nos trois entrepôts pilotes commandent selon l'expérience des responsables. **C** : les ruptures de stock ont coûté 1,2 M€ l'an dernier. **Q** : un modèle de prévision peut-il les réduire ? **A** : oui, de 30 % pendant les six mois de test ; nous recommandons de l'étendre.

## 4. Simplifier sans trahir

Simplifier, c'est **retirer** ce qui n'est pas nécessaire à la compréhension et à la décision. Trahir, c'est **changer le sens** : promettre une certitude qui n'existe pas, cacher une limite importante, confondre corrélation et causalité.

| On peut omettre | On ne doit jamais déformer |
| --- | --- |
| le nom de l'algorithme (« un modèle d'apprentissage automatique » suffit souvent) | le **niveau de fiabilité** (« le modèle se trompe dans environ 1 cas sur 10 ») |
| les détails de préparation des données | les **limites** qui changent la décision (« il n'a pas été testé sur les magasins de montagne ») |
| les formules | le sens d'une **corrélation** (« les clients qui X ont tendance à Y » n'est pas « X cause Y ») |
| les métriques techniques (AUC, F1) | les **biais** connus et leurs conséquences pour certaines personnes |
| l'historique du projet | ce qui est **mesuré** contre ce qui est **extrapolé** |

### Communiquer l'incertitude et les probabilités

Les pourcentages et les probabilités conditionnelles trompent même les experts. Les **fréquences naturelles** (« sur 1 000 personnes… ») sont bien mieux comprises (travaux de Gerd Gigerenzer).

```python
def frequences_naturelles(prevalence, sensibilite, specificite, population=1000):
    malades = round(population * prevalence)
    sains = population - malades
    vrais_positifs = round(malades * sensibilite)
    faux_positifs = round(sains * (1 - specificite))
    positifs = vrais_positifs + faux_positifs
    print(f"Sur {population} personnes, {malades} ont la maladie.")
    print(f"Le test détecte {vrais_positifs} d'entre elles, mais signale aussi à tort {faux_positifs} personnes saines.")
    print(f"→ Parmi les {positifs} tests positifs, seulement {vrais_positifs} sont de vrais malades "
          f"({vrais_positifs / positifs:.0%}).")

# « Le test est fiable à 90 % » : que vaut un résultat positif pour une maladie qui touche 1 % des gens ?
frequences_naturelles(prevalence=0.01, sensibilite=0.90, specificite=0.91)
```

« Le test est fiable à 90 % » laisse croire qu'un résultat positif signifie 90 % de chances d'être malade ; en réalité, avec une maladie rare, **moins d'un positif sur dix** est un vrai malade. Le même raisonnement s'applique à un modèle de détection de fraude : l'exprimer en fréquences naturelles (« sur 1 000 alertes, environ 120 sont de vraies fraudes ») évite des malentendus coûteux.

Autres règles pour l'incertitude :

- donner des **fourchettes** plutôt qu'un chiffre unique trompeusement précis (« entre 12 et 18 % », pas « 14,73 % ») ;
- préférer les **ordres de grandeur** et les comparaisons concrètes (« l'énergie d'un entraînement équivaut à la consommation annuelle de N foyers ») ;
- distinguer les **risques relatifs** (« deux fois plus ») et **absolus** (« de 1 sur 10 000 à 2 sur 10 000 ») : le relatif impressionne, l'absolu informe.

## 5. Analogies utiles… et trompeuses

Une **analogie** relie une notion inconnue à une notion familière. Elle fait gagner beaucoup de temps, mais **toute analogie a des limites** : il faut savoir où elle s'arrête, et parfois le dire.

| Notion | Analogie utile | Limite à signaler |
| --- | --- | --- |
| apprentissage supervisé | un élève qui s'entraîne sur des exercices corrigés | le modèle ne « comprend » pas : il ajuste des paramètres pour reproduire des correspondances |
| surapprentissage | apprendre les réponses des annales par cœur sans comprendre la méthode | — (très bonne analogie) |
| réseau de neurones | — | « comme un cerveau » est **trompeur** : la ressemblance avec les neurones biologiques est très lointaine |
| modèle de langage | une autocomplétion extrêmement sophistiquée, qui prédit le mot suivant | elle n'implique ni compréhension garantie ni vérité : d'où les « hallucinations » |
| biais d'un modèle | un miroir des données passées, défauts compris | le modèle peut **amplifier** les biais, pas seulement les refléter |
| chiffrement | un cadenas dont seul le destinataire a la clé | en chiffrement asymétrique, tout le monde peut fermer le cadenas, seul le destinataire peut l'ouvrir |
| cloud | louer un ordinateur dans le centre de données de quelqu'un d'autre | — |

Les analogies **anthropomorphiques** (« l'IA pense », « l'IA veut », « l'IA a compris ») sont les plus dangereuses : elles prêtent au système des intentions et une fiabilité qu'il n'a pas. Préférer des verbes neutres : « le modèle **prédit**, **classe**, **génère** ».

::: tip Tester son explication
Expliquer son sujet à une personne **réelle** extérieure au domaine (un proche, un collègue d'un autre service), puis lui demander de **reformuler** avec ses mots. Les points mal reformulés sont ceux à retravailler. C'est aussi la « technique Feynman » d'apprentissage : si l'on ne sait pas l'expliquer simplement, on ne l'a peut-être pas encore assez compris.
:::

::: quiz Quiz 1.1 — Public
Tu présentes un modèle de détection de fraude à la directrice financière, qui doit décider de son déploiement. Par quoi commencer ?

- [ ] L'architecture du réseau de neurones et le nombre de paramètres
- [ ] L'historique du projet, mois par mois
- [x] Le message clé : l'impact chiffré (fraudes évitées, coût des fausses alertes) et la recommandation, puis les éléments qui la justifient
- [ ] La définition mathématique de l'AUC
  > Pyramide inversée : la décision d'abord. Les détails techniques vont en annexe, disponibles si elle les demande.
:::

::: quiz Quiz 1.2 — Probabilités
Un modèle détecte 95 % des fraudes et ne se trompe que sur 2 % des transactions normales. La fraude concerne 1 transaction sur 1 000. Parmi 100 000 transactions, combien d'alertes environ, et combien de vraies fraudes parmi elles ?

- [ ] 95 alertes, toutes des fraudes
- [x] Environ 2 093 alertes, dont seulement 95 vraies fraudes (environ 4,5 %)
- [ ] 2 000 alertes, dont 1 900 fraudes
- [ ] 100 alertes, dont 95 fraudes
  > 100 fraudes, dont 95 détectées ; 99 900 transactions normales, dont 2 % (≈ 1 998) signalées à tort : ≈ 2 093 alertes, dont 95 vraies. Présenté ainsi, le métier comprend immédiatement la charge de travail des analystes.
:::

::: quiz Quiz 1.3 — Analogie
Laquelle de ces formulations est la plus juste pour un public non spécialiste ?

- [ ] « L'IA a compris ce que veulent les clients. »
- [ ] « Le réseau de neurones fonctionne comme un cerveau humain. »
- [x] « Le modèle a appris, à partir de l'historique des achats, à prédire quels clients risquent de partir ; il se trompe dans environ un cas sur cinq. »
- [ ] « L'algorithme est objectif car il est mathématique. »
  > Verbe neutre (« prédire »), source de l'apprentissage (l'historique) et fiabilité explicite. Les autres formulations prêtent des intentions, une ressemblance biologique ou une neutralité que le système n'a pas.
:::

::: exo Exercice 1 — Réécrire pour un décideur
Réécris ce paragraphe pour le directeur d'une enseigne, en 5 lignes maximum, en appliquant la pyramide inversée et en supprimant le jargon :

> « Nous avons entraîné un gradient boosting sur 24 mois de transactions, avec un feature engineering sur la récence, la fréquence et le montant. Après tuning des hyperparamètres par validation croisée temporelle, l'AUC atteint 0,84 contre 0,71 pour la baseline logistique. En fixant le seuil à 0,4, le rappel est de 72 % pour une précision de 38 %. Le modèle pourrait être déployé via une API. »
?? Voir la solution
> **Le modèle repère à l'avance 7 clients sur 10 qui s'apprêtent à partir**, contre environ 4 sur 10 aujourd'hui. Sur 100 clients qu'il signale, environ 38 partiraient réellement : une campagne de fidélisation ciblée sur cette liste coûterait bien moins cher qu'une campagne générale. **Nous recommandons un test de trois mois sur une région**, pour mesurer le nombre de clients réellement conservés. Le modèle s'appuie sur l'historique d'achat des deux dernières années.

Choix faits : la conclusion et la recommandation d'abord ; les métriques traduites en **fréquences** (7 sur 10, 38 sur 100) ; l'AUC et le nom de l'algorithme supprimés ; une proposition d'action **mesurable** (un test), qui reconnaît implicitement l'incertitude. Le chiffre « 4 sur 10 aujourd'hui » suppose de connaître le rappel de la pratique actuelle : à vérifier, ou à remplacer par une comparaison honnête avec la baseline.
:::

::: culture Repères
- **1964** : Richard Feynman donne ses cours de physique, modèles de clarté ; la « technique Feynman » d'apprentissage en tire son nom. **1990** : expérience d'Elizabeth Newton sur les « tapoteurs et auditeurs » ; le terme « malédiction du savoir » date de 1989 (Camerer, Loewenstein et Weber).
- **1987** : Barbara Minto publie *The Pyramid Principle* (McKinsey). **2002** : Gerd Gigerenzer, *Reckoning with Risk* (*Calculated Risks*), sur la communication des risques par fréquences naturelles.
- En France, les fêtes de la science et des émissions comme *C'est pas sorcier* (1994-2014) ont popularisé la vulgarisation scientifique à la télévision.

Ressources : [Gigerenzer : communiquer les risques (Harding Center)](https://www.hardingcenter.de/en), [Made to Stick (Heath & Heath)](https://heathbrothers.com/books/made-to-stick/), [CNIL : expliquer les algorithmes](https://www.cnil.fr/fr/intelligence-artificielle), [Fête de la science](https://www.fetedelascience.fr/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Obstacle | malédiction du savoir : on oublie ce que c'est de ne pas savoir |
| Public | qui, ce qui l'intéresse, quelle décision, quoi retenir en une phrase ; un récit par public |
| Structure | message clé d'abord (pyramide inversée), SCQA ; détails en annexe |
| Simplifier sans trahir | omettre la technique, jamais la fiabilité, les limites, les biais, ni corrélation contre causalité |
| Incertitude | fréquences naturelles, fourchettes, ordres de grandeur, risques absolus et relatifs |
| Analogies | utiles mais limitées ; éviter l'anthropomorphisme ; tester son explication sur une vraie personne |

## 🔗 Voir aussi

- **Matière** : [[Cours/vulgarisation/Index Vulgarisation|Index Vulgarisation & communication]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/vulgarisation/md/1-decideurs-ecrit|Présenter à un décideur, écrire un e-mail et un rapport clairs]]
- **Liens** : [[Cours/storytelling/Index Storytelling|Data storytelling]] · [[Cours/soutenance/Index Soutenance|Soutenance]] · [[Cours/machine-learning/Index Machine Learning|Machine Learning]]
