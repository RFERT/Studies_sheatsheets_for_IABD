---
title: Regex avancées — lookarounds, performance, pandas et ligne de commande
subtitle: Assertions, drapeaux, backtracking catastrophique (ReDoS) et regex dans grep, sed, pandas et SQL.
domains: DATA, BIG DATA
tags: regex, lookahead, lookbehind, drapeaux, re.VERBOSE, Unicode, backtracking, ReDoS, groupe atomique, grep, sed, ERE, PCRE, pandas, str.extract, PostgreSQL
niveau: Intermédiaire
duree: 60 min
objectifs: Écrire des assertions avant/arrière ; utiliser les drapeaux (IGNORECASE, MULTILINE, DOTALL, VERBOSE) ; reconnaître et corriger un motif à backtracking catastrophique ; transposer une regex vers grep/sed (BRE, ERE, PCRE) ; appliquer des regex à grande échelle avec pandas et SQL.
---

::: goal Prérequis
- [[Cours/regex/md/0-bases|Module 1]] : classes, quantificateurs, ancres, groupes, module `re`.
- Notions de **Linux** (terminal, pipes) et de **pandas**.
:::

## 1. Lookarounds : tester sans consommer

Une **assertion** vérifie ce qui se trouve **autour** d'une position sans l'inclure dans le match.

| Syntaxe | Nom | « La position courante est… » |
| --- | --- | --- |
| `(?=X)` | lookahead positif | suivie de X |
| `(?!X)` | lookahead négatif | **pas** suivie de X |
| `(?<=X)` | lookbehind positif | précédée de X |
| `(?<!X)` | lookbehind négatif | **pas** précédée de X |

```python
import re

texte = "Prix : 120 €, remise 15 %, frais 8 €, code 2026"
print(re.findall(r"\d+(?= €)", texte))        # ['120', '8']  : nombres suivis de « € »
print(re.findall(r"\b\d+\b(?! [€%])", texte)) # ['2026']      : ni € ni %
print(re.findall(r"(?<=code )\d+", texte))    # ['2026']      : précédé de « code »

# Plusieurs conditions sur un mot de passe : chaque lookahead teste depuis le début
fort = re.compile(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{12,}$")
for mdp in ["motdepasse", "MotDePasse2026", "MotDePasse2026!"]:
    print(mdp, bool(fort.match(mdp)))         # False, False, True
```

::: warn Lookbehind de largeur fixe
Le module `re` de Python exige un lookbehind de **longueur fixe** : `(?<=€|EUR)` est refusé (« look-behind requires fixed-width pattern »), car les alternatives ont des longueurs différentes. Solutions : `(?:(?<=€)|(?<=EUR))`, un groupe capturant classique, ou le module tiers `regex`, qui accepte les lookbehinds de largeur variable.
:::

Un usage classique : **insérer** quelque chose à une position, par exemple des séparateurs de milliers.

```python
import re
print(re.sub(r"\B(?=(\d{3})+(?!\d))", " ", "1234567890"))   # 1 234 567 890
```

À lire ainsi : « une position qui n'est pas une frontière de mot (`\B`) et qui est suivie d'un ou plusieurs blocs de 3 chiffres, puis de quelque chose qui n'est plus un chiffre ».

## 2. Drapeaux et Unicode

| Drapeau | Effet |
| --- | --- |
| `re.IGNORECASE` (`re.I`) | insensible à la casse |
| `re.MULTILINE` (`re.M`) | `^` et `$` s'appliquent à chaque ligne |
| `re.DOTALL` (`re.S`) | `.` accepte aussi `\n` |
| `re.VERBOSE` (`re.X`) | espaces ignorés et commentaires `#` autorisés |
| `re.ASCII` (`re.A`) | `\w`, `\d`, `\s` limités à l'ASCII |

On peut aussi les écrire **dans** le motif : `(?i)chat`.

```python
import re

date_iso = re.compile(r"""
    (?P<annee>\d{4}) -      # année sur 4 chiffres
    (?P<mois>0[1-9]|1[0-2]) -   # mois 01 à 12
    (?P<jour>0[1-9]|[12]\d|3[01])   # jour 01 à 31 (sans contrôle du calendrier)
""", re.VERBOSE)
print(date_iso.fullmatch("2026-03-15").groupdict())   # {'annee': '2026', 'mois': '03', 'jour': '15'}
print(date_iso.fullmatch("2026-13-01"))                # None

print(re.findall(r"\w+", "café naïve"))              # ['café', 'naïve'] : \w est Unicode par défaut
print(re.findall(r"\w+", "café naïve", re.ASCII))    # ['caf', 'na', 've']
print(re.findall(r"\d", "٣4"))                        # ['٣', '4'] : chiffre arabe-indien inclus !
```

::: tip Une regex ne remplace pas un parseur
La regex de date ci-dessus accepte `2026-02-31`. Une regex valide la **forme** ; la **sémantique** se vérifie avec le bon outil (`datetime.date.fromisoformat`). Même logique pour les e-mails (on vérifie l'envoi d'un lien), le HTML, le JSON ou le CSV : on utilise un parseur.
:::

## 3. Performance et backtracking catastrophique (ReDoS)

Le moteur de Python (comme ceux de Perl, Java ou JavaScript) fonctionne par **backtracking** : face à un choix, il essaie une option et revient en arrière si elle échoue. Avec des quantificateurs **imbriqués** qui peuvent découper la même chaîne de nombreuses façons, le nombre d'essais devient **exponentiel** lorsque le match échoue.

```python
import re, time

motif = re.compile(r"^(a+)+$")
for n in (16, 18, 20, 22):
    debut = time.perf_counter()
    motif.match("a" * n + "!")              # échec garanti à cause du « ! »
    print(n, f"{time.perf_counter() - debut:.3f} s")   # le temps est multiplié par ~4 tous les +2
```

`(a+)+` peut découper `aaaa` en `aaaa`, `aaa|a`, `aa|aa`, `a|a|a|a`… soit \(2^{n-1}\) façons, toutes essayées avant d'abandonner. Un attaquant qui contrôle l'entrée peut ainsi bloquer un serveur : c'est un **ReDoS** (*Regular expression Denial of Service*).

| Symptôme dangereux | Correction |
| --- | --- |
| quantificateurs imbriqués `(a+)+`, `(\w*)*` | aplatir : `a+` |
| alternatives qui se recouvrent `(a\|aa)+`, `(\w\|\d)+` | rendre les branches exclusives |
| `.*` répétés `.*x.*y.*` sur de longues lignes | classes négatives `[^x]*` |
| entrée utilisateur non bornée | limiter la longueur **avant** la regex |

Depuis Python 3.11, le module `re` gère les **groupes atomiques** `(?>…)` et les **quantificateurs possessifs** `*+`, `++`, `?+` : ils interdisent le retour en arrière dans la partie concernée, ce qui coupe court à l'explosion. Les moteurs à **automate** (RE2 de Google, la crate `regex` de Rust, Go) garantissent un temps linéaire, mais n'offrent ni lookarounds ni références arrière.

::: culture Deux pannes célèbres
- **20 juillet 2016** : Stack Overflow est indisponible environ 34 minutes. Une regex qui supprimait les espaces en fin de ligne a fait du backtracking quadratique sur un message contenant environ 20 000 espaces consécutifs.
- **2 juillet 2019** : une règle du pare-feu applicatif de **Cloudflare** contenant `.*(?:.*=.*)` sature les CPU de tout le réseau pendant environ 27 minutes. Cloudflare a ensuite migré vers des moteurs à temps linéaire.

Sources : [Post-mortem Stack Exchange (2016)](https://stackstatus.tumblr.com/post/147710624694/outage-postmortem-july-20-2016), [Post-mortem Cloudflare (2019)](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/), [OWASP : ReDoS](https://owasp.org/www-community/attacks/Regular_expression_Denial_of_Service_-_ReDoS).
:::

## 4. Regex en ligne de commande

Il existe plusieurs **dialectes**, et c'est la principale source de confusion :

| Dialecte | Outils | Particularités |
| --- | --- | --- |
| **BRE** (basique, POSIX) | `grep`, `sed` par défaut | `+ ? \| ( ) { }` doivent être **échappés** pour être spéciaux |
| **ERE** (étendu, POSIX) | `grep -E`, `sed -E`, `awk` | syntaxe « normale » ; **pas** de `\d` : utiliser `[0-9]` ou `[[:digit:]]` |
| **PCRE** (compatible Perl) | `grep -P` (GNU), `rg` (ripgrep, avec `-P` pour les lookarounds) | `\d`, lookarounds, paresseux |

```bash
# Lignes d'erreur 5xx dans un log d'accès (ERE)
grep -E '" 5[0-9]{2} ' access.log | head

# Compter les IP distinctes qui ont fait un 404
grep -E '" 404 ' access.log | grep -oE '^[0-9]{1,3}(\.[0-9]{1,3}){3}' | sort | uniq -c | sort -rn | head

# Options utiles : -i (casse), -v (inverser), -o (seulement le match), -c (compter), -r (récursif), -n (numéros)
grep -rnE 'TODO|FIXME' src/

# sed : remplacer des dates JJ/MM/AAAA par AAAA-MM-JJ (ERE, références arrière \1)
sed -E 's#([0-9]{2})/([0-9]{2})/([0-9]{4})#\3-\2-\1#g' export.csv > export_iso.csv

# Modifier un fichier sur place (GNU sed ; sur macOS : sed -i '' ...)
sed -i -E 's/^debug *= *true/debug = false/' config.ini
```

::: warn Les guillemets du shell
Dans un shell, entourer la regex de **guillemets simples** `'...'` : sinon le shell interprète `$`, `*` ou `!` avant que `grep` ne les voie. Sous PowerShell, l'équivalent de grep est `Select-String -Pattern` (moteur .NET, proche de PCRE).
:::

## 5. Regex à l'échelle d'un DataFrame et en SQL

pandas applique une regex à toute une colonne grâce aux méthodes vectorisées `.str` :

```python
import pandas as pd

df = pd.DataFrame({"brut": ["Réf A-102 (12,50 €)", "réf b-7 (3 €)", "sans référence", "Réf C-3310 (1 200,00 €)"]})
motif = r"(?i)réf (?P<serie>[a-z])-(?P<numero>\d+) \((?P<prix>[\d ,]+) €\)"

extrait = df["brut"].str.extract(motif)        # un DataFrame, une colonne par groupe nommé
extrait["serie"] = extrait["serie"].str.upper()
extrait["prix"] = (extrait["prix"].str.replace(r"\s", "", regex=True)   # regex=True explicite (défaut False depuis pandas 2.0)
                                  .str.replace(",", ".", regex=False)
                                  .astype(float))
print(extrait)
print(df["brut"].str.contains(r"\d", regex=True).sum())   # 3 lignes contiennent un chiffre
```

En SQL, chaque SGBD a sa syntaxe. Dans **PostgreSQL** : `~` (sensible à la casse), `~*` (insensible), `regexp_replace`, `regexp_substr` (PostgreSQL 15+) :

```sql
SELECT email
FROM clients
WHERE email !~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$';     -- e-mails mal formés (!~* = ne correspond pas)

SELECT regexp_replace(telephone, '\D', '', 'g') AS tel_chiffres FROM clients;
```

Spark propose `rlike`, `regexp_extract` et `regexp_replace`, qui utilisent le moteur **Java**, dont la syntaxe est proche de celle de Python.

::: quiz Quiz 2.1 — Lookahead
Que renvoie `re.findall(r"\w+(?=\.csv)", "data.csv, notes.txt, ventes.csv")` ?

- [ ] `['data.csv', 'ventes.csv']`
- [x] `['data', 'ventes']`
- [ ] `['.csv', '.csv']`
- [ ] `['data', 'notes', 'ventes']`
  > Le lookahead `(?=\.csv)` exige que « .csv » suive, mais **ne l'inclut pas** dans le match. `notes` est exclu parce qu'il est suivi de « .txt ».
:::

::: quiz Quiz 2.2 — Dialectes
Pourquoi `grep -E '\d{3}' fichier` ne trouve-t-il pas les nombres à 3 chiffres avec GNU grep ?

- [ ] `-E` désactive les quantificateurs `{}`
- [x] `\d` n'appartient pas aux ERE POSIX : il faut `[0-9]`, `[[:digit:]]` ou `grep -P`
- [ ] Il faut écrire `\d\{3\}`
- [ ] grep ne cherche que des mots entiers
  > `\d` est une extension Perl/PCRE. En ERE, `{3}` fonctionne, mais `\d` n'est pas défini (selon la version de grep, il est traité comme un `d` littéral ou provoque un avertissement). Solutions : `grep -E '[0-9]{3}'` ou `grep -P '\d{3}'`.
:::

::: quiz Quiz 2.3 — ReDoS
Lequel de ces motifs présente un risque de backtracking catastrophique sur une longue entrée **qui ne correspond pas** ?

- [ ] `^[a-z]+@[a-z]+\.[a-z]{2,}$`
- [x] `^([a-z]+\.?)+@`
- [ ] `^\d{4}-\d{2}-\d{2}$`
- [ ] `^[^,]*,[^,]*$`
  > Dans `([a-z]+\.?)+`, le point est **optionnel** : une suite de lettres peut donc être découpée en groupes de mille façons (`abc` = `abc` ou `ab|c` ou `a|b|c`…). C'est le schéma `(a+)+` déguisé. Correction : rendre le séparateur obligatoire, par exemple `^[a-z]+(?:\.[a-z]+)*@`.
:::

::: exo Exercice 2 — Analyser des logs avec Python, puis en shell
On dispose de lignes de log :

```text
2026-03-15T10:42:07Z level=ERROR service=api latency_ms=1532 msg="timeout upstream"
2026-03-15T10:42:09Z level=INFO service=worker latency_ms=12 msg="job done"
2026-03-15T10:43:00Z level=ERROR service=api latency_ms=88 msg="bad request"
```

1. En Python, extraire pour chaque ligne `level`, `service`, `latency_ms` (en entier) et `msg`, puis calculer la latence moyenne des erreurs par service.
2. Donner une commande shell qui compte les erreurs par service.
?? Voir la solution
```python
import re
from collections import defaultdict

logs = '''2026-03-15T10:42:07Z level=ERROR service=api latency_ms=1532 msg="timeout upstream"
2026-03-15T10:42:09Z level=INFO service=worker latency_ms=12 msg="job done"
2026-03-15T10:43:00Z level=ERROR service=api latency_ms=88 msg="bad request"'''

ligne_re = re.compile(
    r'level=(?P<level>\w+) service=(?P<service>[\w-]+) '
    r'latency_ms=(?P<latency>\d+) msg="(?P<msg>[^"]*)"'
)
latences = defaultdict(list)
for m in ligne_re.finditer(logs):
    if m["level"] == "ERROR":                       # m["x"] équivaut à m.group("x")
        latences[m["service"]].append(int(m["latency"]))
print({s: sum(v) / len(v) for s, v in latences.items()})   # {'api': 810.0}
```

```bash
grep 'level=ERROR' app.log | grep -oE 'service=[a-z-]+' | sort | uniq -c
#   2 service=api
```

Points clés : `[^"]*` pour le message (jamais `.*` entre guillemets), `finditer` pour parcourir sans construire de liste intermédiaire, et conversion en `int` **après** l'extraction (une regex renvoie toujours des chaînes). En production, on préfère émettre des logs **structurés en JSON** pour ne plus avoir à les parser avec des regex (voir [[Cours/observabilite/md/0-logs-metriques-traces|Observabilité]]).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Lookarounds | `(?=)`, `(?!)`, `(?<=)`, `(?<!)` testent sans consommer ; lookbehind de largeur fixe dans `re` |
| Drapeaux | `I`, `M`, `S`, `X` (VERBOSE pour commenter), `A` ; `\w` et `\d` sont Unicode par défaut |
| Performance | quantificateurs imbriqués et alternatives qui se recouvrent → ReDoS ; borner l'entrée ; groupes atomiques (3.11+) ou moteur linéaire |
| Shell | BRE (`grep`, `sed`), ERE (`-E`, sans `\d`), PCRE (`grep -P`) ; guillemets simples |
| Data | `.str.extract` avec groupes nommés, `.str.contains`, `regex=True` explicite ; `~`/`regexp_replace` en PostgreSQL, `rlike` en Spark |
| Limite | une regex valide une forme ; un parseur valide le sens (dates, HTML, JSON, e-mails) |

## 🔗 Voir aussi

- **Matière** : [[Cours/regex/Index Regex|Index Expressions régulières]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/regex/md/0-bases|Classes, quantificateurs, ancres et groupes]]
- **Liens** : [[Cours/linux/Index Linux|Linux]] · [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]] · [[Cours/observabilite/Index Observabilité|Observabilité]]
