---
title: Design patterns — création et structure
subtitle: Factory, Builder, Singleton, Adapter, Decorator et Facade, en Python idiomatique et dans les bibliothèques data que tu utilises déjà.
domains: DATA, IA
tags: design patterns, Gang of Four, patrons de conception, Factory, fabrique, registre, Builder, interface fluide, Singleton, module, Adapter, adaptateur, Decorator, décorateur, functools.wraps, Facade, façade, composition, scikit-learn, pandas
niveau: Intermédiaire
duree: 75 min
objectifs: Expliquer ce qu'est un design pattern et ses limites ; implémenter une fabrique avec registre, un builder et l'équivalent Python d'un singleton ; adapter une interface incompatible ; distinguer le pattern Decorator du décorateur Python et écrire les deux ; simplifier un sous-système avec une façade ; reconnaître ces patterns dans scikit-learn, pandas et PyTorch.
---

::: goal Prérequis
- [[Cours/clean-code/Index Clean code|Clean code]] : SOLID (ouvert/fermé, inversion des dépendances).
- **Python orienté objet** : classes, `typing.Protocol`, fonctions de première classe, décorateurs.
:::

## 1. Qu'est-ce qu'un design pattern ?

Un **design pattern** (patron de conception) est une **solution éprouvée à un problème de conception récurrent**, décrite de façon assez générale pour être réutilisée dans des contextes variés. Ce n'est ni une bibliothèque ni un bout de code à copier : c'est un **vocabulaire** partagé. Dire « on passe par une fabrique » ou « c'est une stratégie » transmet une conception entière en un mot.

Le livre de référence, *Design Patterns* (1994), par Erich Gamma, Richard Helm, Ralph Johnson et John Vlissides (le « Gang of Four », GoF), décrit 23 patterns en trois familles :

| Famille | Question | Exemples |
| --- | --- | --- |
| **Création** | comment créer les objets ? | Factory Method, Abstract Factory, Builder, Singleton, Prototype |
| **Structure** | comment assembler les objets ? | Adapter, Decorator, Facade, Composite, Proxy |
| **Comportement** | comment les objets collaborent-ils ? | Strategy, Observer, Command, Iterator, Template Method, State |

::: warn Les patterns en Python
Beaucoup de patterns GoF compensent les limites de C++ et Java de 1994. En Python, les **fonctions de première classe**, les **modules**, le **typage structurel** (*duck typing*, `Protocol`) et les **décorateurs** rendent plusieurs patterns presque invisibles : une stratégie est souvent une simple fonction, un singleton un simple module. Appliquer les patterns « à la Java » produit du code inutilement lourd. On les utilise pour résoudre un **problème réel**, jamais pour cocher une case.
:::

## 2. Factory : déléguer la création

**Problème** : le code client doit créer un objet dont la classe dépend d'une configuration (« lire une source `csv`, `parquet` ou `postgres` »), sans connaître toutes les classes ni accumuler des `if/elif`.

```python
from typing import Protocol, Callable

class Source(Protocol):
    def lire(self) -> list[dict]: ...

_REGISTRE: dict[str, Callable[..., Source]] = {}

def source(nom: str):
    """Décorateur d'enregistrement : chaque classe s'inscrit elle-même dans la fabrique."""
    def inscrire(cls):
        _REGISTRE[nom] = cls
        return cls
    return inscrire

@source("csv")
class SourceCSV:
    def __init__(self, chemin, separateur=","):
        self.chemin, self.separateur = chemin, separateur
    def lire(self):
        return [{"origine": f"csv:{self.chemin}"}]

@source("postgres")
class SourcePostgres:
    def __init__(self, dsn, requete):
        self.dsn, self.requete = dsn, requete
    def lire(self):
        return [{"origine": f"pg:{self.requete}"}]

def creer_source(config: dict) -> Source:
    """La fabrique : la configuration choisit la classe, le client ne connaît que l'interface."""
    config = dict(config)
    type_ = config.pop("type")
    try:
        return _REGISTRE[type_](**config)
    except KeyError:
        raise ValueError(f"type de source inconnu : {type_!r} ; disponibles : {sorted(_REGISTRE)}") from None

for cfg in [{"type": "csv", "chemin": "ventes.csv"}, {"type": "postgres", "dsn": "…", "requete": "SELECT 1"}]:
    print(creer_source(cfg).lire())
```

Ajouter une source (`parquet`, `s3`) consiste à écrire une classe décorée : la fabrique et ses clients ne changent pas (principe **ouvert/fermé**). On retrouve ce mécanisme dans `pd.read_*`, dans `torch.optim` (on choisit l'optimiseur par configuration) ou dans les registres de modèles de Hugging Face (`AutoModel.from_pretrained` choisit la bonne classe d'après le fichier de configuration).

## 3. Builder : construire un objet complexe pas à pas

**Problème** : un objet a beaucoup de paramètres optionnels et des règles de cohérence (« si tu actives l'authentification, il faut un secret »). Un constructeur à 15 paramètres est illisible.

En Python, les **arguments nommés avec valeurs par défaut** et les `dataclass` règlent la plupart des cas. Le builder reste utile quand la construction se fait **par étapes** ou qu'il faut **valider l'ensemble** à la fin :

```python
from dataclasses import dataclass, field

@dataclass(frozen=True)
class Requete:
    table: str
    colonnes: tuple[str, ...]
    conditions: tuple[str, ...]
    limite: int | None

class ConstructeurRequete:
    def __init__(self, table):
        self._table, self._colonnes, self._conditions, self._limite = table, [], [], None

    def select(self, *colonnes):
        self._colonnes.extend(colonnes)
        return self                                  # interface fluide : on peut chaîner les appels

    def where(self, condition):
        self._conditions.append(condition)
        return self

    def limit(self, n):
        if n <= 0:
            raise ValueError("la limite doit être positive")
        self._limite = n
        return self

    def construire(self) -> Requete:
        return Requete(self._table, tuple(self._colonnes) or ("*",), tuple(self._conditions), self._limite)

def en_sql(r: Requete) -> str:
    sql = f"SELECT {', '.join(r.colonnes)} FROM {r.table}"
    if r.conditions:
        sql += " WHERE " + " AND ".join(r.conditions)
    return sql + (f" LIMIT {r.limite}" if r.limite else "")

r = ConstructeurRequete("ventes").select("client", "montant").where("pays = 'FR'").where("montant > 100").limit(10).construire()
print(en_sql(r))
```

L'**interface fluide** (méthodes qui renvoient `self`) est celle de nombreuses API data : les requêtes SQLAlchemy (`select(...).where(...).limit(...)`), `SparkSession.builder.appName(...).config(...).getOrCreate()`, ou les chaînes de méthodes pandas. (Pour du vrai SQL, les valeurs passent toujours par des **paramètres** liés, jamais par concaténation : voir [[Cours/securite-applicative/md/0-owasp-injections-web|injections SQL]].)

## 4. Singleton : une seule instance

**Intention** : garantir qu'une classe n'a qu'une instance (une configuration, un pool de connexions) et fournir un point d'accès global.

En Python, un **module** est déjà un singleton : il n'est exécuté qu'une fois, puis mis en cache dans `sys.modules`.

```python
# config.py — le module EST le singleton
# import os
# PARAMS = {"seuil": float(os.environ.get("SEUIL", "0.5"))}

# Si l'on a besoin d'un objet construit paresseusement, une fonction mise en cache suffit :
from functools import cache

class ClientModele:
    def __init__(self):
        print("chargement du modèle (coûteux)…")

@cache
def client_modele() -> ClientModele:
    return ClientModele()

a, b = client_modele(), client_modele()
print(a is b)              # True, et le modèle n'est chargé qu'une fois
```

::: warn Le singleton est souvent un anti-pattern
C'est un **état global déguisé** : il crée des dépendances cachées (une fonction qui appelle `client_modele()` en interne ne le montre pas dans sa signature), rend les tests difficiles (impossible de remplacer l'instance) et pose des problèmes en contexte multithread. Préférer créer l'objet **une fois** au point d'entrée et le **passer** à ceux qui en ont besoin (injection de dépendances, module suivant). Les dépendances de FastAPI (`Depends`) suivent exactement cette logique.
:::

## 5. Adapter : faire parler deux interfaces incompatibles

**Problème** : ton code attend une interface (`predire(lignes) -> list[float]`), mais une bibliothèque, un ancien service ou un modèle tiers en expose une autre.

```python
from typing import Protocol

class Predicteur(Protocol):
    def predire(self, lignes: list[dict]) -> list[float]: ...

class AncienScoreur:                              # code existant qu'on ne peut pas modifier
    def score_one(self, age, revenu):
        return min(1.0, age / 100 + revenu / 100_000)

class AdaptateurAncienScoreur:
    """Expose l'interface Predicteur en traduisant les appels vers AncienScoreur."""
    def __init__(self, ancien: AncienScoreur):
        self._ancien = ancien
    def predire(self, lignes):
        return [self._ancien.score_one(l["age"], l["revenu"]) for l in lignes]

def evaluer(modele: Predicteur, lignes):
    return sum(modele.predire(lignes)) / len(lignes)

print(evaluer(AdaptateurAncienScoreur(AncienScoreur()), [{"age": 40, "revenu": 30_000}, {"age": 20, "revenu": 10_000}]))
```

Exemples réels : les *wrappers* scikit-learn de XGBoost et LightGBM (`XGBClassifier`) adaptent ces bibliothèques à l'interface `fit`/`predict` ; un `Dataset` PyTorch adapte n'importe quelle source à l'interface `__len__`/`__getitem__` attendue par le `DataLoader`.

## 6. Decorator : ajouter un comportement sans modifier l'objet

Le **pattern Decorator** (GoF) **enveloppe** un objet dans un autre qui a la **même interface** et ajoute un comportement avant ou après la délégation : journalisation, cache, mesure de temps, réessais. Les enveloppes se **composent**.

```python
import time

class PredicteurJournalise:
    def __init__(self, interne):
        self._interne = interne
    def predire(self, lignes):
        debut = time.perf_counter()
        resultat = self._interne.predire(lignes)
        print(f"[log] {len(lignes)} prédictions en {(time.perf_counter() - debut) * 1e3:.2f} ms")
        return resultat

class PredicteurBorne:
    def __init__(self, interne, bas=0.0, haut=1.0):
        self._interne, self._bas, self._haut = interne, bas, haut
    def predire(self, lignes):
        return [min(self._haut, max(self._bas, p)) for p in self._interne.predire(lignes)]

class Brut:
    def predire(self, lignes):
        return [l["x"] * 0.6 for l in lignes]

modele = PredicteurJournalise(PredicteurBorne(Brut()))      # composition d'enveloppes
print(modele.predire([{"x": 0.5}, {"x": 3.0}]))             # [0.3, 1.0]
```

Le **décorateur Python** (`@…`) est un mécanisme du **langage** qui remplace une fonction par une fonction enveloppante. Il sert très souvent à implémenter ce pattern pour des fonctions :

```python
import functools, time

def reessayer(fois=3, exceptions=(ConnectionError,), attente=0.0):
    def decorateur(fonction):
        @functools.wraps(fonction)                     # conserve le nom et la docstring d'origine
        def enveloppe(*args, **kwargs):
            for tentative in range(1, fois + 1):
                try:
                    return fonction(*args, **kwargs)
                except exceptions:
                    if tentative == fois:
                        raise
                    time.sleep(attente)
        return enveloppe
    return decorateur

appels = {"n": 0}

@reessayer(fois=3)
def telecharger(url):
    """Télécharge un fichier (échoue deux fois, pour l'exemple)."""
    appels["n"] += 1
    if appels["n"] < 3:
        raise ConnectionError("timeout")
    return f"contenu de {url}"

print(telecharger("https://exemple.org/data.csv"), "après", appels["n"], "tentatives")
print(telecharger.__name__, "|", telecharger.__doc__)
```

Sans `functools.wraps`, la fonction décorée s'appellerait `enveloppe` et perdrait sa docstring, ce qui casse la documentation générée, les messages d'erreur et certains frameworks qui inspectent les signatures (FastAPI, pytest).

## 7. Facade : une porte d'entrée simple

**Problème** : un sous-système complexe (chargement, validation, features, modèle, post-traitement) oblige chaque client à connaître et à enchaîner correctement dix objets.

Une **façade** offre une interface simple pour les cas courants, sans empêcher l'accès aux détails pour les cas avancés.

```python
class Validateur:
    def verifier(self, ligne):
        if ligne.get("age") is None:
            raise ValueError("âge manquant")

class Features:
    def calculer(self, ligne):
        return [ligne["age"] / 100, ligne.get("nb_achats", 0) / 10]

class Modele:
    def proba(self, x):
        return round(0.2 + 0.5 * x[0] + 0.3 * x[1], 3)

class ServiceScoring:
    """Façade : une méthode, un résultat métier ; les sous-objets restent accessibles."""
    def __init__(self, validateur=None, features=None, modele=None, seuil=0.5):
        self.validateur = validateur or Validateur()
        self.features = features or Features()
        self.modele = modele or Modele()
        self.seuil = seuil

    def evaluer_client(self, ligne):
        self.validateur.verifier(ligne)
        p = self.modele.proba(self.features.calculer(ligne))
        return {"proba": p, "decision": "relancer" if p >= self.seuil else "rien"}

print(ServiceScoring().evaluer_client({"age": 45, "nb_achats": 7}))
```

`sklearn.pipeline.Pipeline`, `transformers.pipeline("sentiment-analysis")` ou `requests.get` sont des façades : une ligne pour le cas courant, et tout le sous-système derrière.

::: quiz Quiz 1.1 — Reconnaître le pattern
`XGBClassifier` expose `fit(X, y)` et `predict(X)` pour qu'XGBoost s'utilise comme n'importe quel estimateur scikit-learn (`GridSearchCV`, `Pipeline`). De quel pattern s'agit-il principalement ?

- [ ] Singleton
- [ ] Builder
- [x] Adapter
- [ ] Facade
  > XGBoost possède sa propre API (`xgb.train`, `DMatrix`). La classe `XGBClassifier` **traduit** l'interface attendue par scikit-learn vers cette API : c'est un adaptateur. Une façade simplifie un sous-système **pour ses clients**, sans viser la compatibilité avec une interface précise.
:::

::: quiz Quiz 1.2 — Décorateur
Que se passe-t-il si l'on oublie `@functools.wraps(fonction)` dans un décorateur ?

- [ ] La fonction décorée ne s'exécute plus
- [x] La fonction décorée prend le nom et la docstring de l'enveloppe (`enveloppe`, `None`) : documentation, débogage et outils d'introspection sont faussés
- [ ] Python lève une `SyntaxError`
- [ ] Le décorateur s'applique deux fois
  > `wraps` copie `__name__`, `__doc__`, `__module__`, `__qualname__` et ajoute `__wrapped__` (qui donne accès à la fonction d'origine, utilisé par `inspect.signature`). Le comportement reste correct sans `wraps`, mais tout ce qui inspecte la fonction se trompe.
:::

::: quiz Quiz 1.3 — Singleton
Pourquoi déconseille-t-on souvent un singleton « connexion à la base » appelé directement dans les fonctions métier ?

- [ ] Parce qu'une base ne supporte qu'une connexion
- [x] Parce que la dépendance est cachée : on ne peut pas facilement la remplacer par une doublure dans les tests ni utiliser deux bases différentes
- [ ] Parce que Python interdit les singletons
- [ ] Parce que c'est plus lent
  > La signature `calculer_ca(mois)` ne révèle pas qu'elle interroge une base. En injectant la connexion (`calculer_ca(depot, mois)`), on rend la dépendance explicite, remplaçable et testable.
:::

::: exo Exercice 1 — Une fabrique de modèles configurable
Écris une fabrique `creer_modele(config)` qui crée un modèle scikit-learn à partir d'un dictionnaire, par exemple `{"type": "foret", "n_estimators": 200}` ou `{"type": "logistique", "C": 0.5}`. Elle doit : utiliser un registre ; refuser un type inconnu avec un message utile ; refuser un hyperparamètre inconnu **avant** l'entraînement.
?? Voir la solution
```python
import inspect
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier

MODELES = {
    "foret": RandomForestClassifier,
    "logistique": LogisticRegression,
    "knn": KNeighborsClassifier,
}

def creer_modele(config: dict):
    config = dict(config)                               # ne pas modifier l'argument de l'appelant
    type_ = config.pop("type", None)
    if type_ not in MODELES:
        raise ValueError(f"type {type_!r} inconnu ; disponibles : {sorted(MODELES)}")
    classe = MODELES[type_]
    autorises = set(inspect.signature(classe).parameters)
    inconnus = set(config) - autorises
    if inconnus:                                        # échouer tôt : une faute de frappe ne passe pas en silence
        raise ValueError(f"hyperparamètres inconnus pour {type_} : {sorted(inconnus)}")
    return classe(**config)

print(creer_modele({"type": "foret", "n_estimators": 200, "random_state": 0}))
for mauvaise in ({"type": "svm"}, {"type": "logistique", "c": 0.5}):
    try:
        creer_modele(mauvaise)
    except ValueError as e:
        print("refusé :", e)
```

Points clés : la fabrique rend les expériences **pilotables par configuration** (fichier YAML, Hydra, MLflow) ; la validation des hyperparamètres repose sur la signature du constructeur (les estimateurs scikit-learn déclarent explicitement tous leurs paramètres). Une faute de frappe comme `c` au lieu de `C` lèverait de toute façon une `TypeError` à la construction ; le contrôle explicite produit simplement un message plus clair et listable. On copie aussi la configuration pour éviter l'effet de bord du `pop` sur le dictionnaire de l'appelant.
:::

::: culture Repères
- **1977** : l'architecte Christopher Alexander publie *A Pattern Language* (253 patterns d'urbanisme et d'architecture), qui inspire l'informatique. **1987** : Kent Beck et Ward Cunningham appliquent l'idée aux interfaces en Smalltalk.
- **1994** : *Design Patterns: Elements of Reusable Object-Oriented Software* (Gamma, Helm, Johnson, Vlissides). **1996** : Peter Norvig montre que 16 des 23 patterns deviennent invisibles ou plus simples dans les langages dynamiques (Lisp, Dylan).
- **2003** : PEP 318 introduit la syntaxe `@décorateur` dans Python 2.4.

Ressources : [Refactoring Guru : catalogue des patterns (FR)](https://refactoring.guru/fr/design-patterns/catalog), [Python Patterns Guide (Brandon Rhodes)](https://python-patterns.guide/), [Peter Norvig : Design Patterns in Dynamic Languages](https://norvig.com/design-patterns/), [PEP 318](https://peps.python.org/pep-0318/).
:::

## Synthèse

| Pattern | Problème | En Python / data |
| --- | --- | --- |
| Factory (+ registre) | choisir la classe à créer d'après une configuration | dict de classes, décorateur d'inscription ; `AutoModel`, `pd.read_*` |
| Builder | objet complexe, construit par étapes, à valider | arguments nommés, `dataclass` ; interface fluide (SQLAlchemy, Spark) |
| Singleton | une seule instance | un module, `functools.cache` ; souvent mieux : injection |
| Adapter | interface incompatible | `XGBClassifier`, `Dataset` PyTorch |
| Decorator | ajouter un comportement en enveloppant, de façon composable | classes enveloppantes ; `@décorateur` avec `functools.wraps` |
| Facade | sous-système complexe | `Pipeline`, `transformers.pipeline`, `requests.get` |

## 🔗 Voir aussi

- **Matière** : [[Cours/design-patterns/Index Design patterns|Index Design patterns]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/design-patterns/md/1-comportement-injection-antipatterns|Comportement, injection de dépendances et anti-patterns]]
- **Liens** : [[Cours/clean-code/Index Clean code|Clean code]] · [[Cours/architecture-logicielle/Index Architecture logicielle|Architecture logicielle]] · [[Cours/machine-learning/Index Machine Learning|Machine Learning]]
