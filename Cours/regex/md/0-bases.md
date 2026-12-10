---
title: Expressions régulières — classes, quantificateurs, ancres et groupes
subtitle: Décrire un motif de texte en une ligne pour chercher, valider, extraire et remplacer.
domains: DATA, IA
tags: regex, expressions régulières, classe de caractères, quantificateur, glouton, paresseux, ancre, groupe, capture, groupe nommé, alternative, module re, Python
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Lire et écrire une expression régulière avec classes, quantificateurs et ancres ; distinguer quantificateurs gloutons et paresseux ; capturer avec des groupes (nommés) ; choisir la bonne fonction du module re (search, match, fullmatch, findall, finditer, sub, split) ; éviter les pièges des chaînes brutes et des métacaractères.
---

::: goal Prérequis
- **Python** : chaînes de caractères, listes, boucles, f-strings.
- Aucune connaissance préalable des regex : on part de zéro.
:::

## 1. À quoi sert une regex ?

Une **expression régulière** (regex) décrit un **ensemble de chaînes** par un motif. Elle répond à quatre besoins quotidiens en data :

| Besoin | Exemple | Fonction Python |
| --- | --- | --- |
| **Chercher** | une ligne de log contient-elle une adresse IP ? | `re.search` |
| **Valider** | ce code postal a-t-il exactement 5 chiffres ? | `re.fullmatch` |
| **Extraire** | récupérer tous les montants d'un texte | `re.findall`, `re.finditer` |
| **Transformer** | normaliser des dates `15/03/2026` en `2026-03-15` | `re.sub` |

```python
import re

texte = "Commande 4521 du 15/03/2026 : 3 articles, total 129,90 €. Livraison au 75011."
print(re.search(r"\d{5}", texte).group())            # 75011 : la première suite de 5 chiffres
print(re.findall(r"\d+", texte))                      # ['4521', '15', '03', '2026', '3', '129', '90', '75011']
print(re.sub(r"(\d{2})/(\d{2})/(\d{4})", r"\3-\2-\1", texte)[:35])   # Commande 4521 du 2026-03-15 : 3 art
```

## 2. Caractères et classes

| Motif | Correspond à |
| --- | --- |
| `a`, `7`, `é` | ce caractère littéral |
| `.` | n'importe quel caractère sauf le saut de ligne |
| `[aeiou]` | un caractère **parmi** ceux listés |
| `[a-z0-9]` | un caractère dans ces **intervalles** |
| `[^0-9]` | un caractère **sauf** ceux-là (`^` au début d'une classe = négation) |
| `\d` / `\D` | un chiffre / tout sauf un chiffre |
| `\w` / `\W` | un caractère de « mot » (lettre, chiffre, `_`, y compris accents en Unicode) / l'inverse |
| `\s` / `\S` | un espace blanc (espace, tabulation, saut de ligne) / l'inverse |
| `\.` `\(` `\$` | le caractère spécial **littéral** (échappé) |

Les **métacaractères** `. ^ $ * + ? { } [ ] \ | ( )` ont un sens particulier ; pour les chercher littéralement, on les échappe avec `\` (ou `re.escape(chaine)` pour échapper une chaîne entière fournie par l'utilisateur).

::: warn Toujours des chaînes brutes `r"..."`
En Python, `"\d"` est par chance laissé tel quel, mais `"\b"` est le caractère **retour arrière** et `"\1"` le caractère de code 1. Écrire `r"\b\d+\b"` (chaîne **brute**) transmet les antislashs tels quels au moteur de regex. Réflexe : **toute** regex Python s'écrit avec `r"..."`.
:::

## 3. Quantificateurs

| Quantificateur | Signification |
| --- | --- |
| `*` | 0 fois ou plus |
| `+` | 1 fois ou plus |
| `?` | 0 ou 1 fois (optionnel) |
| `{n}` | exactement \(n\) fois |
| `{n,m}` | entre \(n\) et \(m\) fois |
| `{n,}` | au moins \(n\) fois |

Un quantificateur s'applique à **ce qui le précède immédiatement** : `ab+` = `a` suivi d'un ou plusieurs `b` ; `(ab)+` = une ou plusieurs fois `ab`.

### Glouton ou paresseux

Par défaut, les quantificateurs sont **gloutons** : ils prennent le **plus** de caractères possible, puis reviennent en arrière si nécessaire. Ajouter `?` les rend **paresseux** (le moins possible).

```python
import re

html = '<b>gras</b> et <i>italique</i>'
print(re.findall(r"<.+>", html))      # ['<b>gras</b> et <i>italique</i>'] : glouton, tout d'un bloc
print(re.findall(r"<.+?>", html))     # ['<b>', '</b>', '<i>', '</i>']  : paresseux, balise par balise
print(re.findall(r"<[^>]+>", html))   # même résultat, plus explicite et souvent plus rapide
```

::: tip Préférer une classe négative au `.*?`
`<[^>]+>` (« tout sauf `>` ») exprime précisément l'intention et ne peut pas déborder sur la balise suivante. C'est en général plus clair et plus performant que `.+?`. (Et pour analyser du vrai HTML, on utilise un parseur comme BeautifulSoup, pas une regex.)
:::

## 4. Ancres et frontières

| Ancre | Position |
| --- | --- |
| `^` | début de la chaîne (de chaque ligne avec `re.MULTILINE`) |
| `$` | fin de la chaîne (de chaque ligne avec `re.MULTILINE`) |
| `\b` | frontière de mot (entre un `\w` et un `\W`) |
| `\A`, `\Z` | début et fin absolus de la chaîne |

```python
import re

print(bool(re.search(r"chat", "chaton")))          # True : « chat » est dans « chaton »
print(bool(re.search(r"\bchat\b", "chaton")))      # False : pas un mot entier
print(bool(re.search(r"\bchat\b", "le chat dort")))   # True

journal = "ERROR disque plein\nINFO démarrage\nERROR timeout"
print(re.findall(r"^ERROR (.+)$", journal, flags=re.MULTILINE))   # ['disque plein', 'timeout']
```

## 5. Groupes, captures et alternatives

- `( … )` **groupe** une partie du motif (pour un quantificateur) **et la capture** ;
- `(?: … )` groupe **sans** capturer ;
- `(?P<nom> … )` capture **nommée** (lisible, robuste aux modifications du motif) ;
- `a|b` **alternative** : `a` ou `b` (la priorité est très basse : `^chat|chien$` signifie `(^chat)|(chien$)`).

```python
import re

ligne = '192.168.1.20 - - [15/Mar/2026:10:42:07 +0100] "GET /api/predict HTTP/1.1" 200 512'
motif = re.compile(
    r'(?P<ip>\d{1,3}(?:\.\d{1,3}){3})'          # 4 nombres séparés par des points
    r'.*?\[(?P<date>[^\]]+)\]'                   # tout ce qui est entre crochets
    r' "(?P<methode>GET|POST|PUT|DELETE) (?P<chemin>\S+)'
    r'[^"]*" (?P<code>\d{3}) (?P<taille>\d+)'
)
m = motif.search(ligne)
print(m.group("ip"), m.group("methode"), m.group("chemin"), m.group("code"))   # 192.168.1.20 GET /api/predict 200
print(m.groupdict()["date"])                                                     # 15/Mar/2026:10:42:07 +0100
```

`re.compile` précompile un motif réutilisé (Python garde aussi un cache des motifs récents). Avec `re.VERBOSE`, on peut écrire la regex sur plusieurs lignes avec des commentaires.

## 6. Les fonctions du module `re`

| Fonction | Renvoie | Piège |
| --- | --- | --- |
| `re.search(p, s)` | le **premier** match n'importe où, ou `None` | tester `None` avant `.group()` |
| `re.match(p, s)` | un match **au début** seulement | ne vérifie **pas** la fin : `re.match(r"\d+", "12abc")` réussit |
| `re.fullmatch(p, s)` | un match sur **toute** la chaîne | — la bonne fonction pour **valider** |
| `re.findall(p, s)` | liste des chaînes trouvées | avec des groupes : renvoie les **groupes**, pas le match entier |
| `re.finditer(p, s)` | itérateur d'objets match (positions, groupes) | — pour de gros textes ou besoin des positions |
| `re.sub(p, r, s)` | chaîne avec remplacements (`\1`, `\g<nom>`, ou une fonction) | — |
| `re.split(p, s)` | découpage selon le motif | les groupes capturants sont inclus dans le résultat |

```python
import re

print(re.match(r"\d{5}", "750112"), re.fullmatch(r"\d{5}", "750112"))   # un match… puis None : 6 chiffres
print(re.findall(r"(\d+),(\d{2}) €", "12,50 € et 7,99 €"))               # [('12', '50'), ('7', '99')] : les groupes
print(re.split(r"[;,]\s*", "rouge, vert;bleu,  jaune"))                  # ['rouge', 'vert', 'bleu', 'jaune']

def en_centimes(m):
    return str(int(m.group(1)) * 100 + int(m.group(2)))
print(re.sub(r"(\d+),(\d{2}) €", en_centimes, "Prix : 12,50 € puis 7,99 €"))   # Prix : 1250 puis 799
```

::: quiz Quiz 1.1 — Valider un code postal
Quelle instruction vérifie qu'une chaîne `cp` est **exactement** un code postal français à 5 chiffres ?

- [ ] `re.search(r"\d{5}", cp)`
- [ ] `re.match(r"\d{5}", cp)`
- [x] `re.fullmatch(r"\d{5}", cp)`
- [ ] `re.findall(r"\d", cp)`
  > `search` accepte « abc75011xyz », `match` accepte « 750112 » (6 chiffres : il ne vérifie que le début). `fullmatch` exige que **toute** la chaîne corresponde. Équivalent : `re.match(r"\d{5}\Z", cp)`. (Pour être précis, un vrai code postal a d'autres contraintes : on valide alors aussi contre un référentiel.)
:::

::: quiz Quiz 1.2 — Glouton
Que renvoie `re.findall(r'"(.*)"', 'nom="Ada" ville="Paris"')` ?

- [ ] `['Ada', 'Paris']`
- [x] `['Ada" ville="Paris']`
- [ ] `['"Ada"', '"Paris"']`
- [ ] `[]`
  > `.*` est glouton : il va jusqu'au **dernier** guillemet possible. Pour obtenir `['Ada', 'Paris']`, utiliser `"(.*?)"` ou mieux `"([^"]*)"`. Et `findall` renvoie le contenu du **groupe**, sans les guillemets.
:::

::: exo Exercice 1 — Nettoyer des numéros de téléphone
Une colonne contient des numéros français saisis librement : `"06 12 34 56 78"`, `"06.12.34.56.78"`, `"+33 6 12 34 56 78"`, `"0612345678"`, `"tel: 06-12-34-56-78"`, `"inconnu"`. Écris une fonction qui renvoie le format normalisé `+33612345678`, ou `None` si le numéro est invalide.
?? Voir la solution
```python
import re

def normaliser(tel):
    chiffres = re.sub(r"\D", "", tel)                 # ne garder que les chiffres
    if re.fullmatch(r"33[1-9]\d{8}", chiffres):       # +33 6 12… → 33612…
        return "+" + chiffres
    if re.fullmatch(r"0[1-9]\d{8}", chiffres):        # 06 12… → +336 12…
        return "+33" + chiffres[1:]
    return None

for t in ["06 12 34 56 78", "06.12.34.56.78", "+33 6 12 34 56 78", "0612345678", "tel: 06-12-34-56-78", "inconnu", "0012"]:
    print(f"{t!r:24} → {normaliser(t)}")
```

Stratégie en deux temps, plus robuste qu'une regex géante : **normaliser** (supprimer tout ce qui n'est pas un chiffre avec `\D`), puis **valider** la forme exacte avec `fullmatch`. Pour un usage réel (numéros internationaux, types de lignes), la bibliothèque `phonenumbers` (portage de libphonenumber de Google) est la référence.
:::

::: culture Repères
- Le mathématicien **Stephen Kleene** définit les « ensembles réguliers » en 1951 (l'étoile `*` porte son nom : étoile de Kleene).
- **Ken Thompson** les met en œuvre dans l'éditeur QED puis dans `ed` (1968-1969) ; la commande `g/re/p` (*global regular expression print*) d'`ed` donne son nom à **grep**.
- **Perl** (Larry Wall, 1987) popularise les regex « modernes » (paresseux, lookarounds) ; la bibliothèque **PCRE** (1997) les diffuse partout. Le module `re` de Python en suit largement la syntaxe.

Ressources : [Documentation du module re](https://docs.python.org/fr/3/library/re.html), [HOWTO regex de Python](https://docs.python.org/fr/3/howto/regex.html), [regex101 (tester et expliquer une regex)](https://regex101.com/), [RegexOne (exercices interactifs)](https://regexone.com/).
:::

## Synthèse

| Élément | À retenir |
| --- | --- |
| Classes | `[abc]`, `[a-z]`, `[^…]`, `\d \w \s` et leurs inverses majuscules |
| Quantificateurs | `* + ? {n,m}` ; gloutons par défaut, `?` pour paresseux ; préférer `[^x]+` |
| Ancres | `^ $ \b \A \Z` ; `re.MULTILINE` pour travailler ligne par ligne |
| Groupes | `( )` capture, `(?: )` sans capture, `(?P<nom> )` nommé, `\|` alternative |
| Fonctions | `fullmatch` pour valider, `search` pour trouver, `finditer`/`findall`, `sub`, `split` |
| Syntaxe Python | toujours `r"..."`, `re.escape` pour une entrée utilisateur |

## 🔗 Voir aussi

- **Matière** : [[Cours/regex/Index Regex|Index Expressions régulières]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/regex/md/1-avance-outils|Lookarounds, performance et regex en ligne de commande]]
- **Liens** : [[Cours/python/Index Python & Data|Python & Data]] · [[Cours/linux/Index Linux|Linux]]
