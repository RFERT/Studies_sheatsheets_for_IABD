---
title: Module 4 — Fonctions, expressions vs statements & contrôle de flux
subtitle: Une distinction fondamentale : en Rust, presque tout est une expression qui produit une valeur.
domains: DEV
tags: expressions, flux, fonctions, if, loop, statements
---

### Fonctions

```rust
fn addition(a: i32, b: i32) -> i32 {
    a + b          // PAS de point-virgule : c'est l'expression de retour
}

fn saluer(nom: &str) {   // pas de "-> " => retourne () (unit)
    println!("Salut {nom}");
}
```

::: warn Piège fréquent
Le type des paramètres est **obligatoire** (pas d’inférence sur les signatures). Le type de retour aussi, sauf s’il vaut `()`.
:::

### Expressions vs statements — LE point à comprendre

- Une **instruction** (statement) exécute une action et ne renvoie **pas** de valeur : `let x = 5;`
- Une **expression** produit une **valeur** : `5 + 3`, un appel de fonction, un bloc `{ ... }`, un `if`, un `match`…

```rust
let y = {
    let a = 3;
    a + 1        // pas de ; -> le bloc VAUT 4
};               // y == 4

let z = if y > 2 { "grand" } else { "petit" };  // if est une EXPRESSION
```

::: warn Erreur de compilation typique
Ajouter un point-virgule transforme une expression en instruction qui vaut `()` : `fn f() -> i32 { 5; }` → `error[E0308]: mismatched types, expected i32, found ()`. Retire le `;` après `5`.
:::

::: why Le « pourquoi » de Rust
Faire du `if`, du `match` et des blocs des **expressions** supprime le besoin d’un opérateur ternaire séparé et rend le code plus composable : on peut affecter directement le résultat d’un branchement. Le `;` devient porteur de sens (il « jette » la valeur).
:::

::: py Comparaison Python
Python distingue aussi expressions et instructions, mais son `if` classique n’est pas une expression (il faut `a if cond else b`). En Rust, **le même** `if` sert partout et renvoie une valeur. Autre différence : le `return` explicite est rare en Rust — on laisse la dernière expression.
:::

### Contrôle de flux

```rust
// if / else if / else (les conditions sont des bool STRICTS : pas de "truthy")
if n % 2 == 0 { println!("pair"); } else { println!("impair"); }

// loop : boucle infinie qui peut RENVOYER une valeur via break
let resultat = loop {
    compteur += 1;
    if compteur == 10 { break compteur * 2; }  // renvoie 20
};

// while
while n > 0 { n -= 1; }

// for sur un intervalle ou un itérable
for i in 0..5 { print!("{i} "); }        // 0 1 2 3 4
for x in [10, 20, 30] { print!("{x} "); }
```

::: warn Piège fréquent
Les conditions doivent être des `bool` stricts. `if 3 { ... }` ne compile pas (pas de « truthy/falsy » comme en Python). Écris `if n != 0`.
:::

::: why Le « pourquoi » de Rust
La boucle `loop` qui peut renvoyer une valeur via `break valeur` est unique : elle remplace élégamment les motifs « répéter jusqu’à obtenir un résultat ». `for i in 0..5` utilise un **intervalle** (`Range`), qui est un itérateur — pas une liste matérialisée (comme `range` en Python 3).
:::

## Approfondissement — tout est expression

### Le type de chaque construction

| Construction | Type de l'expression |
| --- | --- |
| `{ a; b; c }` | type de `c` (dernière expression sans `;`) |
| `{ a; b; }` | `()` |
| `if c { x } else { y }` | type commun de `x` et `y` (ils doivent être identiques) |
| `if c { x }` (sans `else`) | `()` — donc `x` doit être `()` |
| `loop { … break v; }` | type de `v` |
| `while …` / `for …` | toujours `()` |
| `return`, `break`, `continue`, `panic!()`, `loop {}` sans `break` | `!` (« never ») |

::: warn Erreur de compilation typique
`let x = if n > 0 { 1 };` → **E0317** *if may be missing an else clause* : sans `else`, l'expression vaudrait `()` quand la condition est fausse. Et `if c { 1 } else { "un" }` → **E0308** : les deux branches doivent avoir le même type.
:::

### Le type `!` : pourquoi `return` « rentre » dans n'importe quel type

Une expression de type `!` ne produit **jamais** de valeur (elle quitte la fonction, la boucle, ou fait planter) ; le compilateur l'accepte donc là où n'importe quel type est attendu :

```rust
fn parse_ou_zero(s: &str) -> i32 {
    let n: i32 = match s.parse() {
        Ok(v) => v,          // i32
        Err(_) => return 0,  // type ! : compatible avec i32
    };
    n * 2
}

fn erreur_fatale(msg: &str) -> ! {   // fonction « divergente » : ne retourne jamais
    panic!("fatal : {msg}");
}

fn main() {
    println!("{}", parse_ou_zero("21"));   // 42
    println!("{}", parse_ou_zero("abc"));  // 0
    let x: u8 = if true { 7 } else { erreur_fatale("impossible") };
    println!("{x}");
}
```

### `let … else` : sortir tôt proprement (Rust 1.65+)

```rust
fn premier_mot_en_nombre(ligne: &str) -> Option<i32> {
    let Some(mot) = ligne.split_whitespace().next() else {
        return None;            // le bloc else DOIT diverger (return, break, panic…)
    };
    let Ok(n) = mot.parse::<i32>() else {
        return None;
    };
    Some(n)                     // mot et n sont utilisables ici, sans imbrication
}

fn main() {
    println!("{:?}", premier_mot_en_nombre("12 pommes"));  // Some(12)
    println!("{:?}", premier_mot_en_nombre("douze"));      // None
}
```

C'est l'équivalent typé du *guard clause* Python (`if not x: return None`) : le cas nominal reste au premier niveau d'indentation.

### Boucles étiquetées et blocs étiquetés

```rust
fn main() {
    let grille = [[1, 4, 7], [2, 5, 8], [3, 6, 9]];
    let mut trouve = None;
    'lignes: for (i, ligne) in grille.iter().enumerate() {
        for (j, &v) in ligne.iter().enumerate() {
            if v == 5 {
                trouve = Some((i, j));
                break 'lignes;          // sort des DEUX boucles d'un coup
            }
        }
    }
    println!("{trouve:?}");             // Some((1, 1))

    let n = 12;
    let categorie = 'calcul: {          // un bloc peut aussi être étiqueté
        if n < 0 { break 'calcul "négatif"; }
        if n % 2 == 0 { break 'calcul "pair"; }
        "impair"
    };
    println!("{categorie}");            // pair
}
```

::: py Comparaison Python
Python n'a pas de `break` multi-niveaux : on utilise un drapeau, une exception ou une fonction avec `return`. Rust a des **étiquettes** (`'nom:`) utilisables avec `break` et `continue`. Le `for … else` de Python n'existe pas ; on le remplace par une recherche qui renvoie une `Option` (ou par les itérateurs : `iter().position(...)`, Module 13).
:::

### Intervalles et `for`

```rust
fn main() {
    for i in (0..10).step_by(3) { print!("{i} "); }   // 0 3 6 9
    println!();
    for i in (1..=3).rev() { print!("{i} "); }        // 3 2 1
    println!();
    let v = ["a", "b", "c"];
    for (i, x) in v.iter().enumerate() { print!("{i}={x} "); } // 0=a 1=b 2=c
    println!();
}
```

`a..b` exclut `b`, `a..=b` l'inclut. Un intervalle **décroissant** comme `10..0` est simplement **vide** (pas d'erreur) : pour compter à rebours, c'est `(0..10).rev()`.

### Ce qui n'existe pas (et par quoi on le remplace)

| Python / Java | Rust | Remplacement idiomatique |
| --- | --- | --- |
| Arguments par défaut `def f(x, y=0)` | absent | `Option<T>` en paramètre, ou un *builder*, ou `Default` |
| Arguments nommés `f(y=2)` | absent | une struct de configuration |
| Surcharge `f(int)` / `f(String)` | absent | des noms différents, ou un trait générique (`impl Into<String>`) |
| Nombre variable d'arguments `*args` | absent | une slice `&[T]`, ou une macro (`println!`, `vec!`) |
| Ternaire `c ? a : b` | absent | `if c { a } else { b }` (c'est une expression) |
| `x++` | absent | `x += 1` |

::: why Le « pourquoi » de Rust
Moins de mécanismes implicites = une signature qui dit **exactement** ce qui se passe. La surcharge et les arguments par défaut compliquent l'inférence de types et la lecture (« quelle version est appelée ? »). Les macros `!` existent justement pour les rares cas où un nombre variable d'arguments est indispensable — et le `!` te prévient que ce n'est pas un appel ordinaire.
:::

::: exo Exercice A — Collatz avec `loop`
La suite de Syracuse part de `n` ; si `n` est pair on le divise par 2, sinon on le remplace par `3n + 1`, jusqu'à atteindre 1. Écris `fn etapes(n: u64) -> u32` qui renvoie le nombre d'étapes, en utilisant `loop` **comme expression** (le résultat sort par `break`).

?? Voir la correction
```rust
fn etapes(mut n: u64) -> u32 {
    let mut compteur = 0;
    loop {
        if n == 1 {
            break compteur;          // la valeur de la boucle = valeur de la fonction
        }
        n = if n % 2 == 0 { n / 2 } else { 3 * n + 1 };   // if-expression
        compteur += 1;
    }                                // pas de ; : la boucle est l'expression finale
}

fn main() {
    println!("{}", etapes(1));   // 0
    println!("{}", etapes(6));   // 8 : 6 3 10 5 16 8 4 2 1
    println!("{}", etapes(27));  // 111
}
```

`mut n` dans la signature rend le **paramètre** modifiable localement (l'appelant n'est pas affecté : `u64` est copié). Erreur classique : écrire `loop { … };` avec un point-virgule final, la fonction renverrait alors `()` → E0308.
:::

::: exo Exercice B — Refactoring en expressions
Réécris cette fonction sans `return`, sans `mut` et sans variable intermédiaire :

```rust
fn note(score: u32) -> &'static str {
    let mut r = "";
    if score >= 90 {
        r = "A";
    } else if score >= 75 {
        r = "B";
    } else if score >= 50 {
        r = "C";
    } else {
        r = "D";
    }
    return r;
}
```

?? Voir la correction
```rust
fn note(score: u32) -> &'static str {
    match score {
        90.. => "A",
        75..=89 => "B",
        50..=74 => "C",
        _ => "D",
    }
}

fn main() {
    assert_eq!(note(95), "A");
    assert_eq!(note(75), "B");
    assert_eq!(note(49), "D");
}
```

Une chaîne `if / else if / else` sans `;` fonctionne aussi (`if score >= 90 { "A" } else if …`), mais `match` avec des **intervalles** est plus lisible et le compilateur vérifie que tous les `u32` sont couverts. La version d'origine compile d'ailleurs avec un *warning* « value assigned to `r` is never read » : le `""` initial ne sert à rien, signe que la variable mutable était superflue.
:::

## Quiz d'entraînement

::: exo Quiz 1
Quelle est la valeur de `y` affichée ?
```rust
fn main() {
    let y = {
        let a = 3;
        a + 1
    };
    println!("{y}");
}
```
?? Voir la correction
**Sortie attendue :** `4`

4

Le bloc `{ let a = 3; a + 1 }` est une **expression** : sa valeur est celle de sa dernière expression sans `;`, soit `4`. Donc `y == 4`.
:::

::: exo Quiz 2
Compile-t-il ? Si non, pourquoi ?
```rust
fn double(x: i32) -> i32 {
    x * 2;
}
```
*Indice : Regarde le point-virgule sur la dernière ligne.*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur : `E0308 mismatched types (expected i32, found ())`.

Le `;` après `x * 2` en fait une **instruction** qui vaut `()`. La fonction promet `-> i32` mais renvoie `()`. Correction : enlève le point-virgule → `x * 2`.
:::

::: quiz Quiz 3
Pourquoi `let s = if x { "a" } else { "b" };` fonctionne-t-il en Rust ?
- [x] Parce que `if` est une **expression** qui produit une valeur
- [ ] Parce que `let` autorise deux valeurs
- [ ] Ça ne fonctionne pas
- [ ] Seulement avec `match`
> En Rust, `if/else` est une **expression**. Les deux branches doivent renvoyer le **même type**. Ici les deux valent `&str`, donc `s: &str`.
:::

::: quiz Quiz 4
Comment faire renvoyer une valeur par une boucle `loop` ?
- [ ] `return v`
- [x] `break v;`
- [ ] `yield v`
- [ ] Impossible
> `break v;` sort de la `loop` **en renvoyant** `v` comme valeur de l’expression `loop`. Utile pour « réessayer jusqu’au succès ».
:::

::: exo Quiz 5
Écris une fonction `fn max(a: i32, b: i32) -> i32` qui renvoie le plus grand, en utilisant `if` **comme expression** (sans `return`).
Code de départ :
```rust
fn max(a: i32, b: i32) -> i32 {
    
}
```
*Indice : La dernière expression du corps est la valeur de retour.*
?? Voir la correction
```rust
fn max(a: i32, b: i32) -> i32 {
    if a > b { a } else { b }   // if est une expression : sa valeur est renvoyée (pas de ; ni de return)
}
```

Le `if/else` est l’unique expression du corps : sa valeur devient le retour, sans `;` ni `return`. Les deux branches renvoient bien `i32`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/02-m03-types-composes-tuples-tableaux-et-slices|Module 3 — Types composés : tuples, tableaux & slices]]
- **Suivant** : [[Cours/rust/md/04-m05-ownership-la-possession|Module 5 — Ownership (la possession) ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
