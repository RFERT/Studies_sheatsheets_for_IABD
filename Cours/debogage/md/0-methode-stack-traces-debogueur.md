---
title: Débogage — méthode, stack traces et débogueur
subtitle: Trouver un bug comme on mène une enquête : reproduire, lire les indices, formuler des hypothèses, vérifier.
domains: DATA, IA
tags: débogage, bug, stack trace, traceback, exception, chaînage d'exceptions, reproduction, exemple minimal, méthode scientifique, pdb, breakpoint, post-mortem, VS Code, points d'arrêt conditionnels, rubber duck, Jupyter
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Appliquer une méthode systématique (reproduire, isoler, hypothèse, test, correction, test de non-régression) ; lire une traceback Python de bas en haut, y compris les exceptions chaînées ; utiliser pdb, breakpoint(), le mode post-mortem et le débogueur de VS Code ; réduire un bug à un exemple minimal ; déboguer un notebook et du code data.
---

::: goal Prérequis
- **Python** : fonctions, exceptions (`try`/`except`/`raise`).
- Utile : [[Cours/tests/Index Tests|Tests]], car chaque bug corrigé devrait laisser un test derrière lui.
:::

## 1. Une méthode, pas de l'intuition

Le débogage n'est pas de la chance : c'est la **méthode scientifique** appliquée au code.

```text
 1. REPRODUIRE   → un déclencheur fiable (entrée, commande, données, version)
 2. ISOLER       → réduire au plus petit exemple qui échoue encore
 3. HYPOTHÈSE    → « je pense que X vaut Y à cet endroit parce que… »
 4. EXPÉRIENCE   → vérifier l'hypothèse (débogueur, print, assert, test)
 5. CORRIGER     → la CAUSE, pas le symptôme
 6. VERROUILLER  → un test qui échouait avant la correction et passe après
```

| Mauvaise pratique | Pourquoi c'est un piège |
| --- | --- |
| modifier au hasard jusqu'à ce que « ça marche » | on ne sait pas **pourquoi** ça marche : le bug reviendra |
| corriger le symptôme (`try/except: pass`, `if x is None: return 0`) | l'erreur réelle est **masquée** et réapparaît plus loin, sous une forme plus obscure |
| déboguer sans pouvoir reproduire | impossible de savoir si la correction fonctionne |
| changer plusieurs choses à la fois | impossible de savoir laquelle a eu un effet |

::: tip L'exemple minimal reproductible
Réduire le problème à **quelques lignes** autonomes (données incluses, versions précisées) résout le bug dans une grande partie des cas : en enlevant ce qui n'est pas en cause, la cause apparaît. C'est aussi ce qu'exigent les forums et les gestionnaires de tickets (le « MRE » de Stack Overflow). Pour un bug pandas : `pd.DataFrame({...})` de 3 lignes au lieu du CSV de 2 Go.
:::

Le **rubber duck debugging** (expliquer son code, ligne par ligne, à un canard en plastique ou à un collègue) fonctionne pour la même raison : formuler oblige à confronter ce que l'on **croit** que fait le code à ce qu'il fait **réellement**.

## 2. Lire une stack trace

Une **traceback** (pile d'appels) raconte le chemin de l'exécution jusqu'à l'erreur. On la lit **de bas en haut** :

```text
email 2.5%
Traceback (most recent call last):
  File "rapport.py", line 15, in <module>
    rapport(config)
    ~~~~~~~^^^^^^^^
  File "rapport.py", line 12, in rapport
    print(canal, f"{taux_conversion(stats):.1%}")
                    ~~~~~~~~~~~~~~~^^^^^^^
  File "rapport.py", line 8, in taux_conversion
    return stats["achats"] / stats["visites"]
           ~~~~~~~~~~~~~~~~^~~~~~~~~~~~~~~~~~
ZeroDivisionError: division by zero
```

1. **Dernière ligne** : le **type** d'exception et le message (`ZeroDivisionError: division by zero`).
2. **Dernier cadre** (*frame*) : **où** l'erreur a été levée (ligne 8, `taux_conversion`). Depuis Python 3.11, les `~~~^~~~` désignent l'expression exacte.
3. **Cadres au-dessus** : **qui** a appelé, avec quelles valeurs (ici, le canal `ads` avec 0 visite). Le premier cadre de **ton** code (pas d'une bibliothèque) est souvent le meilleur point de départ.

La cause n'est pas toujours à la ligne de l'erreur : `visites = 0` est **légitime** (un canal sans trafic). La vraie question est métier : que doit valoir le taux dans ce cas ? Pas `0 %` (ce serait mentir), plutôt « non défini » (`None`, affiché « — »).

| Exception | Cause typique en data |
| --- | --- |
| `KeyError: 'prix'` | colonne ou clé absente, faute de frappe, espace dans le nom (`'prix '`) |
| `TypeError: unsupported operand type(s) for +: 'int' and 'str'` | colonne lue comme texte (`dtype object`) |
| `AttributeError: 'NoneType' object has no attribute …` | une fonction a renvoyé `None` (oubli de `return`, méthode « en place ») |
| `ValueError: could not convert string to float: '12,5'` | séparateur décimal français |
| `IndexError: list index out of range` | liste vide, décalage de 1 |
| `ValueError: shapes (3,2) and (3,2) not aligned` | dimensions NumPy incompatibles (transposition oubliée) |

### Exceptions chaînées

```text
Traceback (most recent call last):
  File "chain.py", line 3, in lire_age
    return int(texte)
ValueError: invalid literal for int() with base 10: 'douze'

The above exception was the direct cause of the following exception:

Traceback (most recent call last):
  File "chain.py", line 6, in <module>
    lire_age("douze")
  File "chain.py", line 5, in lire_age
    raise RuntimeError(f"âge invalide : {texte!r}") from e
RuntimeError: âge invalide : 'douze'
```

- *« The above exception was the direct cause… »* : chaînage **explicite** avec `raise … from e`. Le contexte est conservé, c'est la bonne pratique.
- *« During handling of the above exception, another exception occurred »* : une **nouvelle** erreur est survenue **dans** un `except`. C'est souvent un bug dans le code de gestion d'erreur lui-même.

::: warn Ne jamais avaler une exception
`except Exception: pass` (ou pire, `except: pass`, qui capture aussi `KeyboardInterrupt`) détruit la traceback : le bug se manifestera plus loin, sans indice. Capturer **l'exception précise** attendue, et sinon la journaliser avec `logger.exception(...)` puis la relancer.
:::

## 3. Le débogueur : pdb et breakpoint()

`print` est utile, mais un **débogueur** permet d'arrêter le programme, d'**inspecter** toutes les variables, de **remonter** la pile et d'avancer pas à pas, sans modifier ni relancer le code.

```python
def taux_conversion(stats):
    breakpoint()          # Python 3.7+ : ouvre pdb ici (désactivable avec PYTHONBREAKPOINT=0)
    return stats["achats"] / stats["visites"]
```

| Commande pdb | Effet |
| --- | --- |
| `p expr` / `pp expr` | afficher (joliment) une expression : `p stats`, `pp df.dtypes` |
| `n` (*next*) | exécuter la ligne courante **sans entrer** dans les fonctions appelées |
| `s` (*step*) | **entrer** dans la fonction appelée |
| `c` (*continue*) | continuer jusqu'au prochain point d'arrêt |
| `r` (*return*) | continuer jusqu'à la fin de la fonction courante |
| `l` / `ll` | lister le code autour / toute la fonction |
| `w` (*where*) | afficher la pile d'appels |
| `u` / `d` (*up*/*down*) | monter / descendre dans la pile pour inspecter l'appelant |
| `b fichier:ligne, condition` | point d'arrêt, éventuellement **conditionnel** |
| `display expr` | réafficher l'expression à chaque arrêt si elle change |
| `interact` | console Python complète dans le contexte courant |
| `q` | quitter |

### Le mode post-mortem

Plutôt que de deviner où mettre le point d'arrêt, on laisse le programme planter, puis on inspecte **l'état au moment du crash** :

```bash
python -m pdb rapport.py        # lance sous pdb ; en cas d'exception, arrêt sur la ligne fautive
pytest --pdb                    # ouvre pdb sur le premier test en échec
pytest -x --lf                  # s'arrêter au premier échec, ne relancer que les derniers échecs
```

Dans un notebook Jupyter, la commande magique **`%debug`**, exécutée dans la cellule **suivant** une erreur, ouvre le débogueur post-mortem au point du crash (`u` pour remonter dans ton code). On peut aussi appeler `pdb.pm()` dans une console après une exception.

### Le débogueur de VS Code

Il offre la même chose en graphique (extension Python, touche **F5**) :

- clic dans la marge pour un **point d'arrêt** ; clic droit pour un point d'arrêt **conditionnel** (`canal == "ads"`), un **compteur de passages** (s'arrêter à la 500ᵉ itération) ou un **logpoint** (afficher un message sans s'arrêter ni modifier le code) ;
- volets **Variables**, **Watch** (expressions surveillées), **Call Stack** ;
- F10 = *step over* (`n`), F11 = *step into* (`s`), Shift+F11 = *step out* (`r`), F5 = continuer ;
- option **Raised/Uncaught Exceptions** : s'arrêter dès qu'une exception est levée ;
- `"justMyCode": false` dans `launch.json` pour entrer dans le code des bibliothèques.

## 4. Pièges spécifiques à la data

```python
import pandas as pd

df = pd.DataFrame({"prix": ["12,5", "8", None], "qte": [2, 3, 1]})
print(df.dtypes)                     # prix est 'object' (texte) : le piège classique

total = (df["prix"].str.replace(",", ".").astype(float) * df["qte"]).sum()
print(total)                         # 49.0 : la ligne None devient NaN et sum() l'ignore silencieusement !

df2 = df.sort_values("qte")          # renvoie une COPIE : df n'est pas modifié
resultat = df.sort_values("qte", inplace=True)
print(resultat)                      # None : avec inplace=True, la méthode renvoie None

# Assertions de contrôle : rendre les hypothèses explicites et échouer tôt
df["prix"] = df["prix"].str.replace(",", ".").astype(float)
manquants = df["prix"].isna().sum()
print("prix manquants :", manquants)
# assert manquants == 0, f"{manquants} prix manquants"   # échouerait ici : c'est voulu
```

| Symptôme | Réflexe |
| --- | --- |
| résultat faux sans erreur | vérifier `dtypes`, `shape`, `isna().sum()`, `value_counts()` à chaque étape |
| « ça marche dans le notebook, pas dans le script » | état caché : cellules exécutées dans le désordre ; **Restart & Run All** |
| métrique trop belle (AUC 0,99) | **fuite de données** : une feature dérivée de la cible, ou normalisation avant le split |
| nombre de lignes qui augmente après `merge` | clés **dupliquées** ; utiliser `validate="one_to_one"` ou `"many_to_one"` |
| résultat différent à chaque exécution | graine aléatoire non fixée (`random_state`, `torch.manual_seed`) |

::: quiz Quiz 1.1 — Lecture de traceback
Une traceback se termine par `AttributeError: 'NoneType' object has no attribute 'groupby'`, à la ligne `stats = df.groupby("canal").sum()`. Quelle hypothèse est la plus probable ?

- [ ] pandas n'est pas installé
- [x] `df` vaut `None` : une ligne précédente a fait par exemple `df = df.dropna(inplace=True)`, ou une fonction a oublié son `return`
- [ ] La colonne `canal` n'existe pas
- [ ] `groupby` a été supprimé de pandas
  > Le message dit que l'objet est **`None`**. Une colonne absente donnerait une `KeyError`. Avec `inplace=True`, la méthode modifie l'objet et renvoie `None` ; réaffecter ce résultat écrase `df`. Remonter jusqu'à la dernière affectation de `df`.
:::

::: quiz Quiz 1.2 — pdb
Tu es arrêté dans pdb sur la ligne `score = modele.predict(X)` et tu veux voir ce qui se passe **à l'intérieur** de `predict`. Quelle commande ?

- [ ] `n`
- [x] `s`
- [ ] `c`
- [ ] `u`
  > `s` (*step*) entre dans l'appel. `n` exécuterait la ligne entière, `c` irait au prochain point d'arrêt, et `u` remonterait vers l'**appelant**, ce qui est l'inverse.
:::

::: quiz Quiz 1.3 — Méthode
Après une heure, tu trouves qu'ajouter `if df.empty: return` « fait disparaître » le crash d'un pipeline. Que faut-il faire ?

- [ ] Commiter, le bug est corrigé
- [x] Comprendre pourquoi `df` est vide à cet endroit (filtre trop strict, source vide, jointure ratée) ; corriger la cause, puis ajouter un test
- [ ] Ajouter un `try/except` autour du pipeline par sécurité
- [ ] Relancer jusqu'à ce que ça passe
  > Un DataFrame vide inattendu est le **symptôme**. Le masquer produit un rapport vide, sans erreur, que personne ne remarquera. Le garde-fou n'est légitime que si « aucune donnée » est un cas métier normal, et alors il doit être journalisé.
:::

::: exo Exercice 1 — Enquête complète
Ce code doit calculer le chiffre d'affaires par mois, mais il affiche des montants très inférieurs à la réalité, sans aucune erreur :

```python
import pandas as pd

ventes = pd.DataFrame({
    "date": ["2026-01-15", "2026-01-20", "2026-02-03", "2026-02-28"],
    "montant": ["1 200,50", "300", "2 000", "450,25"],
})
ventes["montant"] = pd.to_numeric(ventes["montant"], errors="coerce")
ventes["mois"] = pd.to_datetime(ventes["date"]).dt.to_period("M")
print(ventes.groupby("mois")["montant"].sum())
```

1. Applique la méthode : quelle hypothèse, et comment la vérifier ?
2. Corrige la cause et ajoute un garde-fou qui aurait détecté le problème.
?? Voir la solution
**Hypothèse** : certaines valeurs de `montant` sont mal converties. On le vérifie en inspectant l'état après la conversion :

```python
import pandas as pd

ventes = pd.DataFrame({
    "date": ["2026-01-15", "2026-01-20", "2026-02-03", "2026-02-28"],
    "montant": ["1 200,50", "300", "2 000", "450,25"],
})
print(pd.to_numeric(ventes["montant"], errors="coerce").tolist())   # [nan, 300.0, nan, nan]
```

`errors="coerce"` transforme **silencieusement** en `NaN` tout ce qu'il ne comprend pas (espace des milliers, virgule décimale), puis `sum()` ignore les `NaN`. Le « bug » est un choix d'option qui masque les erreurs.

**Correction** : normaliser le format, convertir **sans** `coerce`, et contrôler :

```python
import pandas as pd

ventes = pd.DataFrame({
    "date": ["2026-01-15", "2026-01-20", "2026-02-03", "2026-02-28"],
    "montant": ["1 200,50", "300", "2 000", "450,25"],
})
propre = (ventes["montant"]
          .str.replace(r"[\s\u202f]", "", regex=True)    # espaces, y compris l'espace fine insécable
          .str.replace(",", ".", regex=False))
ventes["montant"] = pd.to_numeric(propre)                 # sans coerce : une valeur invalide lève une erreur
assert ventes["montant"].notna().all(), "montants non convertis"
ventes["mois"] = pd.to_datetime(ventes["date"]).dt.to_period("M")
print(ventes.groupby("mois")["montant"].sum())            # 2026-01 : 1500.5 ; 2026-02 : 2450.25
```

En amont, le mieux est souvent de lire le CSV avec les bons paramètres : `pd.read_csv(f, decimal=",", thousands=" ")`. Leçon générale : toute option qui **avale** les erreurs (`coerce`, `errors="ignore"`, `except: pass`) doit être accompagnée d'un **comptage** de ce qui a été avalé.
:::

::: culture Repères
- **1947** : les ingénieurs du Harvard Mark II trouvent un papillon de nuit coincé dans un relais et le collent dans le journal de bord avec la mention « First actual case of bug being found ». Grace Hopper, membre de l'équipe, a popularisé l'anecdote (le carnet n'était probablement pas le sien). Le mot *bug* existait déjà chez les ingénieurs (Edison l'employait dès les années 1870), d'où l'humour de la note.
- **1999** : *The Pragmatic Programmer* (Andrew Hunt et David Thomas) popularise le *rubber duck debugging*.
- **2005** : Andreas Zeller publie *Why Programs Fail*, qui formalise le débogage scientifique et le *delta debugging* (réduction automatique d'une entrée qui fait échouer un programme).

Ressources : [Documentation de pdb](https://docs.python.org/fr/3/library/pdb.html), [Débogage Python dans VS Code](https://code.visualstudio.com/docs/python/debugging), [How to create a Minimal, Reproducible Example](https://stackoverflow.com/help/minimal-reproducible-example), [Smithsonian : le « premier bug »](https://www.si.edu/object/log-book-with-computer-bug:nmah_334663).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Méthode | reproduire, isoler, hypothèse, expérience, corriger la cause, test de non-régression |
| Traceback | lire de bas en haut : type et message, dernier cadre, premier cadre de ton code ; `from e` pour chaîner |
| pdb | `breakpoint()`, `p n s c r w u d b`, points d'arrêt conditionnels ; post-mortem avec `python -m pdb`, `pytest --pdb`, `%debug` |
| VS Code | F5, points d'arrêt conditionnels et logpoints, Watch, Call Stack, arrêt sur exception |
| Data | vérifier `dtypes`, `shape`, `NaN`, doublons de jointure ; méfiance envers `coerce` et `inplace` ; Restart & Run All |
| Anti-patterns | modifier au hasard, masquer le symptôme, `except: pass` |

## 🔗 Voir aussi

- **Matière** : [[Cours/debogage/Index Débogage|Index Débogage & logs]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/debogage/md/1-logging-bisect-production|Logging, git bisect et logs en production]]
- **Liens** : [[Cours/tests/Index Tests|Tests]] · [[Cours/python/Index Python & Data|Python & Data]] · [[Cours/git/Index Git|Git]]
