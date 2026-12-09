---
title: Checkpoint — Niveau Débutant
subtitle: Examen de synthèse sur les modules 1 à 5. Objectif : ≥ 70% pour avancer sereinement.
domains: DEV
niveau: Révision
tags: Cargo, expressions, fonctions, move, mutabilité, ownership
---

::: why Ce que tu dois maîtriser
Cargo & la boucle `check/build/run`, l’immutabilité par défaut, le shadowing, les types primitifs et le cast `as`, tuples/tableaux/slices, expressions vs statements, et surtout les **règles d’ownership** (move, Copy, drop). Les lacunes détectées seront listées à la fin.
:::

## Questions de révision

::: quiz Question 1
Boucle de dev la plus rapide pour vérifier les erreurs de type sans binaire ?
- [ ] `cargo run`
- [x] `cargo check`
- [ ] `cargo build --release`
- [ ] `cargo new`
> `cargo check` : analyse complète sans génération de code machine.
:::

::: exo Question 2
Sortie ?
```rust
fn main() {
    let x = 5;
    let x = x + 1;
    println!("{x}");
}
```
?? Voir la correction
**Sortie attendue :** `6`

6

Shadowing : le second `let x` crée une nouvelle variable valant `x+1 = 6`. Pas besoin de `mut` car ce sont des variables distinctes.
:::

::: quiz Question 3
Type de `&v[1..3]` où `v: Vec<i32>` ?
- [ ] `Vec<i32>`
- [ ] `[i32; 2]`
- [x] `&[i32]`
- [ ] `i32`
> Un slice emprunté `&[i32]` : une vue, pas une copie ni un nouveau Vec.
:::

::: exo Question 4
Compile-t-il ?
```rust
fn afficher(s: String) { println!("{s}"); }
fn main() {
    let m = String::from("salut");
    afficher(m);
    afficher(m);
}
```
*Indice : Combien de fois m peut-il être déplacé ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0382 : use of moved value m au 2e appel.

Le 1er `afficher(m)` **déplace** `m` ; au 2e appel `m` n’existe plus. Correctifs : `fn afficher(s: &str)` puis `afficher(&m)`, ou cloner.
:::

::: quiz Question 5
Quelle affirmation est vraie ?
- [ ] En Rust `if` ne peut pas produire de valeur
- [x] Un bloc `{ ... }` sans `;` final vaut la valeur de sa dernière expression
- [ ] Toute ligne doit se terminer par `return`
- [ ] Les conditions `if` acceptent les entiers comme booléens
> Les blocs sont des expressions ; leur valeur est la dernière expression sans `;`. Les conditions exigent un `bool` strict.
:::

::: exo Question 6
On a `let mut v = vec![1,2,3];` et on veut une fonction qui calcule la somme **sans consommer** `v`. Donne sa signature idéale et explique pourquoi.
*Indice : Emprunt en lecture + type de paramètre flexible.*
?? Voir la correction
`fn somme(v: &[i32]) -> i32`, appelée `somme(&v)`. On **emprunte** une vue en lecture (slice), donc `v` reste la propriété de l’appelant et est réutilisable ; en bonus, la fonction accepte aussi bien un `Vec` qu’un tableau.

Prendre `Vec<i32>` par valeur consommerait `v`. Le slice emprunté `&[i32]` est l’idiome : pas de move, pas de copie, compatible avec plusieurs types de collections.
:::

## Questions d'approfondissement

::: exo Question 7
Sans compiler, donne la sortie exacte :
```rust
fn main() {
    let a = 300_i32 as u8;
    let b = -7 / 2;
    let c = (-7_i32).rem_euclid(2);
    let d = 2.9_f64 as i32;
    println!("{a} {b} {c} {d}");
}
```
?? Voir la correction
**Sortie attendue :** `44 -3 1 2`

- `300 as u8` garde les 8 bits de poids faible : 300 − 256 = **44** (aucune erreur, aucune panique : c'est pour cela qu'on préfère `u8::try_from`).
- `/` sur les entiers tronque **vers zéro** : −3,5 → **−3** (Python donnerait −4 avec `//`).
- `rem_euclid` renvoie toujours un reste positif : −7 = 2 × (−4) + **1**.
- Flottant → entier avec `as` : troncature vers zéro → **2** (pas d'arrondi).
:::

::: quiz Question 8
Quelle ligne libère la valeur **immédiatement** (avant la fin du bloc) ?
- [ ] `let _garde = Ressource::new();`
- [x] `let _ = Ressource::new();`
- [ ] `let r = Ressource::new(); let s = r;`
- [ ] `let r = &Ressource::new();`
> Le motif `_` ne lie rien : le temporaire est droppé à la fin de l'instruction. `_garde` est une vraie variable (le `_` initial ne fait que taire l'avertissement), libérée en fin de portée. Le move `let s = r` ne libère rien, il change de propriétaire. Et `&Ressource::new()` dans un `let` voit la vie du temporaire prolongée jusqu'à la fin du bloc.
:::

::: quiz Question 9
`let v = vec![String::from("a")];` puis `let s = v[0];`. Que se passe-t-il ?
- [ ] `s` reçoit une copie de la chaîne
- [ ] `v` est vidé et `s` reçoit la chaîne
- [x] Erreur E0507 : on ne peut pas déplacer une valeur hors d'un index
- [ ] Panique à l'exécution
> Déplacer l'élément laisserait un « trou » que le `Vec` libérerait quand même à son `drop` (double free). Solutions : emprunter (`&v[0]`), cloner (`v[0].clone()`), ou retirer proprement (`v.remove(0)`, `v.pop()`, `std::mem::take(&mut v[0])`).
:::

::: exo Question 10
Cette fonction a un bug pour certaines entrées. Lequel, en debug et en release ? Corrige-la.
```rust
fn moyenne(a: u8, b: u8) -> u8 {
    (a + b) / 2
}
```
?? Voir la correction
Si `a + b > 255` (ex. `moyenne(200, 100)`), l'addition **déborde** : en **debug**, panique `attempt to add with overflow` ; en **release**, wrapping silencieux : (300 mod 256) / 2 = 22 au lieu de 150. Correction : calculer dans un type plus large, sans perte.

```rust
fn moyenne(a: u8, b: u8) -> u8 {
    ((u16::from(a) + u16::from(b)) / 2) as u8   // le résultat ≤ 255 : le `as` final est sûr
}

fn main() {
    assert_eq!(moyenne(200, 100), 150);
    assert_eq!(moyenne(255, 255), 255);
}
```

Leçon : un bug qui ne se voit pas en release est le pire. C'est pourquoi on **teste en debug** et on choisit explicitement `checked_`, `wrapping_` ou `saturating_` quand le débordement est possible.
:::

## Diagnostic : révisions ciblées

| Question ratée | Notion à revoir | Où |
| --- | --- | --- |
| 1 | `cargo check`, profils debug/release | Module 1 — Approfondissement |
| 2, 7 | shadowing, conversions `as`, division entière | Module 2 — Conversions, division |
| 3 | slices et fat pointers | Module 3 — Approfondissement |
| 5 | expressions, type `!` | Module 4 — Tout est expression |
| 4, 6, 9 | moves, emprunt en paramètre, sortir d'une collection | Module 5 — Où se produisent les moves |
| 8 | ordre des drops, RAII | Module 5 — Observer les drops |
| 10 | débordement d'entier | Module 2 — Gérer le débordement |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/04-m05-ownership-la-possession|Module 5 — Ownership (la possession) ★]]
- **Suivant** : [[Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke|Module 6 — Borrowing, références & le borrow checker ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
