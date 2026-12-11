---
title: Antisèche Design patterns
subtitle: Factory, Builder, Singleton, Adapter, Decorator, Facade, Strategy, Observer, Command, Template Method, Iterator, injection de dépendances et anti-patterns — l'essentiel sur une page.
domains: DATA, IA
tags: design patterns, Gang of Four, création, structure, comportement, Factory, registre, Builder, Singleton, Adapter, Decorator, Facade, Strategy, Observer, callbacks, Command, Template Method, Iterator, générateur, injection de dépendances, composition root, anti-patterns, God object, patternite
niveau: Révision express
---

Fiche de révision des deux modules : patterns de création et de structure, puis de comportement, injection et anti-patterns.

## Qu'est-ce qu'un pattern ?

Une **solution nommée à un problème récurrent** de conception (Gamma, Helm, Johnson, Vlissides, 1994). En Python, beaucoup se réduisent à une **fonction**, un **dict** ou un **décorateur**. Partir du **problème**, jamais du pattern.

## Création et structure

| Pattern | Problème | En Python / data |
| --- | --- | --- |
| **Factory** (+ registre) | choisir la classe à créer d'après une config | dict de classes ; `AutoModel.from_pretrained`, `pd.read_*` |
| **Builder** | objet complexe construit par étapes puis validé | arguments nommés, `dataclass` ; interface fluide (Spark, SQLAlchemy) |
| **Singleton** | une seule instance | un **module** suffit, ou `functools.cache` ; souvent mieux : injection |
| **Adapter** | interface incompatible | `XGBClassifier` compatible scikit-learn, `Dataset` PyTorch |
| **Decorator** | ajouter un comportement en enveloppant | `@decorateur` avec `functools.wraps` |
| **Facade** | sous-système complexe | `Pipeline`, `transformers.pipeline`, `requests.get` |

```python
import functools, time

REGISTRE = {}
def modele(nom):                                # Factory par registre
    def inscrire(cls):
        REGISTRE[nom] = cls
        return cls
    return inscrire

@modele("moyenne")
class Moyenne:
    def predire(self, x): return sum(x) / len(x)

@modele("max")
class Maximum:
    def predire(self, x): return max(x)

def chronometre(f):                             # Decorator
    @functools.wraps(f)
    def enveloppe(*a, **k):
        t = time.perf_counter()
        r = f(*a, **k)
        print(f"{f.__name__} : {(time.perf_counter() - t) * 1e6:.0f} µs")
        return r
    return enveloppe

@chronometre
def creer(config): return REGISTRE[config["type"]]()

print(creer({"type": "moyenne"}).predire([1, 2, 3]), creer.__name__)
```

## Comportement

| Pattern | Problème | En Python / data |
| --- | --- | --- |
| **Strategy** | algorithme interchangeable | passer une **fonction** (`key=`), `SimpleImputer(strategy=…)` |
| **Observer** | prévenir des abonnés inconnus | callbacks Keras/Lightning, hooks PyTorch, pub/sub |
| **Command** | action stockable, annulable, rejouable | migrations Alembic, tâches Celery, historique d'annulation |
| **Template Method** | squelette fixe, étapes variables | `Dataset` (`__len__`, `__getitem__`), `fit`/`transform` |
| **Iterator** | parcourir sans exposer la structure | générateurs (`yield`), `itertools.batched` |

```python
from typing import Callable

class Entraineur:                               # Observer
    def __init__(self): self.abonnes: list[Callable[[int, float], None]] = []
    def abonner(self, f): self.abonnes.append(f)
    def entrainer(self):
        for epoque, perte in enumerate([0.9, 0.5, 0.31], start=1):
            for f in self.abonnes: f(epoque, perte)

e = Entraineur()
e.abonner(lambda ep, p: print(f"époque {ep} : perte {p}"))
e.abonner(lambda ep, p: p < 0.4 and print("  → seuil atteint, on pourrait arrêter"))
e.entrainer()
```

## Injection de dépendances

Un objet **reçoit** ses dépendances (constructeur, paramètre) au lieu de les créer → testable, configurable. Tout est assemblé à un seul endroit (*composition root*) ; FastAPI : `Depends`. Injecter aussi l'**horloge** pour tester le code qui dépend du temps.

## Anti-patterns

**God object** (une classe qui fait tout) · copier-coller · **marteau doré** (le même outil pour tout) · **patternite** (patterns sans besoin) · chaînes magiques · *cargo cult* (copier sans comprendre) · Singleton global caché.

::: quiz Auto-test — Strategy
En Python, la façon la plus simple d'implémenter Strategy pour un critère de tri est…
- [ ] une hiérarchie de classes abstraites
- [x] passer une fonction en paramètre (`sorted(clients, key=lambda c: c.ca)`)
- [ ] un Singleton
> Les fonctions sont des objets de première classe ; une classe ne se justifie que si la stratégie a un état ou plusieurs méthodes.
:::

::: culture Ressources
- [Refactoring.guru : design patterns](https://refactoring.guru/fr/design-patterns) · [Python Patterns Guide (B. Rhodes)](https://python-patterns.guide/) · [Martin Fowler : Inversion of Control](https://martinfowler.com/articles/injection.html)
:::
