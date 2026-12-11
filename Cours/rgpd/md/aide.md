---
title: Antisèche RGPD & IA responsable
subtitle: Données personnelles, principes, bases légales, droits, anonymisation, obligations, biais, équité, explicabilité et AI Act — l'essentiel sur une page.
domains: DATA, IA
tags: RGPD, donnée personnelle, minimisation, base légale, consentement, droits, pseudonymisation, anonymisation, k-anonymat, AIPD, violation, CNIL, biais, équité, explicabilité, SHAP, AI Act, haut risque
niveau: Révision express
---

Fiche de révision des deux modules : protéger les données personnelles, puis rendre l'IA équitable, explicable et conforme.

## Donnée personnelle

Toute information sur une personne **identifiée ou identifiable**, même indirectement (identifiant client, IP, combinaison âge + code postal + date). **Catégories particulières** (santé, opinions, biométrie…) : interdites par principe, sauf exceptions.

## Principes (article 5)

Licéité, loyauté, transparence · **limitation des finalités** · **minimisation** · exactitude · **conservation limitée** · intégrité et confidentialité (sécurité) · **responsabilité** (*accountability* : prouver la conformité).

## Six bases légales (article 6)

Consentement · contrat · obligation légale · intérêts vitaux · mission d'intérêt public · **intérêt légitime** (avec mise en balance).

::: tip
Le consentement n'est **pas** la base par défaut : il doit être libre, éclairé, spécifique, retirable. Pour exécuter un contrat, la base est le contrat.
:::

## Droits des personnes

Information · accès · rectification · effacement · limitation · **portabilité** · opposition · ne pas faire l'objet d'une décision **fondée exclusivement sur un traitement automatisé** produisant des effets importants (article 22). Réponse sous **un mois** (prolongeable).

## Pseudonymiser ou anonymiser ?

| | Pseudonymisation | Anonymisation |
| --- | --- | --- |
| réversible | oui (avec la clé ou une table) | **non** |
| encore personnel ? | **oui**, RGPD applicable | non |
| exemple | ID remplacé par un hash salé | agrégats, bruit, généralisation |

Hacher un e-mail **n'anonymise pas** (attaque par dictionnaire). Techniques : **k-anonymat** (chaque combinaison de quasi-identifiants partagée par ≥ k personnes), généralisation, bruit (confidentialité différentielle), agrégation.

## Obligations

- Registre des traitements ; **AIPD** (analyse d'impact) si risque élevé ; DPO dans certains cas.
- **Violation** : notification à la CNIL sous **72 h** ; aux personnes si risque élevé.
- Sanctions : jusqu'à **20 M€ ou 4 % du CA mondial**.

## Biais et équité

Sources : historiques, de représentation, de mesure, **proxies** (code postal ↔ origine), boucles de rétroaction. Supprimer la variable sensible **ne suffit pas**.

| Métrique | Égalité entre groupes de… |
| --- | --- |
| parité démographique | taux de décisions positives |
| égalité des chances | **TPR** (rappel) |
| égalité des cotes | TPR **et** FPR |
| calibration | sens d'un score (70 % = 70 % de positifs) |

Ces critères sont **incompatibles** quand les taux de base diffèrent : choisir est une question de valeurs, à documenter.

## Explicabilité

- **Globale** : importance par permutation, PDP (dépendance partielle).
- **Locale** : SHAP, LIME, contrefactuels (« si votre revenu était de… »).
- Importance ≠ **causalité**.

## AI Act (règlement européen sur l'IA)

| Niveau | Exemples | Régime |
| --- | --- | --- |
| interdit | notation sociale, manipulation | interdit |
| **haut risque** | emploi, éducation, crédit, infrastructures | gestion des risques, données, documentation, supervision humaine |
| transparence | chatbots, contenus générés | informer l'utilisateur |
| minimal | filtres anti-spam | aucune obligation spécifique |

Haut risque : obligations applicables au **2 décembre 2027** (systèmes autonomes) et au **2 août 2028** (intégrés à des produits), après l'omnibus numérique de 2026. AI Act et RGPD **se cumulent**.

::: quiz Auto-test — anonymisation
Un jeu de données où les noms sont remplacés par un hash SHA-256 est-il anonyme ?
- [ ] Oui, le hash est irréversible
- [x] Non, il est pseudonymisé : le RGPD s'applique toujours
- [ ] Oui, si le jeu est stocké en Europe
> On peut recalculer le hash de noms connus et relier les lignes ; et les autres colonnes permettent souvent la réidentification.
:::

::: culture Ressources
- [Texte du RGPD (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [CNIL](https://www.cnil.fr/) · [AI Act (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj) · [Fairness and Machine Learning (Barocas, Hardt, Narayanan)](https://fairmlbook.org/)
:::
