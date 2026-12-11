---
title: Antisèche Clean code
subtitle: Nommage, fonctions, commentaires, code smells, refactoring, SOLID, DRY/KISS/YAGNI, gestion d'erreurs, EAFP/LBYL et outils — l'essentiel sur une page.
domains: DATA, IA
tags: clean code, lisibilité, nommage, fonction, effet de bord, clause de garde, commentaire, code smell, refactoring, test de caractérisation, SOLID, responsabilité unique, ouvert fermé, Liskov, ségrégation des interfaces, inversion des dépendances, DRY, KISS, YAGNI, exceptions, EAFP, LBYL, ruff, mypy, pre-commit
niveau: Révision express
---

Fiche de révision des deux modules : écrire du code lisible, puis appliquer les principes et outiller.

## Pourquoi

Le code est **lu bien plus souvent qu'écrit** ; la lisibilité réduit le **coût de modification**.

## Nommer

| Mauvais | Bon | Pourquoi |
| --- | --- | --- |
| `d` | `jours_depuis_inscription` | intention |
| `temps` | `duree_ms` | unité |
| `liste` | `clients_actifs` | contenu |
| `flag` | `est_valide`, `a_paye` | booléen = question |
| `traiter()` | `calculer_tva()` | verbe précis |

Longueur proportionnelle à la **portée** : `i` dans une boucle de 3 lignes, nom explicite pour une variable globale.

## Des fonctions qui font une seule chose

Un niveau d'abstraction, peu de paramètres, **pas d'effet de bord caché** ; séparer **E/S** et **calcul** (le calcul devient testable).

```python
def prix_ttc(prix_ht: float, taux_tva: float = 0.20) -> float:
    if prix_ht < 0:                                   # clause de garde : on sort tôt
        raise ValueError("prix négatif")
    return round(prix_ht * (1 + taux_tva), 2)

def remise_fidelite(nb_commandes: int) -> float:
    SEUIL_FIDELE, REMISE = 10, 0.05                   # pas de nombres magiques
    return REMISE if nb_commandes >= SEUIL_FIDELE else 0.0

print(prix_ttc(100), remise_fidelite(12))
```

## Commentaires

Expliquer le **pourquoi** (décision, contrainte, lien vers un ticket), pas le quoi : si le code a besoin d'un commentaire pour être compris, renommer ou extraire une fonction. Pas de code commenté laissé en place (Git s'en souvient).

## Code smells → refactorings

| Smell | Refactoring |
| --- | --- |
| fonction longue | extraire des fonctions |
| duplication | factoriser (après la **règle de trois**) |
| nombres magiques | constantes nommées |
| longue liste de paramètres | objet paramètre (`dataclass`) |
| `if` sur un type | polymorphisme, dictionnaire de stratégies |
| code mort | supprimer |

Refactoring = **comportement inchangé**, petits pas, **tests (de caractérisation) d'abord**, jamais mélangé avec un correctif.

## SOLID

| Principe | En une phrase |
| --- | --- |
| **S**ingle responsibility | une seule raison de changer |
| **O**pen/closed | étendre sans modifier le code existant |
| **L**iskov | un sous-type s'utilise partout où le type parent est attendu, sans surprise |
| **I**nterface segregation | de petites interfaces ciblées |
| **D**ependency inversion | dépendre d'abstractions **injectées** |

**DRY** : une connaissance, un seul endroit · **KISS** : le plus simple qui marche · **YAGNI** : pas de code spéculatif.

## Erreurs

Exceptions **spécifiques** et hiérarchie métier ; capturer **précisément** ; échouer tôt ; `raise ... from e` ; `with` pour les ressources ; ne pas renvoyer `None` comme code d'erreur.

```python
class ErreurDonnees(Exception): ...
class ColonneManquante(ErreurDonnees): ...

def verifier(colonnes, attendues):
    manquantes = set(attendues) - set(colonnes)
    if manquantes:
        raise ColonneManquante(f"colonnes manquantes : {sorted(manquantes)}")

try:
    verifier(["id", "date"], ["id", "date", "montant"])
except ErreurDonnees as e:
    print(type(e).__name__, "-", e)
```

**EAFP** (essayer puis gérer l'exception) pour les ressources externes, sans condition de course ; **LBYL** (vérifier avant) pour les validations explicites.

## Outils

`ruff format` + `ruff check` (formatage et lint), **mypy** ou pyright (types), **pre-commit** en local **et** en CI ; Rust : `rustfmt`, `clippy`.

::: quiz Auto-test — refactoring
Pendant un refactoring, tu remarques un bug. Que faire ?
- [ ] Le corriger dans le même commit
- [x] Terminer le refactoring à comportement constant, puis corriger le bug dans un commit séparé avec un test
- [ ] L'ignorer
> Mélanger les deux rend la revue et un éventuel retour arrière très difficiles.
:::

::: culture Ressources
- [Refactoring.guru](https://refactoring.guru/fr) · [PEP 8](https://peps.python.org/pep-0008/) · [Ruff](https://docs.astral.sh/ruff/) · [pre-commit](https://pre-commit.com/)
:::
