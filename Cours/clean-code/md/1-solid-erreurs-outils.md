---
title: Clean code — SOLID, gestion des erreurs, linters et formatters
subtitle: Les principes de conception qui gardent le code souple, des erreurs gérées proprement, et des outils qui font respecter tout cela automatiquement.
domains: DATA, IA
tags: clean code, SOLID, responsabilité unique, ouvert fermé, Liskov, ségrégation des interfaces, inversion des dépendances, DRY, KISS, YAGNI, exceptions, EAFP, LBYL, fail fast, gestionnaire de contexte, ruff, black, mypy, typage, pre-commit, clippy, rustfmt
niveau: Intermédiaire
duree: 80 min
objectifs: Énoncer et appliquer les cinq principes SOLID en Python ; arbitrer DRY, KISS et YAGNI ; concevoir une gestion d'erreurs propre (exceptions spécifiques, hiérarchie métier, chaînage, échouer tôt, gestionnaires de contexte) ; configurer ruff, un vérificateur de types et pre-commit ; connaître clippy et rustfmt pour Rust.
---

::: goal Prérequis
- [[Cours/clean-code/md/0-nommage-fonctions-refactoring|Module 1]] : nommage, fonctions, refactoring.
- **Python orienté objet** : classes, héritage, `typing.Protocol`.
:::

## 1. Les principes SOLID

Formulés par Robert C. Martin au début des années 2000 (l'acronyme est de Michael Feathers), ils visent à limiter l'effet domino d'une modification.

### S : responsabilité unique (*Single Responsibility*)

> Un module ne devrait avoir **qu'une seule raison de changer**.

Une classe `RapportVentes` qui interroge la base, calcule les indicateurs **et** génère le PDF changera si le schéma SQL change, si la définition d'un indicateur change **et** si la charte graphique change. On sépare : `DepotVentes`, `CalculIndicateurs`, `RenduPdf`.

### O : ouvert/fermé (*Open/Closed*)

> Ouvert à l'**extension**, fermé à la **modification**.

On doit pouvoir ajouter un comportement sans retoucher le code existant et testé.

```python
from typing import Protocol
import json, csv, io

class Exporteur(Protocol):
    extension: str
    def exporter(self, lignes: list[dict]) -> str: ...

class ExporteurJSON:
    extension = "json"
    def exporter(self, lignes):
        return json.dumps(lignes, ensure_ascii=False)

class ExporteurCSV:
    extension = "csv"
    def exporter(self, lignes):
        tampon = io.StringIO()
        ecrivain = csv.DictWriter(tampon, fieldnames=list(lignes[0]))
        ecrivain.writeheader()
        ecrivain.writerows(lignes)
        return tampon.getvalue()

EXPORTEURS = {e.extension: e for e in (ExporteurJSON(), ExporteurCSV())}   # ajouter un format = ajouter une classe

def exporter(lignes, format_):
    try:
        return EXPORTEURS[format_].exporter(lignes)
    except KeyError:
        raise ValueError(f"format inconnu : {format_!r} (attendus : {sorted(EXPORTEURS)})") from None

donnees = [{"client": "ada", "ca": 120}, {"client": "bob", "ca": 80}]
print(exporter(donnees, "json"))
print(exporter(donnees, "csv").splitlines())
```

Sans cela, chaque nouveau format ajoute une branche `elif format == …` dans une fonction centrale, qu'il faut retester entièrement.

### L : substitution de Liskov

> Partout où l'on attend un objet de type `Base`, on doit pouvoir utiliser un `Derivee` **sans surprise**.

Une sous-classe ne doit pas exiger plus (préconditions plus fortes) ni garantir moins (postconditions plus faibles). Exemple classique de violation : `Carre(Rectangle)`, où modifier la largeur modifie aussi la hauteur, ce qui casse le code qui raisonne sur des rectangles. En data : un `ModeleFactice` qui lève `NotImplementedError` sur `predict_proba` alors que le pipeline l'appelle. Si une sous-classe doit désactiver une méthode de son parent, l'héritage est probablement mal choisi : préférer la **composition**.

### I : ségrégation des interfaces

> Aucun client ne devrait dépendre de méthodes qu'il n'utilise pas.

Mieux vaut plusieurs petites interfaces (`Lisible`, `Ecrivable`) qu'une interface géante `Stockage` avec 15 méthodes, que chaque implémentation de test devrait toutes simuler.

### D : inversion des dépendances

> Les modules de haut niveau ne dépendent pas des détails : les deux dépendent d'**abstractions**.

C'est le cœur de l'architecture hexagonale (voir [[Cours/architecture-logicielle/md/0-monolithe-couches-hexagonale|Architecture logicielle]]) : la logique métier reçoit un `Exporteur` ou un `DepotVentes` (abstraits) par son constructeur, au lieu d'importer directement `boto3` ou `psycopg`.

## 2. DRY, KISS, YAGNI

| Principe | Énoncé | Excès à éviter |
| --- | --- | --- |
| **DRY** (*Don't Repeat Yourself*) | chaque **connaissance** a une représentation unique | factoriser deux codes qui se **ressemblent** par hasard mais évolueront différemment : l'abstraction prématurée est pire que la duplication |
| **KISS** (*Keep It Simple*) | la solution la plus simple qui fonctionne | « simple » ne veut pas dire « bâclé » |
| **YAGNI** (*You Aren't Gonna Need It*) | ne pas coder ce dont on n'a pas besoin **maintenant** | ignorer un besoin **certain** et imminent |

::: tip La règle de trois
Une première fois, on écrit le code. La deuxième fois, on tolère la duplication. La troisième fois, on **factorise** : on dispose alors de trois exemples réels pour concevoir la bonne abstraction. DRY concerne la **connaissance** (une règle métier, un taux, un schéma), pas les lignes qui se ressemblent.
:::

## 3. Une gestion d'erreurs propre

| Règle | Pourquoi |
| --- | --- |
| lever des exceptions **spécifiques** (`ValueError`, ou une exception métier), jamais `Exception` | l'appelant peut traiter précisément le cas attendu |
| capturer **le plus précisément possible**, le plus près possible de l'endroit où l'on sait **quoi faire** | sinon on masque des bugs (voir [[Cours/debogage/Index Débogage|Débogage]]) |
| **échouer tôt** (*fail fast*) : valider les entrées à la frontière | une erreur proche de sa cause est facile à diagnostiquer |
| ne pas renvoyer `None` ou `-1` pour signaler une erreur | l'appelant oublie de tester, et l'erreur explose plus loin |
| chaîner avec `raise … from e` | conserver la cause d'origine |
| libérer les ressources avec `with` | fichiers, connexions et verrous sont libérés même en cas d'exception |

```python
class ErreurPipeline(Exception):
    """Racine des erreurs métier du projet : permet de toutes les capturer d'un coup si besoin."""

class DonneesInvalides(ErreurPipeline):
    def __init__(self, colonne, nb_lignes):
        super().__init__(f"{nb_lignes} valeur(s) invalide(s) dans la colonne {colonne!r}")
        self.colonne, self.nb_lignes = colonne, nb_lignes

class SourceIndisponible(ErreurPipeline):
    pass

def charger_montants(lignes):
    invalides = [l for l in lignes if not str(l.get("montant", "")).replace(".", "", 1).isdigit()]
    if invalides:                                       # échouer tôt, avec un message exploitable
        raise DonneesInvalides("montant", len(invalides))
    return [float(l["montant"]) for l in lignes]

def lire_source(url):
    try:
        raise ConnectionError("timeout après 5 s")      # simulation d'un appel réseau
    except ConnectionError as e:
        raise SourceIndisponible(f"impossible de lire {url}") from e    # traduire l'erreur technique en erreur métier

try:
    charger_montants([{"montant": "12.5"}, {"montant": "abc"}, {}])
except DonneesInvalides as e:
    print("rejeté :", e, "| colonne :", e.colonne)

try:
    lire_source("s3://bucket/ventes.parquet")
except SourceIndisponible as e:
    print("source :", e, "| cause :", repr(e.__cause__))
```

### EAFP ou LBYL ?

- **LBYL** (*Look Before You Leap*) : vérifier avant d'agir (`if cle in d: … d[cle]`).
- **EAFP** (*Easier to Ask Forgiveness than Permission*) : tenter, puis gérer l'exception (`try: d[cle] except KeyError: …`).

Python privilégie souvent EAFP, notamment pour les ressources externes : entre la vérification `os.path.exists(f)` et l'ouverture, le fichier peut disparaître (condition de course). Pour des validations métier explicites, LBYL reste plus lisible.

## 4. Les outils qui font respecter les règles

Les débats de style en revue de code sont une perte de temps : on les délègue à des **outils**.

| Outil | Rôle | Remarque |
| --- | --- | --- |
| **Formatter** : `ruff format` (compatible Black), Black | met en forme le code de façon **déterministe** | supprime toute discussion de style |
| **Linter** : `ruff check` | détecte erreurs probables et mauvaises pratiques (imports inutilisés, variables non définies, `except:` nu, comparaisons à `None`…) | ruff remplace flake8, isort, pyupgrade et des dizaines de plugins, en étant très rapide (écrit en Rust) |
| **Vérificateur de types** : mypy, pyright | vérifie la cohérence des annotations | attrape les `None` oubliés, les mauvais types d'arguments |
| **Rust** : `cargo fmt` (rustfmt), `cargo clippy` | formatage officiel ; clippy propose des centaines de règles idiomatiques | voir [[Cours/rust/Index Rust|Rust]] |

```toml
# pyproject.toml
[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = [
  "E", "F",   # pycodestyle, pyflakes : erreurs de base
  "I",        # tri des imports (isort)
  "B",        # flake8-bugbear : pièges courants (arguments par défaut mutables…)
  "UP",       # pyupgrade : syntaxe moderne
  "SIM",      # simplifications
  "PD",       # règles spécifiques à pandas
]

[tool.mypy]
strict = true
```

```bash
ruff check .            # signaler
ruff check . --fix      # corriger automatiquement ce qui est sûr
ruff format .           # formater
mypy src/
```

Lancé avec cette configuration sur l'exemple `Exporteur` de la section 1 (volontairement compact pour tenir à l'écran), ruff répond :

```text
I001 [*] Import block is un-sorted or un-formatted
E401 [*] Multiple imports on one line          → import json, csv, io
E501 Line too long (115 > 100)                 → et une seconde ligne à 101 caractères
Found 4 errors.  [*] 2 fixable with `--fix`.
```

`--fix` trie et sépare les imports ; `ruff format` coupe les lignes trop longues. Les règles marquées `[*]` ont une correction automatique **sûre**.

**pre-commit** exécute ces outils **avant chaque commit**, sur les fichiers modifiés :

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.7
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v6.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-added-large-files      # évite de committer un CSV de 500 Mo
      - id: detect-private-key
```

`pip install pre-commit`, puis `pre-commit install` une fois par clone, et `pre-commit run --all-files` pour la première passe. La même commande s'exécute en **CI** (voir [[Cours/cicd/Index CI-CD|CI/CD]]), car un hook local peut être contourné (`git commit --no-verify`).

::: quiz Quiz 2.1 — SOLID
Une fonction `calculer_prime(employe)` contient un `if employe.type == "commercial" … elif "manager" … elif "stagiaire"`, et chaque nouveau type oblige à la modifier. Quel principe est en jeu ?

- [ ] Ségrégation des interfaces
- [x] Ouvert/fermé : on devrait pouvoir ajouter un type sans modifier la fonction (polymorphisme ou table de stratégies)
- [ ] Substitution de Liskov
- [ ] YAGNI
  > Chaque ajout **modifie** un code existant et testé. Avec une méthode `prime()` par type (polymorphisme) ou un dictionnaire de stratégies, ajouter un type revient à ajouter du code sans toucher à l'existant.
:::

::: quiz Quiz 2.2 — Erreurs
Que penser de `def lire_config(p): try: return json.load(open(p)) except Exception: return {}` ?

- [ ] C'est robuste : le programme ne plante jamais
- [x] C'est dangereux : une faute de frappe dans le chemin, un JSON invalide ou une permission refusée donnent silencieusement une configuration vide, et le fichier n'est pas fermé proprement
- [ ] Il faudrait renvoyer `None` au lieu de `{}`
- [ ] Il faut remplacer `Exception` par `BaseException`
  > Tout échec devient « pas de configuration », ce qui produira des erreurs incompréhensibles plus loin (ou pire, un comportement faux). Mieux : `with open(p, encoding="utf-8") as f: return json.load(f)`, en laissant remonter l'erreur, ou en ne capturant que `FileNotFoundError` si une configuration absente est un cas **prévu**.
:::

::: quiz Quiz 2.3 — Outils
Quelle est la différence entre `ruff format` et `ruff check` ?

- [ ] Aucune, ce sont des alias
- [x] `format` réécrit la mise en forme sans changer le sens ; `check` signale (et corrige parfois) des problèmes de qualité et des bugs probables
- [ ] `format` vérifie les types, `check` les tests
- [ ] `check` ne fonctionne qu'en CI
  > Le formatter s'occupe de la **forme** (espaces, retours à la ligne, guillemets). Le linter s'occupe du **fond** : import inutilisé, variable non définie, argument par défaut mutable… Les deux sont complémentaires, et ni l'un ni l'autre ne vérifie les types : c'est le rôle de mypy ou pyright.
:::

::: exo Exercice 2 — Appliquer SOLID à un service de notification
Ce code envoie des alertes de dérive de modèle :

```text
class Alerte:
    def envoyer(self, message, canal):
        if canal == "email":
            smtplib.SMTP("smtp.ecole.fr").sendmail("ml@ecole.fr", "equipe@ecole.fr", message)
        elif canal == "slack":
            requests.post("https://hooks.slack.com/T000/B000", json={"text": message})
        elif canal == "sms":
            raise NotImplementedError
        with open("alertes.log", "a") as f:
            f.write(message + "\n")
```

Identifie les principes violés, puis propose une conception testable sans réseau.
?? Voir la solution
Violations :

- **S** : envoyer **et** journaliser **et** connaître la configuration de chaque canal ;
- **O** : chaque canal ajoute une branche ;
- **L** : le canal `sms` est proposé mais lève `NotImplementedError` (promesse non tenue) ;
- **D** : dépendance directe à `smtplib` et `requests`, avec des adresses codées en dur, impossible à tester sans réseau.

```python
from typing import Protocol

class Canal(Protocol):
    def envoyer(self, message: str) -> None: ...

class Journal(Protocol):
    def ecrire(self, message: str) -> None: ...

class ServiceAlertes:
    def __init__(self, canaux: list[Canal], journal: Journal):
        self.canaux, self.journal = canaux, journal

    def alerter(self, message: str) -> list[str]:
        echecs = []
        for canal in self.canaux:
            try:
                canal.envoyer(message)
            except ConnectionError as e:                 # un canal en panne n'empêche pas les autres
                echecs.append(f"{type(canal).__name__}: {e}")
        self.journal.ecrire(message)
        return echecs

# Implémentations réelles (non exécutées ici) : CanalEmail(hote, expediteur, destinataires), CanalSlack(url_webhook)
# Doublures de test :
class CanalMemoire:
    def __init__(self): self.recus = []
    def envoyer(self, message): self.recus.append(message)

class CanalEnPanne:
    def envoyer(self, message): raise ConnectionError("injoignable")

class JournalMemoire:
    def __init__(self): self.lignes = []
    def ecrire(self, message): self.lignes.append(message)

slack, journal = CanalMemoire(), JournalMemoire()
service = ServiceAlertes([slack, CanalEnPanne()], journal)
echecs = service.alerter("Dérive détectée : PSI = 0.31 sur 'revenu'")
assert slack.recus == journal.lignes == ["Dérive détectée : PSI = 0.31 sur 'revenu'"]
print("échecs :", echecs)
```

Ajouter les SMS, c'est écrire une classe `CanalSMS` **quand on en aura besoin** (YAGNI), sans toucher à `ServiceAlertes`. La configuration (adresses, URL de webhook, qui est un **secret**) est injectée au démarrage depuis l'environnement, au lieu d'être codée en dur.
:::

::: culture Repères
- **1987** : Barbara Liskov énonce son principe (conférence OOPSLA) ; elle reçoit le prix Turing en 2008. **1988** : Bertrand Meyer formule le principe ouvert/fermé dans *Object-Oriented Software Construction*.
- **1999** : *The Pragmatic Programmer* (Hunt et Thomas) popularise DRY. YAGNI vient de l'Extreme Programming (Kent Beck, Ron Jeffries, fin des années 1990).
- **2018** : Black (Łukasz Langa) impose le formatage « sans option ». **2022** : Charlie Marsh publie **ruff**, écrit en Rust ; Astral, son entreprise, crée ensuite **uv**.

Ressources : [Documentation ruff](https://docs.astral.sh/ruff/), [Règles ruff](https://docs.astral.sh/ruff/rules/), [pre-commit](https://pre-commit.com/), [mypy](https://mypy.readthedocs.io/), [Clippy (Rust)](https://doc.rust-lang.org/clippy/), [Python : exceptions](https://docs.python.org/fr/3/tutorial/errors.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| SOLID | S : une raison de changer ; O : étendre sans modifier ; L : sous-types sans surprise ; I : petites interfaces ; D : dépendre d'abstractions injectées |
| DRY, KISS, YAGNI | une connaissance, un endroit ; simple d'abord ; pas de code spéculatif ; règle de trois |
| Erreurs | exceptions spécifiques et hiérarchie métier, capture précise, échouer tôt, `from e`, `with`, pas de `None` comme code d'erreur |
| EAFP / LBYL | EAFP pour les ressources externes (pas de course), LBYL pour les validations explicites |
| Outils | `ruff format` + `ruff check`, mypy ou pyright, pre-commit en local **et** en CI ; rustfmt et clippy pour Rust |

## 🔗 Voir aussi

- **Matière** : [[Cours/clean-code/Index Clean code|Index Clean code]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/clean-code/md/0-nommage-fonctions-refactoring|Nommage, fonctions, code smells et refactoring]]
- **Liens** : [[Cours/design-patterns/Index Design patterns|Design patterns]] · [[Cours/architecture-logicielle/Index Architecture logicielle|Architecture logicielle]] · [[Cours/cicd/Index CI-CD|CI/CD]] · [[Cours/revue-de-code/Index Revue de code|Revue de code]]
