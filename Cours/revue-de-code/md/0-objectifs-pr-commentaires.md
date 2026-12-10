---
title: Revue de code — objectifs, pull requests et commentaires
subtitle: Faire relire son code pour partager la connaissance et attraper les défauts tôt, en restant précis et bienveillant.
domains: DATA, IA
tags: revue de code, code review, pull request, merge request, relecteur, auteur, taille de PR, description, template, checklist, commentaires, Conventional Comments, bienveillance, nit, bloquant, notebooks, data science, revue de modèle
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Expliquer les objectifs réels d'une revue de code ; préparer une pull request petite, ciblée et bien décrite ; relire efficacement avec une checklist adaptée au code data ; rédiger des commentaires précis, actionnables et bienveillants (Conventional Comments) ; recevoir une critique et désamorcer un désaccord.
---

::: goal Prérequis
- [[Cours/git/Index Git|Git]] : branches, commits, pull requests sur GitHub ou GitLab.
- [[Cours/clean-code/Index Clean code|Clean code]] : ce qui rend un code lisible.
:::

## 1. À quoi sert une revue de code ?

Avant d'intégrer une modification, au moins une autre personne la **relit**. Les objectifs, par ordre d'importance réelle :

| Objectif | Explication |
| --- | --- |
| **Partager la connaissance** | au moins deux personnes connaissent chaque partie du code ; les juniors apprennent, les seniors découvrent d'autres approches |
| **Maintenabilité** | le code est-il compréhensible par quelqu'un qui ne l'a pas écrit ? C'est précisément ce que la revue teste |
| **Détecter des défauts** | bugs logiques, cas limites, failles de sécurité, fuites de données |
| **Cohérence** | conventions, architecture, choix techniques partagés |

Les études empiriques (notamment chez Microsoft, Bacchelli et Bird, 2013) montrent que la revue trouve moins de bugs qu'on ne l'imagine, mais qu'elle apporte surtout **compréhension partagée** et **amélioration du code**. La revue ne remplace **pas** les tests : un humain voit mal un cas limite dans 400 lignes, alors qu'un test le vérifie à chaque exécution.

::: def Le standard de Google
Le guide public des pratiques d'ingénierie de Google résume l'esprit d'une revue : approuver une modification dès qu'elle **améliore l'état global du code**, même si elle n'est pas parfaite. Il n'existe pas de code parfait, seulement du code **meilleur**. Le relecteur cherche le progrès continu, pas la perfection.
:::

## 2. Préparer une bonne pull request (côté auteur)

### Petite et ciblée

La qualité d'une relecture **s'effondre** avec la taille. Une étude chez Cisco (SmartBear, 2006) observe que l'efficacité baisse nettement au-delà de **200 à 400 lignes** et d'environ **une heure** de relecture. Face à 2 000 lignes, le relecteur survole et approuve (« LGTM »).

| Plutôt que | Faire |
| --- | --- |
| une PR « refonte du pipeline + nouvelles features + correctifs » | une PR par intention : 1. refactoring sans changement de comportement ; 2. nouvelle feature ; 3. correctif |
| mélanger renommages massifs et logique | une PR de renommage seule (rapide à relire), puis la logique |
| tout livrer à la fin du sprint | des PR quotidiennes, derrière un *feature flag* si la fonctionnalité n'est pas finie |

### Une description qui fait gagner du temps

```markdown
## Pourquoi
Le job de scoring nocturne échoue quand un client n'a aucune commande (division par zéro, ticket DATA-142).

## Quoi
- `panier_moyen` renvoie `None` au lieu de diviser par zéro ; le rapport affiche « — ».
- Ajout de 3 tests (0 commande, 1 commande, montants négatifs = avoirs).

## Comment vérifier
`pytest tests/test_features.py -k panier` ; exécution sur l'échantillon `data/sample_2026_03.parquet` : 0 erreur (avant : 37).

## Points d'attention
Le tableau de bord Power BI lisait `0` : prévenir l'équipe BI (le champ devient nullable).
```

Avant de demander une revue, l'auteur **se relit lui-même** dans l'interface de la PR (on y voit des choses qu'on ne voit pas dans l'éditeur : fichiers de débogage oubliés, `print`, chemins locaux), vérifie que la **CI** passe et que la PR ne contient **aucun secret** ni fichier de données volumineux.

## 3. Relire efficacement (côté relecteur)

Ordre de lecture recommandé : d'abord la **description** et la **conception** générale (inutile de commenter des noms de variables si l'approche entière est à revoir), puis les **fichiers principaux**, puis les détails.

| Thème | Questions |
| --- | --- |
| **Conception** | La modification est-elle au bon endroit ? Est-elle plus complexe que nécessaire ? |
| **Fonctionnalité** | Fait-elle ce que dit la description ? Cas limites : vide, `None`, doublons, fuseaux horaires, très gros volume ? |
| **Tests** | Les tests échoueraient-ils si le code était faux ? Testent-ils le comportement plutôt que l'implémentation ? |
| **Lisibilité** | Noms, découpage, commentaires sur le *pourquoi* |
| **Sécurité** | Entrées validées ? Requêtes paramétrées ? Secrets ? Données personnelles dans les logs ? |
| **Performance** | Boucle Python sur des millions de lignes ? Requête N+1 ? Chargement complet en mémoire ? |
| **Exploitation** | Logs utiles ? Migration réversible ? Configuration documentée ? |

### Spécificités du code data et ML

| Point de vigilance | Exemple |
| --- | --- |
| **fuite de données** | normalisation ou sélection de features calculée **avant** le découpage train/test |
| **reproductibilité** | graines aléatoires, versions des dépendances, version du jeu de données |
| **jointures** | `merge` qui multiplie les lignes (clé non unique), `how` adapté ? |
| **valeurs manquantes** | `dropna()` silencieux qui retire 30 % des données ? |
| **métriques** | métrique cohérente avec le besoin métier (rappel pour la fraude) ? comparaison à une baseline ? |
| **notebooks** | les sorties JSON rendent le diff illisible : relire via ReviewNB, `nbdime`, ou le format texte de Jupytext |

## 4. Écrire de bons commentaires

Un commentaire de revue s'adresse au **code**, jamais à la personne, et doit être **actionnable**.

| À éviter | Préférer |
| --- | --- |
| « Pourquoi tu as fait ça ? C'est n'importe quoi. » | « Je ne comprends pas pourquoi on trie avant le `groupby` : est-ce nécessaire ? Sans le tri, on gagnerait environ 2 s sur le jeu complet. » |
| « Mauvais nom. » | « `df2` ne dit pas ce qu'il contient : `commandes_valides` ? » |
| « Ce n'est pas comme ça qu'on fait. » | « On utilise d'habitude `pd.read_parquet(columns=…)` pour ne charger que les colonnes utiles (voir `features/io.py`). » |
| ordre impératif sans contexte : « Change ça. » | question ou suggestion argumentée, avec un lien vers la règle ou un exemple |

Le format **Conventional Comments** rend explicite l'**intention** et le caractère **bloquant** de chaque remarque :

```text
issue (bloquant): `taux = achats / visites` lève ZeroDivisionError quand visites == 0 (canal ads en mars).
    Proposition : renvoyer None et afficher « — » dans le rapport.

suggestion (non bloquant): `itertools.batched(lignes, 500)` remplacerait la fonction maison `decouper`.

question: Le seuil 0.73 vient-il de l'analyse de la courbe précision/rappel ? Un commentaire ou une constante nommée aiderait.

nitpick (non bloquant): faute de frappe dans la docstring, « recuperer » → « récupérer ».

praise: Très bonne idée de tester le cas des avoirs (montants négatifs) !
```

Les étiquettes courantes : `praise`, `nitpick` (détail), `suggestion`, `issue`, `todo`, `question`, `thought`, `chore`, complétées par `(blocking)` ou `(non-blocking)`. Le `praise` n'est pas de la politesse décorative : il signale ce qu'il faut **continuer** à faire.

::: tip Délais et ton
- **Répondre vite** : une PR qui attend trois jours bloque l'auteur et pousse aux grosses PR. Beaucoup d'équipes visent une première réponse dans la journée ouvrée.
- **Passer à l'oral** au-delà de deux allers-retours sur un même point : un appel de cinq minutes vaut mieux que dix commentaires.
- **Automatiser le style** (formatter, linter) : un humain ne devrait jamais commenter une indentation.
- **Côté auteur** : remercier, répondre à chaque commentaire (« corrigé dans abc123 », ou une explication argumentée), et ne pas le prendre personnellement : on relit le code, pas la personne.
:::

::: quiz Quiz 1.1 — Objectif
Quel est, d'après les études empiriques, l'apport principal de la revue de code ?

- [ ] Remplacer les tests automatisés
- [x] Diffuser la connaissance du code et améliorer sa maintenabilité, au-delà de la seule détection de bugs
- [ ] Contrôler la productivité des développeurs
- [ ] Vérifier l'indentation
  > Les défauts trouvés sont réels mais moins nombreux qu'on ne le croit. Le bénéfice majeur est la compréhension partagée et un code plus lisible. Le style se confie aux outils, et les cas limites aux tests.
:::

::: quiz Quiz 1.2 — Taille
Une PR contient 2 300 lignes : nouveau modèle, refactoring du chargement et mise à jour de 40 dépendances. Que faire ?

- [ ] L'approuver rapidement pour ne pas bloquer l'équipe
- [ ] Demander à trois relecteurs de lire chacun un tiers
- [x] Demander de la découper : dépendances, refactoring sans changement de comportement, puis le modèle, chacune avec sa description et ses tests
- [ ] La relire en une seule session de trois heures
  > Au-delà de quelques centaines de lignes, l'attention s'effondre et les défauts passent. Découper par **intention** permet de relire chaque partie avec le bon regard ; une mise à jour de dépendances se valide surtout par la CI et les notes de version.
:::

::: quiz Quiz 1.3 — Commentaire
Quel commentaire est le plus utile ?

- [ ] « Ce code est illisible. »
- [ ] « Refais-le. »
- [x] « issue (bloquant) : `dropna()` supprime 31 % des lignes du jeu d'entraînement (colonne `revenu` souvent vide). Proposition : imputer par la médiane dans le pipeline et ajouter un indicateur `revenu_manquant`. »
- [ ] « nitpick : j'aurais fait autrement. »
  > Le commentaire dit **quoi** (le `dropna`), **pourquoi** c'est un problème (chiffré), propose une **solution** et annonce qu'il est **bloquant**. Les autres ne permettent pas d'agir.
:::

::: exo Exercice 1 — Relire une modification
Relis cette modification d'un pipeline d'entraînement et rédige 4 commentaires au format Conventional Comments, en indiquant lesquels sont bloquants.

```python
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression

def entrainer(df):
    df = df.dropna()
    X = df.drop(columns=["churn"])
    y = df["churn"]
    X = StandardScaler().fit_transform(X)
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2)
    m = LogisticRegression().fit(X_tr, y_tr)
    print("accuracy", m.score(X_te, y_te))
    return m
```
?? Voir la solution
```text
issue (bloquant): fuite de données. Le StandardScaler est ajusté sur TOUT le jeu avant le découpage :
    les statistiques du test influencent l'entraînement. Proposition : découper d'abord, puis
    Pipeline([("scaler", StandardScaler()), ("modele", LogisticRegression())]).fit(X_tr, y_tr).

issue (bloquant): résultats non reproductibles. `train_test_split` sans random_state ni stratify ;
    avec un churn minoritaire, le test peut avoir une proportion de classes très différente.
    Proposition : random_state=42 (ou issu de la config) et stratify=y.

question: combien de lignes `dropna()` supprime-t-il ? Si c'est significatif, c'est un biais
    (les clients aux données incomplètes disparaissent). Un SimpleImputer dans le pipeline serait plus sûr.

suggestion (non bloquant): l'accuracy est trompeuse pour une classe minoritaire (prédire « jamais de churn »
    donnerait peut-être 90 %). Rapporter ROC AUC et rappel, à comparer à une baseline DummyClassifier.
    Et remplacer `print` par un logger, ou renvoyer les métriques avec le modèle.

praise: fonction courte et lisible, facile à tester une fois les points ci-dessus traités.
```

Les deux premiers points faussent les résultats : ils sont **bloquants**. Les autres améliorent la qualité sans invalider la modification. Une version corrigée découperait d'abord (`stratify=y`, graine), placerait imputation, normalisation et modèle dans un `Pipeline`, et renverrait un dictionnaire de métriques.
:::

::: culture Repères
- **1976** : Michael Fagan (IBM) formalise les **inspections de code**, des réunions structurées et outillées de checklists.
- **2008** : GitHub lance les **pull requests**, qui rendent la revue asynchrone et légère ; la pratique se généralise dans l'open source puis en entreprise. **2013** : Bacchelli et Bird publient *Expectations, Outcomes, and Challenges of Modern Code Review* (Microsoft).
- **2019** : Google publie ses *Engineering Practices* (guides du relecteur et de l'auteur).

Ressources : [Google : Code Review Developer Guide](https://google.github.io/eng-practices/review/), [Conventional Comments](https://conventionalcomments.org/), [Bacchelli & Bird (2013)](https://www.microsoft.com/en-us/research/publication/expectations-outcomes-and-challenges-of-modern-code-review/), [GitHub : à propos des revues de PR](https://docs.github.com/fr/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Objectifs | partage de connaissance et maintenabilité d'abord, défauts ensuite ; ne remplace pas les tests ; viser le progrès, pas la perfection |
| Auteur | PR petite (quelques centaines de lignes), une intention, description pourquoi/quoi/comment vérifier, auto-relecture, CI verte |
| Relecteur | conception d'abord, puis détails ; checklist (fonctionnalité, tests, sécurité, performance) ; pièges data : fuite, reproductibilité, jointures, métriques |
| Commentaires | sur le code, actionnables, argumentés ; Conventional Comments (bloquant ou non, `praise`) |
| Dynamique | répondre vite, passer à l'oral en cas de désaccord, automatiser le style |

## 🔗 Voir aussi

- **Matière** : [[Cours/revue-de-code/Index Revue de code|Index Revue de code]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/revue-de-code/md/1-conventions-automatisation|Conventions d'équipe et automatisation]]
- **Liens** : [[Cours/git/Index Git|Git]] · [[Cours/clean-code/Index Clean code|Clean code]] · [[Cours/machine-learning/Index Machine Learning|Machine Learning]]
