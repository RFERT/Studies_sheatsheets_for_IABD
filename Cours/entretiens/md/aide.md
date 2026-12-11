---
title: Antisèche Préparation aux entretiens
subtitle: Parcours de recrutement, CV, logiciels de tri, LinkedIn, méthode STAR, motivation, live coding, SQL de fenêtrage, étude de cas ML, test à la maison, négociation et questions à poser — l'essentiel sur une page.
domains: DATA, IA
tags: entretien, recrutement, CV, ATS, mots-clés, réalisations chiffrées, LinkedIn, STAR, banque d'histoires, motivation, live coding, complexité, table de hachage, tas, fenêtre glissante, SQL, ROW_NUMBER, LAG, étude de cas, métrique, fuite de données, test A/B, test à la maison, négociation, alternance, questions à poser
niveau: Révision express
---

Fiche de révision des deux modules : décrocher et réussir l'entretien comportemental, puis l'entretien technique et la négociation.

## Le parcours

Candidature → **tri** (logiciel ATS + recruteur) → entretien RH → entretien **technique** (code, SQL, cas, test à la maison) → rencontre de l'équipe → proposition.

## Le CV

Une page pour un junior · **titre** aligné sur le poste visé · compétences **défendables** en entretien · **réalisations** (verbe + action + **résultat chiffré**) plutôt que tâches · projets avec **liens** · mise en page simple (lisible par les ATS) avec les **mots-clés réels** de l'offre · **ne jamais mentir**.

| Tâche (faible) | Réalisation (fort) |
| --- | --- |
| « Participation à un projet de ML » | « Développé un modèle de churn (gradient boosting) qui identifie 62 % des résiliations dans les 10 % de clients ciblés » |
| « Utilisation de SQL » | « Réduit de 40 min à 3 min le rapport hebdomadaire en réécrivant 6 requêtes SQL » |

## LinkedIn

Photo, **titre explicite** (« Alternant data engineer · Spark, Airflow, AWS »), résumé, réalisations, compétences, un peu d'**activité** (partager un projet, une veille).

## L'entretien comportemental : STAR

**S**ituation · **T**âche · **A**ction (au **« je »**, la partie la plus longue) · **R**ésultat (chiffré) + **apprentissage**. Préparer une **banque de 6 à 8 histoires** réutilisables (réussite, échec assumé, conflit, initiative, apprentissage rapide, travail sous pression). Motivation : se présenter **orienté poste**, connaître réellement l'entreprise, un vrai axe de progrès.

## Le live coding en 7 étapes

**Comprendre** (questions, contraintes) → **exemples** → solution **naïve** + complexité → **optimiser** → **coder** → **tester** (cas limites) → **analyser** la complexité. **Penser à voix haute.**

```python
from collections import Counter
import heapq

def deux_sommes(nombres, cible):                     # O(n) avec une table de hachage
    vus = {}
    for i, x in enumerate(nombres):
        if cible - x in vus:
            return vus[cible - x], i
        vus[x] = i

def k_plus_frequents(mots, k):                       # O(n log k) avec un tas
    return [m for m, _ in heapq.nlargest(k, Counter(mots).items(), key=lambda kv: kv[1])]

assert deux_sommes([2, 7, 11, 15], 9) == (0, 1) and deux_sommes([1, 2], 10) is None
assert k_plus_frequents("a b a c b a".split(), 2) == ["a", "b"]
print("OK")
```

Outils clés : **table de hachage**, **tas**, **fenêtre glissante**, **deux pointeurs**, tri, dichotomie.

## Le SQL attendu

```sql
-- dernière commande de chaque client
SELECT * FROM (
  SELECT c.*, ROW_NUMBER() OVER (PARTITION BY client ORDER BY date DESC, id DESC) AS rang
  FROM commandes c) t
WHERE rang = 1;

-- cumul et évolution
SELECT mois, ca,
       SUM(ca) OVER (ORDER BY mois)  AS cumul,
       ca - LAG(ca) OVER (ORDER BY mois) AS evolution
FROM ca_mensuel;
```

`WHERE` (avant agrégation) contre `HAVING` (après) · `LEFT JOIN` qui perd ou multiplie des lignes · `COUNT(*)` contre `COUNT(col)` (`NULL`) · `ROW_NUMBER` / `RANK` / `DENSE_RANK` · ordre logique `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT`.

## L'étude de cas ML

**Décision métier** → cible et **métrique alignées** (pas l'*accuracy* sur classes déséquilibrées) → données et **fuite** → **baseline** → modèle → **validation temporelle** → **test A/B** → déploiement (batch ou temps réel) → suivi (dérive, réentraînement, équité). Parler de **compromis** et de **risques**.

**Test à la maison** : temps respecté, README, tests, environnement reproductible, solution **simple et justifiée**.

## Négocier

Fourchettes du **marché** (APEC, études de rémunération, pairs) · en **alternance**, minimum légal en **% du SMIC** selon l'âge et l'année · **package** complet (variable, intéressement, télétravail, formation, matériel) · donner une **fourchette argumentée** · négocier **avant** d'accepter.

## Les questions à poser

Le poste (premier projet), l'équipe (profils, accompagnement), la technique (pile, mise en production, revue de code), la **maturité data**, la formation, la **suite du processus**.

::: quiz Auto-test — STAR
Dans une réponse STAR, quelle partie doit être la plus développée ?
- [ ] la situation
- [x] l'action, racontée au « je »
- [ ] la conclusion « et voilà »
> Le recruteur évalue ce que tu as fait toi-même ; le contexte doit rester bref.
:::

::: culture Ressources
- [APEC](https://www.apec.fr/) · [Service-public.fr : rémunération de l'apprenti](https://www.service-public.fr/particuliers/vosdroits/F2918) · [LeetCode](https://leetcode.com/) · [StrataScratch](https://www.stratascratch.com/)
:::
