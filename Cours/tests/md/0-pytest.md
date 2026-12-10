---
title: Tester avec pytest
subtitle: Pourquoi et quoi tester, puis écrire des tests lisibles et rapides avec assertions, fixtures et paramétrage — y compris pour du code data.
domains: DATA, IA
tags: tests, pyramide des tests, pytest, assert, fixture, parametrize, tests de données, pandas, couverture
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Situer tests unitaires, d'intégration et de bout en bout ; écrire des tests pytest clairs (Arrange-Act-Assert) ; tester les exceptions et les flottants ; factoriser avec des fixtures ; multiplier les cas avec parametrize ; tester des fonctions de traitement de données.
---

::: goal Ce que tu sauras faire à la fin
- Écrire en quelques minutes les tests d'une fonction de nettoyage de données.
- Couvrir dix cas limites avec un seul test paramétré.
- Lancer, filtrer et lire le résultat de `pytest`.
:::

## 1. Pourquoi tester ?

- **Détecter les régressions** : une modification casse un comportement qui marchait — le test le signale immédiatement, pas un utilisateur trois semaines plus tard.
- **Oser modifier** le code (refactoriser, optimiser) en sachant qu'un filet existe.
- **Documenter** : un test montre comment une fonction s'utilise et ce qu'elle garantit.
- En data, les bugs sont souvent **silencieux** : pas d'exception, juste des chiffres faux (une jointure qui duplique des lignes, une unité mal convertie). Seuls des tests les attrapent.

### La pyramide des tests

```text
            ▲  peu nombreux, lents, fragiles
           ╱ ╲        Bout en bout (E2E) : le système complet comme un utilisateur
          ╱───╲
         ╱     ╲      Intégration : plusieurs composants réels ensemble (API + base)
        ╱───────╲
       ╱         ╲    Unitaires : une fonction isolée, en millisecondes
      ╱───────────╲
            ▼  très nombreux, rapides, précis
```

| Niveau | Teste | Vitesse | Quand il échoue, on sait… |
|---|---|---|---|
| Unitaire | une fonction, une classe | ms | exactement où est le problème |
| Intégration | des composants ensemble (vraie base, vrai fichier) | s | qu'un assemblage ne marche pas |
| Bout en bout | un parcours complet | s à min | que quelque chose ne marche pas |

## 2. Premiers tests avec pytest

```python
# src/prix.py
def prix_ttc(prix_ht: float, taux: float = 0.20) -> float:
    if prix_ht < 0:
        raise ValueError("prix négatif")
    return round(prix_ht * (1 + taux), 2)
```

```python
# tests/test_prix.py
import pytest
from src.prix import prix_ttc

def test_prix_ttc_taux_par_defaut():
    assert prix_ttc(100) == 120.0

def test_prix_ttc_taux_reduit():
    assert prix_ttc(10, taux=0.055) == 10.55

def test_prix_negatif_refuse():
    with pytest.raises(ValueError, match="négatif"):
        prix_ttc(-1)
```

```bash
pytest                 # découvre tests/test_*.py et les fonctions test_*
pytest -q              # sortie compacte
pytest -k "negatif"    # seulement les tests dont le nom contient "negatif"
pytest -x              # s'arrêter au premier échec
pytest --lf            # relancer seulement ceux qui ont échoué la dernière fois
```

- Un test est une fonction `test_…` qui contient des `assert` ordinaires : en cas d'échec, pytest **affiche les valeurs** comparées.
- Nommer le test d'après le **comportement** attendu (`test_prix_negatif_refuse`), pas d'après la fonction.

::: tip Le schéma Arrange – Act – Assert
1. **Arrange** : préparer les données.
2. **Act** : appeler le code testé (une seule action).
3. **Assert** : vérifier le résultat.
Un test = un comportement. S'il faut un « et » pour décrire le test, c'est souvent deux tests.
:::

::: warn Comparer des flottants
`0.1 + 0.2 == 0.3` est **faux** en Python (représentation binaire des flottants). Utiliser `pytest.approx` : `assert 0.1 + 0.2 == pytest.approx(0.3)`. Pour des tableaux NumPy : `np.testing.assert_allclose`.
:::

## 3. Fixtures : préparer des données réutilisables

Une **fixture** fournit à un test ce dont il a besoin (données, fichier temporaire, connexion). pytest l'injecte d'après le **nom du paramètre**.

```python
# tests/conftest.py — fixtures partagées par tous les fichiers de tests
import pandas as pd
import pytest

@pytest.fixture
def ventes():
    return pd.DataFrame({
        "magasin": ["Lyon", "Lyon", "Paris", None],
        "montant": [120.0, -5.0, 80.0, 40.0],
    })
```

```python
# src/nettoyage.py
import pandas as pd

def nettoyer(df: pd.DataFrame) -> pd.DataFrame:
    """Supprime les montants négatifs et les magasins manquants."""
    return df[(df["montant"] >= 0) & df["magasin"].notna()].reset_index(drop=True)

def ca_par_magasin(df: pd.DataFrame) -> pd.Series:
    return df.groupby("magasin")["montant"].sum()
```

```python
# tests/test_nettoyage.py
from src.nettoyage import nettoyer, ca_par_magasin

def test_nettoyer_retire_les_montants_negatifs(ventes):
    propre = nettoyer(ventes)
    assert (propre["montant"] >= 0).all()

def test_nettoyer_retire_les_magasins_manquants(ventes):
    assert nettoyer(ventes)["magasin"].notna().all()

def test_nettoyer_ne_modifie_pas_l_entree(ventes):
    avant = ventes.copy()
    nettoyer(ventes)
    assert ventes.equals(avant)                  # pas d'effet de bord

def test_ca_par_magasin(ventes):
    ca = ca_par_magasin(nettoyer(ventes))
    assert ca.to_dict() == {"Lyon": 120.0, "Paris": 80.0}
```

| Fixture intégrée | Fournit |
|---|---|
| `tmp_path` | un dossier temporaire propre (pour tester l'écriture de fichiers) |
| `monkeypatch` | modifier temporairement une variable d'environnement, un attribut |
| `capsys` | capturer ce qui est affiché |

```python
def test_export_csv(tmp_path, ventes):
    chemin = tmp_path / "sortie.csv"
    nettoyer(ventes).to_csv(chemin, index=False)
    assert chemin.read_text().splitlines()[0] == "magasin,montant"
```

::: quiz Quiz 1.1 — Fixtures
Comment un test reçoit-il la fixture `ventes` définie dans `conftest.py` ?
- [ ] Il faut l'importer : `from conftest import ventes`
- [x] Il suffit de déclarer un paramètre nommé `ventes` : pytest appelle la fixture et injecte son résultat
- [ ] Il faut appeler `ventes()` au début du test
> pytest relie les paramètres des tests aux fixtures par leur nom. conftest.py est découvert automatiquement : ne pas l'importer. Chaque test reçoit un résultat neuf (portée « function » par défaut), donc les tests ne s'influencent pas.
:::

## 4. Paramétrer : un test, plusieurs cas

```python
import pytest
from src.prix import prix_ttc

@pytest.mark.parametrize("ht, taux, attendu", [
    (100, 0.20, 120.0),
    (0, 0.20, 0.0),
    (10, 0.055, 10.55),
    (19.99, 0.20, 23.99),
])
def test_prix_ttc(ht, taux, attendu):
    assert prix_ttc(ht, taux) == pytest.approx(attendu)
```

Chaque ligne devient un test indépendant dans le rapport ; ajouter un cas limite (zéro, très grand, arrondi) coûte une ligne.

## 5. Tester du code data et ML

| Ce qu'on teste | Exemple d'assertion |
|---|---|
| **Schéma** | colonnes attendues, types, pas de doublons sur la clé |
| **Invariants** | montants ≥ 0, probabilités dans [0, 1] et somme à 1 par ligne |
| **Taille** | une jointure n'a pas multiplié les lignes |
| **Pas de fuite** | le scaler est ajusté sur le train seulement (moyennes différentes de celles du test) |
| **Déterminisme** | même graine → même résultat |
| **Comportement minimal du modèle** | sur un jeu jouet séparable, précision > 0,9 ; prédire ne plante pas sur une ligne avec valeur manquante |

```python
def test_jointure_ne_duplique_pas(commandes, clients):
    res = commandes.merge(clients, on="client_id", how="left", validate="many_to_one")
    assert len(res) == len(commandes)
```

::: warn Ne pas tester l'aléatoire en dur
Un test qui vérifie « la précision vaut exactement 0,8734 » casse à chaque changement de version de bibliothèque. Tester des **propriétés** (« > 0,9 sur un jeu facile », « mêmes prédictions avec la même graine ») plutôt que des valeurs exactes.
:::

::: exo Exercice 1 — Écrire les tests
Écris des tests pour `normaliser_code_postal(cp: str) -> str`, qui doit : supprimer les espaces, compléter à gauche par des zéros jusqu'à 5 chiffres (`"6900"` → `"06900"`), et lever `ValueError` si le résultat ne contient pas exactement 5 chiffres. Utilise `parametrize`.
?? Voir la solution
```python
import pytest
from src.adresses import normaliser_code_postal

@pytest.mark.parametrize("entree, attendu", [
    ("69007", "69007"),
    (" 69007 ", "69007"),
    ("6900", "06900"),
    ("75 001", "75001"),
])
def test_normaliser_code_postal_valide(entree, attendu):
    assert normaliser_code_postal(entree) == attendu

@pytest.mark.parametrize("entree", ["", "123456", "69A07", "abcde"])
def test_normaliser_code_postal_invalide(entree):
    with pytest.raises(ValueError):
        normaliser_code_postal(entree)
```
Une implémentation possible : `cp = cp.replace(" ", "").zfill(5)` puis `if len(cp) != 5 or not cp.isdigit(): raise ValueError(...)`. Le cas `""` devient `"00000"` avec `zfill` : décider si c'est valide est une **question de spécification** que le test oblige à trancher (ici : refuser, donc tester la chaîne vide avant `zfill`).
:::

::: exo Exercice 2 — Trouver le bug grâce à un test
```python
def taux_conversion(visites: int, achats: int) -> float:
    return achats / visites * 100
```
Propose trois tests qui révèlent des problèmes de cette fonction, et la correction.
?? Voir la solution
1. `taux_conversion(0, 0)` → `ZeroDivisionError` : décider du comportement (renvoyer 0.0 ou lever une erreur explicite).
2. `taux_conversion(10, 20)` → 200 % : des achats supérieurs aux visites indiquent des données incohérentes → `ValueError`.
3. `taux_conversion(-5, 1)` → valeur négative absurde → `ValueError`.
Et un test du cas nominal avec `pytest.approx` (`taux_conversion(3, 1) == pytest.approx(33.333, rel=1e-3)`).
```python
def taux_conversion(visites: int, achats: int) -> float:
    if visites < 0 or achats < 0 or achats > visites:
        raise ValueError("valeurs incohérentes")
    return 0.0 if visites == 0 else achats / visites * 100
```
:::

::: culture Culture & histoire
- **1994–1997** — Kent Beck écrit **SUnit** pour Smalltalk, puis **JUnit** avec Erich Gamma : la famille « xUnit » des frameworks de tests est née.
- **2004** — Holger Krekel crée **pytest**, qui s'impose dans l'écosystème Python grâce aux `assert` simples et aux fixtures.
- **2009** — Mike Cohn popularise la **pyramide des tests** dans *Succeeding with Agile*.
- Le terme *bug* est souvent associé à Grace Hopper, dont l'équipe retrouva en 1947 un papillon de nuit coincé dans un relais du Harvard Mark II — même si le mot était déjà employé par les ingénieurs bien avant.
- [Documentation pytest](https://docs.pytest.org/)
- [Great Expectations / Pandera (tests de données)](https://pandera.readthedocs.io/)
:::

## Synthèse

::: note À retenir
- Les tests détectent les régressions, permettent de refactoriser et documentent ; en data, ils attrapent les bugs silencieux.
- Pyramide : beaucoup d'unitaires rapides, quelques intégrations, peu de bout en bout.
- pytest : fonctions `test_*`, `assert` simple, `pytest.raises`, `pytest.approx` pour les flottants.
- **Fixtures** (`conftest.py`, `tmp_path`, `monkeypatch`) injectées par nom ; **parametrize** pour les cas multiples.
- Code data : schémas, invariants, tailles après jointure, absence de fuite, propriétés plutôt que valeurs exactes.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/tests/Index Tests|Index Tests]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/tests/md/1-mocks-couverture-tdd|Mocks, couverture et TDD]]
- **Tester une API** : [[Cours/api/md/1-fastapi-ml|FastAPI — de la route au modèle de ML en production]]
