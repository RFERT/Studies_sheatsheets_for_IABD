---
title: Clean code — nommage, fonctions, code smells et refactoring
subtitle: Écrire du code que les autres (et toi dans six mois) comprennent du premier coup, et l'améliorer sans rien casser.
domains: DATA, IA
tags: clean code, lisibilité, nommage, fonctions, responsabilité unique, niveau d'abstraction, effets de bord, code smells, refactoring, extraire une fonction, nombres magiques, garde, early return, duplication, tests de caractérisation, notebooks
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Choisir des noms qui révèlent l'intention ; écrire des fonctions courtes à un seul niveau d'abstraction et sans effets de bord cachés ; reconnaître les code smells classiques ; appliquer les refactorings de base (extraire, renommer, remplacer un nombre magique, clauses de garde) en sécurité grâce aux tests ; transformer un notebook en code maintenable.
---

::: goal Prérequis
- **Python** : fonctions, classes, compréhensions.
- [[Cours/tests/Index Tests|Tests]] : pytest, car on ne refactorise jamais sans filet.
:::

## 1. Pourquoi la lisibilité compte

Un code est **lu** bien plus souvent qu'il n'est **écrit** : par les relecteurs, les collègues qui le reprennent, toi-même lors d'un débogage. Le coût principal d'un logiciel n'est pas son écriture, c'est sa **maintenance**. Un code « clean » n'est pas un code joli : c'est un code dont le **coût de modification** reste faible.

> « N'importe quel idiot peut écrire du code qu'un ordinateur comprend. Les bons programmeurs écrivent du code que les humains comprennent. » (Martin Fowler, *Refactoring*, 1999)

## 2. Nommer

Un bon nom **révèle l'intention** : on sait ce que contient la variable, ou ce que fait la fonction, sans lire son corps.

| Mauvais | Meilleur | Pourquoi |
| --- | --- | --- |
| `d`, `tmp`, `data2` | `jours_depuis_inscription`, `ventes_nettoyees` | dit **ce que c'est** |
| `liste_clients` (qui est un `dict`) | `clients_par_id` | ne ment pas sur le type, dit comment on l'indexe |
| `process()`, `handle()`, `do_stuff()` | `calculer_taux_churn()`, `envoyer_relance()` | verbe précis + objet |
| `flag`, `ok` | `est_actif`, `a_paye`, `doit_relancer` | les booléens se lisent comme une question |
| `delai = 30` | `DELAI_RELANCE_JOURS = 30` | l'**unité** dans le nom évite les erreurs de conversion |
| `df` partout dans un notebook | `commandes`, `clients`, `commandes_par_client` | `df` ne dit rien quand il y en a cinq |

Conventions Python (PEP 8) : `snake_case` pour les variables et fonctions, `PascalCase` pour les classes, `MAJUSCULES` pour les constantes, `_prefixe` pour ce qui est interne. La longueur d'un nom doit être proportionnelle à sa **portée** : `i` convient dans une compréhension de deux lignes, pas pour une variable globale.

## 3. Des fonctions qui font une seule chose

Une fonction bien écrite :

- fait **une seule chose** (on peut la décrire sans « et ») ;
- reste à **un seul niveau d'abstraction** (elle ne mélange pas la logique métier et les détails de format de fichier) ;
- a **peu de paramètres** (au-delà de 3 ou 4, regrouper dans un objet ou une `dataclass`) ;
- n'a **pas d'effet de bord caché** : une fonction `calculer_…` ne modifie pas son argument, n'écrit pas de fichier, ne change pas de variable globale.

```python
# AVANT : une fonction qui fait tout, à plusieurs niveaux d'abstraction
def traiter(f):
    import csv
    res = []
    with open(f, encoding="utf-8") as h:
        for l in csv.DictReader(h):
            if l["statut"] != "annule" and float(l["montant"]) > 0:
                m = float(l["montant"])
                if l["pays"] == "FR":
                    m = m * 1.2
                elif l["pays"] == "DE":
                    m = m * 1.19
                res.append((l["client"], round(m, 2)))
    return res
```

```python
# APRÈS : chaque fonction a un nom qui dit ce qu'elle fait
import csv
from dataclasses import dataclass

TAUX_TVA = {"FR": 0.20, "DE": 0.19}

@dataclass(frozen=True)
class Commande:
    client: str
    montant_ht: float
    pays: str
    statut: str

def lire_commandes(chemin):
    with open(chemin, encoding="utf-8") as fichier:
        for ligne in csv.DictReader(fichier):
            yield Commande(ligne["client"], float(ligne["montant"]), ligne["pays"], ligne["statut"])

def est_facturable(commande):
    return commande.statut != "annule" and commande.montant_ht > 0

def montant_ttc(commande):
    return round(commande.montant_ht * (1 + TAUX_TVA.get(commande.pays, 0.0)), 2)

def montants_facturables(commandes):
    return [(c.client, montant_ttc(c)) for c in commandes if est_facturable(c)]

# La lecture (E/S) est séparée du calcul (pur) : le calcul se teste sans fichier
commandes = [Commande("ada", 100, "FR", "ok"), Commande("bob", 50, "DE", "annule"), Commande("eve", 10, "IT", "ok")]
print(montants_facturables(commandes))      # [('ada', 120.0), ('eve', 10.0)]
```

La version « après » est plus longue, mais chaque morceau se lit, se teste et se modifie **isolément**. Ajouter un pays ne touche qu'à `TAUX_TVA` ; on remarque aussi que le pays inconnu (`IT`) est traité **explicitement** (taux 0), ce qui était un comportement implicite (et probablement un bug) dans la version initiale.

### Clauses de garde plutôt qu'imbrication

```python
# Imbriqué : la logique principale est enfouie au 4e niveau
def remise(client, panier):
    if client is not None:
        if client.get("actif"):
            if panier > 100:
                return 0.1 if client.get("fidele") else 0.05
            else:
                return 0
        else:
            return 0
    else:
        raise ValueError("client manquant")

# Clauses de garde : on traite les cas particuliers d'abord, puis le cas général à plat
def remise_v2(client, panier):
    if client is None:
        raise ValueError("client manquant")
    if not client.get("actif") or panier <= 100:
        return 0
    return 0.1 if client.get("fidele") else 0.05

for c, p in [({"actif": True, "fidele": True}, 150), ({"actif": True}, 150), ({"actif": False}, 500), ({"actif": True}, 50)]:
    assert remise(c, p) == remise_v2(c, p)
print("comportement identique")
```

## 4. Les commentaires

Un commentaire qui **paraphrase** le code est du bruit qui finit par mentir (le code change, le commentaire reste). Un bon commentaire explique le **pourquoi**, ce que le code ne peut pas dire.

```python
# Mauvais : paraphrase
i = i + 1                        # incrémente i

# Bon : explique une décision non évidente
# On exclut décembre : les achats de Noël faussent la saisonnalité du modèle (voir ADR 012).
mois_entrainement = [m for m in range(1, 13) if m != 12]
```

Si l'on ressent le besoin de commenter un bloc pour dire **ce qu'il fait**, c'est souvent le signe qu'il faut l'**extraire** dans une fonction dont le nom portera cette explication. Les **docstrings**, elles, documentent le contrat d'une fonction publique (voir le cours [[Cours/documentation/Index Documentation|Documentation technique]]).

## 5. Code smells et refactorings

Un **code smell** (« mauvaise odeur », Kent Beck et Martin Fowler) n'est pas un bug : c'est un **symptôme** qui suggère un problème de conception.

| Smell | Symptôme | Refactoring |
| --- | --- | --- |
| **Fonction longue** | il faut faire défiler l'écran ; des commentaires de section | *Extraire une fonction* |
| **Code dupliqué** | la même logique copiée à 3 endroits (une correction en oublie un) | extraire et réutiliser |
| **Nombre magique** | `if score > 0.73:` | *Remplacer par une constante nommée* (`SEUIL_FRAUDE = 0.73`) |
| **Longue liste de paramètres** | `f(a, b, c, d, e, f, g)` | *Introduire un objet paramètre* (`dataclass`) |
| **Obsession des primitifs** | un montant en `float`, un e-mail en `str`, sans validation | petits types dédiés |
| **Chaînes de `if/elif` sur un type** | `if type == "csv": … elif type == "json": …` répété | dictionnaire de fonctions, polymorphisme (voir [[Cours/design-patterns/Index Design patterns|Design patterns]]) |
| **Envie de fonctionnalité** | une fonction manipule surtout les données d'un autre objet | *Déplacer la méthode* vers cet objet |
| **Code mort** | fonctions jamais appelées, blocs commentés « au cas où » | **supprimer** (Git s'en souvient) |
| **Variable globale modifiable** | état partagé modifié de partout | passer en paramètre, encapsuler |

::: warn Refactoriser, c'est ne PAS changer le comportement
Un **refactoring** modifie la **structure** du code sans modifier son **comportement observable**. On procède donc par **petits pas**, en relançant les tests après chacun. Si le code n'a pas de tests, on commence par écrire des **tests de caractérisation** : ils figent le comportement actuel, bugs compris, pour détecter toute modification involontaire. Et on ne mélange jamais, dans le même commit, un refactoring et une correction de bug ou une nouvelle fonctionnalité.
:::

### Du notebook au code maintenable

Les notebooks sont parfaits pour **explorer**, mais deviennent ingérables en production : état caché, exécution dans le désordre, code dupliqué de cellule en cellule, impossibles à relire en revue de code (le JSON contient les sorties).

1. **Redémarrer et tout exécuter** pour vérifier que le notebook est reproductible.
2. **Extraire** les fonctions stables dans un module (`src/projet/features.py`), importées par le notebook.
3. **Écrire des tests** pour ces fonctions.
4. Ne garder dans le notebook que l'exploration et les graphiques ; paramétrer les exécutions (papermill) ou passer à des scripts orchestrés.
5. Nettoyer les sorties avant de versionner (`nbstripout`), ou utiliser le format texte de **Jupytext**.

::: quiz Quiz 1.1 — Nommage
Quelle signature est la plus claire ?

- [ ] `def proc(d, t=30):`
- [ ] `def process_data(data, threshold=30):`
- [x] `def clients_inactifs(clients, jours_sans_achat=30):`
- [ ] `def f(clients, x=30):`
  > Le nom dit ce que la fonction **renvoie** (les clients inactifs), le paramètre dit **ce qu'il mesure et dans quelle unité**. `process_data` ne dit rien : toute fonction traite des données.
:::

::: quiz Quiz 1.2 — Refactoring
Lequel de ces changements n'est **pas** un refactoring ?

- [ ] Renommer `tmp` en `ventes_mensuelles` partout
- [ ] Extraire 15 lignes en une fonction `normaliser_adresse`
- [x] Remplacer `>` par `>=` dans un seuil pour corriger un cas limite
- [ ] Remplacer `0.2` par la constante `TAUX_TVA_FR`
  > Changer `>` en `>=` modifie le **comportement** (le cas d'égalité change de branche) : c'est une correction de bug, à faire dans un commit séparé avec un test qui la justifie. Les trois autres transformations conservent exactement le comportement.
:::

::: quiz Quiz 1.3 — Effets de bord
Pourquoi `def normaliser(df): df["prix"] = df["prix"] / 100; return df` est-elle piégeuse ?

- [ ] Parce qu'une division est lente
- [x] Parce qu'elle modifie le DataFrame passé en argument : l'appelant voit ses données changer, et appeler la fonction deux fois divise par 10 000
- [ ] Parce qu'il est interdit de renvoyer un DataFrame
- [ ] Parce que `prix` doit être en majuscules
  > Les objets mutables sont passés par référence. Une fonction de transformation devrait renvoyer un **nouvel** objet (`return df.assign(prix=df["prix"] / 100)`) sans toucher à l'entrée : elle devient prévisible et rejouable.
:::

::: exo Exercice 1 — Refactoriser sous tests
Voici une fonction d'un vrai projet. Écris d'abord des tests de caractérisation, puis refactorise-la : noms, constantes, clauses de garde, fonctions extraites. Les tests doivent passer avant et après.

```python
def calc(u, n):
    if u["type"] == "premium":
        if n > 10:
            p = n * 8.5 * 0.9
        else:
            p = n * 8.5
    else:
        if n > 10:
            p = n * 10 * 0.95
        else:
            p = n * 10
    if u.get("code") == "ETUDIANT":
        p = p * 0.8
    return round(p, 2)
```
?? Voir la solution
**Tests de caractérisation** : on couvre chaque branche et les limites (10 et 11 unités).

```python
def calc(u, n):
    if u["type"] == "premium":
        if n > 10:
            p = n * 8.5 * 0.9
        else:
            p = n * 8.5
    else:
        if n > 10:
            p = n * 10 * 0.95
        else:
            p = n * 10
    if u.get("code") == "ETUDIANT":
        p = p * 0.8
    return round(p, 2)

CAS = [({"type": t, **({"code": c} if c else {})}, n)
       for t in ("premium", "standard") for c in (None, "ETUDIANT") for n in (0, 1, 10, 11, 50)]
attendu = {i: calc(u, n) for i, (u, n) in enumerate(CAS)}      # comportement figé
```

**Refactoring** :

```python
PRIX_UNITAIRE = {"premium": 8.5, "standard": 10.0}
REMISE_VOLUME = {"premium": 0.10, "standard": 0.05}
SEUIL_VOLUME = 10                     # remise à partir de 11 unités (strictement plus de 10)
REMISE_ETUDIANT = 0.20

def prix_unitaire(type_client):
    return PRIX_UNITAIRE["premium" if type_client == "premium" else "standard"]

def remise_volume(type_client, quantite):
    if quantite <= SEUIL_VOLUME:
        return 0.0
    return REMISE_VOLUME["premium" if type_client == "premium" else "standard"]

def prix_commande(client, quantite):
    type_client = client["type"]
    total = quantite * prix_unitaire(type_client) * (1 - remise_volume(type_client, quantite))
    if client.get("code") == "ETUDIANT":
        total *= 1 - REMISE_ETUDIANT
    return round(total, 2)

for i, (u, n) in enumerate(CAS):
    assert prix_commande(u, n) == attendu[i], (u, n)
print(f"{len(CAS)} cas identiques")
```

Remarques :

- tout type différent de `"premium"` est traité comme standard : c'était le comportement d'origine, on le **conserve** (et on le rend visible) ; s'il s'agit d'un bug, on le corrigera **ensuite**, dans un commit séparé ;
- les **tarifs** sont désormais des données nommées, modifiables sans toucher à la logique ;
- le seuil « > 10 » est documenté, car c'est exactement le genre de détail qui provoque des erreurs ;
- les flottants : `n * 8.5 * 0.9` et `n * 8.5 * (1 - 0.1)` peuvent différer au dernier bit ; ici l'arrondi final absorbe l'écart, mais en finance on utiliserait `decimal.Decimal`.
:::

::: culture Repères
- **1999** : Martin Fowler publie *Refactoring* (2ᵉ édition en JavaScript en 2018), avec le catalogue des code smells rédigé avec Kent Beck.
- **2001** : PEP 8, guide de style de Python, par Guido van Rossum, Barry Warsaw et Nick Coghlan. **2004** : PEP 20, *The Zen of Python* (Tim Peters) : « Readability counts ».
- **2008** : Robert C. Martin publie *Clean Code*, devenu une référence, mais aussi critiqué pour certains conseils jugés dogmatiques (fonctions extrêmement courtes, par exemple). Le bon sens et le contexte priment.

Ressources : [Catalogue des refactorings (Fowler)](https://refactoring.com/catalog/), [PEP 8 (en français)](https://peps.python.org/pep-0008/), [Refactoring Guru : code smells](https://refactoring.guru/fr/refactoring/smells), [PEP 20](https://peps.python.org/pep-0020/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Objectif | réduire le coût de modification ; le code est lu bien plus qu'écrit |
| Noms | révéler l'intention, l'unité, le type ; booléens en question ; longueur selon la portée |
| Fonctions | une seule chose, un niveau d'abstraction, peu de paramètres, pas d'effet de bord caché ; E/S séparées du calcul |
| Lisibilité | clauses de garde plutôt qu'imbrication ; commentaires sur le **pourquoi** |
| Smells | fonction longue, duplication, nombres magiques, longue liste de paramètres, `if` sur un type, code mort |
| Refactoring | comportement inchangé, petits pas, tests (de caractérisation) avant ; jamais mélangé avec un correctif |

## 🔗 Voir aussi

- **Matière** : [[Cours/clean-code/Index Clean code|Index Clean code]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/clean-code/md/1-solid-erreurs-outils|SOLID, gestion des erreurs, linters et formatters]]
- **Liens** : [[Cours/tests/Index Tests|Tests]] · [[Cours/design-patterns/Index Design patterns|Design patterns]] · [[Cours/revue-de-code/Index Revue de code|Revue de code]]
