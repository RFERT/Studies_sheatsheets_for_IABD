---
title: Antisèche Regex
subtitle: Classes, quantificateurs, ancres, groupes, module re, lookarounds, drapeaux, ReDoS, grep/sed et regex dans pandas et SQL — l'essentiel sur une page.
domains: DATA
tags: regex, expressions régulières, classe, quantificateur, glouton, paresseux, ancre, frontière de mot, groupe, capture, groupe nommé, alternative, re, fullmatch, search, findall, sub, lookahead, lookbehind, drapeaux, VERBOSE, ReDoS, grep, sed, pandas, str.extract, PostgreSQL
niveau: Révision express
---

Fiche de révision des deux modules : la syntaxe, puis les techniques avancées et les outils.

## Syntaxe de base

| Élément | Sens |
| --- | --- |
| `.` | n'importe quel caractère (sauf `\n`) |
| `[abc]`, `[a-z]`, `[^0-9]` | classe, intervalle, négation |
| `\d \w \s` | chiffre, caractère de mot, espace (Unicode par défaut en Python) |
| `\D \W \S` | leurs inverses |
| `*` `+` `?` `{n,m}` | 0+, 1+, 0 ou 1, entre n et m |
| `*?` `+?` | versions **paresseuses** |
| `^` `$` | début / fin (de ligne avec `re.M`) |
| `\b` | frontière de mot |
| `( )` `(?: )` `(?P<nom> )` | capture, sans capture, nommée |
| `a\|b` | alternative |

::: tip
Glouton par défaut : `<.+>` sur `<a><b>` capture tout. Préférer une classe niée `<[^>]+>`, plus claire et plus rapide que `<.+?>`.
:::

## Le module re

```python
import re
texte = "Commande #A-1042 du 2026-03-14, total 129,90 €. Commande #B-7 du 2026-03-15."
print(re.findall(r"#([A-Z])-(\d+)", texte))
for m in re.finditer(r"(?P<a>\d{4})-(?P<m>\d{2})-(?P<j>\d{2})", texte):
    print(m.group("j"), m.group("m"), m.group("a"), m.start())
print(re.sub(r"(\d+),(\d{2})", r"\1.\2", texte)[:60])
print(bool(re.fullmatch(r"[A-Z]-\d{1,5}", "A-1042")), bool(re.fullmatch(r"[A-Z]-\d{1,5}", "A-1042x")))
print(re.split(r"\s*[;,]\s*", "a, b ;c"))
print(re.escape("prix (TTC)?"))
```

| Fonction | Usage |
| --- | --- |
| `fullmatch` | **valider** une chaîne entière |
| `search` | trouver la première occurrence |
| `findall` / `finditer` | toutes les occurrences (liste / itérateur de `Match`) |
| `sub` | remplacer (`\1`, `\g<nom>`) |
| `split` | découper |

Toujours des chaînes **brutes** `r"..."` ; `re.escape` pour insérer une entrée utilisateur ; `re.compile` pour réutiliser.

## Lookarounds

`(?=…)` suivi de · `(?!…)` non suivi de · `(?<=…)` précédé de · `(?<!…)` non précédé de. Testent **sans consommer** ; lookbehind de largeur fixe dans `re`.

```python
import re
print(re.findall(r"(?<=€)\s?(\d+)", "€ 12 et € 30, mais 5 $"))            # ['12', '30'] : le groupe exclut l'espace
print(bool(re.fullmatch(r"(?=.*\d)(?=.*[A-Z]).{8,}", "Motdepasse9")))   # au moins un chiffre et une majuscule
```

## Drapeaux

`re.I` (casse), `re.M` (`^ $` par ligne), `re.S` (`.` inclut `\n`), `re.X` (VERBOSE : espaces et commentaires), `re.A` (`\w \d` en ASCII).

## ReDoS

Quantificateurs **imbriqués** ou alternatives qui se **recouvrent** (`(a+)+$`, `(\w|\d)*`) → backtracking exponentiel sur une entrée qui échoue. Parades : borner la longueur de l'entrée, réécrire, groupes atomiques / quantificateurs possessifs (Python 3.11+), moteur linéaire (RE2).

## En ligne de commande et en data

```bash
grep -E "ERROR|WARN" app.log           # ERE (pas de \d : utiliser [0-9])
grep -P "\d{3}-\d{4}" f.txt            # PCRE (GNU grep)
sed -E 's/([0-9]+),([0-9]{2})/\1.\2/g' prix.txt
```

pandas : `df["code"].str.extract(r"(?P<lettre>[A-Z])-(?P<num>\d+)")`, `.str.contains(r"...", regex=True)`. PostgreSQL : `~`, `regexp_replace` ; Spark : `rlike`, `regexp_extract`.

::: warn
Une regex valide une **forme**, pas un **sens** : pour des dates, du HTML, du JSON ou des e-mails, utiliser un vrai parseur (`datetime.strptime`, `html.parser`, `json`).
:::

::: quiz Auto-test — fullmatch
`re.search(r"\d{5}", "750012")` renvoie-t-il une correspondance ?
- [x] Oui : `search` trouve 5 chiffres à l'intérieur ; il faut `fullmatch` pour valider un code postal
- [ ] Non, il y a 6 chiffres
- [ ] Erreur de syntaxe
> `search` cherche n'importe où ; `fullmatch` (ou `^…$`) exige que toute la chaîne corresponde.
:::

::: culture Ressources
- [Documentation re](https://docs.python.org/3/library/re.html) · [Regex HOWTO](https://docs.python.org/3/howto/regex.html) · [regex101](https://regex101.com/) · [OWASP : ReDoS](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS)
:::
