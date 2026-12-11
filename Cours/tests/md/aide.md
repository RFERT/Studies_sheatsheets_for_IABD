---
title: Antisèche Tests logiciels
subtitle: Pyramide des tests, pytest, fixtures, paramétrage, tests data, doubles de test, injection de dépendances, couverture, TDD et CI — l'essentiel sur une page.
domains: DATA, IA
tags: tests, pytest, assert, approx, raises, fixture, conftest, tmp_path, monkeypatch, parametrize, tests de données, mock, stub, fake, patch, injection de dépendances, couverture, TDD, CI
niveau: Révision express
---

Fiche de révision des deux modules : écrire des tests avec pytest, puis isoler les dépendances, mesurer et automatiser.

## Pourquoi et combien

Les tests détectent les **régressions**, permettent de **refactoriser** sans peur et documentent le comportement. En data, ils attrapent les bugs **silencieux** (jointure qui duplique, fuite de données).

**Pyramide** : beaucoup de tests **unitaires** rapides, quelques tests d'**intégration**, peu de tests **de bout en bout**.

## pytest : l'essentiel

```python
import pytest

def moyenne(valeurs):
    if not valeurs:
        raise ValueError("liste vide")
    return sum(valeurs) / len(valeurs)

def test_moyenne():
    assert moyenne([1, 2, 3]) == 2
    assert moyenne([0.1, 0.2]) == pytest.approx(0.15)   # flottants

def test_moyenne_vide():
    with pytest.raises(ValueError, match="vide"):
        moyenne([])

@pytest.mark.parametrize("entree, attendu", [([5], 5), ([1, 3], 2), ([-1, 1], 0)])
def test_moyenne_cas(entree, attendu):
    assert moyenne(entree) == attendu
```

`pytest -q` · `-k motif` · `-x` (arrêt au 1er échec) · `--lf` (relancer les échecs).

## Fixtures

```python
@pytest.fixture
def ventes():                                   # injectée par son NOM
    return [{"id": 1, "montant": 10.0}, {"id": 2, "montant": 5.0}]

def test_total(ventes):
    assert sum(v["montant"] for v in ventes) == 15

def test_ecriture(tmp_path):                    # dossier temporaire fourni par pytest
    f = tmp_path / "out.csv"
    f.write_text("a,b\n1,2\n")
    assert f.read_text().startswith("a,b")
```

Fixtures partagées dans `conftest.py`. `monkeypatch.setenv("CLE", "x")` pour l'environnement.

## Tester du code data / ML

- **Schéma** : colonnes, types, pas de `NaN` inattendus.
- **Invariants** : montants ≥ 0, identifiants uniques, nombre de lignes **après jointure**.
- **Absence de fuite** : dates d'entraînement < dates de test.
- **Propriétés** plutôt que valeurs exactes : prédictions dans [0, 1], modèle meilleur que la baseline, invariance à l'ordre des lignes.

## Doubles de test

| Double | Rôle |
| --- | --- |
| **stub** | renvoie une réponse préparée |
| **mock** | vérifie **comment** il a été appelé |
| **fake** | implémentation simplifiée qui marche (base en mémoire) |

```python
from unittest.mock import Mock

def prevision_du_jour(client_meteo, ville):      # dépendance INJECTÉE
    t = client_meteo.temperature(ville)
    return "chaud" if t >= 25 else "doux"

def test_prevision():
    meteo = Mock()
    meteo.temperature.return_value = 30          # side_effect=Exception(...) pour simuler une panne
    assert prevision_du_jour(meteo, "Lyon") == "chaud"
    meteo.temperature.assert_called_once_with("Lyon")

test_prevision()
```

::: warn
Sans injection, `patch("module_utilisateur.requests.get")` : on patche **là où le nom est utilisé**, pas là où il est défini. Mocker les **frontières** (réseau, horloge, disque), pas tout.
:::

## Couverture

`pytest --cov=src --cov-branch --cov-report=term-missing` : montre les lignes et branches **non exécutées**. 100 % de couverture **ne prouve pas** l'absence de bugs (assertions faibles, cas non imaginés).

## TDD

**Rouge** (un test qui échoue) → **vert** (le code minimal qui passe) → **refactor** (nettoyer, tests toujours verts). Idéal pour le code de production et la correction de bugs : d'abord un test qui reproduit le bug.

## Dans la CI

Les tests tournent **à chaque push / pull request** (voir le cours CI/CD) ; une PR qui casse un test ne se fusionne pas.

::: quiz Auto-test — doubles
On veut vérifier qu'une fonction a appelé l'API d'envoi d'e-mail exactement une fois avec la bonne adresse. Quel double ?
- [ ] un stub
- [x] un mock
- [ ] un fake
> Le mock enregistre les appels et permet `assert_called_once_with(...)`.
:::

::: culture Ressources
- [Documentation pytest](https://docs.pytest.org/) · [unittest.mock](https://docs.python.org/3/library/unittest.mock.html) · [pytest-cov](https://pytest-cov.readthedocs.io/) · [Martin Fowler : Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html)
:::
