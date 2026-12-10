---
title: Design patterns — comportement, injection de dépendances et anti-patterns
subtitle: Strategy, Observer, Command (et Template Method), injecter ses dépendances sans framework, et reconnaître les mauvaises solutions récurrentes.
domains: DATA, IA
tags: design patterns, Strategy, stratégie, Observer, observateur, événements, callbacks, Command, commande, annuler, file de tâches, Template Method, Iterator, générateurs, injection de dépendances, composition root, FastAPI Depends, anti-patterns, God object, golden hammer, spaghetti, copier-coller, patternite
niveau: Intermédiaire
duree: 75 min
objectifs: Implémenter Strategy avec des fonctions ou des objets ; découpler émetteurs et récepteurs avec Observer (callbacks d'entraînement) ; encapsuler des actions avec Command (historique, annulation, file de tâches) ; reconnaître Template Method et Iterator ; pratiquer l'injection de dépendances par le constructeur ; identifier et corriger les anti-patterns courants.
---

::: goal Prérequis
- [[Cours/design-patterns/md/0-creation-structure|Module 1]] : patterns de création et de structure.
- [[Cours/clean-code/md/1-solid-erreurs-outils|SOLID]] (ouvert/fermé, inversion des dépendances).
:::

## 1. Strategy : rendre un algorithme interchangeable

**Problème** : un traitement doit pouvoir utiliser plusieurs variantes d'un algorithme (imputation, métrique, règle de tarification), choisies à l'exécution, sans multiplier les `if`.

Le pattern définit une **famille d'algorithmes** derrière une interface commune. En Python, une stratégie est très souvent une simple **fonction** :

```python
import statistics

def imputer_moyenne(valeurs):
    connues = [v for v in valeurs if v is not None]
    m = statistics.fmean(connues)
    return [m if v is None else v for v in valeurs]

def imputer_mediane(valeurs):
    connues = [v for v in valeurs if v is not None]
    m = statistics.median(connues)
    return [m if v is None else v for v in valeurs]

def imputer_precedente(valeurs):
    resultat, derniere = [], None
    for v in valeurs:
        derniere = v if v is not None else derniere
        resultat.append(derniere)
    return resultat

STRATEGIES = {"moyenne": imputer_moyenne, "mediane": imputer_mediane, "ffill": imputer_precedente}

def nettoyer(valeurs, strategie="mediane"):
    return STRATEGIES[strategie](valeurs)          # le contexte délègue, sans connaître le détail

serie = [10, None, 12, 1000, None]
for nom in STRATEGIES:
    print(f"{nom:8}", nettoyer(serie, nom))
```

Le choix de la stratégie a des conséquences : la valeur aberrante 1000 tire la moyenne à 340,7, alors que la médiane impute 12. Rendre la stratégie **paramétrable** permet de comparer les variantes sans toucher au code de `nettoyer`.

On choisit une **classe** quand la stratégie a un **état** ou des paramètres (un seuil, un modèle entraîné). C'est exactement le rôle du paramètre `strategy` de `SimpleImputer` dans scikit-learn, du `criterion` d'un arbre de décision ou du `loss` d'un modèle : le cadre est le même, l'algorithme varie. `sorted(donnees, key=…)` est une stratégie sous forme de fonction.

## 2. Observer : prévenir sans connaître

**Problème** : quand un événement se produit (fin d'une époque d'entraînement, nouvelle commande), plusieurs composants doivent réagir (journaliser, sauvegarder, arrêter tôt, alerter), sans que l'émetteur les connaisse tous.

Le **sujet** tient une liste d'**observateurs** abonnés et les **notifie**. Ajouter un observateur ne modifie pas le sujet.

```python
class Entraineur:
    """Sujet : émet des événements pendant l'entraînement."""
    def __init__(self):
        self._abonnes = []
        self.arret_demande = False

    def abonner(self, observateur):
        self._abonnes.append(observateur)

    def _notifier(self, evenement, **donnees):
        for o in self._abonnes:
            methode = getattr(o, evenement, None)       # chaque observateur ne gère que ce qui l'intéresse
            if methode:
                methode(self, **donnees)

    def entrainer(self, pertes_validation):
        for epoque, perte in enumerate(pertes_validation, start=1):
            self._notifier("fin_epoque", epoque=epoque, perte=perte)
            if self.arret_demande:
                break
        self._notifier("fin_entrainement")

class Journal:
    def fin_epoque(self, sujet, epoque, perte):
        print(f"époque {epoque} : perte de validation = {perte:.3f}")

class ArretPrecoce:
    def __init__(self, patience=2):
        self.patience, self.meilleure, self.sans_progres = patience, float("inf"), 0
    def fin_epoque(self, sujet, epoque, perte):
        if perte < self.meilleure:
            self.meilleure, self.sans_progres = perte, 0
        else:
            self.sans_progres += 1
            if self.sans_progres >= self.patience:
                print(f"→ arrêt précoce à l'époque {epoque} (meilleure perte {self.meilleure:.3f})")
                sujet.arret_demande = True

class Resume:
    def fin_entrainement(self, sujet):
        print("entraînement terminé")

e = Entraineur()
for o in (Journal(), ArretPrecoce(patience=2), Resume()):
    e.abonner(o)
e.entrainer([0.90, 0.71, 0.65, 0.66, 0.67, 0.60])
```

C'est le mécanisme des **callbacks** de Keras (`EarlyStopping`, `ModelCheckpoint`) et de PyTorch Lightning, des *hooks* de PyTorch (`register_forward_hook`), des écouteurs d'événements du DOM (`addEventListener`, voir [[Cours/web/md/1-javascript-dom-fetch|Web]]) et, à l'échelle de l'architecture, du **pub/sub** avec Kafka (voir [[Cours/architecture-logicielle/md/1-communication-scalabilite|Architecture]]).

::: warn Les pièges d'Observer
- **Ordre implicite** : si un observateur dépend du travail d'un autre, l'ordre d'abonnement devient un contrat caché.
- **Exceptions** : un observateur qui plante peut empêcher la notification des suivants ; décider explicitement de la politique (isoler, journaliser, propager).
- **Fuites mémoire** : un observateur jamais désabonné reste référencé par le sujet (`weakref` peut aider).
- **Flux difficile à suivre** : « qui réagit à quoi ? » n'est plus lisible dans le code de l'émetteur. Documenter les événements.
:::

## 3. Command : des actions qui deviennent des objets

**Problème** : on veut **mettre en file**, **journaliser**, **rejouer** ou **annuler** des actions. Une action exécutée directement disparaît ; une action **encapsulée dans un objet** peut être stockée, transmise et inversée.

```python
from dataclasses import dataclass

@dataclass
class RenommerColonne:
    ancien: str
    nouveau: str
    def executer(self, df):
        df[self.nouveau] = df.pop(self.ancien)
    def annuler(self, df):
        df[self.ancien] = df.pop(self.nouveau)

@dataclass
class MultiplierColonne:
    colonne: str
    facteur: float
    def executer(self, df):
        df[self.colonne] = [v * self.facteur for v in df[self.colonne]]
    def annuler(self, df):
        df[self.colonne] = [v / self.facteur for v in df[self.colonne]]

class Editeur:
    def __init__(self, df):
        self.df, self.historique = df, []
    def appliquer(self, commande):
        commande.executer(self.df)
        self.historique.append(commande)              # l'historique EST la recette de transformation
    def annuler(self):
        self.historique.pop().annuler(self.df)

table = {"prix_cts": [1250, 799]}                   # dict de colonnes, pour rester sans dépendance
ed = Editeur(table)
ed.appliquer(RenommerColonne("prix_cts", "prix"))
ed.appliquer(MultiplierColonne("prix", 0.01))
print(table, "|", [type(c).__name__ for c in ed.historique])
ed.annuler()
print(table)
```

Usages réels : les **migrations** de base de données (Alembic : `upgrade`/`downgrade`), les tâches mises en **file** (Celery : une tâche est un message qui décrit l'action et ses arguments), les opérations Airflow, l'historique « annuler/rétablir » des éditeurs. Le **journal** des commandes permet aussi l'audit et la reproductibilité : c'est l'idée de l'*event sourcing*.

## 4. Template Method et Iterator

**Template Method** : une classe de base fixe le **squelette** d'un algorithme et laisse les sous-classes définir certaines étapes. Le `Dataset` de PyTorch (le `DataLoader` orchestre, tu écris `__getitem__`) ou `BaseEstimator` de scikit-learn (le cadre `fit`/`predict`, que tu remplis) en sont proches. En Python, on préfère souvent passer des **fonctions** (Strategy) plutôt que d'imposer un héritage.

**Iterator** : parcourir une collection sans exposer sa structure interne. Il est intégré au langage (`for`, `__iter__`, `__next__`) et les **générateurs** le rendent trivial, avec l'avantage de la **paresse** : les éléments sont produits à la demande, ce qui permet de traiter un fichier plus gros que la mémoire.

```python
def lots(iterable, taille):
    """Itérateur paresseux : produit des lots sans charger toute la source en mémoire."""
    lot = []
    for element in iterable:
        lot.append(element)
        if len(lot) == taille:
            yield lot
            lot = []
    if lot:
        yield lot

print(list(lots(range(7), 3)))     # [[0, 1, 2], [3, 4, 5], [6]]
```

(Python 3.12 fournit désormais `itertools.batched`, qui fait la même chose.)

## 5. Injection de dépendances

**Principe** : un objet ne **crée** pas ses dépendances (base, client HTTP, modèle, horloge) ; il les **reçoit**, généralement par son **constructeur**. C'est la mise en pratique de l'inversion des dépendances (le D de SOLID).

```python
import datetime as dt
from typing import Callable

class ServiceRelance:
    def __init__(self, depot, notifieur, maintenant: Callable[[], dt.datetime] = dt.datetime.now):
        self.depot, self.notifieur, self.maintenant = depot, notifieur, maintenant   # tout est injecté, même l'horloge

    def relancer_inactifs(self, jours=30):
        limite = self.maintenant() - dt.timedelta(days=jours)
        cibles = [c for c in self.depot.clients() if c["dernier_achat"] < limite]
        for c in cibles:
            self.notifieur.envoyer(c["email"], "Vous nous manquez !")
        return len(cibles)

# Test : on injecte des doublures et une horloge FIXE (sinon le test dépend de la date du jour)
class DepotFaux:
    def clients(self):
        return [{"email": "a@x.fr", "dernier_achat": dt.datetime(2026, 1, 1)},
                {"email": "b@x.fr", "dernier_achat": dt.datetime(2026, 3, 10)}]

class NotifieurEspion:
    def __init__(self): self.envois = []
    def envoyer(self, a, msg): self.envois.append(a)

espion = NotifieurEspion()
service = ServiceRelance(DepotFaux(), espion, maintenant=lambda: dt.datetime(2026, 3, 15))
print(service.relancer_inactifs(), espion.envois)    # 1 ['a@x.fr']
```

L'**assemblage** des vraies dépendances se fait **à un seul endroit**, au démarrage de l'application (la *composition root*) : `main()`, la fonction `create_app()` d'une API, ou le début d'un DAG. Python n'a généralement pas besoin d'un framework d'injection. FastAPI en intègre un, léger : `def route(depot: Depot = Depends(get_depot))`, et les tests remplacent `get_depot` grâce à `app.dependency_overrides`.

## 6. Anti-patterns

Un **anti-pattern** est une solution **récurrente** qui semble bonne mais produit plus de problèmes qu'elle n'en résout.

| Anti-pattern | Symptôme | Remède |
| --- | --- | --- |
| **God object** | une classe `Manager` ou `Utils` de 3 000 lignes qui fait tout | découper par responsabilité (S de SOLID) |
| **Code spaghetti** | flux de contrôle enchevêtré, variables globales, notebook de 200 cellules | fonctions pures, modules, tests |
| **Copier-coller** | la même logique dupliquée avec de petites variations | extraire une fonction ou une stratégie (règle de trois) |
| **Marteau doré** (*golden hammer*) | « tout se fait en Spark », « tout est un microservice », « tout est un LLM » | choisir l'outil d'après le problème et le volume |
| **Patternite** | une fabrique abstraite de stratégies de singletons pour lire un CSV | KISS et YAGNI : le pattern doit résoudre un problème réel |
| **Chaînes magiques** | `if statut == "actf"` (faute de frappe silencieuse) | constantes ou `enum.Enum` |
| **Lava flow** | code mort que personne n'ose supprimer (« on ne sait jamais ») | tests, puis suppression : Git garde l'historique |
| **Optimisation prématurée** | code illisible pour un gain non mesuré | mesurer d'abord (voir [[Cours/performance/Index Performance|Performance]]) |
| **Dépendances circulaires** | `a` importe `b` qui importe `a` | extraire la partie commune, inverser une dépendance |
| **Cargo cult** | reproduire une pratique sans en comprendre la raison (`random_state=42` partout, `sleep(5)` « parce que ça marche ») | comprendre le pourquoi, ou supprimer |

::: quiz Quiz 2.1 — Reconnaître le pattern
Le callback `EarlyStopping` de Keras, passé à `model.fit(callbacks=[...])`, est appelé à la fin de chaque époque et peut interrompre l'entraînement. Quel pattern ?

- [ ] Strategy
- [x] Observer
- [ ] Command
- [ ] Facade
  > La boucle d'entraînement (le sujet) **notifie** les callbacks abonnés à des événements (`on_epoch_end`), sans connaître leur nature. On peut en ajouter sans modifier `fit`.
:::

::: quiz Quiz 2.2 — Strategy en Python
Quelle est la façon la plus idiomatique de passer une stratégie de tri à `sorted` ?

- [ ] Créer une classe abstraite `StrategieTri` et une sous-classe par critère
- [x] Passer une fonction : `sorted(clients, key=lambda c: c["ca"], reverse=True)`
- [ ] Modifier la fonction `sorted` de la bibliothèque standard
- [ ] Utiliser un singleton global de configuration
  > En Python, les fonctions sont des objets de première classe : une stratégie sans état est simplement une fonction. La hiérarchie de classes est la traduction Java du même pattern, ici inutilement lourde.
:::

::: quiz Quiz 2.3 — Injection de dépendances
Pourquoi injecter une fonction `maintenant` plutôt qu'appeler directement `datetime.now()` dans `relancer_inactifs` ?

- [ ] Pour accélérer l'exécution
- [x] Pour rendre le résultat déterministe dans les tests : sinon le test réussirait ou échouerait selon la date du jour
- [ ] Parce que `datetime.now()` est obsolète
- [ ] Parce que Python interdit d'appeler `now` dans une méthode
  > L'horloge est une dépendance **externe** comme une autre. L'injecter permet de figer le temps dans les tests. Des bibliothèques comme `freezegun` ou `time-machine` le font par monkey-patching, mais l'injection rend la dépendance explicite.
:::

::: exo Exercice 2 — Refactoriser un pipeline de validation
Ce validateur grossit à chaque nouvelle règle et ne peut pas être testé règle par règle :

```text
def valider(ligne, pays_autorises):
    erreurs = []
    if ligne.get("email") is None or "@" not in ligne["email"]:
        erreurs.append("email invalide")
    if not (0 <= ligne.get("age", -1) <= 120):
        erreurs.append("âge hors bornes")
    if ligne.get("pays") not in pays_autorises:
        erreurs.append("pays non autorisé")
    # ... 25 autres règles
    print(f"{len(erreurs)} erreurs")      # effet de bord
    return erreurs
```

Propose une conception où chaque règle est une stratégie indépendante, où le résultat est un objet exploitable, et où un observateur optionnel reçoit les erreurs (pour des métriques, par exemple).
?? Voir la solution
```python
from dataclasses import dataclass
from typing import Callable, Iterable

Regle = Callable[[dict], str | None]        # une règle renvoie un message d'erreur, ou None si tout va bien

def email_valide(ligne):
    email = ligne.get("email")
    return None if email and "@" in email else "email invalide"

def age_dans_bornes(ligne, mini=0, maxi=120):
    age = ligne.get("age")
    return None if isinstance(age, (int, float)) and mini <= age <= maxi else "âge hors bornes"

def pays_parmi(autorises: set[str]) -> Regle:     # fabrique de règle paramétrée (fermeture)
    def regle(ligne):
        return None if ligne.get("pays") in autorises else "pays non autorisé"
    return regle

@dataclass(frozen=True)
class Rapport:
    ligne: dict
    erreurs: tuple[str, ...]
    @property
    def valide(self):
        return not self.erreurs

class Validateur:
    def __init__(self, regles: Iterable[Regle], observateurs=()):
        self.regles, self.observateurs = list(regles), list(observateurs)

    def valider(self, ligne) -> Rapport:
        erreurs = tuple(msg for regle in self.regles if (msg := regle(ligne)))
        rapport = Rapport(ligne, erreurs)
        for obs in self.observateurs:               # aucun print ici : les réactions sont externes
            obs(rapport)
        return rapport

compteur = {}
def compter_erreurs(rapport):
    for e in rapport.erreurs:
        compteur[e] = compteur.get(e, 0) + 1

v = Validateur([email_valide, age_dans_bornes, pays_parmi({"FR", "BE"})], observateurs=[compter_erreurs])
lignes = [{"email": "a@x.fr", "age": 30, "pays": "FR"}, {"email": "bx.fr", "age": 150, "pays": "DE"}, {"age": 20, "pays": "BE"}]
rapports = [v.valider(l) for l in lignes]
print([r.valide for r in rapports], compteur)

# Chaque règle se teste isolément, sans le reste du système :
assert email_valide({"email": "x"}) == "email invalide" and email_valide({"email": "x@y"}) is None
```

On combine **Strategy** (chaque règle est une fonction interchangeable), **Factory** (`pays_parmi` fabrique une règle configurée), **Observer** (des réactions branchées de l'extérieur) et l'**injection** (règles et observateurs passés au constructeur). Ajouter une règle ne modifie plus `Validateur` : il suffit d'ajouter une fonction à la liste. Des bibliothèques comme Pandera ou Great Expectations reposent sur la même idée pour valider des DataFrames.
:::

::: culture Repères
- **1994** : le Gang of Four classe Strategy, Observer et Command parmi les patterns de comportement. Observer s'inspire du modèle MVC de Smalltalk (Trygve Reenskaug, fin des années 1970).
- **1995** : Andrew Koenig forge le terme d'« anti-pattern » ; **1998** : William Brown et ses coauteurs publient *AntiPatterns*.
- **2004** : Martin Fowler publie *Inversion of Control Containers and the Dependency Injection pattern*, qui popularise le terme « injection de dépendances ».

Ressources : [Refactoring Guru : patterns de comportement](https://refactoring.guru/fr/design-patterns/behavioral-patterns), [Martin Fowler : Dependency Injection](https://martinfowler.com/articles/injection.html), [FastAPI : dépendances](https://fastapi.tiangolo.com/fr/tutorial/dependencies/), [Keras : callbacks](https://keras.io/api/callbacks/), [Python Patterns Guide](https://python-patterns.guide/).
:::

## Synthèse

| Pattern | Problème | En Python / data |
| --- | --- | --- |
| Strategy | algorithme interchangeable | une fonction (ou une classe si état) ; `key=`, `SimpleImputer(strategy=…)` |
| Observer | notifier des abonnés inconnus de l'émetteur | callbacks Keras/Lightning, hooks PyTorch, `addEventListener`, pub/sub |
| Command | action stockable, annulable, rejouable | migrations Alembic, tâches Celery, historique, event sourcing |
| Template Method / Iterator | squelette fixe, étapes variables / parcours | `Dataset` PyTorch ; générateurs, `itertools.batched` |
| Injection | dépendances reçues, pas créées | constructeur, composition root, `Depends` de FastAPI ; horloge injectée |
| Anti-patterns | fausses bonnes solutions | God object, copier-coller, marteau doré, patternite, chaînes magiques, cargo cult |

## 🔗 Voir aussi

- **Matière** : [[Cours/design-patterns/Index Design patterns|Index Design patterns]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/design-patterns/md/0-creation-structure|Création et structure]]
- **Liens** : [[Cours/clean-code/Index Clean code|Clean code]] · [[Cours/deep-learning/Index Deep Learning|Deep Learning]] · [[Cours/tests/Index Tests|Tests]] · [[Cours/api/Index API|API (FastAPI)]]
