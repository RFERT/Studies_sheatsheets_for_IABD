---
title: Module 7 — Parseurs par combinateurs (avec nom)
subtitle: Construire des analyseurs de texte en assemblant de petites fonctions, d'abord à la main, puis avec la crate nom ; application aux dates, aux logs et aux expressions arithmétiques.
domains: DATA, BIG DATA, IA
tags: parseur, parser, combinateur, nom, IResult, Parser, tag, char, digit1, alt, delimited, preceded, separated_list0, fold_many0, map_res, verify, all_consuming, grammaire, précédence, arbre syntaxique, Parsec
niveau: Avancé
duree: 90 min
objectifs: Comprendre qu'un **parseur** est une simple fonction `entrée → Result<(reste, valeur), erreur>` ; écrire ses **propres combinateurs** (`map`, `paire`, `ou`, `plusieurs`) avec des closures ; utiliser **nom 8** (`tag`, `char`, `digit1`, `alt`, `delimited`, `separated_list0`, `fold_many0`, `verify`, `all_consuming`) ; parser des **dates**, des **lignes de logs** et des **expressions arithmétiques** avec priorités, jusqu'à l'arbre du module 4.
---

## 1. Un parseur est une fonction

Lire un format texte (CSV, logs, configuration, mini-langage) revient à répondre à une question : « le début de
cette entrée a-t-il la forme attendue, et que vaut-il ? ». La programmation fonctionnelle y répond par une idée
simple et puissante :

::: def Parseur
Une fonction qui prend une entrée et renvoie **soit** un succès `(reste, valeur)` (ce qui n'a pas été consommé et
la valeur reconnue), **soit** une erreur. En Rust : `fn(&str) -> Result<(&str, T), Erreur>`.
:::

::: def Combinateur de parseurs
Une fonction qui **prend des parseurs et renvoie un parseur** : « l'un puis l'autre », « l'un ou l'autre »,
« plusieurs fois », « transformer le résultat ». C'est une fonction d'ordre supérieur (module 1) appliquée aux
parseurs. On construit un parseur complexe en **composant** de tout petits parseurs, sans jamais gérer un indice
de position à la main.
:::

## 2. Écrire ses propres combinateurs

Avant d'utiliser une bibliothèque, construisons tout à partir de rien, avec seulement des closures :

```rust
// Résultat d'un parseur : (reste de l'entrée, valeur) ou message d'erreur
type Res<'a, T> = Result<(&'a str, T), String>;

// Parseurs de base
fn caractere<'a>(attendu: char) -> impl Fn(&'a str) -> Res<'a, char> {
    move |entree| match entree.chars().next() {
        Some(c) if c == attendu => Ok((&entree[c.len_utf8()..], c)),
        _ => Err(format!("attendu '{attendu}' au début de « {entree} »")),
    }
}

fn nombre(entree: &str) -> Res<'_, u32> {
    let fin = entree.find(|c: char| !c.is_ascii_digit()).unwrap_or(entree.len());
    if fin == 0 {
        return Err(format!("attendu un nombre au début de « {entree} »"));
    }
    let n = entree[..fin].parse().map_err(|e| format!("{e}"))?;
    Ok((&entree[fin..], n))
}

// Combinateurs : ils prennent des parseurs et renvoient un parseur
fn map<'a, A, B>(p: impl Fn(&'a str) -> Res<'a, A>, f: impl Fn(A) -> B) -> impl Fn(&'a str) -> Res<'a, B> {
    move |entree| p(entree).map(|(reste, a)| (reste, f(a)))
}

fn paire<'a, A, B>(
    p1: impl Fn(&'a str) -> Res<'a, A>,
    p2: impl Fn(&'a str) -> Res<'a, B>,
) -> impl Fn(&'a str) -> Res<'a, (A, B)> {
    move |entree| {
        let (reste, a) = p1(entree)?;      // si p1 échoue, toute la paire échoue
        let (reste, b) = p2(reste)?;       // p2 repart de ce que p1 n'a pas consommé
        Ok((reste, (a, b)))
    }
}

fn ou<'a, A>(p1: impl Fn(&'a str) -> Res<'a, A>, p2: impl Fn(&'a str) -> Res<'a, A>) -> impl Fn(&'a str) -> Res<'a, A> {
    move |entree| p1(entree).or_else(|_| p2(entree))   // retour en arrière : p2 repart du début
}

fn plusieurs<'a, A>(p: impl Fn(&'a str) -> Res<'a, A>) -> impl Fn(&'a str) -> Res<'a, Vec<A>> {
    move |mut entree| {
        let mut valeurs = Vec::new();
        while let Ok((reste, a)) = p(entree) {
            valeurs.push(a);
            entree = reste;
        }
        Ok((entree, valeurs))               // zéro occurrence : c'est un succès (liste vide)
    }
}

fn main() {
    // Une heure « HH:MM » convertie en minutes
    let heure = map(paire(nombre, paire(caractere(':'), nombre)), |(h, (_, m))| h * 60 + m);
    println!("{:?}", heure("12:45 reste"));        // Ok((" reste", 765))
    println!("{:?}", heure("12h45"));              // Err("attendu ':' au début de « h45 »")

    // Une liste « 1,2,3 »
    let liste = map(
        paire(nombre, plusieurs(map(paire(caractere(','), nombre), |(_, n)| n))),
        |(premier, mut suite)| { suite.insert(0, premier); suite },
    );
    println!("{:?}", liste("4,8,15,16"));          // Ok(("", [4, 8, 15, 16]))

    // Un signe optionnel : « + » ou « - »
    let signe = ou(caractere('+'), caractere('-'));
    println!("{:?} {:?}", signe("-3"), signe("x").is_err());   // Ok(("3", '-')) true
}
```

::: theorem Ce qu'il faut retenir de cette construction
- Un parseur ne **modifie** rien : il renvoie le reste de l'entrée. Le « curseur » est passé de main en main, comme
  l'accumulateur d'un `fold`.
- `paire` enchaîne avec `?` : c'est exactement le **`and_then`** des `Result` (module 3), le premier échec
  court-circuite la suite.
- `ou` revient au début de l'entrée si la première branche échoue (*backtracking*) : possible parce que l'entrée
  n'est jamais modifiée.
:::

::: warn La boucle infinie de `plusieurs`
Si le parseur donné à `plusieurs` réussit **sans rien consommer** (par exemple « zéro ou plusieurs espaces »), la
boucle ne s'arrête jamais : même entrée, même succès. nom détecte ce cas et renvoie une erreur plutôt que de boucler.
:::

## 3. La crate `nom`

[nom](https://docs.rs/nom/latest/nom/) fournit des dizaines de combinateurs rapides et sans copie (ils renvoient
des tranches de l'entrée). Avec **nom 8**, un parseur implémente le trait `Parser` : on construit un parseur par
combinaison, puis on l'appelle avec **`.parse(entree)`**.

```toml
[dependencies]
nom = "8"
```

| Combinateur | Rôle | Équivalent maison |
|---|---|---|
| `tag("GET")` | reconnaître un texte exact | — |
| `char(':')` | un caractère précis | `caractere(':')` |
| `digit1`, `alpha1`, `space1`, `multispace0` | une suite de chiffres, lettres, espaces | — |
| `character::complete::u32`, `i64`… | un entier déjà converti | `nombre` |
| `(p1, p2, p3)` (un tuple) | les parseurs l'un après l'autre | `paire` |
| `alt((p1, p2))` | le premier qui réussit | `ou` |
| `map(p, f)` / `map_res(p, f)` | transformer (avec une conversion qui peut échouer) | `map` |
| `value(v, p)` | renvoyer `v` si `p` réussit | — |
| `preceded(a, p)` / `terminated(p, b)` / `delimited(a, p, b)` | garder seulement le résultat de `p` | — |
| `separated_pair(a, sep, b)` | `a sep b` → `(a, b)` | — |
| `separated_list0(sep, p)` | `p sep p sep p` → `Vec` | `plusieurs` |
| `many0(p)` / `fold_many0(p, init, f)` | répéter (en collectant ou en repliant) | `plusieurs` |
| `opt(p)` | rendre facultatif → `Option` | — |
| `verify(p, cond)` | valider le résultat | — |
| `all_consuming(p)` | échouer s'il reste de l'entrée | — |

### Premier exemple : une date

```rust
use nom::character::complete::{char, u32 as entier};
use nom::combinator::{all_consuming, verify};
use nom::{IResult, Parser};

#[derive(Debug, PartialEq)]
struct Date { annee: u32, mois: u32, jour: u32 }

fn date(entree: &str) -> IResult<&str, Date> {
    let mois = verify(entier, |m: &u32| (1..=12).contains(m));
    let jour = verify(entier, |j: &u32| (1..=31).contains(j));
    let (reste, (annee, _, mois, _, jour)) = (entier, char('-'), mois, char('-'), jour).parse(entree)?;
    Ok((reste, Date { annee, mois, jour }))
}

fn main() {
    println!("{:?}", date("2026-12-10 suite"));
    // Ok((" suite", Date { annee: 2026, mois: 12, jour: 10 }))
    println!("{:?}", date("2026-13-01").is_err());                        // true : mois 13 refusé
    println!("{:?}", all_consuming(date).parse("2026-12-10 suite").is_err()); // true : il reste du texte
}
```

::: info `IResult`
`IResult<Entree, Sortie>` est un alias de `Result<(Entree, Sortie), nom::Err<…>>` : exactement notre `Res` maison,
avec des erreurs plus riches (position et nature de l'échec).
:::

## 4. Parser des lignes de logs

On reprend le format du projet du module 6, `IP MÉTHODE CHEMIN STATUT OCTETS`, mais cette fois avec un vrai
parseur et un type `Methode` (module 3).

```rust
use nom::branch::alt;
use nom::bytes::complete::{tag, take_while1};
use nom::character::complete::{space1, u16 as statut, u64 as octets};
use nom::combinator::value;
use nom::{IResult, Parser};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Methode { Get, Post, Delete }

#[derive(Debug)]
struct Requete<'a> { ip: &'a str, methode: Methode, chemin: &'a str, statut: u16, octets: u64 }

fn methode(i: &str) -> IResult<&str, Methode> {
    alt((
        value(Methode::Get, tag("GET")),
        value(Methode::Post, tag("POST")),
        value(Methode::Delete, tag("DELETE")),
    )).parse(i)
}

fn ip(i: &str) -> IResult<&str, &str> {
    take_while1(|c: char| c.is_ascii_digit() || c == '.').parse(i)
}

fn chemin(i: &str) -> IResult<&str, &str> {
    take_while1(|c: char| !c.is_whitespace()).parse(i)
}

fn requete(i: &str) -> IResult<&str, Requete<'_>> {
    let (reste, (ip, _, methode, _, chemin, _, statut, _, octets)) =
        (ip, space1, methode, space1, chemin, space1, statut, space1, octets).parse(i)?;
    Ok((reste, Requete { ip, methode, chemin, statut, octets }))
}

fn main() {
    let journal = "10.0.0.1 GET /index.html 200 5120\n10.0.0.3 POST /panier 500 128\nligne corrompue\n10.0.0.2 PUT /x 200 1";
    let (ok, ko): (Vec<_>, Vec<_>) = journal.lines().map(requete).partition(Result::is_ok);
    for (_, r) in ok.into_iter().map(Result::unwrap) {
        println!("{:?} {} {} ({} octets) depuis {}", r.methode, r.chemin, r.statut, r.octets, r.ip);
    }
    println!("{} ligne(s) rejetée(s)", ko.len());
}
```

Sortie :

```text
Get /index.html 200 (5120 octets) depuis 10.0.0.1
Post /panier 500 (128 octets) depuis 10.0.0.3
2 ligne(s) rejetée(s)
```

La ligne `PUT` est rejetée car `methode` ne connaît pas ce verbe : le type `Methode` fixe la liste des valeurs
acceptées, et le parseur la fait respecter. Les champs `ip` et `chemin` **empruntent** l'entrée : aucune copie.

::: tip Parser, c'est « parse, don't validate » (module 5)
Une fois la ligne parsée, on ne manipule plus du texte mais une `Requete` bien typée. Toute la suite du programme
peut faire confiance à `statut: u16` et à `methode: Methode` sans revérifier.
:::

## 5. Le grand classique : les expressions arithmétiques

Lire `2 * (x + 3) - y` en respectant les priorités (`*` avant `+`) est le test ultime d'un parseur. On écrit la
**grammaire**, une règle par niveau de priorité, puis une fonction par règle :

```text
expr    = terme   ( ("+" | "-") terme   )*      ← le moins prioritaire en haut
terme   = facteur ( "*"         facteur )*
facteur = nombre | variable | "(" expr ")"     ← les parenthèses relancent tout
```

Le résultat est l'arbre `Expr` du module 4, qu'on peut ensuite évaluer ou simplifier.

```rust
use nom::branch::alt;
use nom::character::complete::{alpha1, char, digit1, multispace0};
use nom::combinator::{all_consuming, map, map_res};
use nom::multi::fold_many0;
use nom::sequence::{delimited, pair};
use nom::{Finish, IResult, Parser};
use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq)]
enum Expr { Nombre(f64), Var(String), Add(Box<Expr>, Box<Expr>), Mul(Box<Expr>, Box<Expr>), Neg(Box<Expr>) }
use Expr::*;

// Entoure un parseur d'espaces facultatifs
fn ws<'a, O>(p: impl Parser<&'a str, Output = O, Error = nom::error::Error<&'a str>>)
    -> impl Parser<&'a str, Output = O, Error = nom::error::Error<&'a str>> {
    delimited(multispace0, p, multispace0)
}

fn facteur(i: &str) -> IResult<&str, Expr> {
    ws(alt((
        map_res(digit1, |s: &str| s.parse::<f64>().map(Nombre)),
        map(alpha1, |s: &str| Var(s.to_string())),
        delimited(char('('), expr, char(')')),            // récursion : retour à la règle du haut
    ))).parse(i)
}

fn terme(i: &str) -> IResult<&str, Expr> {
    let (i, premier) = facteur(i)?;
    fold_many0(
        pair(char('*'), facteur),
        move || premier.clone(),                           // valeur initiale du repli
        |acc, (_, f)| Mul(Box::new(acc), Box::new(f)),     // associativité à gauche
    ).parse(i)
}

fn expr(i: &str) -> IResult<&str, Expr> {
    let (i, premier) = terme(i)?;
    fold_many0(
        pair(alt((char('+'), char('-'))), terme),
        move || premier.clone(),
        |acc, (op, t)| if op == '+' { Add(Box::new(acc), Box::new(t)) }
                       else { Add(Box::new(acc), Box::new(Neg(Box::new(t)))) },   // a - b = a + (-b)
    ).parse(i)
}

fn eval(e: &Expr, env: &HashMap<&str, f64>) -> Option<f64> {
    Some(match e {
        Nombre(x) => *x,
        Var(v) => *env.get(v.as_str())?,
        Add(a, b) => eval(a, env)? + eval(b, env)?,
        Mul(a, b) => eval(a, env)? * eval(b, env)?,
        Neg(a) => -eval(a, env)?,
    })
}

fn main() {
    let env = HashMap::from([("x", 4.0), ("y", 5.0)]);
    for texte in ["2 * (x + 3) - y", "1 + 2 * 3", "(1 + 2) * 3", "10 - 2 - 3", "2 * (x + 3"] {
        match all_consuming(expr).parse(texte).finish() {
            Ok((_, arbre)) => println!("{texte:<16} = {:?}", eval(&arbre, &env).unwrap()),
            Err(e) => println!("{texte:<16} : erreur de syntaxe près de « {} »", e.input),
        }
    }
}
```

Sortie :

```text
2 * (x + 3) - y  = 9.0
1 + 2 * 3        = 7.0
(1 + 2) * 3      = 9.0
10 - 2 - 3       = 5.0
2 * (x + 3       : erreur de syntaxe près de « * (x + 3 »
```

Pourquoi l'erreur pointe-t-elle sur `*` et pas sur la parenthèse manquante ? `fold_many0` a essayé de lire
`* (x + 3`, a échoué (pas de `)`), et a **renoncé sans erreur** : « zéro répétition », c'est un succès. `expr` a donc
reconnu seulement `2`, et c'est `all_consuming` qui proteste ensuite, car il reste `* (x + 3`. Les parseurs à retour
en arrière signalent souvent l'erreur **là où ils ont cessé de comprendre**, pas là où est la faute : produire de bons
messages d'erreur est tout un art (nom propose pour cela `cut` et `context`).

::: theorem Pourquoi `fold_many0` ?
`10 - 2 - 3` doit valoir `(10 − 2) − 3 = 5`, pas `10 − (2 − 3) = 11`. `fold_many0` replie les opérations **de gauche
à droite** à partir du premier terme : c'est le `fold` du module 2, qui donne naturellement l'**associativité à
gauche**. Une récursion naïve `expr = terme "-" expr` donnerait la mauvaise associativité.
:::

::: data Où servent les parseurs en data ?
- Lire des formats non standard : logs applicatifs, fichiers de configuration, exports d'anciens systèmes.
- Les moteurs SQL (DataFusion, Polars SQL, `sqlparser-rs`) commencent par **parser** la requête en arbre.
- Les tokenizers des modèles de langage, les langages de requête internes, les formules de tableurs.
- Les outils écrits en Rust comme `ruff` (linter Python) ou `jq`-like parsent des millions de lignes par seconde.
:::

::: quiz Quiz 7.1
Que renvoie le parseur `heure` de la section 2 sur l'entrée `"9:05:30"` ?
- [ ] `Err(...)`, car il reste `:30`
- [x] `Ok((":30", 545))`
- [ ] `Ok(("", 545))`
- [ ] `Ok((":30", 905))`
> `heure` reconnaît `9`, `:`, puis `05` (soit 5), et calcule 9 × 60 + 5 = 545. Il ne regarde pas la suite : le reste `":30"` est renvoyé pour un éventuel parseur suivant. Pour exiger que toute l'entrée soit consommée, on utiliserait l'équivalent de `all_consuming`.
:::

::: quiz Quiz 7.2
Dans `alt((value(Methode::Post, tag("POST")), value(Methode::Put, tag("PUT")), value(Methode::Patch, tag("PATCH"))))`, que se passe-t-il sur `"PATCH /x"` ?
- [ ] Erreur : `PUT` ne correspond pas
- [x] `Methode::Patch` : `alt` essaie les branches dans l'ordre et revient au début de l'entrée après chaque échec
- [ ] `Methode::Put`, car `PATCH` commence par `P`
- [ ] Ça dépend de la longueur des mots
> `tag("POST")` échoue, `tag("PUT")` échoue (`PA` ≠ `PU`), `tag("PATCH")` réussit. Attention au piège inverse : si on avait `tag("GET")` avant `tag("GETS")`, l'entrée `GETS` serait reconnue comme `GET` suivi de `S`. Mets les mots les plus longs en premier quand l'un est préfixe de l'autre.
:::

::: quiz Quiz 7.3
Pourquoi la règle `facteur` peut-elle appeler `expr` alors que `expr` appelle (indirectement) `facteur` ?
- [ ] Ce n'est pas possible, il faut une boucle
- [x] Ce sont des fonctions ordinaires qui peuvent être mutuellement récursives ; chaque appel consomme au moins `(`, donc la récursion progresse
- [ ] Parce que nom transforme la récursion en itération
- [ ] Parce que `expr` est déclarée avant `facteur`
> En Rust, l'ordre de déclaration des fonctions n'importe pas, et la récursion mutuelle est permise. Elle termine car chaque passage par `facteur → expr` consomme une parenthèse ouvrante : l'entrée rétrécit (la recette de la récursion du module 4).
:::

## 6. Exercices

::: exo Exercice 7.1 — Durées « 1h30m15s »
Avec nom, écris `fn duree(i: &str) -> IResult<&str, u32>` qui lit une durée composée de parties facultatives
`<n>h`, `<n>m`, `<n>s` (dans cet ordre, au moins une) et renvoie le total en secondes.
`"1h30m"` → 5400, `"45s"` → 45, `"2h5s"` → 7205.
?? Voir la solution
```rust
use nom::character::complete::{char, u32 as entier};
use nom::combinator::{all_consuming, opt, verify};
use nom::sequence::terminated;
use nom::{IResult, Parser};

fn duree(i: &str) -> IResult<&str, u32> {
    let partie = |unite: char| opt(terminated(entier, char(unite)));
    let (reste, (h, m, s)) = verify((partie('h'), partie('m'), partie('s')), |(h, m, s): &(Option<u32>, Option<u32>, Option<u32>)| {
        h.is_some() || m.is_some() || s.is_some()            // au moins une partie
    }).parse(i)?;
    Ok((reste, h.unwrap_or(0) * 3600 + m.unwrap_or(0) * 60 + s.unwrap_or(0)))
}

fn main() {
    for t in ["1h30m", "45s", "2h5s", "", "1j"] {
        println!("{t:?} -> {:?}", all_consuming(duree).parse(t).map(|(_, s)| s).ok());
    }
    // "1h30m" -> Some(5400) | "45s" -> Some(45) | "2h5s" -> Some(7205) | "" -> None | "1j" -> None
}
```

`opt(terminated(entier, char('h')))` lit « un nombre suivi de h », ou rien. Attention à l'ordre : `opt` essaie de
lire `30` comme des heures, échoue sur `m`, et **revient en arrière** sans rien consommer, ce qui laisse la place au
parseur des minutes.
:::

::: exo Exercice 7.2 — Une liste JSON d'entiers
Écris un parseur pour des listes comme `[1, -2,  3]` ou `[]` (espaces libres) qui renvoie un `Vec<i64>`.
Utilise `delimited`, `separated_list0` et le helper `ws` de la section 5.
?? Voir la solution
```rust
use nom::character::complete::{char, i64 as entier, multispace0};
use nom::combinator::all_consuming;
use nom::multi::separated_list0;
use nom::sequence::delimited;
use nom::{IResult, Parser};

fn ws<'a, O>(p: impl Parser<&'a str, Output = O, Error = nom::error::Error<&'a str>>)
    -> impl Parser<&'a str, Output = O, Error = nom::error::Error<&'a str>> {
    delimited(multispace0, p, multispace0)
}

fn liste(i: &str) -> IResult<&str, Vec<i64>> {
    delimited(ws(char('[')), separated_list0(ws(char(',')), ws(entier)), ws(char(']'))).parse(i)
}

fn main() {
    for t in ["[1, -2,  3]", "[]", " [ 42 ] ", "[1,,2]", "[1, 2"] {
        println!("{t:?} -> {:?}", all_consuming(liste).parse(t).map(|(_, v)| v).ok());
    }
    // "[1, -2,  3]" -> Some([1, -2, 3]) | "[]" -> Some([]) | " [ 42 ] " -> Some([42]) | "[1,,2]" -> None | "[1, 2" -> None
}
```

`separated_list0` accepte zéro élément (d'où `[]`). Pour aller plus loin : un parseur JSON complet (objets,
chaînes, booléens) est l'exercice classique pour maîtriser les combinateurs, la documentation de nom en propose un.
:::

::: info λ Côté Haskell
Les combinateurs de parseurs viennent du monde fonctionnel. En Haskell, avec **Parsec**, le parseur de date s'écrit
en notation `do`, qui enchaîne les étapes comme notre `paire` (c'est l'`and_then` monadique du module 3) :

```haskell
import Text.Parsec
import Text.Parsec.String (Parser)

nombre :: Parser Int
nombre = read <$> many1 digit

date :: Parser (Int, Int, Int)
date = do
  a <- nombre
  _ <- char '-'
  m <- nombre
  _ <- char '-'
  j <- nombre
  return (a, m, j)

main :: IO ()
main = do
  print (parse date "" "2026-12-10")        -- Right (2026,12,10)
  print (either (const "erreur") show (parse date "" "2026/12"))   -- "erreur"
```
:::

::: culture Culture & histoire — des grammaires aux combinateurs
- **1956-1959** : **Noam Chomsky** classe les grammaires formelles ; **John Backus** et **Peter Naur** inventent la
  notation **BNF** pour décrire ALGOL 60 (la grammaire `expr = terme ...` en est l'héritière).
- **1975** : **Stephen Johnson** écrit **yacc** aux Bell Labs, un *générateur* de parseurs (on décrit la grammaire
  dans un fichier séparé, l'outil génère le code C).
- **1996-1998** : **Graham Hutton** et **Erik Meijer** publient *Monadic Parser Combinators* : les parseurs
  deviennent de simples fonctions composables, écrites dans le langage lui-même.
- **2001** : **Daan Leijen** crée **Parsec** pour Haskell, qui popularise l'approche.
- **2014** : **Geoffroy Couprie**, développeur français, publie **nom** pour Rust : des combinateurs « sans copie »
  pensés pour les formats binaires et réseau, aujourd'hui l'une des crates les plus téléchargées.

- [Documentation de nom](https://docs.rs/nom/latest/nom/)
- [Guide des combinateurs de nom](https://github.com/rust-bakery/nom/blob/main/doc/choosing_a_combinator.md)
- [Hutton & Meijer : Monadic Parsing in Haskell](https://www.cs.nott.ac.uk/~pszgmh/pearl.pdf)
:::

## 7. Synthèse

::: goal À retenir absolument
- Un **parseur** = une fonction `entrée → Result<(reste, valeur), erreur>` ; un **combinateur** = une fonction qui
  combine des parseurs. On assemble de petits parseurs au lieu de manipuler des indices.
- Séquence = `and_then` (`?`), choix = essayer puis revenir au début (`alt`), répétition = `many0` / `fold_many0`.
- **nom 8** : construire le parseur puis appeler `.parse(entree)` ; les tuples font la séquence ; `IResult` = `Result`
  avec le reste.
- `verify` pour valider, `map_res` pour convertir, `all_consuming` pour exiger la fin de l'entrée.
- Grammaire d'expressions : **une règle par niveau de priorité**, `fold_many0` pour l'associativité à gauche, les
  parenthèses relancent la règle du haut.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/6-fp-data|Module 6 — La programmation fonctionnelle au service de la data]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/8-tests-proprietes|Module 8 — Tester par propriétés (proptest)]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Arbres et grammaires** : [[Cours/prog-fonctionnelle/md/4-recursion-immutabilite|Module 4 — Récursion et structures de données immuables]] · [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
