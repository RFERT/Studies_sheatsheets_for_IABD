---
title: RGPD — données personnelles, bases légales, droits et anonymisation
subtitle: Ce que tout data scientist doit savoir avant de collecter, croiser ou entraîner un modèle sur des données de personnes.
domains: DATA, IA
tags: RGPD, données personnelles, principes, base légale, consentement, droits des personnes, AIPD, violation de données, pseudonymisation, anonymisation, k-anonymat, CNIL
niveau: Intermédiaire
duree: 60 min
objectifs: Reconnaître une donnée personnelle ; appliquer les principes de l'article 5 ; choisir une base légale ; répondre aux droits des personnes ; distinguer pseudonymisation et anonymisation ; savoir quand une AIPD est nécessaire.
---

::: warn Support pédagogique
Ce module présente les grands principes du **Règlement (UE) 2016/679**. Il ne remplace ni le texte officiel, ni les guides de la **CNIL**, ni l'avis du **délégué à la protection des données** (DPO) de ton organisation.
:::

::: goal Ce que tu sauras faire à la fin
- Dire si un jeu de données est soumis au RGPD (souvent : oui, même « anonymisé »).
- Concevoir un projet data dans le respect des principes de minimisation et de limitation des finalités.
- Expliquer pourquoi remplacer un nom par un identifiant ne suffit pas à anonymiser.
:::

## 1. Qu'est-ce qu'une donnée personnelle ?

::: def Donnée à caractère personnel (art. 4)
Toute information se rapportant à une personne physique **identifiée ou identifiable**, directement (nom, photo) ou **indirectement** (numéro client, adresse IP, identifiant de téléphone, données de localisation, combinaison de critères).
:::

| Exemple | Personnel ? |
|---|---|
| nom, e-mail, téléphone | oui (direct) |
| identifiant client `C-48213` | oui (indirect : l'entreprise peut retrouver la personne) |
| adresse IP, cookie, identifiant publicitaire | oui |
| « femme, 34 ans, code postal 69007, médecin » | probablement oui (combinaison rare) |
| chiffre d'affaires d'un magasin | non (pas une personne physique) |
| statistiques agrégées sur 10 000 personnes | en général non |

Certaines **catégories particulières** (art. 9) sont interdites de traitement sauf exceptions : santé, origine ethnique, opinions politiques, convictions religieuses, appartenance syndicale, données génétiques et biométriques, vie et orientation sexuelles. Les données relatives aux condamnations pénales ont aussi un régime restrictif.

Le RGPD s'applique à tout **traitement** (collecte, stockage, consultation, croisement, entraînement d'un modèle, suppression…) réalisé par une organisation établie dans l'UE, ou ciblant des personnes situées dans l'UE.

## 2. Les principes (article 5)

| Principe | En pratique pour un projet data |
|---|---|
| **Licéité, loyauté, transparence** | une base légale ; informer les personnes clairement |
| **Limitation des finalités** | des objectifs précis, déterminés **avant** ; pas de réutilisation incompatible |
| **Minimisation** | seulement les données **nécessaires** à la finalité |
| **Exactitude** | données à jour, corrigeables |
| **Limitation de la conservation** | une durée définie, puis suppression ou anonymisation |
| **Intégrité et confidentialité** | sécurité : accès restreints, chiffrement, journalisation |
| **Responsabilité** (*accountability*) | être capable de **démontrer** la conformité (registre, documentation) |

::: example Minimisation appliquée au ML
Pour prédire la résiliation d'abonnements, le nom, l'e-mail et le numéro de téléphone n'apportent rien au modèle : on les retire du jeu d'entraînement. La date de naissance peut souvent être remplacée par une **tranche d'âge**, l'adresse par un **département**.
:::

## 3. Les bases légales (article 6)

Tout traitement doit reposer sur **une** des six bases :

| Base | Exemple |
|---|---|
| **Consentement** (libre, spécifique, éclairé, univoque, retirable) | cookies publicitaires, newsletter |
| **Exécution d'un contrat** | traiter l'adresse de livraison d'une commande |
| **Obligation légale** | conserver les factures |
| **Sauvegarde des intérêts vitaux** | urgence médicale |
| **Mission d'intérêt public** | recherche publique, administration |
| **Intérêt légitime** (après mise en balance avec les droits des personnes) | détection de la fraude, sécurité des systèmes |

::: warn Le consentement n'est pas la base par défaut
Le consentement doit pouvoir être **refusé** sans conséquence et **retiré** à tout moment — ce qui impose alors de cesser le traitement. Pour beaucoup de traitements (contrat, fraude), une autre base est plus adaptée. Les cases pré-cochées ne valent pas consentement.
:::

## 4. Les droits des personnes

| Droit | Article | Ce que la personne peut demander |
|---|---|---|
| Information | 13–14 | savoir qui traite quoi, pourquoi, combien de temps |
| Accès | 15 | une copie de ses données |
| Rectification | 16 | corriger des données inexactes |
| Effacement (« droit à l'oubli ») | 17 | supprimer ses données (dans certains cas) |
| Limitation | 18 | geler temporairement un traitement |
| Portabilité | 20 | récupérer ses données dans un format réutilisable |
| Opposition | 21 | s'opposer (notamment à la prospection) |
| Décision automatisée | 22 | ne pas faire l'objet d'une décision **uniquement automatisée** produisant des effets juridiques ou importants, sauf exceptions, avec droit à une intervention humaine |

Réponse attendue dans un délai d'**un mois** (prolongeable dans certains cas).

::: info Droit à l'effacement et modèles entraînés
Supprimer une personne de la base est simple ; la supprimer d'un **modèle déjà entraîné** l'est moins. C'est une raison de plus pour minimiser, pseudonymiser, documenter les jeux d'entraînement et prévoir des réentraînements réguliers. Les formats de table comme Delta Lake ou Iceberg (`DELETE`) facilitent l'effacement dans un data lake.
:::

::: quiz Quiz 1.1 — Base légale
Une banque veut utiliser les transactions de ses clients pour détecter des fraudes. Quelle base légale est la plus adaptée ?
- [ ] Le consentement de chaque client
- [x] L'intérêt légitime (lutte contre la fraude), voire une obligation légale selon les cas, après mise en balance et information des clients
- [ ] Aucune, ce sont des données internes
> Un fraudeur refuserait évidemment son consentement : cette base ne fonctionne pas ici. La prévention de la fraude est un intérêt légitime reconnu (et certaines vérifications relèvent d'obligations légales). Des données internes restent des données personnelles.
:::

## 5. Pseudonymisation ou anonymisation ?

| | Pseudonymisation | Anonymisation |
|---|---|---|
| Principe | remplacer les identifiants directs par un alias (hash, identifiant aléatoire) | rendre la ré-identification **impossible** par des moyens raisonnables, de façon **irréversible** |
| Réversible ? | oui, avec la table de correspondance ou des données externes | non |
| Toujours soumis au RGPD ? | **oui** | **non** |
| Exemple | `nom → 7f3a…` | statistiques agrégées, données généralisées et bruitées |

::: warn Hacher un e-mail n'anonymise pas
`sha256("alice@exemple.fr")` est toujours le même : quiconque possède une liste d'e-mails peut recalculer les empreintes et retrouver les personnes. Et même sans identifiant, une **combinaison d'attributs** suffit souvent : une étude célèbre (L. Sweeney, 2000) estimait que **87 %** des Américains étaient identifiables par le seul triplet (code postal, date de naissance, sexe).
:::

Les autorités européennes évaluent l'anonymisation selon trois risques : l'**individualisation** (isoler une personne), la **corrélation** (relier des jeux de données) et l'**inférence** (déduire une information). Techniques courantes :

- **Généralisation** : âge exact → tranche ; code postal → département.
- **k-anonymat** : chaque combinaison de quasi-identifiants est partagée par au moins \(k\) personnes.
- **Ajout de bruit** et **confidentialité différentielle** : garantie mathématique que la présence d'une personne change très peu le résultat publié.
- **Agrégation** et suppression des cellules à faible effectif.
- **Données synthétiques** : utiles, mais elles peuvent reproduire des individus réels si le générateur sur-apprend.

```python
import pandas as pd
# k-anonymat : taille du plus petit groupe de quasi-identifiants
df = pd.DataFrame({"tranche_age": ["30-39", "30-39", "40-49", "40-49", "40-49"],
                   "departement": ["69", "69", "75", "75", "13"],
                   "diagnostic":  ["A", "B", "A", "C", "B"]})
k = df.groupby(["tranche_age", "departement"]).size().min()
print("k =", k)   # 1 : la personne (40-49, 13) est isolable → généraliser davantage
```

::: quiz Quiz 1.2 — Pseudonymisation
Un jeu de données remplace les noms par des identifiants aléatoires, mais l'entreprise conserve la table de correspondance dans un autre système. Ces données sont-elles soumises au RGPD ?
- [x] Oui : ce sont des données pseudonymisées, toujours personnelles
- [ ] Non : il n'y a plus de noms
- [ ] Seulement si la table de correspondance est stockée sur le même serveur
> La ré-identification reste possible (table de correspondance, croisements). La pseudonymisation est une bonne mesure de sécurité, encouragée par le RGPD, mais elle ne fait pas sortir les données de son champ d'application.
:::

## 6. Obligations de l'organisation

- **Registre des traitements** : quelles données, quelles finalités, quelles durées, quels destinataires.
- **Privacy by design et by default** : intégrer la protection dès la conception (minimisation, pseudonymisation, droits d'accès restreints).
- **Analyse d'impact (AIPD, ou DPIA)** obligatoire pour les traitements « susceptibles d'engendrer un risque élevé » : profilage à grande échelle, données sensibles, surveillance systématique, croisement de jeux de données, usages innovants comme certaines IA.
- **Violation de données** : notifier l'autorité (en France, la **CNIL**) dans les **72 heures** si elle présente un risque, et les personnes concernées si le risque est élevé.
- **Transferts hors UE** : encadrés (décisions d'adéquation, clauses contractuelles types).
- **Sanctions** : jusqu'à **20 millions d'euros ou 4 % du chiffre d'affaires mondial annuel**, le montant le plus élevé étant retenu.

::: exo Exercice 1 — Revue d'un projet
Une équipe veut entraîner un modèle de recommandation de cours pour les étudiants d'une école à partir de : nom, e-mail, date de naissance, notes, historique de connexion à l'ENT, et réponses à un questionnaire de santé mentale. Identifie les problèmes et propose des mesures.
?? Voir la solution
1. **Finalité** à définir précisément et à annoncer aux étudiants (information, transparence).
2. **Minimisation** : nom et e-mail inutiles pour l'entraînement → pseudonymiser ; date de naissance → âge ou promotion.
3. **Santé mentale** = **catégorie particulière** (art. 9) : à exclure, sauf justification exceptionnelle et garanties fortes — et a priori sans rapport avec la recommandation de cours.
4. **Base légale** à choisir (mission d'intérêt public pour un établissement public, intérêt légitime dans certains cas, ou consentement réel et libre).
5. **Durée de conservation**, droits d'accès restreints, journalisation.
6. **AIPD** probablement nécessaire (profilage de personnes, public potentiellement vulnérable) ; associer le **DPO** dès le début.
7. Pas de décision **uniquement automatisée** à effet important (orientation) sans intervention humaine.
:::

::: exo Exercice 2 — Mesurer le k-anonymat
Un fichier contient (tranche d'âge, ville, profession, salaire). Le triplet (tranche d'âge, ville, profession) donne des groupes de tailles 12, 5, 1, 30 et 2. Quel est le k ? Propose deux transformations pour atteindre k ≥ 5.
?? Voir la solution
\(k = 1\) : une personne est seule dans son groupe et donc isolable (et son salaire révélé). Pour atteindre \(k \geq 5\) : **généraliser** (ville → département ou région, profession → catégorie socioprofessionnelle, tranches d'âge plus larges) ; ou **supprimer** les enregistrements des groupes de moins de 5 personnes (ou masquer un attribut pour eux). Attention : le k-anonymat ne protège pas contre l'inférence si tout un groupe a la même valeur sensible (l-diversité).
:::

::: culture Culture & histoire
- **1978** — la France adopte la loi **Informatique et Libertés** et crée la **CNIL**, après le projet SAFARI d'interconnexion des fichiers administratifs révélé par la presse en 1974.
- **1995** — directive européenne 95/46 ; **2016** — adoption du **RGPD**, applicable depuis le **25 mai 2018**.
- **2000** — Latanya Sweeney montre la ré-identification par (code postal, date de naissance, sexe) ; **2006** — Arvind Narayanan et Vitaly Shmatikov ré-identifient des utilisateurs du jeu de données « anonymisé » du Netflix Prize.
- **2006** — Cynthia Dwork et al. formalisent la **confidentialité différentielle**, utilisée depuis par Apple, Google et le recensement américain de 2020.
- Sanctions marquantes : 50 M€ contre Google (CNIL, 2019), 746 M€ contre Amazon (Luxembourg, 2021), 1,2 Md€ contre Meta pour des transferts de données vers les États-Unis (Irlande, 2023).
- [Texte du RGPD (CNIL)](https://www.cnil.fr/fr/reglement-europeen-protection-donnees)
- [CNIL — Guide RGPD de l'équipe de développement](https://www.cnil.fr/fr/guide-rgpd-du-developpeur)
- [CNIL — Intelligence artificielle](https://www.cnil.fr/fr/intelligence-artificielle)
:::

## Synthèse

::: note À retenir
- Donnée personnelle = personne identifiée **ou identifiable**, même indirectement ; catégories particulières (santé…) très encadrées.
- Principes : licéité, finalité, **minimisation**, exactitude, conservation limitée, sécurité, **responsabilité**.
- Six bases légales ; le consentement n'est pas la base par défaut.
- Droits : accès, rectification, effacement, portabilité, opposition, pas de décision **uniquement automatisée** à effet important.
- Pseudonymisé = **toujours** personnel ; anonymisé = irréversible ; hacher n'anonymise pas ; k-anonymat, bruit, agrégation.
- AIPD pour les risques élevés, notification des violations en 72 h, sanctions jusqu'à 4 % du CA mondial.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rgpd/Index RGPD|Index RGPD]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/rgpd/md/1-ia-responsable-ai-act|IA responsable — biais, équité, explicabilité et AI Act]]
