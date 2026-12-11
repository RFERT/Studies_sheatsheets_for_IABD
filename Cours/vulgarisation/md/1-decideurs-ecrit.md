---
title: Vulgarisation — présenter à un décideur, écrire un e-mail et un rapport clairs
subtitle: Convaincre en quelques minutes avec une recommandation chiffrée, écrire des e-mails qui obtiennent une réponse, et des rapports techniques que l'on lit vraiment.
domains: DATA, IA
tags: vulgarisation, communication écrite, décideur, résumé exécutif, BLUF, recommandation, options, risques, retour sur investissement, une page, e-mail professionnel, objet, appel à l'action, rapport technique, structure, lisibilité, phrases courtes, voix active, jargon, relecture
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Construire une présentation pour un décideur (recommandation, options, impact chiffré, risques, prochaine étape) ; rédiger un résumé exécutif d'une page ; écrire un e-mail professionnel efficace (objet, action demandée, structure) ; structurer un rapport technique et améliorer sa lisibilité (phrases, jargon, voix active), en s'aidant d'un petit outil d'analyse.
---

::: goal Prérequis
- [[Cours/vulgarisation/md/0-public-simplifier-analogies|Module 1]] : public, message clé, simplification, incertitude.
:::

## 1. Présenter à un décideur

Un décideur dispose de **peu de temps**, reçoit beaucoup de sollicitations et doit **arbitrer** (budget, risques, priorités). Il attend une réponse à trois questions : **qu'est-ce que vous me proposez ? qu'est-ce que ça rapporte ou coûte ? quels sont les risques ?**

Structure recommandée (5 à 10 minutes, 3 à 6 diapositives) :

| Partie | Contenu | Exemple |
| --- | --- | --- |
| **1. Recommandation** | la décision attendue, en une phrase | « Nous recommandons d'étendre le modèle de prévision aux 40 entrepôts d'ici juin. » |
| **2. Pourquoi** | l'impact mesuré, chiffré en **langage métier** (€, heures, clients, risques évités) | « −30 % de ruptures sur 6 mois dans les 3 entrepôts pilotes, soit ≈ 1,1 M€ par an extrapolé à tout le réseau. » |
| **3. Options** | 2 ou 3 options avec leurs coûts, gains et risques, dont souvent « ne rien faire » | A : tout le réseau ; B : 10 entrepôts de plus ; C : statu quo |
| **4. Risques et limites** | ce qui peut mal tourner et comment on le maîtrise | « Moins fiable pour les produits nouveaux : on garde la validation humaine pour eux. » |
| **5. Prochaine étape** | ce dont vous avez besoin, et quand | « Validation aujourd'hui ; 2 personnes pendant 3 mois ; point d'étape en avril. » |

```python
options = {
    "A : déploiement complet":  {"cout": 180_000, "gain_annuel": 1_100_000, "risque": "moyen"},
    "B : 10 entrepôts de plus": {"cout": 60_000,  "gain_annuel": 350_000,   "risque": "faible"},
    "C : statu quo":            {"cout": 0,       "gain_annuel": 0,         "risque": "ruptures inchangées"},
}
for nom, o in options.items():
    if not o["cout"]:
        print(f"{nom:27}: aucun coût, aucun gain | risque : {o['risque']}")
        continue
    retour = (o["gain_annuel"] - o["cout"]) / o["cout"]
    mois = 12 * o["cout"] / o["gain_annuel"]
    print(f"{nom:27}: coût {o['cout']:>8,} € | gain/an {o['gain_annuel']:>10,} € | "
          f"retour {retour:4.1f}× | amorti en {mois:3.1f} mois | risque : {o['risque']}")
```

Présenter des **options** plutôt qu'une seule proposition laisse au décideur sa place de décideur, et montre que l'on a considéré les alternatives. Les chiffres doivent être **prudents** et **traçables** : préciser ce qui est mesuré (les 3 entrepôts pilotes) et ce qui est extrapolé (le réseau entier), et garder en annexe la méthode de calcul.

::: tip BLUF : la conclusion en premier
L'armée américaine a formalisé le principe **BLUF** (*Bottom Line Up Front*) : la conclusion ou la demande dans la **première phrase**. Il s'applique aux présentations, aux e-mails et aux rapports. Si le décideur s'arrête après la première phrase, il doit savoir l'essentiel.
:::

### Répondre aux questions

- Écouter la question **jusqu'au bout**, la reformuler si elle est ambiguë.
- Répondre **d'abord** par oui, non ou un chiffre, puis expliquer.
- Savoir dire « je ne sais pas, je vous réponds demain » plutôt qu'improviser un chiffre.
- Préparer les questions probables : « et si les données changent ? », « combien ça coûte de le maintenir ? », « qui est responsable si le modèle se trompe ? », « est-ce conforme au RGPD et à l'AI Act ? ».

## 2. Le résumé exécutif d'une page

Un **résumé exécutif** (*executive summary*) tient sur **une page** et peut être lu **seul** :

```markdown
# Prévision de la demande : extension recommandée (mars 2026)

**Recommandation** : étendre le modèle de prévision aux 40 entrepôts d'ici juin (option A).

**Résultats du pilote** (3 entrepôts, octobre 2025 à mars 2026)
- Ruptures de stock : −30 % (de 4,1 % à 2,9 % des références)
- Surstock : −12 %
- Gain estimé : 370 k€ sur les 3 entrepôts ; ≈ 1,1 M€ par an extrapolé au réseau

**Options**
| Option | Coût | Gain annuel estimé | Risque |
| --- | --- | --- | --- |
| A. Tout le réseau | 180 k€ | 1,1 M€ | moyen (charge de déploiement) |
| B. 10 entrepôts de plus | 60 k€ | 350 k€ | faible |
| C. Statu quo | 0 | 0 | ruptures inchangées |

**Limites** : moins fiable pour les produits lancés depuis moins de 3 mois (validation humaine maintenue).

**Prochaine étape** : décision le 20 mars ; équipe de 2 personnes ; point d'étape en avril.
```

## 3. Écrire un e-mail qui obtient une réponse

| Élément | Bonne pratique | Exemple |
| --- | --- | --- |
| **objet** | précis, avec l'action et l'échéance | « [Décision avant vendredi] Accès aux données de caisse pour le pilote » (et non « Question ») |
| **première phrase** | la demande ou l'information principale (BLUF) | « Pouvez-vous valider avant vendredi l'accès en lecture de notre équipe à la table des ventes ? » |
| **contexte** | court, juste ce qu'il faut pour décider | 2 ou 3 lignes |
| **structure** | paragraphes courts, listes, une idée par paragraphe | — |
| **action attendue** | qui fait quoi, pour quand | « Si c'est d'accord, il suffit de répondre "OK" ; je m'occupe de la demande auprès de la DSI. » |
| **destinataires** | « À » = ceux qui doivent agir ; « Cc » = ceux qui doivent être informés ; éviter les longues chaînes en « Répondre à tous » | — |
| **pièces jointes** | les mentionner, nommer les fichiers clairement ; un lien plutôt qu'un fichier lourd ; **jamais** de données personnelles ou de secrets en clair | — |
| **ton** | courtois, factuel ; relire avant d'envoyer un e-mail écrit sous le coup de l'agacement | — |

```text
Objet : [Validation avant vendredi 14/03] Accès lecture à la table ventes_magasins

Bonjour Claire,

Pouvez-vous valider avant vendredi l'accès en lecture de l'équipe data à la table ventes_magasins ?

Contexte : le pilote de prévision démarre le 17 mars sur 3 entrepôts ; il a besoin de l'historique
des ventes (24 mois, données agrégées par produit et par jour, sans donnée client).

Si c'est d'accord, une réponse « OK » suffit : je transmets la demande à la DSI.
Je reste disponible si vous voulez en parler (15 minutes suffisent).

Merci,
Ada
```

## 4. Le rapport technique

Un rapport technique s'adresse à plusieurs lecteurs : le décideur lit le **résumé**, le chef de projet les **résultats**, le collègue technique la **méthode**. On l'organise pour que chacun trouve sa partie :

| Section | Contenu |
| --- | --- |
| **résumé** (une page) | question, réponse, recommandation, chiffres clés (comme le résumé exécutif) |
| **contexte et objectif** | le problème métier, la question posée, les critères de succès |
| **résultats** | ce qu'on a trouvé, avec des graphiques clairs (voir le cours Data storytelling) |
| **méthode** | données (source, période, volume, qualité), approche, validation |
| **limites et risques** | biais, données manquantes, conditions de validité |
| **recommandations et prochaines étapes** | ce qu'il faut faire, qui, quand |
| **annexes** | détails techniques, tableaux complets, code (lien vers le dépôt) |

### La lisibilité

| Règle | Avant | Après |
| --- | --- | --- |
| phrases courtes (15 à 20 mots en moyenne) | une phrase de 45 mots avec trois subordonnées | deux ou trois phrases |
| **voix active** | « Une augmentation des ventes a été observée par l'équipe » | « L'équipe a observé une hausse des ventes » |
| verbes plutôt que noms abstraits | « procéder à la réalisation d'une analyse » | « analyser » |
| définir le jargon (ou l'éviter) | « le recall du modèle » | « le modèle repère 7 cas sur 10 (rappel) » |
| chiffres arrondis et contextualisés | « 0,7243 » | « environ 72 %, contre 55 % aujourd'hui » |

Un petit outil peut **signaler** les phrases trop longues et le jargon (il aide à relire, il ne remplace pas le jugement) :

```python
import re

JARGON = {"feature", "features", "overfitting", "auc", "recall", "pipeline", "tuning", "baseline", "embedding", "f1"}

def analyser(texte, max_mots=25):
    phrases = [p.strip() for p in re.split(r"(?<=[.!?])\s+", texte) if p.strip()]
    rapport = []
    for p in phrases:
        mots = re.findall(r"[\w'-]+", p.lower())
        jargon = sorted(JARGON & set(mots))
        alertes = []
        if len(mots) > max_mots:
            alertes.append(f"{len(mots)} mots")
        if jargon:
            alertes.append("jargon : " + ", ".join(jargon))
        if re.search(r"\b(a|ont|été|est|sont) (été )?\w+(ée?s?)\b par\b", p):
            alertes.append("voix passive ?")
        rapport.append((p[:60] + ("…" if len(p) > 60 else ""), alertes))
    moyenne = sum(len(re.findall(r"[\w'-]+", p)) for p in phrases) / len(phrases)
    return moyenne, rapport

texte = ("Après le tuning des hyperparamètres et un feature engineering approfondi sur l'historique "
         "transactionnel des vingt-quatre derniers mois, le recall obtenu sur le jeu de test temporel "
         "dépasse nettement celui de la baseline logistique utilisée jusqu'ici par l'équipe. "
         "Une hausse des ventes a été observée par les magasins pilotes. Le modèle repère 7 clients sur 10 qui vont partir.")
moyenne, rapport = analyser(texte)
print(f"longueur moyenne : {moyenne:.0f} mots par phrase")
for phrase, alertes in rapport:
    print(f"- {phrase}\n    {'; '.join(alertes) if alertes else 'OK'}")
```

::: quiz Quiz 2.1 — E-mail
Quel objet d'e-mail est le plus efficace ?

- [ ] « Question »
- [ ] « Suite à notre réunion »
- [x] « [Avis avant le 21/03] Choix du seuil d'alerte du modèle de fraude »
- [ ] « URGENT !!! »
  > L'objet indique le sujet précis, l'action attendue (un avis) et l'échéance. Le destinataire peut le prioriser sans ouvrir l'e-mail ; « URGENT » sans précision s'use vite et agace.
:::

::: quiz Quiz 2.2 — Décideur
Pourquoi présenter plusieurs options (dont le statu quo) à un décideur ?

- [ ] Pour rallonger la présentation
- [x] Pour lui laisser un vrai choix éclairé (coûts, gains, risques comparés) et montrer que les alternatives ont été étudiées ; la recommandation reste explicite
- [ ] Parce qu'on n'a pas d'avis
- [ ] Parce que c'est obligatoire légalement
  > Une seule proposition ressemble à une demande d'approbation automatique. Des options comparées, avec une recommandation argumentée, facilitent la décision et renforcent la confiance.
:::

::: quiz Quiz 2.3 — Rapport
Dans quel ordre placer les sections principales d'un rapport destiné à la fois à une direction et à une équipe technique ?

- [ ] Méthode, données, résultats, conclusion
- [x] Résumé (conclusion et recommandation), contexte, résultats, méthode, limites, recommandations, annexes
- [ ] Annexes d'abord, pour montrer le travail réalisé
- [ ] Historique chronologique du projet
  > Chaque lecteur trouve sa partie : la direction lit le résumé, le chef de projet les résultats, les techniciens la méthode et les annexes. L'ordre chronologique convient à un journal de bord, pas à un rapport.
:::

::: exo Exercice 2 — Un e-mail à un décideur sous contrainte
Ton modèle de détection de fraude est prêt, mais l'équipe des analystes ne peut traiter que 300 alertes par jour. Avec le seuil actuel, le modèle en génère 900 (dont 120 vraies fraudes) ; avec un seuil plus strict, 300 alertes (dont 95 vraies fraudes). Rédige l'e-mail (10 lignes maximum) au directeur des risques pour obtenir une décision.
?? Voir la solution
```text
Objet : [Décision avant le 25/03] Seuil d'alerte du modèle de fraude : 2 options

Bonjour Monsieur Martin,

Nous avons besoin de votre arbitrage sur le seuil d'alerte du modèle de fraude, avant sa mise en service le 1er avril.

- Option 1 (seuil actuel) : 900 alertes par jour, dont 120 vraies fraudes. Trois fois la capacité
  de l'équipe (300 alertes par jour) : il faudrait 2 analystes de plus, ou des alertes non traitées.
- Option 2 (seuil strict, recommandée) : 300 alertes par jour, dont 95 vraies fraudes. Adaptée à
  l'équipe actuelle ; environ 25 fraudes par jour ne seraient plus signalées (≈ 20 % de moins).

Nous recommandons l'option 2 pour démarrer, avec une revue après un mois. Le détail du calcul est joint.

Bien cordialement,
Ada Lovelace, équipe data
```

Points clés : la décision et l'échéance dans l'objet ; la demande dans la première phrase ; deux options chiffrées en **langage métier** (alertes, fraudes, analystes), avec leur **coût** explicite (analystes supplémentaires ou fraudes manquées) ; une recommandation **réversible** (revue après un mois) ; les détails en pièce jointe.
:::

::: culture Repères
- **1946** : George Orwell, *Politics and the English Language*, et ses six règles d'écriture claire (« Never use a long word where a short one will do »). Le principe BLUF est codifié dans les règles de rédaction de l'armée américaine.
- **2010** : aux États-Unis, le *Plain Writing Act* impose un langage clair aux administrations fédérales ; en France, le **Comité d'orientation pour la simplification du langage administratif** (COSLA, 2001) a œuvré dans le même sens.
- **2006** : Edward Tufte critique, dans *The Cognitive Style of PowerPoint*, les diapositives à puces qui auraient contribué à minimiser le risque dans les rapports de la NASA avant l'accident de Columbia (2003).

Ressources : [Orwell, *Politics and the English Language*](https://www.orwellfoundation.com/the-orwell-foundation/orwell/essays-and-other-works/politics-and-the-english-language/), [Plain Language (gouvernement américain)](https://www.plainlanguage.gov/), [Barbara Minto, *The Pyramid Principle*](https://www.barbaraminto.com/), [Edward Tufte](https://www.edwardtufte.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Décideur | recommandation, impact chiffré en langage métier, options (dont statu quo), risques, prochaine étape ; mesuré contre extrapolé |
| BLUF | la conclusion ou la demande dans la première phrase |
| Résumé exécutif | une page, lisible seule : recommandation, résultats, options, limites, prochaine étape |
| E-mail | objet précis avec action et échéance, demande d'abord, contexte court, action attendue, destinataires choisis, pas de données sensibles |
| Rapport | résumé, contexte, résultats, méthode, limites, recommandations, annexes ; chaque lecteur sa partie |
| Lisibilité | phrases courtes, voix active, verbes, jargon défini, chiffres arrondis et contextualisés |

## 🔗 Voir aussi

- **Matière** : [[Cours/vulgarisation/Index Vulgarisation|Index Vulgarisation & communication]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/vulgarisation/md/0-public-simplifier-analogies|Public, simplification et analogies]]
- **Liens** : [[Cours/storytelling/Index Storytelling|Data storytelling]] · [[Cours/documentation/Index Documentation|Documentation technique]] · [[Cours/anglais-technique/Index Anglais technique|Anglais technique]]
