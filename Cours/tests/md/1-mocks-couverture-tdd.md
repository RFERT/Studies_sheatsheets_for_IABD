---
title: Mocks, couverture et TDD
subtitle: Isoler le code de ses dépendances (API, base, horloge), mesurer ce que les tests couvrent vraiment, et écrire le test avant le code.
domains: DATA, IA
tags: mock, stub, monkeypatch, unittest.mock, injection de dépendances, couverture, pytest-cov, TDD, rouge vert refactor, tests de propriétés, CI
niveau: Intermédiaire
duree: 60 min
objectifs: Remplacer une dépendance externe par un double de test ; préférer l'injection de dépendances aux patchs ; mesurer et interpréter la couverture ; pratiquer le cycle TDD rouge-vert-refactor ; automatiser les tests en CI.
---

::: goal Ce que tu sauras faire à la fin
- Tester une fonction qui appelle une API météo sans réseau, en une milliseconde.
- Lire un rapport de couverture et savoir ce qu'il ne prouve pas.
- Construire une fonction pas à pas en TDD.
:::

## 1. Le problème des dépendances

Une fonction qui appelle une API, lit une base de données, l'horloge ou un générateur aléatoire est difficile à tester : le test devient **lent**, **fragile** (réseau coupé, données qui changent) et **non déterministe**. On remplace alors la dépendance par un **double de test**.

| Double | Rôle |
|---|---|
| **Stub** | renvoie une réponse préparée (« l'API répond 18 °C ») |
| **Mock** | stub qui **enregistre** comment il a été appelé, pour le vérifier ensuite |
| **Fake** | implémentation simplifiée mais fonctionnelle (base SQLite en mémoire) |

## 2. Rendre le code testable : l'injection de dépendances

```python
# src/meteo.py
import requests

def temperature(ville: str, client=requests) -> float:
    """Température actuelle ; `client` est injectable pour les tests."""
    r = client.get("https://api.meteo.exemple/v1/actuel", params={"ville": ville}, timeout=5)
    r.raise_for_status()
    return r.json()["temperature"]

def conseil_tenue(ville: str, client=requests) -> str:
    t = temperature(ville, client)
    return "manteau" if t < 10 else "pull" if t < 18 else "t-shirt"
```

```python
# tests/test_meteo.py
from unittest.mock import Mock
import pytest
from src.meteo import conseil_tenue

def faux_client(temp):
    reponse = Mock()
    reponse.json.return_value = {"temperature": temp}
    reponse.raise_for_status.return_value = None
    client = Mock()
    client.get.return_value = reponse
    return client

@pytest.mark.parametrize("temp, attendu", [(5, "manteau"), (15, "pull"), (25, "t-shirt"), (10, "pull")])
def test_conseil_tenue(temp, attendu):
    assert conseil_tenue("Lyon", client=faux_client(temp)) == attendu

def test_appel_api_avec_la_bonne_ville():
    client = faux_client(20)
    conseil_tenue("Lille", client=client)
    client.get.assert_called_once()                        # le mock a enregistré l'appel
    assert client.get.call_args.kwargs["params"] == {"ville": "Lille"}
```

Le test ne touche jamais le réseau, s'exécute en millisecondes et couvre aussi le cas limite exactement à 10 °C.

### Sans injection : patcher

Quand on ne peut pas modifier la signature (code existant), on **remplace temporairement** l'objet là où il est **utilisé** :

```python
# src/meteo_v1.py — version historique, sans injection
import requests

def temperature_v1(ville: str) -> float:
    r = requests.get("https://api.meteo.exemple/v1/actuel", params={"ville": ville}, timeout=5)
    r.raise_for_status()
    return r.json()["temperature"]
```

```python
def test_avec_monkeypatch(monkeypatch):
    monkeypatch.setattr("src.meteo_v1.requests", faux_client(3))   # remplacé seulement pendant ce test
    from src.meteo_v1 import temperature_v1
    assert temperature_v1("Brest") == 3
```

Cela fonctionne parce que `temperature_v1` cherche le nom global `requests` **à chaque appel**.

::: warn Piège : les valeurs par défaut sont évaluées une seule fois
Le même patch sur `src.meteo.requests` **ne change rien** pour `temperature(ville, client=requests)` : la valeur par défaut `client=requests` a été évaluée **une fois, à la définition** de la fonction (c'est le même mécanisme que le piège de l'argument par défaut mutable `def f(l=[])`). Le test appellerait alors le vrai réseau. Avec l'injection, on passe simplement `client=faux_client(3)`.
:::

::: warn Patcher au bon endroit
On patche le nom **dans le module qui l'utilise** (`src.meteo_v1.requests`), pas dans son module d'origine. Et l'abus de mocks rend les tests fragiles : ils testent alors **comment** le code est écrit plutôt que **ce qu'il fait**. Mocker les frontières du système (réseau, horloge, disque), pas chaque fonction interne.
:::

::: quiz Quiz 2.1 — Mocks
Quel est le principal avantage d'injecter `client` en paramètre plutôt que de patcher `requests` ?
- [ ] Le code s'exécute plus vite en production
- [x] Le test fournit explicitement la dépendance, sans dépendre des détails d'import du module : plus simple et moins fragile
- [ ] Cela évite d'écrire des tests
> L'injection rend la dépendance visible dans la signature : le test passe un double, la production utilise la valeur par défaut. Le patch fonctionne aussi, mais dépend de l'endroit où le nom est importé et masque la dépendance.
:::

## 3. La couverture de code

```bash
pip install pytest-cov
pytest --cov=src --cov-branch --cov-report=term-missing
```

```text
Name            Stmts   Miss Branch BrPart  Cover   Missing
-----------------------------------------------------------
src/meteo.py        9      0      4      0   100%
src/prix.py         5      1      2      1    71%   3
```

- **Couverture des lignes** : quelles lignes ont été exécutées par au moins un test.
- **Couverture des branches** (`--cov-branch`) : chaque `if` a-t-il été testé dans ses deux sens ? Plus exigeante.
- `Missing` liste les lignes jamais exécutées : souvent la gestion d'erreur.

::: warn 100 % de couverture ≠ zéro bug
La couverture dit ce qui a été **exécuté**, pas ce qui a été **vérifié**. Un test sans `assert` donne de la couverture. Un cas limite non prévu (liste vide, division par zéro) peut échapper à un code couvert à 100 %. C'est un **détecteur de zones non testées**, pas un objectif en soi ; 80 % bien choisis valent mieux que 100 % de tests vides.
:::

## 4. Le TDD : écrire le test d'abord

Le **Test-Driven Development** suit un cycle court, répété toutes les quelques minutes :

```text
   🔴 ROUGE           🟢 VERT                 🔵 REFACTOR
 écrire un test  →  écrire le code       →  améliorer le code
 qui ÉCHOUE         MINIMAL qui passe       (tests toujours verts)
       ↑                                           │
       └───────────────────────────────────────────┘
```

### Exemple : une moyenne mobile

**Rouge 1** — le cas le plus simple :

```python
def test_moyenne_mobile_fenetre_1():
    assert moyenne_mobile([1, 2, 3], 1) == [1, 2, 3]
```

**Vert 1** — le code minimal : `def moyenne_mobile(v, k): return list(v)`. Oui, c'est « tricher » : c'est voulu, le prochain test forcera la vraie logique.

**Rouge 2** — un cas qui oblige à calculer :

```python
def test_moyenne_mobile_fenetre_2():
    assert moyenne_mobile([1, 2, 3, 4], 2) == [1.5, 2.5, 3.5]
```

**Vert 2** :

```python
def moyenne_mobile(valeurs, fenetre):
    return [sum(valeurs[i:i + fenetre]) / fenetre for i in range(len(valeurs) - fenetre + 1)]
```

**Rouge 3** — les cas limites, que le TDD pousse à **décider explicitement** :

```python
import pytest

def test_fenetre_plus_grande_que_la_serie():
    assert moyenne_mobile([1, 2], 5) == []

def test_fenetre_invalide():
    with pytest.raises(ValueError):
        moyenne_mobile([1, 2, 3], 0)
```

**Vert 3 et refactor** — ajouter la validation, puis rendre le calcul en O(n) au lieu de O(n·k) grâce à une somme glissante, **sans changer les tests** :

```python
def moyenne_mobile(valeurs, fenetre):
    if fenetre < 1:
        raise ValueError("la fenêtre doit être >= 1")
    if fenetre > len(valeurs):
        return []
    s = sum(valeurs[:fenetre])
    res = [s / fenetre]
    for i in range(fenetre, len(valeurs)):
        s += valeurs[i] - valeurs[i - fenetre]      # on ajoute l'entrant, on retire le sortant
        res.append(s / fenetre)
    return res
```

::: why Pourquoi écrire le test d'abord ?
- On s'assure que le test **peut échouer** (un test qui passe toujours ne protège de rien).
- On réfléchit à l'**interface** et aux **cas limites** avant l'implémentation.
- Le refactoring est sûr : les tests existent déjà.
Le TDD est moins naturel en **exploration** (notebooks, recherche de modèle) ; il brille sur le code de production : nettoyage, features, API, utilitaires.
:::

::: tip Tests de propriétés
Au lieu d'exemples choisis à la main, la bibliothèque **Hypothesis** génère des centaines d'entrées et vérifie une **propriété** : « pour toute liste et toute fenêtre valide, la sortie a `len(v) - k + 1` éléments, tous compris entre le min et le max de la série ». Elle trouve souvent des cas limites auxquels on n'avait pas pensé (liste vide, valeurs négatives, flottants extrêmes).
:::

::: quiz Quiz 2.2 — TDD
Dans le cycle TDD, que fait-on juste après avoir écrit un test qui échoue ?
- [ ] On réécrit tout le module proprement
- [x] On écrit le code le plus simple qui fait passer ce test
- [ ] On écrit tous les autres tests d'un coup
> Le pas « vert » doit être minimal ; c'est l'étape « refactor », une fois tous les tests verts, qui sert à améliorer la conception. Écrire beaucoup de tests d'un coup allonge le cycle et fait perdre le retour immédiat.
:::

## 5. Automatiser dans la CI

Les tests n'ont de valeur que s'ils sont **exécutés à chaque modification**. Dans GitHub Actions (cours Git, module 5) :

```yaml
- run: pip install -r requirements.txt pytest pytest-cov
- run: pytest -q --cov=src --cov-report=term-missing --cov-fail-under=80
```

`--cov-fail-under=80` fait échouer la CI si la couverture baisse sous 80 % : un garde-fou contre l'ajout de code non testé, pas un objectif absolu.

::: exo Exercice 1 — Tester sans réseau
```python
# src/change.py
import requests
def convertir(montant: float, devise: str) -> float:
    taux = requests.get(f"https://api.change.exemple/{devise}", timeout=5).json()["eur"]
    return round(montant * taux, 2)
```
1. Refactorise pour rendre la dépendance injectable.
2. Écris un test qui vérifie la conversion et un test qui vérifie le comportement si l'API renvoie une erreur HTTP.
?? Voir la solution
```python
# src/change.py
import requests
def convertir(montant: float, devise: str, client=requests) -> float:
    r = client.get(f"https://api.change.exemple/{devise}", timeout=5)
    r.raise_for_status()                           # erreur HTTP → exception explicite
    return round(montant * r.json()["eur"], 2)
```
```python
from unittest.mock import Mock
import pytest, requests
from src.change import convertir

def test_convertir():
    client = Mock()
    client.get.return_value.json.return_value = {"eur": 0.92}
    assert convertir(100, "usd", client=client) == 92.0

def test_convertir_erreur_http():
    client = Mock()
    client.get.return_value.raise_for_status.side_effect = requests.HTTPError("503")
    with pytest.raises(requests.HTTPError):
        convertir(100, "usd", client=client)
```
`side_effect` fait **lever** une exception à l'appel, là où `return_value` renvoie une valeur. Le refactoring a aussi révélé un bug : la version initiale ignorait les erreurs HTTP.
:::

::: exo Exercice 2 — TDD
En TDD, développe `decouper_en_lots(elements, taille)` qui renvoie une liste de lots (`[1,2,3,4,5]`, 2 → `[[1,2],[3,4],[5]]`). Donne la suite de tests dans l'ordre où tu les écrirais, et l'implémentation finale.
?? Voir la solution
Ordre possible : (1) liste vide → `[]` ; (2) taille égale à la longueur → un seul lot ; (3) division exacte `[1,2,3,4]`, 2 → `[[1,2],[3,4]]` ; (4) dernier lot incomplet `[1,2,3,4,5]`, 2 → `[[1,2],[3,4],[5]]` ; (5) `taille <= 0` → `ValueError` ; (6) l'entrée n'est pas modifiée.
```python
def decouper_en_lots(elements, taille):
    if taille <= 0:
        raise ValueError("taille > 0 attendue")
    return [elements[i:i + taille] for i in range(0, len(elements), taille)]
```
(En Python 3.12+, `itertools.batched` fait la même chose sur n'importe quel itérable, en renvoyant des tuples.)
:::

::: culture Culture & histoire
- **1999–2003** — Kent Beck formalise le **TDD** dans l'*Extreme Programming* puis dans *Test-Driven Development: By Example* (2002).
- **2000** — Steve Freeman, Tim Mackinnon et al. introduisent les **mock objects** ; **2007** — Gerard Meszaros classe les doubles de test (stub, mock, fake, spy, dummy) dans *xUnit Test Patterns*.
- **2008** — `unittest.mock` (bibliothèque *mock* de Michael Foord), intégré à la bibliothèque standard en Python 3.3 (2012).
- **2013** — David MacIver crée **Hypothesis**, inspiré de QuickCheck (Haskell, 1999).
- [unittest.mock (documentation Python)](https://docs.python.org/fr/3/library/unittest.mock.html)
- [pytest-cov](https://pytest-cov.readthedocs.io/)
- [Hypothesis](https://hypothesis.readthedocs.io/)
:::

## Synthèse

::: note À retenir
- Doubles de test : **stub** (réponse préparée), **mock** (vérifie les appels), **fake** (implémentation simplifiée).
- Préférer l'**injection de dépendances** ; sinon `monkeypatch` / `patch` **là où le nom est utilisé** ; mocker les frontières, pas tout.
- `return_value` pour une valeur, `side_effect` pour une exception.
- Couverture (`pytest --cov --cov-branch`) : trouve les zones non testées, ne prouve pas l'absence de bugs.
- TDD : **rouge → vert (minimal) → refactor** ; idéal pour le code de production.
- Tests exécutés en **CI** à chaque modification.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/tests/Index Tests|Index Tests]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/tests/md/0-pytest|Tester avec pytest]]
