---
title: Anglais technique — vocabulaire, lire une documentation, écrire une issue, une PR et un e-mail
subtitle: L'anglais est la langue de travail de l'informatique. Le vocabulaire qui revient tous les jours, une méthode pour lire vite une documentation ou un article scientifique, et des modèles pour écrire des tickets, des pull requests, des commits et des e-mails clairs.
domains: DATA, IA
tags: anglais, anglais technique, vocabulaire, jargon, abréviations, LGTM, TL;DR, documentation, Diátaxis, tutorial, how-to, reference, RFC 2119, MUST, SHOULD, MAY, deprecated, article scientifique, abstract, lecture en trois passes, issue, bug report, pull request, commit, impératif, e-mail professionnel, politesse
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Maîtriser le vocabulaire et les abréviations de la vie d'un projet logiciel ; s'orienter dans une documentation (structure Diátaxis, mots-clés RFC 2119, avertissements de dépréciation) ; lire un article scientifique en trois passes ; rédiger en anglais une issue reproductible, une description de pull request, des messages de commit et un e-mail professionnel.
---

::: goal Prérequis
- Un niveau scolaire d'anglais (lecture). Utile : [[Cours/git/Index Git|Git]] et [[Cours/revue-de-code/Index Revue de code|Revue de code]].
:::

## 1. Pourquoi l'anglais technique ?

La documentation officielle, les messages d'erreur, les articles de recherche, les forums et la plupart des projets open source sont **en anglais**. Les équipes data sont souvent internationales, et beaucoup d'entreprises françaises rédigent leur code, leurs tickets et leurs commits en anglais. Bonne nouvelle : l'anglais technique est un **anglais restreint**. Un vocabulaire de quelques centaines de mots et une dizaine de structures de phrases couvrent l'essentiel.

## 2. Le vocabulaire de tous les jours

### Les verbes du cycle de vie du code

| Anglais | Sens | Exemple |
| --- | --- | --- |
| to **ship** | livrer en production | *We shipped the new model on Monday.* |
| to **deploy** / to **roll back** | déployer / revenir à la version précédente | *We rolled back after the error rate spiked.* |
| to **merge** / to **rebase** | fusionner / rejouer ses commits sur une autre base | *Please rebase on main before merging.* |
| to **bump** | augmenter un numéro de version | *Bump pandas to 2.3.* |
| to **deprecate** | déclarer obsolète (sera supprimé plus tard) | *This parameter is deprecated since 1.4.* |
| to **scale up** / **scale out** | ajouter des ressources à une machine / ajouter des machines | *We scaled out to 12 workers.* |
| to **spin up** / **tear down** | démarrer / détruire (un environnement) | *Spin up a test cluster, then tear it down.* |
| to **retry** / to **throttle** | réessayer / limiter le débit | *The client retries with exponential backoff.* |

### Les noms qui reviennent sans cesse

| Anglais | Sens |
| --- | --- |
| **bottleneck** | goulot d'étranglement |
| **edge case** / **corner case** | cas limite |
| **workaround** | solution de contournement |
| **flaky test** | test instable (passe ou échoue sans changement de code) |
| **breaking change** | modification qui casse la compatibilité |
| **backward compatible** | compatible avec l'existant |
| **trade-off** | compromis |
| **overhead** | coût supplémentaire (temps, mémoire) |
| **boilerplate** | code répétitif sans valeur propre |
| **out of the box** / **under the hood** | sans configuration / en interne |
| **dataset**, **feature**, **label**, **training set** | jeu de données, variable, étiquette, jeu d'entraînement |

### Les abréviations des revues et discussions

| Abréviation | Signification | Sens |
| --- | --- | --- |
| **LGTM** | *Looks good to me* | j'approuve |
| **PTAL** | *Please take another look* | merci de relire à nouveau |
| **WIP** | *Work in progress* | en cours, ne pas fusionner |
| **nit** | *nitpick* | détail mineur, non bloquant |
| **TL;DR** | *Too long; didn't read* | résumé en une ligne |
| **FYI** | *For your information* | pour information |
| **AFAIK** | *As far as I know* | à ma connaissance |
| **IMO** / **IMHO** | *In my (humble) opinion* | à mon avis |
| **ETA** | *Estimated time of arrival* | date ou heure estimée de fin |
| **TBD** | *To be determined* | à définir |
| **e.g.** / **i.e.** | *exempli gratia* / *id est* | par exemple / c'est-à-dire |

::: warn e.g. ou i.e. ?
*e.g.* introduit **des exemples** parmi d'autres (*cloud providers, e.g. AWS or Azure*). *i.e.* introduit **une reformulation exacte** (*the median, i.e. the 50th percentile*). Les confondre change le sens.
:::

## 3. Lire une documentation

### S'orienter : les quatre types de pages

Beaucoup de documentations (Django, NumPy, certains projets cloud) suivent explicitement ou non le cadre **Diátaxis**, qui distingue quatre besoins :

| Type | Question du lecteur | Mots du menu |
| --- | --- | --- |
| **Tutorial** | « je découvre, guide-moi » | *Getting started*, *Quickstart*, *Tutorial* |
| **How-to guide** | « comment faire telle tâche ? » | *How-to*, *Guides*, *Recipes*, *Cookbook* |
| **Reference** | « quels sont les paramètres exacts ? » | *API reference*, *CLI reference* |
| **Explanation** | « pourquoi est-ce conçu ainsi ? » | *Concepts*, *Architecture*, *Background* |

Chercher un paramètre dans un tutoriel ou apprendre un outil dans la référence fait perdre du temps. Vérifier aussi **la version** de la documentation (sélecteur en haut ou en bas de page) : elle doit correspondre à la version installée.

### Les mots qui comptent

- **deprecated** : fonctionne encore mais sera supprimé ; **removed in** : n'existe plus à partir de cette version ; **experimental**, **beta**, **preview** : peut changer sans préavis.
- **Note**, **Tip** : utile ; **Warning**, **Caution**, **Important** : risque d'erreur ou de perte de données, à lire absolument.
- Dans les spécifications (RFC, normes, API), les mots **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT** et **MAY**, écrits en majuscules, ont un sens précis défini par la **RFC 2119** (complétée par la RFC 8174) : *MUST* est une obligation absolue, *SHOULD* une recommandation forte à laquelle on ne déroge qu'en connaissance de cause, *MAY* une option.

```python
import re

NIVEAUX = {  # de la plus stricte à la plus souple ; l'ordre de recherche gère « MUST NOT » avant « MUST »
    "MUST NOT": "interdiction", "SHALL NOT": "interdiction", "REQUIRED": "obligation",
    "MUST": "obligation", "SHALL": "obligation",
    "SHOULD NOT": "déconseillé", "NOT RECOMMENDED": "déconseillé",
    "SHOULD": "recommandé", "RECOMMENDED": "recommandé",
    "MAY": "optionnel", "OPTIONAL": "optionnel",
}
MOTIF = re.compile(r"\b(" + "|".join(sorted(NIVEAUX, key=len, reverse=True)) + r")\b")  # majuscules seulement

spec = """Clients MUST send the Authorization header. The token SHOULD be refreshed before expiry.
Servers MUST NOT log the token. Clients MAY cache responses for 60 seconds.
You must read this, but it is lowercase, so it has no normative meaning according to RFC 8174."""

for phrase in re.split(r"(?<=\.)\s+", spec):
    trouve = MOTIF.search(phrase)
    print(f"{NIVEAUX[trouve.group(1)] if trouve else '—':14} | {phrase}")
```

## 4. Lire un article scientifique

Un article de machine learning suit presque toujours le même plan : **Abstract**, **Introduction** (problème, contributions), **Related work**, **Method**, **Experiments** (jeux de données, baselines, résultats, *ablation study* : on retire un composant pour mesurer son apport), **Conclusion** et **Limitations**.

La **lecture en trois passes** (S. Keshav) évite de s'enliser :

1. **Cinq à dix minutes** : titre, résumé, introduction, titres des sections, figures, conclusion. Question : *de quoi s'agit-il et est-ce pertinent pour moi ?*
2. **Une heure** : lire le texte en sautant les preuves ; regarder attentivement figures et tableaux de résultats ; noter les références à lire. Question : *quelles sont les contributions et les preuves expérimentales ?*
3. **Plusieurs heures** : reconstruire le raisonnement, refaire les calculs, éventuellement réimplémenter. Question : *quelles hypothèses, quelles faiblesses ?*

Expressions à repérer : *we propose* (contribution), *outperforms* (fait mieux que), *state-of-the-art* (meilleur résultat publié), *we hypothesize* (hypothèse non prouvée), *to the best of our knowledge* (à notre connaissance), *left for future work* (non traité).

## 5. Écrire : issue, pull request, commit, e-mail

Règles communes : **phrases courtes**, **un message = un sujet**, la **demande** clairement formulée, du **contexte** pour un lecteur qui ne sait rien. Le niveau d'anglais compte moins que la clarté.

### Une issue reproductible

~~~markdown
**Title:** `read_parquet` raises MemoryError on 2 GB file with pyarrow 21

**Describe the bug**
Reading a 2 GB Parquet file fails with `MemoryError`, although the machine has 16 GB of RAM.

**To reproduce**
```python
import pandas as pd
df = pd.read_parquet("events.parquet", columns=["user_id", "ts"])
```

**Expected behavior**
The two columns (about 300 MB in memory) load successfully, as with pyarrow 20.

**Actual behavior**
`MemoryError` after 40 seconds (full traceback below).

**Environment**
pandas 2.3.1, pyarrow 21.0.0, Python 3.12, Windows 11.

**Additional context**
Downgrading to pyarrow 20.0.0 fixes the issue. I'm happy to test a fix.
~~~

### Une description de pull request

~~~markdown
## What
Add time-based cross-validation to the training script.

## Why
Random K-fold leaked future data into training (see #42), which inflated the score.

## How
- New `--cv time` option using `TimeSeriesSplit` (5 splits).
- Default remains `kfold` to avoid a breaking change.

## Testing
- Added unit tests in `tests/test_cv.py`.
- MAE on the 2025 holdout: 0.41 (previously reported 0.29 with leakage).

Closes #42
~~~

### Des messages de commit

Convention de Git : un **titre court** (environ 50 caractères), au **mode impératif**, comme si l'on complétait « *If applied, this commit will…* ». Une ligne vide, puis le pourquoi si nécessaire.

| À éviter | Mieux |
| --- | --- |
| `fixed bug` | `Fix crash when the input CSV is empty` |
| `Added tests` | `Add tests for time-based cross-validation` |
| `update` | `Bump scikit-learn to 1.7` |
| `changes from review` | `Rename load() to load_events() for clarity` |

### Un e-mail professionnel

```text
Subject: Question about the data access for the churn project

Hi Ms. Smith,

I'm Ada, the apprentice data scientist working on the churn prediction project.

Could you give me read access to the "billing" schema in the warehouse?
I need it to compute the monthly revenue per customer, which is one of the main features.

If someone else handles access requests, could you point me to them?

Thank you in advance,
Best regards,
Ada Martin
```

| Situation | Formule |
| --- | --- |
| ouvrir (formel / courant) | *Dear Mr./Ms. Smith,* / *Hi Tom,* |
| demander poliment | *Could you…?* / *Would it be possible to…?* |
| relancer | *Just following up on my previous email about…* |
| joindre | *Please find attached the report.* / *I've attached…* |
| s'excuser d'un retard | *Sorry for the late reply.* |
| conclure | *Best regards,* / *Kind regards,* / *Thanks,* |

::: quiz Quiz 1.1 — Vocabulaire
Un relecteur écrit sur ta pull request : *« nit: rename `tmp` to something more descriptive. Otherwise LGTM. »* Que signifie ce commentaire ?

- [ ] La pull request est refusée tant que la variable n'est pas renommée
- [x] Il approuve la pull request et suggère un détail mineur non bloquant
- [ ] Il demande de tout réécrire
- [ ] Il signale un bug critique dans `tmp`
  > *nit* marque une remarque de détail, facultative ; *LGTM* signifie qu'il approuve. Bonne pratique : corriger le détail si c'est rapide, ou répondre pourquoi on le garde.
:::

::: quiz Quiz 1.2 — Lire une spécification
Une spécification d'API indique : *« Clients SHOULD retry with exponential backoff. Clients MUST NOT retry more than 5 times. »* Quelle lecture est correcte ?

- [ ] Les deux phrases sont de simples conseils
- [x] Ne pas dépasser 5 tentatives est obligatoire ; l'attente exponentielle est fortement recommandée, mais on peut s'en écarter avec une bonne raison
- [ ] Le backoff exponentiel est obligatoire, la limite de 5 est optionnelle
- [ ] Ces mots en majuscules servent seulement à attirer l'attention
  > Selon la RFC 2119, *MUST NOT* est une interdiction absolue et *SHOULD* une recommandation forte. Les majuscules signalent ce sens normatif (RFC 8174).
:::

::: quiz Quiz 1.3 — Écrire une issue
Lequel de ces titres d'issue est le plus utile aux mainteneurs ?

- [ ] *Doesn't work!!!*
- [ ] *Help please, urgent*
- [x] *`to_csv` drops timezone info when `date_format` is set (pandas 2.3)*
- [ ] *Bug*
  > Il indique la fonction concernée, le symptôme précis, la condition de déclenchement et la version : le mainteneur peut trier et reproduire. Les autres ne disent rien, et l'urgence affichée n'accélère pas un projet bénévole.
:::

::: exo Exercice 1 — Rédiger en anglais
(1) Traduis en messages de commit corrects : « j'ai corrigé le bug du fichier vide », « ajout de la doc d'installation », « maj de numpy en 2.3 ». (2) Rédige un e-mail court à un mainteneur de bibliothèque pour lui demander si une contribution ajoutant la prise en charge des fichiers Parquet serait la bienvenue.
?? Voir la solution
**(1) Commits** (impératif, majuscule, pas de point final) :
- `Fix crash when the input file is empty`
- `Add installation guide to the docs` (ou `Document installation steps`)
- `Bump numpy to 2.3`

Erreurs fréquentes : le passé (*Fixed*, *Added*), le jargon français (*maj*, *doc d'install*), un titre vague (*Fix bug*).

**(2) E-mail** (souvent, il vaut mieux ouvrir une issue de discussion publique, si le projet le préfère : lire `CONTRIBUTING.md`) :

```text
Subject: Would a contribution adding Parquet support be welcome?

Hi,

I've been using your library for a data pipeline project, thank you for maintaining it.

I'd like to add support for reading Parquet files, alongside the existing CSV reader.
I'm thinking of an optional dependency on pyarrow, so that current users are not affected.

Before I start, would this be a welcome contribution? If so, is there a preferred design
or an existing issue I should follow?

Best regards,
Ada Martin
```

Points clés : un objet qui contient la question ; un remerciement bref ; la proposition et un point technique qui montre la réflexion (dépendance optionnelle, pas de *breaking change*) ; une question fermée facile à répondre ; aucune formule excessive.
:::

::: culture Repères
- **1997** : la RFC 2119 de Scott Bradner fixe le sens de *MUST*, *SHOULD* et *MAY* dans les spécifications de l'IETF ; la RFC 8174 (2017) précise que seules les majuscules ont ce sens.
- **2007** : S. Keshav publie *How to Read a Paper*, qui décrit la lecture en trois passes.
- **Années 2010** : Daniele Procida formalise le cadre Diátaxis (tutoriels, guides, référence, explications) pour structurer les documentations techniques.

Ressources : [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174), [Diátaxis](https://diataxis.fr/), [How to Read a Paper (PDF)](https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf), [How to Write a Git Commit Message](https://cbea.ms/git-commit/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Vocabulaire | verbes du cycle de vie (*ship, deploy, roll back, deprecate*), noms (*bottleneck, edge case, trade-off*), abréviations de revue (*LGTM, nit, PTAL, WIP*) ; *e.g.* contre *i.e.* |
| Documentation | tutoriel, guide, référence, explication ; bonne version ; *deprecated*, *Warning* ; *MUST / SHOULD / MAY* en majuscules |
| Article | plan standard ; lecture en trois passes ; *we propose*, *outperforms*, *ablation* |
| Issue | titre précis, étapes de reproduction, attendu contre obtenu, environnement |
| PR et commits | *What / Why / How / Testing* ; titre de commit à l'impératif, court, sans point |
| E-mail | objet explicite, contexte, demande polie (*Could you…?*), formule de fin |

## 🔗 Voir aussi

- **Matière** : [[Cours/anglais-technique/Index Anglais technique|Index Anglais technique]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/anglais-technique/md/1-presenter-faux-amis|Présenter à l'oral, faux-amis et erreurs fréquentes]]
- **Liens** : [[Cours/git/Index Git|Git]] · [[Cours/revue-de-code/Index Revue de code|Revue de code]] · [[Cours/documentation/Index Documentation|Documentation]] · [[Cours/veille/Index Veille|Veille]]
