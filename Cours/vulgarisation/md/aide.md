---
title: Antisèche Vulgarisation & communication
subtitle: Malédiction du savoir, analyse du public, message clé, pyramide inversée, SCQA, simplifier sans trahir, incertitude, analogies, présenter à un décideur, résumé exécutif, e-mails et rapports — l'essentiel sur une page.
domains: DATA, IA
tags: vulgarisation, communication, malédiction du savoir, public, message clé, pyramide inversée, SCQA, simplification, incertitude, fréquences naturelles, risque absolu, risque relatif, analogie, anthropomorphisme, décideur, recommandation, BLUF, résumé exécutif, e-mail, rapport technique, lisibilité, jargon
niveau: Révision express
---

Fiche de révision des deux modules : expliquer à un non-spécialiste, puis convaincre un décideur et écrire.

## L'obstacle : la malédiction du savoir

Une fois qu'on sait, on **oublie ce que c'est de ne pas savoir** (expérience des « tapoteurs » : ils pensaient que la moitié des auditeurs reconnaîtraient la chanson ; à peine 1 sur 40 l'a fait).

## Connaître son public

Quatre questions : **qui** est-ce ? **qu'est-ce qui l'intéresse** ? **quelle décision** doit-il prendre ? **que doit-il retenir en une phrase** ? Un même résultat donne **un récit par public**.

## Le message d'abord

**Pyramide inversée** : la conclusion en premier, puis les arguments, puis les détails (en annexe). **SCQA** : Situation → Complication → Question → Answer.

## Simplifier sans trahir

| On peut omettre | On ne doit jamais omettre |
| --- | --- |
| l'algorithme, les hyperparamètres | la **fiabilité** (taux d'erreur) |
| le code, les formules | les **limites** et le périmètre |
| | les **biais** connus |
| | la différence **corrélation / causalité** |

## Communiquer l'incertitude

**Fréquences naturelles** plutôt que pourcentages conditionnels ; fourchettes ; ordres de grandeur ; **risque absolu** avec le relatif.

```python
population, prevalence, sensibilite, specificite = 10_000, 0.01, 0.90, 0.91
malades = population * prevalence
vrais_positifs = malades * sensibilite
faux_positifs = (population - malades) * (1 - specificite)
print(f"Sur {population:_} personnes : {malades:.0f} malades, {vrais_positifs:.0f} détectés ; ".replace("_", " ")
      + f"{faux_positifs:.0f} fausses alertes → un test positif = malade dans "
      f"{vrais_positifs / (vrais_positifs + faux_positifs):.0%} des cas seulement")
print(f"risque relatif −50 % : de 2 pour 10 000 à 1 pour 10 000 (−0,01 point en absolu)")
```

## Analogies

Utiles pour ancrer une idée, mais **limitées** : préciser où l'analogie s'arrête. Éviter l'**anthropomorphisme** (« le modèle comprend », « l'IA veut »). **Tester** son explication sur une vraie personne.

## Présenter à un décideur

Recommandation → **impact chiffré en langage métier** (€, heures, clients) → **options** (dont le *statu quo*) → risques → **prochaine étape** et ce qu'on attend de lui. Distinguer **mesuré** et **extrapolé**. Répondre aux questions : court, chiffre, « je vérifie et je reviens vers vous » si besoin.

**BLUF** (*Bottom Line Up Front*) : la conclusion ou la demande dans la **première phrase**.

## Le résumé exécutif

Une page, **lisible seule** : recommandation, résultats clés, options, limites, prochaine étape.

## L'e-mail qui obtient une réponse

```text
Objet : Validation avant vendredi – lancement du test A/B sur le panier

Bonjour Claire,

Pouvez-vous valider avant vendredi le lancement du test A/B sur 10 % des visiteurs ?

Contexte : le nouveau panier réduit les abandons de 12 % en test interne.
Risque : faible, retour arrière en 5 minutes.

Merci,
Ada
```

Objet = **action + échéance** ; demande **d'abord** ; contexte court ; destinataires choisis ; pas de données sensibles.

## Le rapport technique

Résumé → contexte → **résultats** → méthode → **limites** → recommandations → annexes : chaque lecteur trouve **sa** partie. Lisibilité : phrases courtes, **voix active**, verbes plutôt que noms, jargon **défini**, chiffres **arrondis et contextualisés** (« 1 client sur 8 » plutôt que « 12,47 % »).

::: quiz Auto-test — BLUF
Quelle première phrase d'e-mail à un directeur est la meilleure ?
- [ ] « Comme suite à notre réunion du 3, je me permets de revenir vers vous concernant plusieurs points. »
- [x] « Je recommande de lancer le modèle de prévision en production le 15 avril ; j'ai besoin de votre accord d'ici jeudi. »
- [ ] « Voici le rapport complet en pièce jointe (48 pages). »
> La recommandation et la demande sont immédiatement visibles ; le contexte vient ensuite.
:::

::: culture Ressources
- [Gerd Gigerenzer : risques et fréquences naturelles (Harding Center)](https://www.hardingcenter.de/en) · [Plain Language (gouvernement américain)](https://www.plainlanguage.gov/) · [Barbara Minto : le principe de la pyramide](https://www.barbaraminto.com/)
:::
