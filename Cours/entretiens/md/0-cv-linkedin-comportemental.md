---
title: Entretiens — CV, profil LinkedIn et entretien comportemental
subtitle: Obtenir l'entretien avec un CV et un profil qui montrent des résultats, puis raconter ses expériences avec la méthode STAR pour convaincre lors des questions comportementales.
domains: DATA, IA
tags: entretien, recrutement, CV, curriculum vitae, ATS, mots-clés, réalisations chiffrées, projets, compétences, LinkedIn, titre, résumé, alternance, stage, premier emploi, entretien comportemental, méthode STAR, situation, tâche, action, résultat, échec, conflit, motivation, questions fréquentes
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Rédiger un CV d'une page adapté à une offre data/IA (structure, réalisations chiffrées, projets, compatibilité avec les logiciels de tri) ; optimiser son profil LinkedIn ; préparer des récits STAR pour les questions comportementales (réussite, échec, conflit, apprentissage) ; répondre aux questions de motivation sans réciter.
---

::: goal Prérequis
- Aucun. Utile : le cours [[Cours/portfolio/Index Portfolio|Portfolio & projets perso]], dont les projets nourrissent le CV et l'entretien.
:::

## 1. Le parcours de recrutement

```text
 Offre ─► candidature (CV, lettre ou message, profil, portfolio)
       ─► tri (logiciel de suivi des candidatures + recruteur : souvent moins d'une minute par CV)
       ─► entretien RH (motivation, parcours, conditions)
       ─► entretien(s) technique(s) : questions, exercice de code, étude de cas, test à la maison
       ─► entretien avec l'équipe / le manager (comportemental, culture d'équipe)
       ─► proposition, négociation (module 2)
```

À chaque étape, l'objectif change : le **CV** doit obtenir l'entretien, pas raconter toute sa vie ; l'**entretien** doit prouver qu'on saura faire le travail et qu'on travaillera bien avec l'équipe.

## 2. Le CV

### Structure (une page pour un profil junior)

| Rubrique | Contenu | Conseil |
| --- | --- | --- |
| **en-tête** | nom, titre visé (« Alternant Data Engineer », « Data Scientist junior »), ville, e-mail, téléphone, liens GitHub, LinkedIn, portfolio | pas de photo obligatoire, ni date de naissance, ni situation familiale |
| **compétences** | regroupées par thème : langages (Python, SQL, Rust), data (pandas, Spark, dbt), ML (scikit-learn, PyTorch), outils (Git, Docker, Airflow, cloud) | ne citer que ce qu'on peut défendre en entretien ; indiquer le niveau si utile |
| **expériences** (stages, alternance, emplois) | entreprise, poste, dates, puis 2 à 4 puces de **réalisations** | verbes d'action, résultats chiffrés |
| **projets** | 2 ou 3 projets significatifs, avec lien | essentiels quand l'expérience professionnelle est courte |
| **formation** | ESGI, spécialité, années ; cours ou projets marquants | — |
| **langues, divers** | anglais (niveau réel, certification), engagements associatifs, hackathons | — |

### Des réalisations, pas des tâches

| Tâche (faible) | Réalisation (forte) |
| --- | --- |
| « Développement de pipelines de données » | « Automatisé l'ingestion quotidienne de 12 sources avec Airflow : rapport disponible à 7 h au lieu de 11 h » |
| « Création d'un modèle de machine learning » | « Modèle de prévision de la demande (LightGBM) : −18 % d'erreur par rapport à la méthode existante sur 3 entrepôts pilotes » |
| « Participation à un projet web » | « Conçu l'API FastAPI de scoring (20 ms au p95), testée à 90 % et déployée en CI/CD sur Kubernetes » |

Formule : **verbe d'action** + **ce qu'on a fait** + **résultat mesurable** (temps gagné, coût, erreur, volume, utilisateurs). Si le résultat n'est pas chiffrable, décrire l'**effet** (« adopté par 3 équipes », « remplacé un processus manuel »).

### Passer les logiciels de tri (ATS)

Beaucoup d'entreprises utilisent un **logiciel de suivi des candidatures** (ATS) qui extrait le texte du CV et le compare à l'offre :

- reprendre les **mots-clés** de l'offre quand ils correspondent réellement à ses compétences (« PySpark », « dbt », « MLOps ») ;
- privilégier une mise en page **simple** (une ou deux colonnes, pas de texte dans des images, polices standard), un **PDF** au texte sélectionnable ;
- des intitulés de rubriques classiques (« Expérience », « Formation », « Compétences »).

On peut vérifier les mots-clés communs entre une offre et un CV avec quelques lignes de Python (c'est approximatif, mais révélateur) :

```python
import re

offre = """Nous recherchons un alternant Data Engineer : Python, SQL, Airflow, dbt, Docker, AWS (S3, Glue),
tests automatisés, Git. Un plus : Spark, Kafka, Terraform."""
cv = """Compétences : Python, pandas, SQL (PostgreSQL), Airflow, Docker, Git, GitHub Actions, scikit-learn.
Projets : pipeline Airflow + dbt sur des données ouvertes ; API FastAPI ; Spark en local."""

def mots_cles(texte):
    return {m.lower().rstrip(".") for m in re.findall(r"[A-Za-z][A-Za-z0-9+#.-]{1,}", texte)}   # « Git. » → « git »

vocabulaire = {"python", "sql", "airflow", "dbt", "docker", "aws", "s3", "glue", "git", "spark", "kafka", "terraform", "tests"}
attendus = mots_cles(offre) & vocabulaire
presents = mots_cles(cv) & vocabulaire
print("présents :", sorted(attendus & presents))
print("absents  :", sorted(attendus - presents), "→ à ajouter SEULEMENT si on les maîtrise, sinon à apprendre")
```

::: warn Ne jamais mentir
Un recruteur technique **vérifie** : une compétence listée peut faire l'objet d'une question pointue ou d'un exercice. Gonfler son CV détruit la confiance dès la première question. Il vaut mieux écrire « notions » ou « en cours d'apprentissage », et montrer un projet personnel.
:::

## 3. Le profil LinkedIn

| Élément | Conseil |
| --- | --- |
| **photo** | professionnelle, visage net, fond neutre |
| **titre** | pas seulement « Étudiant » : « Étudiant ESGI IABD · Alternance Data Engineer dès septembre · Python, SQL, Airflow » |
| **infos / résumé** | 4 à 6 lignes : qui vous êtes, ce que vous savez faire (avec un résultat), ce que vous cherchez |
| **expériences et projets** | les mêmes réalisations chiffrées que sur le CV, avec liens (dépôts, démos, articles) |
| **compétences** | les 10 à 15 compétences clés, recommandées par des collègues si possible |
| **activité** | partager un projet, un article de veille (voir le cours Veille), commenter avec pertinence : la visibilité attire les recruteurs |
| **« Open to work »** | visible des recruteurs seulement, ou de tous |

## 4. L'entretien comportemental et la méthode STAR

Les questions comportementales partent d'un principe : **le comportement passé prédit le comportement futur**. « Parlez-moi d'une fois où… ». Une réponse vague (« je suis quelqu'un de rigoureux ») ne convainc pas ; une **histoire précise** le fait.

La méthode **STAR** structure la réponse (2 minutes environ) :

| Lettre | Contenu | Part de la réponse |
| --- | --- | --- |
| **S**ituation | le contexte, en une ou deux phrases | ≈ 15 % |
| **T**âche | votre responsabilité, l'objectif ou le problème | ≈ 15 % |
| **A**ction | ce que **vous** avez fait (« je », pas « on »), et pourquoi | ≈ 50 % |
| **R**ésultat | l'issue, chiffrée si possible, et ce que vous en avez **appris** | ≈ 20 % |

> **Question** : « Parlez-moi d'une situation où vous avez dû gérer un problème de qualité des données. »
>
> **S** : Pendant mon stage, je préparais le tableau de bord des ventes mensuelles pour la direction commerciale.
> **T** : Trois jours avant la présentation, j'ai remarqué que le chiffre d'affaires d'une région avait doublé d'un mois sur l'autre, sans raison commerciale.
> **A** : Plutôt que de publier, j'ai comparé les données avec l'export de la comptabilité : des commandes étaient comptées deux fois après une migration du système de caisse. J'ai prévenu mon responsable avec les éléments, corrigé la jointure, puis ajouté un test de dédoublonnage dans le pipeline et une alerte si une région variait de plus de 30 %.
> **R** : Le tableau de bord est parti à l'heure avec des chiffres justes ; le test a ensuite détecté deux autres anomalies en six mois. J'en ai retenu de toujours confronter un chiffre surprenant à une autre source avant de le diffuser.

### Préparer sa banque d'histoires

On prépare **6 à 8 histoires** STAR, réutilisables pour de nombreuses questions :

| Thème | Question type |
| --- | --- |
| réussite dont on est fier | « Quel est le projet dont vous êtes le plus fier ? » |
| **échec** ou erreur | « Parlez-moi d'un échec et de ce que vous en avez tiré. » (montrer la responsabilité et l'apprentissage, sans s'accabler) |
| conflit ou désaccord | « Un désaccord avec un collègue ou un manager ? » (écoute, arguments, solution) |
| apprendre vite | « Une technologie que vous avez dû apprendre rapidement ? » |
| priorités, pression | « Comment avez-vous géré plusieurs échéances en même temps ? » |
| initiative | « Une amélioration que vous avez proposée sans qu'on vous la demande ? » |
| travail d'équipe | « Un projet de groupe difficile ? » |
| communication | « Expliquer un résultat technique à un non-spécialiste ? » (voir le cours Vulgarisation) |

### Les questions de motivation

| Question | Ce qu'on attend |
| --- | --- |
| « Présentez-vous » | 1 à 2 minutes, **orientées vers le poste** : formation, 1 ou 2 réalisations, ce qui vous amène ici ; pas une lecture du CV |
| « Pourquoi nous ? » | une connaissance **réelle** de l'entreprise (produit, enjeux data, articles techniques de l'équipe, actualité) |
| « Pourquoi ce poste ? » | le lien entre ce que vous aimez faire, ce que vous savez faire et ce que le poste demande |
| « Vos défauts ? » | un vrai point d'amélioration, **avec** ce que vous faites pour progresser ; pas « je suis trop perfectionniste » |
| « Où vous voyez-vous dans 5 ans ? » | une direction (expertise, responsabilités) cohérente avec le poste, sans figer un plan de carrière |

::: quiz Quiz 1.1 — CV
Quelle puce de CV est la plus convaincante ?

- [ ] « Responsable de l'analyse de données »
- [ ] « Bonnes connaissances en machine learning »
- [x] « Réduit de 40 % le temps de génération du rapport hebdomadaire en remplaçant 6 scripts Excel par un pipeline Python testé »
- [ ] « Travail en équipe et autonomie »
  > Verbe d'action, ce qui a été fait, résultat mesurable : le recruteur visualise immédiatement la contribution. Les autres formulations sont des affirmations générales invérifiables.
:::

::: quiz Quiz 1.2 — STAR
Dans une réponse STAR, quelle partie doit occuper le plus de temps ?

- [ ] La situation
- [ ] La tâche
- [x] L'action : ce que vous avez personnellement fait, et pourquoi
- [ ] Le résultat
  > Le recruteur évalue votre comportement : vos décisions, votre raisonnement, vos initiatives. Le contexte doit être bref ; le résultat et l'apprentissage concluent.
:::

::: quiz Quiz 1.3 — Échec
Comment répondre au mieux à « Parlez-moi d'un échec » ?

- [ ] « Je n'ai jamais vraiment échoué. »
- [ ] Raconter un échec grave en rejetant la faute sur l'équipe
- [x] Raconter un vrai échec dont on assume sa part, ce qu'on a fait pour limiter les dégâts, et ce qu'on a changé depuis
- [ ] Changer de sujet
  > La question évalue la lucidité, la responsabilité et la capacité à apprendre. Nier tout échec ou blâmer les autres sont des signaux négatifs.
:::

::: exo Exercice 1 — Construire deux histoires STAR
À partir de ton propre parcours (projet d'école, stage, alternance, projet personnel, association), rédige deux histoires STAR : (1) un projet dont tu es fier, (2) une difficulté d'équipe. Puis vérifie chaque histoire avec la grille : action au « je », au moins un chiffre ou un effet concret, un apprentissage explicite, moins de 2 minutes à l'oral.
?? Voir la solution
Exemple pour (2), à adapter à son vécu :

> **S** : En deuxième année, notre groupe de quatre devait livrer une application de recommandation de films en six semaines.
> **T** : À trois semaines de l'échéance, deux membres travaillaient chacun sur leur version du modèle, et rien n'était intégré.
> **A** : J'ai proposé une réunion de 30 minutes où chacun a présenté ses résultats sur le **même** jeu de test ; nous avons choisi la version la plus performante, et j'ai mis en place un dépôt Git commun avec une branche par fonctionnalité et une revue de code croisée. J'ai pris en charge l'intégration de l'API et un tableau de suivi des tâches.
> **R** : L'application a été livrée à temps et a obtenu 16/20 ; surtout, nous avons cessé de dupliquer le travail. Depuis, je propose dès le début d'un projet une métrique de comparaison commune et un dépôt partagé.

Grille : « j'ai proposé », « j'ai mis en place » (action personnelle) ; effet concret (livré à temps, note, fin des doublons) ; apprentissage explicite (pratique adoptée depuis) ; environ 1 minute 30 à l'oral. Pour (1), on choisit de préférence un projet lié au poste visé, avec un résultat technique mesurable (performance, temps gagné, utilisateurs).
:::

::: culture Repères
- **1982** : Tom Janz formalise l'entretien de description comportementale ; la méthode STAR est ensuite popularisée par les cabinets de recrutement et les grandes entreprises technologiques.
- **2003** : lancement de LinkedIn ; **années 2010** : généralisation des logiciels de suivi des candidatures (ATS).
- Les méta-analyses sur la validité des méthodes de sélection (Schmidt et Hunter, 1998, et leurs mises à jour) montrent que les **entretiens structurés** prédisent bien mieux la performance que les entretiens non structurés.

Ressources : [APEC : conseils CV et entretien](https://www.apec.fr/candidat.html), [Welcome to the Jungle : conseils carrière](https://www.welcometothejungle.com/fr/articles), [LinkedIn : optimiser son profil](https://www.linkedin.com/help/linkedin), [France Travail : offres d'emploi](https://candidat.francetravail.fr/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Parcours | candidature, tri (ATS + recruteur), RH, technique, équipe, proposition |
| CV | une page, titre visé, compétences défendables, réalisations (verbe + action + résultat chiffré), projets avec liens ; mise en page simple et mots-clés réels ; ne jamais mentir |
| LinkedIn | photo, titre explicite, résumé, réalisations, compétences, activité |
| Comportemental | STAR (situation, tâche, **action au « je »**, résultat + apprentissage) ; banque de 6 à 8 histoires ; échec assumé |
| Motivation | se présenter orienté poste, connaître réellement l'entreprise, un vrai axe de progrès |

## 🔗 Voir aussi

- **Matière** : [[Cours/entretiens/Index Entretiens|Index Préparation aux entretiens]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/entretiens/md/1-code-cas-negociation|Exercices de code, études de cas data et négociation]]
- **Liens** : [[Cours/portfolio/Index Portfolio|Portfolio]] · [[Cours/vulgarisation/Index Vulgarisation|Vulgarisation]] · [[Cours/anglais-technique/Index Anglais technique|Anglais technique]]
