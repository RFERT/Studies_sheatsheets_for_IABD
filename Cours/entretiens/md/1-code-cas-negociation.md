---
title: Entretiens — exercices de code, SQL, études de cas data et négociation
subtitle: Une méthode pour résoudre un exercice à voix haute, les classiques du live coding et du SQL, un cadre pour les études de cas de machine learning, puis négocier et poser les bonnes questions.
domains: DATA, IA
tags: entretien, live coding, exercice de code, raisonnement à voix haute, cas limites, complexité, tables de hachage, tas, fenêtre glissante, SQL, fonctions de fenêtrage, ROW_NUMBER, cumul, dédoublonnage, étude de cas, machine learning, métrique, baseline, fuite de données, déploiement, test à la maison, négociation, salaire, alternance, questions à poser
niveau: Intermédiaire
duree: 75 min
objectifs: Appliquer une méthode structurée en live coding (comprendre, exemples, solution naïve, optimisation, code, tests, complexité) ; résoudre les classiques (tables de hachage, tas, fenêtre glissante) ; écrire les requêtes SQL attendues en entretien data (fenêtrage, dédoublonnage, cumul) ; mener une étude de cas ML de bout en bout ; préparer la négociation et ses questions.
---

::: goal Prérequis
- [[Cours/entretiens/md/0-cv-linkedin-comportemental|Module 1]] ; [[Cours/algo/Index Algorithmique|Algorithmique]] ; [[Cours/sql/Index SQL|SQL]] ; [[Cours/machine-learning/Index Machine Learning|Machine Learning]].
:::

## 1. Une méthode pour le live coding

Le recruteur évalue moins la solution parfaite que **la façon de raisonner** : comprendre, communiquer, tester, s'améliorer. On **pense à voix haute** du début à la fin.

```text
 1. COMPRENDRE  reformuler ; poser des questions : taille des données ? valeurs négatives ? doublons ? vide ?
 2. EXEMPLES    dérouler un petit exemple à la main, puis un cas limite
 3. NAÏF        annoncer une solution simple (même lente) et sa complexité
 4. OPTIMISER   chercher le goulot : une table de hachage ? un tri ? deux pointeurs ? un tas ?
 5. CODER       noms clairs, fonctions courtes ; dire ce qu'on fait
 6. TESTER      dérouler le code sur l'exemple, puis les cas limites (vide, un élément, doublons)
 7. ANALYSER    complexité en temps et en mémoire ; pistes d'amélioration
```

### Trois classiques

```python
from collections import Counter, deque
import heapq

def deux_sommes(nombres, cible):
    """Indices de deux nombres dont la somme vaut la cible. Naïf : O(n²). Ici : O(n) avec une table de hachage."""
    vus = {}                                         # valeur → indice
    for i, x in enumerate(nombres):
        if cible - x in vus:
            return vus[cible - x], i
        vus[x] = i
    return None

def k_plus_frequents(mots, k):
    """Les k mots les plus fréquents. Tri complet : O(n log n). Avec un tas de taille k : O(n log k)."""
    return [m for m, _ in heapq.nlargest(k, Counter(mots).items(), key=lambda kv: kv[1])]

def max_moyenne_glissante(valeurs, taille):
    """Plus grande moyenne sur une fenêtre de taille fixe. Naïf : O(n·k). Fenêtre glissante : O(n)."""
    if taille > len(valeurs) or taille <= 0:
        raise ValueError("taille de fenêtre invalide")
    somme = sum(valeurs[:taille])
    meilleure = somme
    for i in range(taille, len(valeurs)):
        somme += valeurs[i] - valeurs[i - taille]   # on ajoute l'entrant, on retire le sortant
        meilleure = max(meilleure, somme)
    return meilleure / taille

# Tests, cas limites compris
assert deux_sommes([2, 7, 11, 15], 9) == (0, 1)
assert deux_sommes([3, 3], 6) == (0, 1)              # doublons
assert deux_sommes([1, 2], 10) is None               # pas de solution
assert k_plus_frequents("a b a c b a d".split(), 2) == ["a", "b"]
assert max_moyenne_glissante([1, 12, -5, -6, 50, 3], 4) == 12.75
print("tous les tests passent")
```

| Erreur fréquente | Mieux |
| --- | --- |
| coder tout de suite, en silence | reformuler, poser des questions, annoncer le plan |
| bloquer sur la solution optimale | donner d'abord la solution naïve, puis l'améliorer |
| oublier les cas limites | les citer tôt et les tester à la fin |
| ignorer les indices du recruteur | ils sont là pour aider : les écouter et les reprendre |
| ne pas connaître la complexité de ses outils | `in` sur une liste O(n), sur un `set` O(1) en moyenne ; `sort` O(n log n) |

## 2. Le SQL en entretien data

Presque tous les entretiens de data analyst, data engineer et data scientist comportent du SQL. Les **fonctions de fenêtrage** reviennent sans cesse.

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE commandes (id INTEGER, client TEXT, date TEXT, montant REAL);
INSERT INTO commandes VALUES
 (1, 'ada', '2026-01-03', 120), (2, 'bob', '2026-01-04', 80), (3, 'ada', '2026-01-10', 60),
 (4, 'eve', '2026-01-11', 200), (5, 'bob', '2026-02-01', 40), (6, 'ada', '2026-02-02', 90),
 (7, 'bob', '2026-02-01', 40);                          -- doublon de la commande 5 (même client, date, montant)
""")

requetes = {
    "1. dernière commande de chaque client (ROW_NUMBER)": """
        SELECT client, date, montant FROM (
          SELECT *, ROW_NUMBER() OVER (PARTITION BY client ORDER BY date DESC, id DESC) AS rang
          FROM commandes) WHERE rang = 1 ORDER BY client""",
    "2. cumul du CA par client dans le temps": """
        SELECT client, date, montant,
               SUM(montant) OVER (PARTITION BY client ORDER BY date, id) AS cumul
        FROM commandes WHERE client = 'ada'""",
    "3. dédoublonner (garder le plus petit id)": """
        SELECT COUNT(*) FROM (
          SELECT *, ROW_NUMBER() OVER (PARTITION BY client, date, montant ORDER BY id) AS n
          FROM commandes) WHERE n = 1""",
    "4. CA mensuel et évolution (LAG)": """
        SELECT mois, ca, ca - LAG(ca) OVER (ORDER BY mois) AS evolution FROM (
          SELECT substr(date, 1, 7) AS mois, SUM(montant) AS ca FROM commandes GROUP BY mois)""",
}
for titre, sql in requetes.items():
    print(titre, db.execute(sql).fetchall())
```

Questions fréquentes : différence entre `WHERE` et `HAVING` (filtre avant ou après agrégation) ; `INNER` contre `LEFT JOIN` et ses pièges (lignes perdues, lignes multipliées par une clé non unique) ; `COUNT(*)` contre `COUNT(colonne)` (les `NULL`) ; `RANK` contre `DENSE_RANK` contre `ROW_NUMBER` ; et l'ordre d'exécution logique d'une requête (`FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`).

## 3. L'étude de cas data / ML

« Comment construiriez-vous un système qui prédit le départ des clients d'un opérateur ? » Il n'y a pas de réponse unique : on évalue la **démarche**. Un cadre :

| Étape | Questions à aborder |
| --- | --- |
| **1. Problème métier** | quelle décision le modèle va-t-il éclairer (cibler des clients pour une offre de fidélisation) ? que coûte une erreur dans chaque sens ? |
| **2. Cible et métrique** | « départ dans les 30 jours » ; métrique alignée sur la décision : rappel parmi les k clients contactés, gain financier, plutôt que l'exactitude (classes déséquilibrées) |
| **3. Données** | sources (usage, factures, réclamations), fenêtre temporelle, qualité, **fuite de données** (une variable connue seulement après le départ) |
| **4. Baseline** | une règle simple (« clients avec 2 réclamations ce mois-ci »), puis un modèle simple (régression logistique) |
| **5. Modèle** | gradient boosting, features, gestion du déséquilibre, **validation temporelle** |
| **6. Évaluation** | sur une période **postérieure** ; analyse par segments ; **test A/B** de la campagne pour mesurer l'effet réel |
| **7. Déploiement** | batch hebdomadaire ou temps réel ? (voir le cours Architecture logicielle) ; intégration au CRM |
| **8. Suivi** | dérive des données et des performances, réentraînement, équité, RGPD (voir les cours MLOps et Observabilité) |

Le recruteur aime entendre parler de **compromis** (simplicité contre performance, batch contre temps réel), de **risques** (fuite de données, biais) et de **mesure d'impact** réel (test A/B), pas seulement d'algorithmes.

### Le test à la maison

Si l'on reçoit un exercice à faire chez soi : respecter le **temps indiqué** ; livrer un dépôt **propre** (README qui explique comment lancer, choix faits et limites, tests, environnement reproductible : voir les cours Portfolio et Environnement de dev) ; préférer une solution **simple et bien justifiée** à une solution complexe inachevée ; et préparer la présentation de ses choix, car elle fait souvent l'objet d'un entretien.

## 4. Négocier et poser les bonnes questions

### Préparer la négociation

- Se renseigner sur les **fourchettes** du marché pour le poste, la ville et l'expérience (enquêtes de l'APEC, études de rémunération des cabinets et plateformes de recrutement tech, témoignages de pairs).
- En **alternance**, la rémunération minimale est fixée par la loi en **pourcentage du SMIC**, selon l'âge et l'année de contrat ; certaines entreprises paient davantage.
- Considérer le **package** complet : fixe, variable, participation et intéressement, télétravail, budget de formation et de conférences, matériel, mutuelle, tickets restaurant, transports.
- Donner une **fourchette** argumentée plutôt qu'un chiffre unique, en s'appuyant sur ses réalisations ; laisser si possible l'entreprise annoncer d'abord.
- Une offre se négocie **avant** l'acceptation, poliment et par écrit pour les éléments finaux.

### Les questions à poser

À la fin, « avez-vous des questions ? » n'est pas une formalité : c'est l'occasion de montrer son intérêt **et** d'évaluer l'entreprise.

| Thème | Exemples |
| --- | --- |
| le poste | « À quoi ressemblerait une semaine type ? Quel serait mon premier projet ? » |
| l'équipe | « Combien de personnes dans l'équipe data, avec quels profils ? Qui m'accompagnerait ? » |
| la technique | « Quelle est votre pile technique ? Comment mettez-vous les modèles en production ? Faites-vous de la revue de code ? » |
| la maturité data | « Comment les résultats de l'équipe sont-ils utilisés dans les décisions ? » |
| l'apprentissage | « Comment se passent la formation et la montée en compétences ? » |
| la suite | « Quelles sont les prochaines étapes du processus ? » |

::: quiz Quiz 2.1 — Live coding
Face à un exercice dont tu ne vois pas tout de suite la solution optimale, quelle attitude adopter ?

- [ ] Rester silencieux jusqu'à trouver la solution parfaite
- [x] Reformuler, proposer une solution naïve correcte avec sa complexité, puis chercher à l'améliorer en expliquant ton raisonnement
- [ ] Dire que l'exercice est impossible
- [ ] Coder au hasard pour montrer qu'on avance
  > Une solution correcte et expliquée vaut mieux qu'une tentative optimale inachevée. Le raisonnement à voix haute permet au recruteur d'évaluer et d'aider.
:::

::: quiz Quiz 2.2 — SQL
Quelle fonction utiliser pour ne garder que la commande la plus récente de chaque client, même en cas d'égalité de date ?

- [ ] `RANK()`, car il gère les égalités
- [x] `ROW_NUMBER() OVER (PARTITION BY client ORDER BY date DESC, id DESC)`, puis filtrer sur 1
- [ ] `MAX(date)` avec `GROUP BY client`, puis jointure, ce qui garantit une seule ligne
- [ ] `DISTINCT client`
  > `ROW_NUMBER` attribue un numéro unique par client ; le second critère de tri départage les égalités. `RANK` donnerait le rang 1 à plusieurs lignes ex æquo, et la jointure sur `MAX(date)` renverrait aussi plusieurs lignes en cas d'égalité.
:::

::: quiz Quiz 2.3 — Étude de cas
Dans une étude de cas de détection de fraude (0,1 % de fraudes), pourquoi l'exactitude (*accuracy*) est-elle une mauvaise métrique principale ?

- [ ] Parce qu'elle est difficile à calculer
- [x] Parce qu'un modèle qui prédit toujours « pas de fraude » atteint 99,9 % d'exactitude sans détecter aucune fraude
- [ ] Parce qu'elle est toujours égale au rappel
- [ ] Parce qu'elle ne fonctionne pas avec le gradient boosting
  > Avec des classes très déséquilibrées, on utilise la précision et le rappel à un seuil donné, l'aire sous la courbe précision-rappel, ou mieux, une métrique de coût métier (fraudes évitées moins coût des vérifications).
:::

::: exo Exercice 2 — Simuler un entretien technique
Avec un camarade, simulez un entretien de 45 minutes : 5 minutes de présentation, 20 minutes d'exercice de code (au choix : « trouver le premier caractère non répété d'une chaîne » ou « fusionner des intervalles qui se chevauchent »), 15 minutes d'étude de cas (« prédire la demande de vélos en libre-service »), 5 minutes de questions. Rédige la solution de l'exercice de code avec tests et complexité, et le plan de l'étude de cas.
?? Voir la solution
```python
from collections import Counter

def premier_non_repete(texte):
    """O(n) en temps, O(taille de l'alphabet) en mémoire : deux passes."""
    compte = Counter(texte)
    for c in texte:
        if compte[c] == 1:
            return c
    return None

def fusionner_intervalles(intervalles):
    """O(n log n) à cause du tri, puis une passe linéaire."""
    resultat = []
    for debut, fin in sorted(intervalles):
        if resultat and debut <= resultat[-1][1]:
            resultat[-1][1] = max(resultat[-1][1], fin)    # chevauchement : on étend
        else:
            resultat.append([debut, fin])
    return resultat

assert premier_non_repete("statistiques") == "a"
assert premier_non_repete("aabb") is None and premier_non_repete("") is None
assert fusionner_intervalles([[1, 3], [2, 6], [8, 10], [9, 12], [15, 18]]) == [[1, 6], [8, 12], [15, 18]]
assert fusionner_intervalles([[1, 4], [4, 5]]) == [[1, 5]]            # bords qui se touchent
assert fusionner_intervalles([]) == []
print("tests OK")
```

**Plan de l'étude de cas « demande de vélos »** : (1) décision : répartir les vélos entre stations chaque nuit et dimensionner les camions de rééquilibrage ; (2) cible : nombre de locations par station et par heure, horizon 24 h ; métrique : erreur absolue moyenne pondérée par station, et surtout nombre de stations vides ou pleines évitées ; (3) données : historique des locations, météo (prévisions !), calendrier (jours fériés, vacances, événements), localisation des stations ; (4) baseline : même heure la semaine précédente ; (5) modèle : gradient boosting avec variables de calendrier et de météo, ou modèle de séries temporelles ; (6) validation temporelle, analyse par type de station (gare, campus, résidentiel) ; (7) déploiement en batch chaque soir, intégré à l'outil de planification des tournées ; (8) suivi de la dérive (nouvelles stations, travaux), réentraînement mensuel.
:::

::: culture Repères
- **Années 2000** : les entretiens au tableau blanc se généralisent dans les entreprises technologiques ; Gayle Laakmann McDowell publie *Cracking the Coding Interview* en 2008.
- **Années 2010** : les plateformes d'entraînement (LeetCode, HackerRank, Codewars) et les entretiens à distance se répandent ; certaines entreprises remplacent le tableau blanc par des exercices plus proches du travail réel (projets courts, revue de code).
- En France, la rémunération minimale des apprentis est fixée par le Code du travail en pourcentage du SMIC, selon l'âge et l'année d'exécution du contrat.

Ressources : [LeetCode](https://leetcode.com/), [SQLZoo](https://sqlzoo.net/), [StrataScratch (questions data)](https://www.stratascratch.com/), [APEC : rémunérations des cadres](https://corporate.apec.fr/), [Service-public.fr : rémunération de l'apprenti](https://www.service-public.fr/particuliers/vosdroits/F2918).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Live coding | comprendre, exemples, naïf, optimiser, coder, tester, analyser ; penser à voix haute ; tables de hachage, tas, fenêtre glissante, deux pointeurs |
| SQL | fenêtrage (`ROW_NUMBER`, `SUM OVER`, `LAG`), dédoublonnage, `WHERE` contre `HAVING`, jointures et leurs pièges, ordre logique |
| Étude de cas | décision métier, cible et métrique alignées, données et fuite, baseline, modèle, validation temporelle, test A/B, déploiement, suivi |
| Test à la maison | temps respecté, README, tests, reproductible, simple et justifié |
| Négociation | fourchettes du marché, grille légale en alternance, package complet, fourchette argumentée |
| Questions | poste, équipe, technique, maturité data, formation, suite du processus |

## 🔗 Voir aussi

- **Matière** : [[Cours/entretiens/Index Entretiens|Index Préparation aux entretiens]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/entretiens/md/0-cv-linkedin-comportemental|CV, LinkedIn et entretien comportemental]]
- **Liens** : [[Cours/algo/Index Algorithmique|Algorithmique]] · [[Cours/sql/Index SQL|SQL]] · [[Cours/machine-learning/Index Machine Learning|Machine Learning]] · [[Cours/portfolio/Index Portfolio|Portfolio]]
