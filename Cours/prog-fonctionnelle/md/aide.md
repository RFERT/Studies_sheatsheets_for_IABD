---
title: Antisèche Programmation fonctionnelle en Rust
subtitle: Closures, itérateurs, Option / Result, types algébriques, récursion, monoïdes, parallélisme, parseurs, proptest, async, Python, monades et λ-calcul : l'essentiel des 14 modules sur une page.
domains: DATA, BIG DATA, IA
tags: Rust, programmation fonctionnelle, closures, Fn, FnMut, FnOnce, itérateurs, fold, collect, Option, Result, match, monoïde, rayon, Polars
niveau: Révision express
---

Mémo du cours de programmation fonctionnelle en Rust. Clique sur les zones masquées pour t'auto-tester.
Détail, schémas interactifs et exercices → [cours complet](cours.html?c=RUSTFP).

## Les idées clés

| Idée | En Rust |
|---|---|
| fonction pure | même entrée → même sortie, aucun effet |
| immutabilité | `let` par défaut, `mut` explicite |
| tout est expression | `if`, `match`, blocs, `loop { break v }` |
| partage XOR mutation | `&T` **ou** `&mut T` |
| noyau pur, coquille impérative | effets (I/O) aux extrémités |

Le `;` final transforme une expression en instruction qui vaut ==`()`==. → [Module 0](cours.html?c=RUSTFP&m=penser-fonctionnel)

## Closures : capture et traits

| Le corps… | Capture | Trait |
|---|---|---|
| lit | `&x` | `Fn` |
| modifie | `&mut x` | `FnMut` (`let mut f`) |
| consomme (déplace) | par valeur | `FnOnce` |
| ne capture rien | — | `Fn`, convertible en `fn` |

`Fn ⊂ FnMut ⊂ FnOnce`. `move` = **comment** on capture (par valeur), le **corps** décide du trait.
→ [Module 1](cours.html?c=RUSTFP&m=fonctions-closures)

## Passer et renvoyer des fonctions

```rust
fn a(f: impl Fn(i32) -> i32) {}      // statique, sans coût (défaut)
fn b<F: FnMut()>(mut f: F) {}         // générique
fn c(f: &dyn Fn(i32) -> i32) {}       // dynamique
fn d(f: fn(i32) -> i32) {}            // sans capture seulement
fn e(n: i32) -> impl Fn(i32) -> i32 { move |x| x + n }   // move obligatoire (E0373)
fn g(k: f64) -> Box<dyn Fn(f64) -> f64> { Box::new(move |x| x * k) }  // types variés
```

Demander le trait le **plus permissif** : `FnOnce` si un seul appel. Plusieurs closures qui capturent → `Box<dyn Fn>` (sinon E0308).

## Composer, curryfier, mémoïser

```rust
fn composer<A, B, C>(f: impl Fn(A) -> B, g: impl Fn(B) -> C) -> impl Fn(A) -> C {
    move |x| g(f(x))
}
let ajoute = |a: i32| move |b: i32| a + b;   // ajoute(2)(3) == 5
// pipeline : etapes.iter().fold(x, |acc, f| f(acc))
```

Mémoïser **seulement** une fonction pure (cache capturé → `FnMut`).

## Itérateurs : l'essentiel

`trait Iterator { type Item; fn next(&mut self) -> Option<Self::Item>; }`

| | produit | effet |
|---|---|---|
| `iter()` | `&T` | emprunte |
| `iter_mut()` | `&mut T` | emprunte en écriture |
| `into_iter()` | `T` | consomme |

**Paresse** : rien ne s'exécute sans consommateur ; chaque élément traverse toute la chaîne ; `take`, `find`,
`any` s'arrêtent tôt. → [Module 2](cours.html?c=RUSTFP&m=iterateurs)

## Adaptateurs

`map` · `filter` · `filter_map` (parser + ignorer) · `flat_map` / `flatten` · `enumerate` · `zip` (s'arrête au
plus court) · `chain` · `take` / `skip` · `take_while` / `skip_while` · `step_by` · `rev` · `copied` / `cloned` ·
`peekable` · `inspect` · `scan` (états intermédiaires) · slices : `windows(n)`, `chunks(n)`

## Consommateurs

| | renvoie |
|---|---|
| `fold(init, f)` | valeur (universel) |
| `reduce(f)` | `Option` (vide → `None`) |
| `sum` / `product` / `count` | nombre |
| `min` / `max` | `Option` (`Ord` requis) |
| `max_by(\|a, b\| a.total_cmp(b))` | pour les `f64` |
| `find` / `position` / `any` / `all` | court-circuitent |
| `partition(p)` / `unzip()` | deux collections |
| `collect()` | `Vec`, `String`, `HashMap`, `HashSet`, `BTreeMap`… |

`collect::<Result<Vec<_>, _>>()` = tout ou rien (1re erreur).

## Écrire un itérateur

```rust
impl Iterator for Compteur {
    type Item = u32;
    fn next(&mut self) -> Option<u32> { /* … */ None }
}
std::iter::successors(Some(1u64), |x| x.checked_mul(2));  // à partir du précédent
std::iter::from_fn(|| Some(0));                            // état capturé (FnMut)
(1..).map(|x| x * x).take_while(|&c| c < 100);             // infini + arrêt
```

## Types algébriques

- **produit** (`struct`, tuple) : \( \lvert A \rvert \times \lvert B \rvert \) valeurs
- **somme** (`enum`) : \( \lvert A \rvert + \lvert B \rvert \) ; `Option<T>` = 1 + |T|
- un état = **ses** données → états illégaux impossibles
- `match` exhaustif : variante oubliée = **E0004** ; le joker `_` masque les oublis

Motifs : `x if cond`, `n @ 1..=9`, `[premier, .., dernier]`, `[tete, reste @ ..]`, `A | B`,
`let Some(x) = e else { return … };`, `matches!(e, motif)`. → [Module 3](cours.html?c=RUSTFP&m=types-algebriques)

## Option / Result : combinateurs

| | rôle |
|---|---|
| `map(f)` | transformer la valeur |
| `and_then(f)` | `f` renvoie déjà une boîte |
| `filter(p)` | `Some` → `None` si faux |
| `map_err(f)` | transformer l'erreur |
| `ok_or(e)` / `.ok()` | `Option` ↔ `Result` |
| `unwrap_or(d)` / `unwrap_or_else(f)` / `unwrap_or_default()` | sortir sans paniquer |
| `?` | sortir tôt ; erreur convertie par `From` |

`map` = foncteur, `and_then` / `flat_map` = monade. Erreurs typées : `enum` + `Display` + `Error` + `From`
(ou `thiserror` / `anyhow`).

## Récursion et structures

- recette : cas de base + entrée plus petite + combinaison
- pas d'optimisation **garantie** des appels terminaux → `fold` / boucle si profondeur grande
- type récursif → `Box` / `Rc` (sinon **E0072**)
- arbre d'expressions : `enum` + `eval` / `simplifier` purs
- partage structurel : `Rc::clone` en \( O(1) \) ; `Cow` : n'allouer que si on modifie
- « consommer `self`, renvoyer `Self` » = transformation pure et efficace

→ [Module 4](cours.html?c=RUSTFP&m=recursion-immutabilite)

## Traits, monoïdes, types

- trait ≈ *type class* ; *blanket impl* : `impl<I: Iterator> MonTrait for I {}`
- orphelins : pas de trait étranger sur type étranger (**E0117**) → newtype
- **monoïde** = opération associative + neutre → découper, agréger, fusionner
- moyenne : agréger (somme, effectif), diviser à la fin
- pas de `Functor` général (pas de types d'ordre supérieur)
- `TryFrom` + newtype : *parse, don't validate* ; typestate avec `PhantomData`

→ [Module 5](cours.html?c=RUSTFP&m=traits-abstractions)

## Parallélisme et data

```rust
use rayon::prelude::*;
let s: u64 = v.par_iter().map(|&x| f(x)).sum();
let st = v.par_iter()
    .fold(|| NEUTRE, |acc, &x| acc.ajouter(x))     // par morceau
    .reduce(|| NEUTRE, Stats::fusionner);           // fusion
```

Closure rayon : `Fn + Send + Sync` → course aux données = erreur de compilation (E0596). Mesurer en `--release`.

| Ce cours | Polars | Spark |
|---|---|---|
| itérateur paresseux | `LazyFrame` | transformations |
| consommateur | `.collect()` | actions |
| `map` / `filter` | `with_columns` / `filter` | `withColumn` / `filter` |
| `fold` par clé | `group_by().agg()` | `groupBy().agg()` |

→ [Module 6](cours.html?c=RUSTFP&m=fp-data)

## Parseurs (nom 8)

Un parseur est une fonction `&str → Result<(reste, valeur), erreur>` ; on les **combine**.

```rust
use nom::{IResult, Parser, Finish};
use nom::character::complete::{char, u32 as entier};
use nom::combinator::all_consuming;
fn heure(i: &str) -> IResult<&str, (u32, u32)> {
    (entier, char(':'), entier)            // tuple = séquence
        .map(|(h, _, m)| (h, m))
        .parse(i)
}
// all_consuming(heure).parse("12:30").finish()
```

`alt((a, b))` choix · `delimited(a, p, b)` entourer · `separated_list0(sep, p)` liste ·
`fold_many0(p, || init, f)` répétition **associative à gauche** · `map_res` / `verify` valider.
→ [Module 7](cours.html?c=RUSTFP&m=parseurs-nom)

## Tests par propriétés (proptest)

```rust
proptest! {
    #[test]
    fn idempotent(v in prop::collection::vec(any::<i32>(), 0..100)) {
        prop_assert_eq!(trier(trier(v.clone())), trier(v));
    }
}
```

| Famille | Exemple |
|---|---|
| aller-retour | `parser(formater(x)) == x` |
| invariant | trié, même longueur |
| oracle | version lente évidente == version rapide |
| lois | monoïde : associativité, neutre |

256 cas par défaut, contre-exemple **réduit** (*shrinking*). Le test ne vaut que par son **générateur**. `f64` : pas associatif.
→ [Module 8](cours.html?c=RUSTFP&m=tests-proprietes)

## Asynchrone

Une `Future` est **paresseuse** : rien ne s'exécute avant `.await` (ou `tokio::spawn`).

| Itérateurs | Futures / streams |
|---|---|
| `collect::<Vec<_>>()` | `join_all(it)` |
| `collect::<Result<Vec<_>,_>>()` | `try_join_all(it)` |
| itérateur | `Stream` + `StreamExt` |
| — | `.buffered(n)` : concurrence bornée, ordre conservé |

`timeout(durée, fut).await` → `Result`. async = attentes d'I/O ; **rayon** = calcul CPU. Closures `async |x| …` (Rust 1.85).
→ [Module 9](cours.html?c=RUSTFP&m=async-fonctionnel)

## PF en Python

| Rust | Python |
|---|---|
| `map` / `filter` paresseux | générateur `(f(x) for x in it if p(x))` |
| `fold` | `functools.reduce(f, it, init)` |
| `scan` | `itertools.accumulate` |
| `slice.chunk_by` | `itertools.groupby` (consécutifs !) |
| `take` | `itertools.islice` |
| struct immuable | `@dataclass(frozen=True)` |
| `match` | `match` (3.10+) |

Pièges : générateur épuisé après un passage, closure en boucle (liaison **tardive**), argument par défaut mutable.
→ [Module 10](cours.html?c=RUSTFP&m=pf-python)

## Réflexes « défis »

1. Parser l'entrée en **types** (`enum`, struct) avant toute logique.
2. Écrire l'état comme une valeur et une transition **pure** `etat → etat`, puis `fold` / `scan`.
3. Partie 2 = souvent la même chaîne avec un autre `fold` ou une autre clé.
4. Valider sur l'exemple de l'énoncé avec un `assert_eq!`.
→ [Module 11](cours.html?c=RUSTFP&m=defis)

## Foncteurs, applicatifs, monades

| Notion | Opération | Lois | Rust |
|---|---|---|---|
| foncteur | `map` | identité, composition | `Option::map`, `Iterator::map` |
| applicatif | combiner l'indépendant | — | `zip`, validation qui **cumule** les erreurs |
| monade | `pure` + `and_then` | identités gauche/droite, associativité | `and_then`, `flat_map`, `?`, `.await` |

`map` qui renvoie une boîte → `F<F<_>>` → il fallait `and_then`. `collect::<Result<Vec<_>,_>>()` = `traverse`. Pas de trait `Monad` en Rust (pas de HKT) ; GAT pour s'en approcher.
→ [Module 12](cours.html?c=RUSTFP&m=foncteurs-monades)

## λ-calcul et Curry-Howard

- Termes : \(x\), \(\lambda x.\,M\), \(M\,N\) ; β : \((\lambda x.\,M)\,N \to M[x:=N]\) ; α-conversion contre la **capture**.
- Church : vrai \(= \lambda t.\lambda f.\,t\), \(\underline n\) applique \(f\) \(n\) fois ; récursion : combinateur \(Y\).
- Ordre **normal** (paresseux) trouve la forme normale si elle existe ; **applicatif** (strict, Rust) peut diverger → `unwrap_or_else(|| …)`.
- Typé simple : intypable \(\lambda x.\,x\,x\), tout terme typé termine ; inférence Hindley-Milner.

| Logique | Type Rust |
|---|---|
| \(A \Rightarrow B\) | `impl Fn(A) -> B` |
| \(A \land B\) | `(A, B)` |
| \(A \lor B\) | `enum Ou<A, B>` |
| faux | `enum Faux {}` |
→ [Module 13](cours.html?c=RUSTFP&m=lambda-calcul) · [Examen](cours.html?c=RUSTFP&m=examen)

## Pièges fréquents

| Symptôme | Remède |
|---|---|
| chaîne sans effet (*must be used*) | ajouter un consommateur / `for` |
| E0282 / E0283 sur `collect` | `let v: Vec<_>` ou turbofish |
| `&&x` dans `filter` | `copied()` ou motif `\|&&x\|` |
| E0277 `max` sur `f64` | `total_cmp`, `max_by` |
| E0382 après `into_iter` / `move` | `iter()`, ou cloner avant |
| E0502 : modifier pendant l'itération | collecter d'abord, `retain` |
| `Option<Option<T>>` | `and_then` au lieu de `map`, ou `flatten` |
| E0373 en renvoyant une closure | `move` |
