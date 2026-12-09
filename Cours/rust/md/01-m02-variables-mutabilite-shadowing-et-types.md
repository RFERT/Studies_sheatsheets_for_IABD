---
title: Module 2 — Variables, mutabilité, shadowing & types primitifs
subtitle: Immutabilité par défaut, inférence de types, et les types scalaires de base.
domains: DEV
tags: cast, char, mutabilité, shadowing, types
---

### Immuable par défaut

En Rust, une variable déclarée avec `let` est **immuable** par défaut. Pour pouvoir la modifier, il faut `let mut`.

```rust
let x = 5;
x = 6;        // ERREUR : cannot assign twice to immutable variable
let mut y = 5;
y = 6;        // OK
```

::: warn Erreur de compilation typique
`error[E0384]: cannot assign twice to immutable variable `x`` Solution : déclarer `let mut x = 5;` si la mutation est voulue — sinon, c’est souvent le signe d’un bug.
:::

::: why Le « pourquoi » de Rust
L’immutabilité par défaut n’est pas un caprice : elle rend le code plus facile à raisonner, permet des optimisations, et est **essentielle au modèle de concurrence** de Rust (on peut partager sans risque ce qui ne change pas). Tu déclares explicitement ton intention de muter.
:::

::: py Comparaison Python
En Python, tout est mutable par défaut (`x = 5; x = 6` fonctionne toujours). Rust inverse ce défaut. De plus, `const` en Python n’existe pas vraiment (convention MAJUSCULES) ; en Rust les **constantes** sont réelles : `const MAX: u32 = 100_000;` — type obligatoire, évaluées à la compilation.
:::

### Constantes

```rust
const MAX_POINTS: u32 = 100_000;  // type OBLIGATOIRE, toujours immuable, portée globale possible
```

### Shadowing (ombrage)

On peut redéclarer une variable avec le même nom via `let` : c’est du **shadowing**. La nouvelle variable **remplace** l’ancienne dans la portée, et peut changer de type.

```rust
let spaces = "   ";        // &str
let spaces = spaces.len();  // usize — nouveau type, même nom : OK grâce au shadowing

let mut guess = "42";
// guess = guess.len();     // ERREUR : mut ne change PAS le type
```

::: warn Piège fréquent
Ne confonds pas **mutabilité** et **shadowing**. `mut` réutilise le **même** emplacement, même type. Le shadowing crée une **nouvelle** variable (nouvel emplacement) qui peut avoir un autre type. Le shadowing est très utilisé pour transformer une valeur par étapes tout en gardant l’immutabilité.
:::

### Types scalaires

| Catégorie | Types | Notes |
| --- | --- | --- |
| Entiers signés | `i8 i16 i32 i64 i128 isize` | défaut : `i32` |
| Entiers non signés | `u8 u16 u32 u64 u128 usize` | `usize` = taille d’un pointeur (indices) |
| Flottants | `f32 f64` | défaut : `f64` |
| Booléen | `bool` | `true`/`false` |
| Caractère | `char` | 4 octets, un **scalaire Unicode** (pas un octet !) |

```rust
let a: i64 = 9_000_000_000;   // annotation de type explicite
let b = 2.0;                  // f64 inféré
let c = b'A';                 // u8 (octet)
let d = 'é';                  // char (Unicode), 4 octets
let sum = 5 + 10;             // i32
// let overflow: u8 = 255 + 1; // refusé À LA COMPILATION : le compilateur voit la constante déborder
```

::: warn Débordement d'entier : compilation, debug, release
Si le débordement est **visible à la compilation** (`255u8 + 1`), le lint `arithmetic_overflow` (interdit par défaut) **refuse** de compiler. Si la valeur n'est connue qu'**à l'exécution**, le comportement dépend du profil : en `debug` le programme **panique** (`attempt to add with overflow`), en `--release` il **boucle** silencieusement modulo \(2^8\) (255 + 1 → 0). Ne compte jamais sur ce dernier comportement : choisis explicitement avec `checked_add` (→ `Option`), `wrapping_add`, `saturating_add` ou `overflowing_add` (voir l'approfondissement plus bas).
:::

::: why Le « pourquoi » de Rust
`usize` existe parce que l’indexation et les tailles dépendent de l’architecture (32 vs 64 bits). Les indices de tableaux et longueurs sont des `usize`. Le typage précis des entiers permet un contrôle mémoire fin, impossible en Python où `int` est illimité.
:::

::: warn Erreur de compilation typique
`error[E0308]: mismatched types` apparaît si tu mélanges les types : `let x: i32 = 5; let y: i64 = x;` échoue. Rust ne convertit **jamais** implicitement : il faut `x as i64` (cast explicite).
:::

## Approfondissement — entiers, conversions et flottants

### Gérer le débordement explicitement

Rust te fait **choisir** la sémantique du débordement au lieu de la subir :

```rust
fn main() {
    let a: u8 = 200;
    println!("{:?}", a.checked_add(100));     // None : « ça déborde, à toi de gérer »
    println!("{}", a.wrapping_add(100));      // 44 : modulo 256 (300 - 256)
    println!("{}", a.saturating_add(100));    // 255 : bloqué à la borne
    println!("{:?}", a.overflowing_add(100)); // (44, true) : résultat + indicateur
}
```

| Méthode | Renvoie | Cas d'usage typique |
| --- | --- | --- |
| `checked_*` | `Option<T>` | entrée utilisateur, calcul de taille d'allocation |
| `wrapping_*` | `T` modulo \(2^n\) | hachage, checksums, générateurs pseudo-aléatoires |
| `saturating_*` | `T` borné | traitement du signal, niveaux de gris, compteurs |
| `overflowing_*` | `(T, bool)` | arithmétique multi-précision |

::: why Le « pourquoi » de Rust
En C, le débordement d'un entier **signé** est un *comportement indéfini* : le compilateur a le droit de supposer qu'il n'arrive jamais et d'optimiser en conséquence (des tests de sécurité disparaissent !). Rust **définit** toujours le résultat : panique en debug pour détecter le bug tôt, wrapping en release pour ne pas payer de test à chaque addition, et des méthodes explicites quand le débordement fait partie de la logique.
:::

### Conversions : `as`, `From` et `TryFrom`

Rust ne convertit **jamais** implicitement entre types numériques, même d'un `i32` vers un `i64` « sans risque ». Trois outils :

```rust
use std::convert::TryFrom;

fn main() {
    // 1) From / into : conversions SANS PERTE, toujours réussies
    let petit: u8 = 200;
    let grand: u32 = u32::from(petit);   // ou : let grand: u32 = petit.into();

    // 2) TryFrom : conversions qui PEUVENT échouer -> Result
    let n: i32 = 300;
    match u8::try_from(n) {
        Ok(v) => println!("ok {v}"),
        Err(e) => println!("impossible : {e}"),  // impossible : number too large to fit in target type
    }

    // 3) as : conversion « brute », jamais d'erreur… mais parfois surprenante
    println!("{}", 300_i32 as u8);   // 44   (troncature : on garde les 8 bits de poids faible)
    println!("{}", -1_i32 as u32);   // 4294967295 (réinterprétation en complément à deux)
    println!("{}", 3.99_f64 as i32); // 3    (troncature vers zéro, pas d'arrondi)
    println!("{}", -5.0_f64 as u8);  // 0    (flottant -> entier : SATURE aux bornes)
    println!("{}", f64::NAN as i32); // 0
    println!("{grand}");
}
```

::: tip Règle pratique
`From`/`into()` quand la conversion ne peut pas perdre d'information ; `TryFrom`/`try_into()` dès qu'elle le peut (valeur venant de l'extérieur) ; `as` seulement quand tu **veux** la troncature ou pour `usize` ↔ entiers dont tu as vérifié les bornes. `cargo clippy` signale les `as` dangereux.
:::

### Division et reste sur les entiers signés

```rust
fn main() {
    println!("{} {}", -7 / 2, -7 % 2);                      // -3 -1  (troncature vers zéro, comme C et Java)
    println!("{} {}", (-7_i32).div_euclid(2), (-7_i32).rem_euclid(2)); // -4 1
}
```

::: py Comparaison Python
Attention, piège de migration : en Python, `-7 // 2 == -4` et `-7 % 2 == 1` (division **plancher**). En Rust (comme en C/Java), `/` tronque vers zéro et `%` garde le signe du dividende. Pour retrouver le comportement Python — par exemple un indice circulaire `(i - 1) mod n` — utilise `rem_euclid`. Autre différence : `7 / 2` vaut `3` en Rust (division **entière** entre entiers), alors que Python renvoie `3.5`.
:::

### Les flottants ne sont pas des réels

```rust
fn main() {
    println!("{}", 0.1 + 0.2 == 0.3);                    // false
    println!("{}", (0.1_f64 + 0.2 - 0.3).abs() < 1e-12);  // true : comparer avec une tolérance
    let nan = f64::NAN;
    println!("{}", nan == nan);                           // false : NaN n'est égal à rien
    let mut v: Vec<f64> = vec![2.5, -1.0, 9.75];
    // v.sort();                       // ERREUR E0277 : f64 n'implémente pas Ord
    v.sort_by(|a, b| a.total_cmp(b));  // ordre total défini par IEEE 754
    println!("{v:?}");                                    // [-1.0, 2.5, 9.75]
}
```

::: why Le « pourquoi » de Rust
À cause de `NaN`, les flottants ne forment pas un ordre total (`NaN < 1.0` et `NaN > 1.0` sont tous deux faux). Rust l'encode dans les traits : `f64` implémente `PartialEq`/`PartialOrd` mais **pas** `Eq`/`Ord`. Conséquence directe : impossible de `sort()` un `Vec<f64>` ou d'utiliser un `f64` comme clé de `HashMap` sans réfléchir au cas `NaN`. Python, lui, trie silencieusement une liste contenant `nan`… dans un ordre incohérent.
:::

### `const`, `static` et `let`

| | `let` | `const` | `static` |
| --- | --- | --- | --- |
| Portée | bloc | n'importe où (même globale) | n'importe où |
| Type annoté | optionnel | **obligatoire** | **obligatoire** |
| Valeur | calculée à l'exécution | calculée **à la compilation** | calculée à la compilation |
| En mémoire | sur la pile | **copiée** à chaque usage (inlinée) | **une seule** adresse fixe, vit tout le programme |
| Mutable ? | avec `mut` | jamais | `static mut` exige `unsafe` (à éviter) |

```rust
const SECONDES_PAR_JOUR: u32 = 24 * 60 * 60;   // calcul fait par le compilateur
static VERSION: &str = "1.4.2";

fn main() {
    println!("{SECONDES_PAR_JOUR} {VERSION}");
}
```

### Shadowing : précisions qui comptent

```rust
fn main() {
    let x = 5;
    let x = x + 1;          // nouvelle variable x = 6 (l'ancienne est masquée)
    {
        let x = x * 2;      // masque seulement DANS ce bloc
        println!("{x}");    // 12
    }
    println!("{x}");        // 6 : à la sortie du bloc, l'ancienne liaison réapparaît

    let saisie = "  42 ";
    let saisie: i32 = saisie.trim().parse().unwrap();   // même nom, AUTRE type
    println!("{}", saisie + 1);                         // 43
}
```

::: warn Shadowing ≠ mutation
`let x = x + 1;` crée une **nouvelle** variable ; `x += 1` modifie la même. Conséquences : le shadowing peut **changer le type** (impossible avec `mut`), il est limité au bloc courant, et une closure ou une référence qui a capturé l'ancien `x` continue de voir **l'ancienne** valeur. Le shadowing est idiomatique pour les transformations successives d'une donnée (`texte` → `texte` nettoyé → `texte` parsé).
:::

::: exo Exercice A — Prédire la sortie
Sans compiler, donne la sortie exacte de ce programme :

```rust
fn main() {
    let a: u8 = 250;
    let b = a.wrapping_add(10);
    let c = a.checked_add(10).unwrap_or(0);
    let d = (a as i8) as i32;
    let e = -17 % 5;
    let f = (-17_i32).rem_euclid(5);
    println!("{b} {c} {d} {e} {f}");
}
```

?? Voir la correction
Sortie : `4 0 -6 -2 3`

- `b` : 250 + 10 = 260, modulo 256 → **4**.
- `c` : `checked_add` déborde → `None` → `unwrap_or(0)` → **0**.
- `d` : `250 as i8` réinterprète les bits `11111010` en complément à deux → 250 − 256 = **−6** ; puis `as i32` étend le signe → −6.
- `e` : `%` garde le signe du dividende : −17 = 5 × (−3) − 2 → **−2**.
- `f` : `rem_euclid` donne toujours un reste dans \([0, 5)\) : −17 = 5 × (−4) + 3 → **3** (ce que Python donnerait avec `-17 % 5`).
:::

::: exo Exercice B — Conversion robuste
Écris `fn vers_pourcentage(x: i64) -> Option<u8>` qui renvoie `Some(x as u8)` si `0 ≤ x ≤ 100` et `None` sinon, **sans** utiliser `as`.

```rust
fn vers_pourcentage(x: i64) -> Option<u8> {
    todo!()
}
```

?? Voir la correction
```rust
use std::convert::TryFrom;

fn vers_pourcentage(x: i64) -> Option<u8> {
    let v = u8::try_from(x).ok()?;   // échoue si x < 0 ou x > 255 ; .ok() : Result -> Option
    if v <= 100 { Some(v) } else { None }
}

fn main() {
    assert_eq!(vers_pourcentage(42), Some(42));
    assert_eq!(vers_pourcentage(-3), None);
    assert_eq!(vers_pourcentage(300), None);   // avec `as u8` on aurait obtenu 44 : bug silencieux !
    assert_eq!(vers_pourcentage(150), None);
}
```

`try_from` élimine le cas « hors de u8 » sans troncature silencieuse ; le `?` sur une `Option` (vu au Module 10) renvoie `None` immédiatement. Une variante tout aussi idiomatique : `u8::try_from(x).ok().filter(|v| *v <= 100)`.
:::

## Quiz d'entraînement

::: exo Quiz 1
Que se passe-t-il à la compilation ?
```rust
fn main() {
    let n = 10;
    n = 20;
    println!("{n}");
}
```
*Indice : La variable est-elle déclarée mutable ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur de compilation : `E0384 cannot assign twice to immutable variable`.

`let n = 10;` est immuable. Réassigner `n = 20;` est interdit. Correction : `let mut n = 10;`. C’est l’immutabilité-par-défaut de Rust.
:::

::: quiz Quiz 2
Ce code compile-t-il, et pourquoi ? `let x = " hi "; let x = x.trim(); let x = x.len();`
- [ ] Non : on ne peut pas réassigner `x`
- [x] Oui : le shadowing crée à chaque `let` une nouvelle variable, le type peut changer
- [ ] Non : il manque `mut`
- [ ] Oui mais seulement parce que les types sont identiques
> Chaque `let x = ...` **ombrage** le précédent : ce sont de nouvelles variables. Le type passe de `&str` à `&str` puis `usize` sans problème. Avec `mut` seul, changer le type serait interdit.
:::

::: quiz Quiz 3
Pourquoi `let y: i64 = my_i32;` ne compile-t-il pas (avec `my_i32: i32`) ?
- [ ] Rust convertit seulement vers des types plus petits
- [x] Rust n’effectue aucune conversion numérique implicite ; il faut `my_i32 as i64`
- [ ] Il faut `mut`
- [ ] i64 n’existe pas
> Rust interdit les conversions numériques implicites (source fréquente de bugs en C). Il faut un cast explicite `as` : `let y = my_i32 as i64;`. C’est verbeux mais sans surprise.
:::

::: quiz Quiz 4
En Rust, un `char` fait 1 octet, comme en C.
- [ ] Vrai
- [x] Faux
> Faux. Un `char` Rust fait **4 octets** et représente un **scalaire Unicode** (ex. `'é'`, `'🦀'`). L’équivalent « un octet » est `u8` (ex. `b'A'`).
:::

::: exo Quiz 5
Donne une situation concrète où le **shadowing** est préférable à `mut`. Explique le bénéfice.
*Indice : Pense à un changement de type ou à garder l’immutabilité.*
?? Voir la correction
Exemple : lire une saisie `let input = "42";` (un `&str`) puis `let input: i32 = input.parse().unwrap();`. Le shadowing permet de **changer le type** (&str → i32) tout en gardant le même nom pertinent, et le résultat reste **immuable**.

Avantage : on évite d’inventer des noms (`input_str`, `input_num`), on garde l’immutabilité (sécurité), et on peut transformer le type — impossible avec `mut`. Le shadowing exprime « voici la version finale de cette donnée ».
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/00-m01-installation-cargo-et-la-chaine-d-outils|Module 1 — Installation, Cargo & la chaîne d’outils]]
- **Suivant** : [[Cours/rust/md/02-m03-types-composes-tuples-tableaux-et-slices|Module 3 — Types composés : tuples, tableaux & slices]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
