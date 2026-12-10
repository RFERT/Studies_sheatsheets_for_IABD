---
title: Débogage — logging, git bisect et logs en production
subtitle: Journaliser utilement, trouver le commit coupable par dichotomie, et enquêter sur un système qu'on ne peut pas arrêter.
domains: DATA, IA, BIG DATA
tags: débogage, logging, niveaux de log, logger, handler, formatter, rotation, dictConfig, logs structurés, JSON, logger.exception, git bisect, dichotomie, journalctl, kubectl logs, jq, corrélation, identifiant de requête, données personnelles
niveau: Intermédiaire
duree: 70 min
objectifs: Configurer le module logging (loggers hiérarchiques, niveaux, handlers, formatters, rotation) ; journaliser exceptions et contexte sans fuite de données sensibles ; produire des logs structurés JSON ; localiser une régression avec git bisect (manuel et automatique) ; filtrer des logs en production (journalctl, kubectl, grep, jq).
---

::: goal Prérequis
- [[Cours/debogage/md/0-methode-stack-traces-debogueur|Module 1]] : méthode, tracebacks, pdb.
- [[Cours/git/Index Git|Git]] (commits, branches) et [[Cours/linux/Index Linux|Linux]] (terminal, pipes).
:::

## 1. Pourquoi `logging` plutôt que `print` ?

En production, on ne peut ni mettre de point d'arrêt ni relancer à volonté : les **logs** sont souvent le seul témoin. `print` ne suffit pas :

| `print` | `logging` |
| --- | --- |
| pas de niveau d'importance | `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL` |
| pas d'horodatage ni de provenance | date, module, ligne, processus, thread… |
| toujours affiché | filtrable par niveau et par module, **sans** modifier le code |
| vers la sortie standard uniquement | console, fichier avec rotation, syslog, service centralisé |

| Niveau | Valeur | Usage |
| --- | --- | --- |
| `DEBUG` | 10 | détails pour le développeur (valeurs intermédiaires) |
| `INFO` | 20 | événements normaux significatifs (« modèle v3 chargé », « 12 000 lignes traitées ») |
| `WARNING` | 30 | anormal mais géré (valeur par défaut utilisée, réessai) — **niveau par défaut** du logger racine |
| `ERROR` | 40 | une opération a échoué |
| `CRITICAL` | 50 | l'application ne peut plus fonctionner |

## 2. Configurer logging correctement

```python
import logging

logger = logging.getLogger(__name__)      # un logger par module : nom hiérarchique "projet.etl.chargement"

def charger(chemin):
    logger.info("Chargement de %s", chemin)           # arguments différés : formatés seulement si affichés
    try:
        raise FileNotFoundError(chemin)                # simulation d'échec
    except FileNotFoundError:
        logger.exception("Échec du chargement de %s", chemin)   # niveau ERROR + traceback complète
        raise

if __name__ == "__main__":                 # la configuration se fait UNE fois, dans le point d'entrée
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)-8s %(name)s:%(lineno)d %(message)s",
    )
    logging.getLogger("urllib3").setLevel(logging.WARNING)   # faire taire une bibliothèque bavarde
    try:
        charger("ventes_2026.csv")
    except FileNotFoundError:
        logger.critical("Arrêt du pipeline")
```

::: warn Les quatre erreurs classiques
1. **f-string dans le message** : `logger.debug(f"df = {df}")` formate le DataFrame **même** si DEBUG est désactivé. Préférer `logger.debug("df = %s", df)`.
2. **Configurer le logging dans une bibliothèque** : seul le point d'entrée (script, application) appelle `basicConfig`. Une bibliothèque se contente de `getLogger(__name__)`.
3. **`logger.error(str(e))` dans un `except`** : la traceback est perdue. Utiliser `logger.exception(...)` (ou `exc_info=True`).
4. **Journaliser des secrets ou des données personnelles** : mots de passe, jetons, e-mails, contenu complet d'une requête. Les logs sont copiés, centralisés et conservés : c'est une fuite (et une violation du RGPD). Masquer ou ne journaliser que des identifiants.
:::

### Loggers, handlers, formatters

```text
logger "projet.etl"  ──(propagation)──►  logger "projet"  ──►  logger racine
      │ niveau                                                  │
      ▼                                                         ▼
  handlers : où envoyer ?   (console, fichier tournant, réseau)  — chacun avec son niveau
      │
      ▼
  formatter : sous quelle forme ?   (texte lisible, JSON)
```

Un message est émis si son niveau est ≥ au niveau effectif du logger, puis **chaque handler** applique son propre seuil. Pour une configuration complète, on utilise `logging.config.dictConfig` :

```python
import logging, logging.config, tempfile, pathlib

dossier = pathlib.Path(tempfile.mkdtemp())
logging.config.dictConfig({
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"texte": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {
        "console": {"class": "logging.StreamHandler", "level": "INFO", "formatter": "texte"},
        "fichier": {
            "class": "logging.handlers.RotatingFileHandler",    # rotation par taille
            "filename": str(dossier / "app.log"),
            "maxBytes": 10_000_000, "backupCount": 5,          # app.log, app.log.1 … app.log.5
            "level": "DEBUG", "formatter": "texte", "encoding": "utf-8",
        },
    },
    "root": {"level": "DEBUG", "handlers": ["console", "fichier"]},
})
log = logging.getLogger("projet.etl")
log.debug("visible seulement dans le fichier")
log.info("visible partout")
print((dossier / "app.log").read_text(encoding="utf-8").count("\n"), "lignes dans le fichier")   # 2
```

`TimedRotatingFileHandler` tourne par période (`when="midnight"`). Dans un conteneur, on écrit simplement sur la **sortie standard** : c'est la plateforme (Docker, Kubernetes, journald) qui collecte et fait tourner les logs (principe des *Twelve-Factor Apps*).

### Logs structurés en JSON

Un log texte se lit bien à l'œil, mais se filtre mal à grande échelle. Un log **structuré** (une ligne JSON par événement) se requête comme une base : « toutes les erreurs du service `api` pour le client 42 avec une latence > 1 s ».

```python
import json, logging, sys

class FormatJSON(logging.Formatter):
    def format(self, record):
        evenement = {
            "ts": self.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "niveau": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
            **getattr(record, "contexte", {}),               # champs passés via extra=
        }
        if record.exc_info:
            evenement["exception"] = self.formatException(record.exc_info)
        return json.dumps(evenement, ensure_ascii=False)

handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(FormatJSON())
log = logging.getLogger("api")
log.addHandler(handler)
log.setLevel(logging.INFO)
log.propagate = False

log.info("prédiction servie", extra={"contexte": {"request_id": "r-7f3a", "modele": "churn-v3", "latence_ms": 41}})
```

Les bibliothèques `structlog` et `python-json-logger` fournissent cela clés en main. Le champ **`request_id`** (ou un *trace id* OpenTelemetry), propagé dans tous les logs d'une même requête et entre services, permet de reconstituer son parcours complet.

## 3. git bisect : trouver le commit coupable

« Ça marchait la semaine dernière. » Entre-temps, 200 commits. Plutôt que de les tester un par un, **git bisect** fait une **recherche dichotomique** dans l'historique : à chaque étape, il propose le commit du milieu, et tu indiques s'il est bon ou mauvais. Il faut au plus \(\lceil \log_2 200 \rceil = 8\) tests.

```bash
git bisect start
git bisect bad                 # la version actuelle (HEAD) a le bug
git bisect good v1.4.0         # cette version-là fonctionnait
# git extrait le commit du milieu : on teste, puis on indique le verdict
git bisect good                # ou : git bisect bad  (git bisect skip si le commit ne se teste pas)
# ... quelques itérations plus tard :
# a1b2c3d is the first bad commit
git bisect reset               # revenir à la branche de départ
```

La version **automatique** est encore plus puissante : on fournit un script qui renvoie 0 si le commit est bon, de 1 à 127 s'il est mauvais (sauf 125, qui signifie « impossible à tester, passer »).

```bash
git bisect start HEAD v1.4.0
git bisect run python -m pytest tests/test_metriques.py -x -q
git bisect reset
```

::: tip Bisect et qualité de l'historique
Bisect est d'autant plus efficace que les commits sont **petits** et que **chacun compile et passe les tests**. Un commit géant « divers correctifs » désigne un coupable de 2 000 lignes. C'est un argument concret pour des commits atomiques (voir [[Cours/git/Index Git|Git]]). Pour un modèle de ML, le script peut aussi vérifier qu'une métrique ne descend pas sous un seuil.
:::

## 4. Enquêter en production

On ne débogue pas un serveur de production avec pdb : on **observe**.

```bash
# Service systemd : journald
journalctl -u api-prediction --since "2026-03-15 10:00" --until "10:30" -p err   # erreurs sur une fenêtre
journalctl -u api-prediction -f                                                    # suivre en direct

# Fichiers : contexte autour de l'erreur, suivi en direct
grep -n -C 5 "Traceback" /var/log/app/app.log | less
tail -F /var/log/app/app.log | grep --line-buffered ERROR

# Kubernetes
kubectl logs deploy/api-prediction --since=30m | grep -i error
kubectl logs pod/api-prediction-7c9d -c api --previous    # logs du conteneur AVANT son redémarrage (crash)

# Logs JSON : jq filtre et projette
jq -c 'select(.niveau == "ERROR" and .latence_ms > 1000) | {ts, request_id, msg}' app.jsonl
jq -r 'select(.niveau == "ERROR") | .modele' app.jsonl | sort | uniq -c | sort -rn
```

| Question d'enquête | Outil |
| --- | --- |
| **Quand** a commencé le problème ? | graphes de métriques, histogramme des erreurs par minute |
| **Qu'est-ce qui a changé** à ce moment ? | déploiements, configuration, volume de données, dépendances |
| **Qui** est touché (tous, un client, une région) ? | filtres sur les champs structurés |
| **Le parcours** d'une requête en échec ? | `request_id` / trace distribuée |

Le premier réflexe en incident n'est pas de chercher la cause, mais de **rétablir le service** (revenir à la version précédente, désactiver une fonctionnalité), puis d'enquêter calmement : voir [[Cours/observabilite/md/1-slo-alertes-incidents|SLO, alertes et incidents]].

::: quiz Quiz 2.1 — Niveaux
Avec `logging.basicConfig(level=logging.WARNING)`, quels messages s'affichent parmi `log.debug("a")`, `log.info("b")`, `log.warning("c")` et `log.error("d")` ?

- [ ] a, b, c, d
- [ ] b, c, d
- [x] c, d
- [ ] d seulement
  > Le seuil laisse passer les niveaux **supérieurs ou égaux** à WARNING (30) : WARNING et ERROR. C'est aussi le comportement par défaut si on ne configure rien, ce qui explique pourquoi les `logger.info` « ne s'affichent pas ».
:::

::: quiz Quiz 2.2 — git bisect
Une régression est apparue quelque part parmi 1 000 commits. Combien de tests faut-il au maximum avec `git bisect` ?

- [ ] 1 000
- [ ] 500
- [ ] 32
- [x] 10
  > Chaque test divise l'intervalle par deux : \(\lceil \log_2 1000 \rceil = 10\), puisque \(2^{10} = 1024\). C'est la recherche dichotomique appliquée à l'historique.
:::

::: quiz Quiz 2.3 — Bonne pratique
Lequel de ces appels est correct dans un bloc `except` d'une API ?

- [ ] `logger.error(f"échec pour {user.email} avec le mot de passe {mdp}")`
- [ ] `print("erreur", e)`
- [x] `logger.exception("échec de connexion", extra={"contexte": {"user_id": user.id, "request_id": rid}})`
- [ ] `logger.debug(str(e))`
  > `logger.exception` journalise au niveau ERROR **avec** la traceback, et le contexte utile passe par des champs structurés. La première option divulgue des données personnelles et un secret ; `print` n'a ni niveau ni destination contrôlée ; la dernière perd la traceback et risque d'être filtrée en production.
:::

::: exo Exercice 2 — Instrumenter un job de scoring
Voici un job nocturne qui « échoue parfois sans laisser de trace » :

```text
def job(clients, modele):
    resultats = []
    for c in clients:
        try:
            resultats.append((c["id"], modele.predict(c["features"])))
        except Exception:
            pass
    sauvegarder(resultats)
```

Réécris-le pour : (1) ne plus masquer les erreurs, (2) journaliser le contexte utile sans données personnelles, (3) donner un bilan, (4) échouer franchement si le taux d'erreur dépasse 1 %.
?? Voir la solution
```python
import logging

logger = logging.getLogger("scoring.nocturne")

class TauxErreurTropEleve(RuntimeError):
    pass

def job(clients, modele, sauvegarder, seuil_erreurs=0.01):
    resultats, erreurs = [], 0
    logger.info("Début du scoring : %d clients, modèle %s", len(clients), getattr(modele, "version", "?"))
    for c in clients:
        try:
            resultats.append((c["id"], modele.predict(c["features"])))
        except (KeyError, ValueError):                    # erreurs ATTENDUES sur une ligne de données
            erreurs += 1
            logger.warning("Client ignoré", exc_info=True, extra={"contexte": {"client_id": c.get("id")}})
        # toute autre exception (modèle absent, mémoire…) remonte : c'est un vrai incident
    taux = erreurs / max(len(clients), 1)
    logger.info("Fin du scoring : %d succès, %d erreurs (%.2f %%)", len(resultats), erreurs, 100 * taux)
    if taux > seuil_erreurs:
        raise TauxErreurTropEleve(f"{taux:.2%} d'erreurs (seuil {seuil_erreurs:.0%}) : sauvegarde annulée")
    sauvegarder(resultats)

class ModeleFactice:
    version = "churn-v3"
    def predict(self, f):
        if f is None:
            raise ValueError("features manquantes")
        return sum(f) / len(f)

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s %(message)s")
clients = [{"id": i, "features": [0.2, 0.4]} for i in range(199)] + [{"id": 999, "features": None}]
job(clients, ModeleFactice(), sauvegarder=lambda r: print(len(r), "scores sauvegardés"))
```

Choix importants : on capture seulement les exceptions **attendues** ligne par ligne ; on journalise l'**identifiant** du client, pas ses données ; un bilan chiffré permet d'alerter (métrique « taux d'erreur ») ; au-delà du seuil, le job **échoue** pour que l'orchestrateur (Airflow) le signale, au lieu d'écrire silencieusement des résultats incomplets.
:::

::: culture Repères
- **1980** : Eric Allman crée **syslog** pour Sendmail ; il est normalisé bien plus tard (RFC 5424, 2009). Les niveaux de gravité actuels en descendent.
- **2002** : le module `logging` arrive dans Python 2.3 (PEP 282), inspiré de **log4j** (Java). En décembre 2021, la faille **Log4Shell** (CVE-2021-44228) de log4j rappelle qu'une bibliothèque de logs qui **interprète** les messages est une surface d'attaque.
- **2005** : git introduit `git bisect`, qui reprend une idée déjà présente dans d'autres outils de gestion de versions.

Ressources : [HOWTO logging (Python)](https://docs.python.org/fr/3/howto/logging.html), [Logging cookbook](https://docs.python.org/fr/3/howto/logging-cookbook.html), [git bisect](https://git-scm.com/docs/git-bisect), [jq manual](https://jqlang.org/manual/), [The Twelve-Factor App : logs](https://12factor.net/fr/logs).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| logging | `getLogger(__name__)` partout, configuration une seule fois au point d'entrée ; niveaux DEBUG à CRITICAL, WARNING par défaut |
| Messages | `%s` différé plutôt que f-string, `logger.exception` dans un `except`, jamais de secret ni de donnée personnelle |
| Architecture | logger → handlers (destinations, seuils) → formatters ; `dictConfig` ; rotation ou sortie standard en conteneur |
| Structuré | une ligne JSON par événement, `request_id` pour corréler, requêtable avec `jq` |
| bisect | dichotomie sur l'historique, \(\lceil\log_2 n\rceil\) tests ; `git bisect run` avec un script (125 = passer) |
| Production | observer sans arrêter : journalctl, `kubectl logs --previous`, grep -C, jq ; rétablir d'abord, enquêter ensuite |

## 🔗 Voir aussi

- **Matière** : [[Cours/debogage/Index Débogage|Index Débogage & logs]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/debogage/md/0-methode-stack-traces-debogueur|Méthode, stack traces et débogueur]]
- **Liens** : [[Cours/observabilite/Index Observabilité|Observabilité]] · [[Cours/git/Index Git|Git]] · [[Cours/rgpd/Index RGPD|RGPD]] · [[Cours/regex/md/1-avance-outils|Regex en ligne de commande]]
