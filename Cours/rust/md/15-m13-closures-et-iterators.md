---
title: Module 13 — Closures & iterators ★
subtitle: Le style fonctionnel de Rust : concis, expressif et sans surcoût.
domains: DEV
tags: closures, iterators, ownership, paresse
---

### Closures (fermetures)

Une **closure** est une fonction anonyme qui peut **capturer** son environnement.

```rust
let facteur = 3;
let multiplier = |x| x * facteur;   // capture 'facteur'
println!("{}", multiplier(10));      // 30

let addition = |a: i32, b: i32| -> i32 { a + b };
```

### Trois façons de capturer

Le compilateur choisit automatiquement le mode le plus permissif nécessaire, correspondant à trois traits :

| Trait | Capture | Analogie |
| --- | --- | --- |
| `Fn` | par référence immuable `&T` | lecture |
| `FnMut` | par référence mutable `&mut T` | écriture |
| `FnOnce` | par valeur (move), appelable une seule fois | consomme |

```rust
let mut compte = 0;
let mut incr = || compte += 1;   // FnMut : capture &mut compte
incr(); incr();
println!("{compte}");             // 2

let s = String::from("hi");
let consomme = move || s;         // move : prend possession de s
println!("{}", consomme());
```

::: py Comparaison Python
Closures ≈ `lambda` Python, mais bien plus puissantes (corps multi-lignes, capture typée). Le mot-clé `move` force la capture **par valeur** — crucial pour passer une closure à un thread (Module 15), où l’environnement emprunté ne survivrait pas.
:::

### Iterators — paresseux et composables

Un **iterator** produit des éléments à la demande. Les **adaptateurs** (`map`, `filter`…) sont **paresseux** : rien ne se calcule tant qu’un **consommateur** (`collect`, `sum`, `for`…) ne les tire.

```rust
let v = vec![1, 2, 3, 4, 5, 6];

let pairs_doubles: Vec<i32> = v.iter()
    .filter(|&&x| x % 2 == 0)   // 2,4,6   (adaptateur, paresseux)
    .map(|&x| x * 2)            // 4,8,12  (adaptateur, paresseux)
    .collect();                 // consommateur -> déclenche le calcul

let somme: i32 = v.iter().sum();
let total: i32 = v.iter().filter(|&&x| x > 3).sum();  // 4+5+6 = 15
let trouve = v.iter().find(|&&x| x > 4);              // Some(&5)
let compte = v.iter().filter(|&&x| x % 2 == 0).count();
```

::: why Le « pourquoi » de Rust
Les itérateurs Rust sont une abstraction à **coût nul** (« zero-cost abstraction ») : la chaîne `iter().filter().map().sum()` compile en code aussi rapide qu’une boucle `for` manuelle, souvent plus, grâce à la monomorphisation et à l’inlining. Tu obtiens l’expressivité du fonctionnel **sans** la pénalité habituelle.
:::

### iter vs iter_mut vs into_iter

| Méthode | Produit | Effet sur la collection |
| --- | --- | --- |
| `iter()` | `&T` | emprunte (lecture) |
| `iter_mut()` | `&mut T` | emprunte (modification en place) |
| `into_iter()` | `T` | **consomme** la collection (move) |

```rust
let mut v = vec![1, 2, 3];
for x in v.iter_mut() { *x *= 10; }   // v = [10,20,30]
let somme: i32 = v.into_iter().sum(); // v est CONSOMMÉ ici
```

::: warn Piège fréquent
Après `into_iter()`, la collection est **déplacée** : tu ne peux plus l’utiliser. Autre piège classique : les closures de `filter` reçoivent des **références** (d’où `|&&x|` ou `|x| **x`), car `iter()` donne des `&T` et `filter` passe encore une référence.
:::

### collect : le couteau suisse

```rust
use std::collections::HashMap;
let carres: Vec<i32> = (1..=5).map(|x| x * x).collect();      // [1,4,9,16,25]
let map: HashMap<i32,i32> = (1..=3).map(|x| (x, x*x)).collect();
// collect peut aussi produire un Result<Vec<_>, E> et court-circuiter à la 1re erreur
```

## Approfondissement — closures et itérateurs sous le capot

### Ce qu'est vraiment une closure

Le compilateur transforme chaque closure en une **struct anonyme** qui contient les variables capturées, plus une implémentation de `Fn`, `FnMut` ou `FnOnce`. Chaque closure a donc **son propre type**, unique et innommable.

```rust
use std::mem::size_of_val;

fn main() {
    let a = 1u64;
    let b = 2u64;
    let par_ref = || a + b;           // capture &a, &b : struct { a: &u64, b: &u64 }
    let par_val = move || a + b;      // capture a, b par copie : struct { a: u64, b: u64 }
    let rien = |x: u64| x + 1;        // ne capture rien : struct vide
    println!("{} {} {}", size_of_val(&par_ref), size_of_val(&par_val), size_of_val(&rien)); // 16 16 0
    let f: fn(u64) -> u64 = rien;     // une closure sans capture se convertit en pointeur de fonction
    println!("{} {} {}", par_ref(), par_val(), f(41));   // 3 3 42
}
```

::: def La hiérarchie `Fn` ⊂ `FnMut` ⊂ `FnOnce`
- `FnOnce` : peut être appelée **au moins une fois** (toute closure l'est). Si le corps **consomme** une capture, elle n'est **que** `FnOnce`.
- `FnMut` : peut être appelée plusieurs fois en **modifiant** son état capturé.
- `Fn` : peut être appelée plusieurs fois, même en parallèle, sans rien modifier.

Tout `Fn` est aussi `FnMut`, et tout `FnMut` est aussi `FnOnce`. Côté **paramètre**, demande le trait le **moins exigeant** dont tu as besoin : `FnOnce` si tu n'appelles qu'une fois (accepte toutes les closures), `FnMut` si tu appelles plusieurs fois séquentiellement, `Fn` seulement si c'est nécessaire.
:::

::: warn Piège fréquent — `move` ne décide pas du trait
`move` choisit **comment** les variables sont capturées (par valeur), pas ce que le corps en fait. `let s = String::from("x"); let f = move || s.len();` est un `Fn` (le corps ne fait que lire `s`), appelable autant de fois qu'on veut. À l'inverse, `move || s` (qui **renvoie** `s`, donc la déplace hors de la closure) n'est que `FnOnce` : un second appel → **E0382**.
:::

### Accepter et renvoyer des closures

```rust
fn appliquer_n_fois<F: FnMut()>(n: usize, mut f: F) {
    for _ in 0..n { f(); }
}

fn multiplicateur(k: i32) -> impl Fn(i32) -> i32 {
    move |x| x * k                     // move obligatoire : k (local) doit survivre à la fonction
}

fn operation(nom: &str) -> Box<dyn Fn(i32, i32) -> i32> {
    match nom {                        // types de closures DIFFÉRENTS selon la branche -> Box<dyn Fn>
        "add" => Box::new(|a, b| a + b),
        "max" => Box::new(|a, b| a.max(b)),
        _ => Box::new(|_, _| 0),
    }
}

fn main() {
    let mut journal = Vec::new();
    appliquer_n_fois(3, || journal.push("tic"));   // FnMut : modifie journal
    println!("{journal:?}");                        // ["tic", "tic", "tic"]

    let triple = multiplicateur(3);
    println!("{}", triple(14));                     // 42
    println!("{}", operation("max")(4, 9));         // 9
}
```

::: tip Captures disjointes (édition 2021)
Depuis l'édition 2021, une closure qui utilise `self.compteur` capture **le champ** `self.compteur`, plus toute la struct. On peut donc emprunter un autre champ en même temps sans conflit — ce qui supprime une source historique d'erreurs E0502.
:::

### Le trait `Iterator` : une seule méthode obligatoire

```rust
struct Fibonacci {
    a: u64,
    b: u64,
}

impl Iterator for Fibonacci {
    type Item = u64;
    fn next(&mut self) -> Option<u64> {   // la SEULE méthode à écrire
        let r = self.a;
        self.a = self.b;
        self.b += r;
        Some(r)                           // jamais None : itérateur infini
    }
}

fn main() {
    let fib = Fibonacci { a: 0, b: 1 };
    let pairs: Vec<u64> = fib.take_while(|&x| x < 100).filter(|x| x % 2 == 0).collect();
    println!("{pairs:?}");                // [0, 2, 8, 34]
    let somme: u64 = Fibonacci { a: 1, b: 2 }
        .take_while(|&x| x <= 4_000_000)
        .filter(|x| x % 2 == 0)
        .sum();
    println!("{somme}");                  // 4613732
}
```

En écrivant `next`, on obtient **gratuitement** plus de 70 méthodes (`map`, `filter`, `sum`, `zip`…) : ce sont des méthodes **par défaut** du trait `Iterator`.

### La paresse, observée

```rust
fn main() {
    let v: Vec<i32> = (1..=4)
        .map(|x| { println!("map {x}"); x * 10 })
        .filter(|x| { println!("filter {x}"); x % 20 == 0 })
        .take(1)
        .collect();
    println!("{v:?}");
}
```

Sortie :

```text
map 1
filter 10
map 2
filter 20
[20]
```

Les éléments traversent la chaîne **un par un** (pas étape par étape comme avec des listes intermédiaires), et `take(1)` arrête tout dès qu'il a obtenu un élément : 3 et 4 ne sont **jamais** calculés. Sans consommateur (`collect`, `sum`, `for`…), rien ne s'exécute du tout, et le compilateur avertit : *unused `Map` that must be used — iterators are lazy and do nothing unless consumed*.

### Le catalogue à connaître

| Adaptateurs (paresseux) | Effet |
| --- | --- |
| `map`, `filter`, `filter_map` | transformer / garder / transformer en ignorant les `None` |
| `enumerate`, `zip`, `chain` | indexer / avancer en parallèle / concaténer |
| `take(n)`, `skip(n)`, `take_while`, `skip_while` | couper |
| `flat_map`, `flatten` | aplatir des sous-itérables |
| `rev`, `step_by`, `peekable`, `inspect` | inverser / sauter / regarder l'élément suivant / déboguer |
| `scan` | accumulation avec état intermédiaire émis |

| Consommateurs | Effet |
| --- | --- |
| `collect`, `count`, `sum`, `product` | matérialiser / compter / agréger |
| `fold(init, f)`, `reduce(f)` | réduction générale (`reduce` renvoie une `Option`) |
| `any`, `all`, `find`, `position` | tests et recherche (court-circuitent) |
| `min`, `max`, `min_by_key`, `max_by` | extrema (`max_by(\|a, b\| a.total_cmp(b))` pour les `f64`) |
| `partition`, `unzip` | séparer en deux collections |
| `for_each`, `last`, `nth` | effet de bord / dernier / n-ième |

```rust
use std::collections::HashMap;

fn main() {
    let notes: [(&str, f64); 4] = [("Ada", 17.5), ("Lin", 9.0), ("Bob", 12.0), ("Eve", 15.5)];

    let (recus, refuses): (Vec<&(&str, f64)>, Vec<_>) = notes.iter().partition(|(_, n)| *n >= 10.0);
    println!("{} reçus, {} refusés", recus.len(), refuses.len());           // 3 reçus, 1 refusés

    let major = notes.iter().max_by(|a, b| a.1.total_cmp(&b.1)).map(|(nom, _)| *nom);
    println!("{major:?}");                                                  // Some("Ada")

    let moyenne = notes.iter().map(|(_, n)| n).sum::<f64>() / notes.len() as f64;
    println!("{moyenne:.2}");                                               // 13.50

    let index: HashMap<&str, f64> = notes.iter().copied().collect();       // Vec de paires -> HashMap
    println!("{:?}", index.get("Bob"));                                     // Some(12.0)

    let initiales: String = notes.iter().map(|(nom, _)| nom.chars().next().unwrap()).collect();
    println!("{initiales}");                                                // ALBE

    let cumul: Vec<i32> = [1, 2, 3, 4].iter().scan(0, |acc, &x| { *acc += x; Some(*acc) }).collect();
    println!("{cumul:?}");                                                  // [1, 3, 6, 10]

    let produit_scalaire: i32 = [1, 2, 3].iter().zip([4, 5, 6].iter()).map(|(a, b)| a * b).sum();
    println!("{produit_scalaire}");                                         // 32
}
```

::: py Comparaison Python
| Python | Rust |
| --- | --- |
| `[f(x) for x in v if p(x)]` | `v.iter().filter(\|x\| p(x)).map(\|x\| f(x)).collect::<Vec<_>>()` |
| générateur `(f(x) for x in v)` | l'itérateur lui-même (paresseux, sans `collect`) |
| `sum(...)`, `any(...)`, `all(...)` | `.sum()`, `.any(…)`, `.all(…)` |
| `zip`, `enumerate`, `reversed` | `.zip()`, `.enumerate()`, `.rev()` |
| `itertools.accumulate`, `itertools.chain` | `.scan()`, `.chain()` |
| `functools.reduce` | `.fold()` / `.reduce()` |

Les générateurs Python sont aussi paresseux, mais chaque élément coûte un appel de fonction interprété. En Rust, la chaîne entière est **fusionnée** par le compilateur en une seule boucle machine.
:::

::: why Le « pourquoi » de Rust — l'abstraction à coût nul
Une chaîne `iter().map().filter().sum()` est souvent **plus rapide** qu'une boucle indexée : l'itérateur sur une slice connaît ses bornes, donc le compilateur peut supprimer les vérifications d'indice (`v[i]` en fait une à chaque accès) et vectoriser (SIMD). C'est le sens de *zero-cost abstraction* selon Bjarne Stroustrup : « ce que tu n'utilises pas, tu ne le paies pas ; ce que tu utilises, tu ne pourrais pas l'écrire mieux à la main ».
:::

::: exo Exercice A — Prédire l'ordre d'exécution
Quelle est la sortie exacte ?

```rust
fn main() {
    let r: Vec<i32> = vec![3, 8, 5, 6]
        .into_iter()
        .inspect(|x| print!("[{x}] "))
        .filter(|x| x % 2 == 0)
        .map(|x| x / 2)
        .take_while(|&x| x < 4)
        .collect();
    println!("=> {r:?}");
}
```

?? Voir la correction
Sortie : `[3] [8] => []`

- `3` passe `inspect` (affiché), est **impair** : rejeté par `filter`, on demande l'élément suivant.
- `8` est affiché, pair, `map` donne `4`, et `take_while(x < 4)` est **faux** → `take_while` s'arrête **définitivement** : `5` et `6` ne sont jamais tirés, donc jamais affichés.
- Résultat vide. Piège : `take_while` n'est pas `filter` ! Il s'arrête au premier échec, même si des éléments suivants (6 → 3) auraient satisfait la condition.
:::

::: exo Exercice B — Refactoring impératif → itérateurs
Réécris cette fonction en une seule chaîne d'itérateurs, sans `mut` :

```rust
fn rapport(ventes: &[(String, u32, f64)]) -> String {
    // (produit, quantité, prix unitaire)
    let mut lignes = Vec::new();
    for (produit, qte, prix) in ventes {
        if *qte > 0 {
            let total = *qte as f64 * prix;
            if total >= 100.0 {
                lignes.push(format!("{}={:.0}", produit.to_uppercase(), total));
            }
        }
    }
    lignes.sort();
    lignes.join(", ")
}
```

?? Voir la correction
```rust
fn rapport(ventes: &[(String, u32, f64)]) -> String {
    let mut lignes: Vec<String> = ventes
        .iter()
        .map(|(produit, qte, prix)| (produit, *qte as f64 * prix))
        .filter(|&(_, total)| total >= 100.0)
        .map(|(produit, total)| format!("{}={:.0}", produit.to_uppercase(), total))
        .collect();
    lignes.sort();
    lignes.join(", ")
}

fn main() {
    let v = vec![
        ("stylo".to_string(), 50, 2.5),
        ("cahier".to_string(), 0, 900.0),
        ("sac".to_string(), 2, 45.0),
        ("écran".to_string(), 1, 199.0),
    ];
    println!("{}", rapport(&v));   // STYLO=125, ÉCRAN=199
}
```

Le test `qte > 0` disparaît : une quantité nulle donne un total de 0, déjà éliminé par `total >= 100.0`. Le `mut` restant est nécessaire car `sort` trie **en place** (et `collect` doit d'abord matérialiser le `Vec`). Note sur la sortie : le tri est **lexicographique par octets**, et « É » (U+00C9) vient après « S » : `STYLO` précède `ÉCRAN`. Pour un tri respectueux de la langue, il faut une bibliothèque de collation (ex. `icu_collator`).
:::

## Quiz d'entraînement

::: exo Quiz 1
Que contient `r` ?
```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let r: Vec<i32> = v.iter()
        .filter(|&&x| x % 2 == 0)
        .map(|&x| x * 2)
        .collect();
    println!("{r:?}");
}
```
?? Voir la correction
**Sortie attendue :** `[4, 8, 12]`

[4, 8, 12]

`filter` garde 2,4,6 ; `map` les double → 4,8,12 ; `collect` matérialise le `Vec`. Les adaptateurs sont paresseux : le calcul n’a lieu qu’au `collect`.
:::

::: quiz Quiz 2
Pourquoi `v.iter().map(|x| x*2)` seul « ne fait rien » ?
- [ ] C’est un bug
- [x] Les adaptateurs sont **paresseux** ; il faut un consommateur (`collect`, `sum`, `for`…)
- [ ] Il faut `mut`
- [ ] `map` n’existe pas sur les Vec
> Un iterator ne calcule rien tant qu’il n’est pas **consommé**. Sans `collect()`/`sum()`/boucle, la chaîne est inerte (le compilateur émet d’ailleurs un avertissement).
:::

::: quiz Quiz 3
Quelle méthode **consomme** la collection en produisant des valeurs possédées `T` ?
- [ ] `iter()`
- [ ] `iter_mut()`
- [x] `into_iter()`
- [ ] `get()`
> `into_iter()` déplace les éléments hors de la collection (move) → après, elle n’est plus utilisable. `iter()`=&T, `iter_mut()`=&mut T.
:::

::: quiz Quiz 4
À quoi sert `move` devant une closure, ex. `move || s` ?
- [ ] À accélérer l’exécution
- [x] À forcer la capture **par valeur** (prise de possession) de l’environnement
- [ ] À rendre la closure asynchrone
- [ ] À la rendre immuable
> `move` transfère la propriété des variables capturées dans la closure. Indispensable pour passer une closure à un thread, dont la durée de vie dépasse la portée locale.
:::

::: exo Quiz 5
En une seule chaîne d’itérateurs, calcule la somme des carrés des nombres **impairs** de `v: &[i32]`.
Code de départ :
```rust
fn somme_carres_impairs(v: &[i32]) -> i32 {
    
}
```
*Indice : filter puis map puis sum.*
?? Voir la correction
```rust
fn somme_carres_impairs(v: &[i32]) -> i32 {
    v.iter()
        .filter(|&&x| x % 2 != 0)   // filter reçoit &&i32 : on déstructure deux fois
        .map(|&x| x * x)            // map reçoit &i32
        .sum()
}
```

`filter` garde les impairs, `map` les élève au carré, `sum` consomme et additionne. Aussi rapide qu’une boucle manuelle (abstraction à coût nul), mais plus lisible.
:::

::: tip Pour aller beaucoup plus loin
Ce module est la porte d'entrée de la matière [Programmation fonctionnelle en Rust](cours.html?c=RUSTFP) :
traits `Fn` / `FnMut` / `FnOnce` en détail, paresse des itérateurs pas à pas, `fold` / `scan`, combinateurs
d'`Option` / `Result`, monoïdes et parallélisme avec `rayon`, avec 4 schémas interactifs.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/14-m12-lifetimes-durees-de-vie|Module 12 — Lifetimes (durées de vie) ★]]
- **Suivant** : [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Abstractions Rust & Python** : [[Cours/rust/md/13-m11-generiques-traits-et-trait-bounds|Module 11 — Génériques, traits & trait bounds ★]] · [[Cours/python/md/module-0-python-avance|Module 0 — Python avancé & idiomatique]]
- **Programmation fonctionnelle** : [[Cours/prog-fonctionnelle/md/1-fonctions-closures|Module 1 — Fonctions de première classe et closures]] · [[Cours/prog-fonctionnelle/md/2-iterateurs|Module 2 — Itérateurs : la paresse au service des pipelines]]
