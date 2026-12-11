---
title: Antisèche Débogage
subtitle: Méthode scientifique, lire une stack trace, pdb et VS Code, pièges data, logging, logs JSON, git bisect et enquête en production — l'essentiel sur une page.
domains: DATA, IA
tags: débogage, méthode, reproduire, isoler, hypothèse, traceback, stack trace, exception chaînée, pdb, breakpoint, post-mortem, VS Code, point d'arrêt conditionnel, logpoint, pandas, NaN, jointure, logging, niveaux, handler, dictConfig, JSON, request_id, git bisect, production
niveau: Révision express
---

Fiche de révision des deux modules : déboguer méthodiquement en local, puis avec les logs, l'historique et en production.

## La méthode

1. **Reproduire** de façon fiable (données, version, commande).
2. **Isoler** : réduire au plus petit exemple qui échoue (dichotomie sur le code ou les données).
3. **Hypothèse** explicite → **expérience** qui peut la réfuter.
4. Corriger la **cause**, pas le symptôme.
5. Ajouter un **test de non-régression**.

Anti-patterns : modifier au hasard, masquer avec `try/except: pass`, « ça marche chez moi ».

## Lire une stack trace

De **bas en haut** : type et message de l'exception → dernier cadre (où ça a cassé) → remonter jusqu'au **premier cadre de ton code**. *During handling … another exception occurred* = deux erreurs ; `raise NouvelleErreur(...) from e` chaîne proprement (*The above exception was the direct cause…*).

## pdb

```python
def moyenne_ponderee(valeurs, poids):
    total = sum(poids)
    # breakpoint()                     # ouvre pdb ici (désactivable : PYTHONBREAKPOINT=0)
    return sum(v * p for v, p in zip(valeurs, poids)) / total

try:
    moyenne_ponderee([1, 2], [0, 0])
except ZeroDivisionError as e:
    print("cause :", e, "→ poids tous nuls ; à valider en entrée")
```

| Commande | Action |
| --- | --- |
| `p expr` / `pp` | afficher |
| `n` / `s` | ligne suivante / entrer dans l'appel |
| `c` / `r` | continuer / jusqu'au retour |
| `w` / `u` / `d` | pile / monter / descendre |
| `b fichier:ligne, condition` | point d'arrêt conditionnel |

Post-mortem : `python -m pdb script.py`, `pytest --pdb`, `%debug` dans Jupyter. VS Code : F5, points d'arrêt conditionnels, **logpoints**, Watch, Call Stack, arrêt sur exceptions.

## Pièges data

Vérifier `df.dtypes`, `df.shape`, `df.isna().sum()`, doublons de clés **avant une jointure** (`validate="one_to_one"`) ; méfiance envers `errors="coerce"` (transforme silencieusement en `NaN`) et `inplace` ; notebook : **Restart & Run All** pour éliminer l'état caché.

## logging plutôt que print

```python
import logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger(__name__)                 # un logger par module

log.info("fichier chargé : %s lignes", 1042)      # %s : formatage différé
try:
    1 / 0
except ZeroDivisionError:
    log.exception("calcul impossible")            # niveau ERROR + traceback
```

- Niveaux : DEBUG < INFO < **WARNING** (défaut) < ERROR < CRITICAL.
- Configuration **une seule fois** au point d'entrée (`dictConfig`) ; architecture logger → handlers → formatters.
- Jamais de secret ni de donnée personnelle ; en conteneur : sortie standard. Logs **JSON** + `request_id` pour corréler, filtrés avec `jq`.

## git bisect

Dichotomie sur l'historique : \(\lceil \log_2 n \rceil\) tests pour \(n\) commits (1 000 commits → 10 tests).

```bash
git bisect start
git bisect bad                 # le commit actuel est cassé
git bisect good v1.4.0         # celui-ci marchait
git bisect run ./test.sh       # 0 = bon, 1-127 = mauvais, 125 = impossible à tester (passer)
git bisect reset
```

## En production

Observer **sans arrêter** : `journalctl -u service`, `kubectl logs --previous`, `grep -C 5`, `jq`, métriques et traces. **Rétablir d'abord** (rollback), enquêter ensuite.

::: quiz Auto-test — traceback
Par où commencer la lecture d'une longue stack trace Python ?
- [ ] La première ligne, en haut
- [x] La dernière ligne (type et message), puis remonter jusqu'au premier cadre de son propre code
- [ ] Le milieu
> Python affiche l'appel le plus récent en dernier ; l'erreur et son message sont tout en bas.
:::

::: culture Ressources
- [pdb](https://docs.python.org/3/library/pdb.html) · [Logging HOWTO](https://docs.python.org/3/howto/logging.html) · [git bisect](https://git-scm.com/docs/git-bisect) · [Débogage dans VS Code](https://code.visualstudio.com/docs/debugtest/debugging)
:::
