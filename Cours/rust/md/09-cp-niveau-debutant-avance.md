---
title: Checkpoint — Niveau Débutant avancé
subtitle: Synthèse des modules 6 à 8 : borrowing, structs/impl, enums & pattern matching.
domains: DEV
niveau: Révision
tags: borrowing, enums, exhaustivité, impl, méthodes, pattern matching
---

::: why Attendu
Manier les références `&`/`&mut` et respecter la règle « lecteurs multiples XOR un écrivain », concevoir des **structs** avec `impl` (méthodes vs fonctions associées, choix de `self`), et modéliser avec des **enums** déstructurés par `match`/`if let`/`while let` de façon exhaustive.
:::

## Questions de révision

::: exo Question 1
Compile-t-il ?
```rust
fn main() {
    let mut s = String::from("hi");
    let r1 = &mut s;
    let r2 = &mut s;
    println!("{r1} {r2}");
}
```
*Indice : Combien de &mut simultanés sont permis ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0499 : cannot borrow s as mutable more than once at a time.

Deux `&mut` actifs en même temps sur `s` = interdit. Un seul écrivain à la fois. Il faut utiliser/terminer `r1` avant de créer `r2`.
:::

::: quiz Question 2
Différence entre `Type::f()` et `instance.f()` ?
- [ ] Aucune
- [x] `::` appelle une fonction associée (sans self), `.` une méthode (avec self)
- [ ] `::` est réservé aux enums
- [ ] `.` ne marche que sur les tuples
> `::` → fonction associée (souvent un constructeur). `.` → méthode prenant `self`/`&self`/`&mut self`.
:::

::: exo Question 3
Sortie ?
```rust
fn main() {
    let n = 4;
    match n {
        1 | 2 => println!("petit"),
        x if x % 2 == 0 => println!("pair {x}"),
        _ => println!("autre"),
    }
}
```
?? Voir la correction
**Sortie attendue :** `pair 4`

pair 4

`4` n’est pas `1|2` ; il atteint la **garde** `x if x % 2 == 0`, vraie → « pair 4 ». La liaison `x` capture la valeur.
:::

::: quiz Question 4
Bénéfice concret de l’exhaustivité du `match` lors d’un refactoring ?
- [ ] Le code s’exécute plus vite
- [x] Ajouter une variante d’enum fait échouer la compilation partout où un cas manque, guidant les corrections
- [ ] Ça réduit la taille du binaire
- [ ] Ça active le GC
> C’est un filet de sécurité au refactoring : le compilateur liste tous les `match` à mettre à jour. Impossible d’oublier un cas silencieusement.
:::

::: exo Question 5
Pour `struct Compteur { n: u32 }`, écris une méthode `incr(&mut self)` et une méthode `valeur(&self) -> u32`. Explique en commentaire pourquoi les self diffèrent.
Code de départ :
```rust
struct Compteur { n: u32 }

impl Compteur {
    
}
```
*Indice : Écriture = &mut self, lecture = &self.*
?? Voir la correction
```rust
struct Compteur {
    n: u32,
}

impl Compteur {
    fn incr(&mut self) {        // modifie -> emprunt mutable
        self.n += 1;
    }

    fn valeur(&self) -> u32 {   // lit seulement -> emprunt immuable
        self.n
    }
}
```

`incr` modifie `self.n` → il faut `&mut self`. `valeur` ne fait que lire → `&self` suffit et permet des appels concurrents en lecture. Le choix du receveur applique les règles d’ownership aux méthodes.
:::

## Questions d'approfondissement

::: exo Question 6
Pour chaque fragment, compile ou pas ? Donne le code d'erreur le cas échéant.
```rust
// Fragments indépendants — certains ❌ ne compilent pas
// (a)
let mut v = vec![1, 2, 3];
let n = v.len();
v.push(n as i32);
// (b)
let mut s = String::from("x");
let r = &s;
s = String::from("y");
println!("{r}");
// (c)
struct P { x: i32, y: i32 }
let mut p = P { x: 1, y: 2 };
let a = &mut p.x;
let b = &mut p.y;
*a += *b;
```
?? Voir la correction
- **(a)** ✅ `n` est une copie (`usize`), l'emprunt de `len()` est terminé avant `push`. (Même `v.push(v.len() as i32)` compile, grâce aux *two-phase borrows*.)
- **(b)** ❌ **E0506** *cannot assign to `s` because it is borrowed* : `r` est utilisé après la réaffectation, qui libérerait l'ancienne chaîne vers laquelle `r` pointe.
- **(c)** ✅ deux emprunts mutables de **champs différents** sont disjoints : le compilateur l'accepte. (Avec deux méthodes `&mut self`, il refuserait : E0499.)
:::

::: quiz Question 7
Une méthode `fn x_mut(&mut self) -> &mut i32` et une autre `fn y_mut(&mut self) -> &mut i32`. Pourquoi `let a = p.x_mut(); let b = p.y_mut(); *a += 1;` est-il refusé ?
- [ ] Parce que `x` et `y` ont le même type
- [x] Parce que la signature `&mut self` emprunte **tout** `p`, et le compilateur ne lit pas le corps des méthodes
- [ ] Parce qu'on ne peut pas renvoyer de `&mut` depuis une méthode
- [ ] Parce que `p` n'est pas déclaré `mut`
> Le borrow checker raisonne localement, à partir des **signatures** : `x_mut` promet d'emprunter tout `self`. Les deux emprunts exclusifs de `p` se chevauchent → E0499. C'est voulu : modifier le corps d'une méthode ne doit jamais casser le code appelant.
:::

::: quiz Question 8
Sur une `struct Version { majeur: u32, mineur: u32 }` avec `#[derive(PartialOrd, Ord, PartialEq, Eq)]`, comment `Version { majeur: 2, mineur: 0 }` se compare-t-elle à `Version { majeur: 1, mineur: 9 }` ?
- [ ] Elles sont incomparables
- [ ] La seconde est plus grande (9 > 0)
- [x] La première est plus grande : comparaison lexicographique des champs, dans l'ordre de déclaration
- [ ] Le résultat dépend de l'adresse mémoire
> Les `derive` de comparaison comparent le premier champ, puis le suivant en cas d'égalité. L'ordre de déclaration des champs est donc une décision de conception.
:::

::: exo Question 9
Donne la sortie, puis explique la ligne commentée :
```rust
fn main() {
    let opt: Option<String> = Some(String::from("rust"));
    if let Some(s) = &opt {
        println!("{}", s.len());
    }
    match opt {
        Some(s) if s.len() > 10 => println!("long"),
        Some(s) => println!("court : {s}"),
        None => println!("rien"),
    }
    // println!("{opt:?}");
}
```
?? Voir la correction
**Sortie attendue :** `4` puis `court : rust`

Le `if let` matche `&opt` : `s` est un `&String`, rien n'est déplacé. Le `match` porte sur `opt` **par valeur** : le bras choisi **déplace** la `String` dans `s` (la garde, elle, ne fait que lire). Décommenter la dernière ligne → **E0382** (*borrow of partially moved value*). Pour garder `opt`, il aurait fallu `match &opt` ou `match opt.as_deref()`.
:::

::: exo Question 10
Modélise un feu tricolore avec un enum `Feu { Rouge, Orange, Vert }` et une méthode `fn suivant(self) -> Feu` (Vert → Orange → Rouge → Vert) ainsi qu'une méthode `fn duree(&self) -> u32` (secondes : 30, 5, 25). Pourquoi `suivant` prend-elle `self` et `duree` `&self` ?
?? Voir la correction
```rust
#[derive(Debug, Clone, Copy, PartialEq)]
enum Feu { Rouge, Orange, Vert }

impl Feu {
    fn suivant(self) -> Feu {
        match self {
            Feu::Vert => Feu::Orange,
            Feu::Orange => Feu::Rouge,
            Feu::Rouge => Feu::Vert,
        }
    }
    fn duree(&self) -> u32 {
        match self {
            Feu::Rouge => 30,
            Feu::Orange => 5,
            Feu::Vert => 25,
        }
    }
}

fn main() {
    let mut f = Feu::Vert;
    for _ in 0..4 {
        print!("{:?}({}s) ", f, f.duree());
        f = f.suivant();
    }
    println!();   // Vert(25s) Orange(5s) Rouge(30s) Vert(25s)
}
```

`suivant` est une **transition** : l'ancien état est remplacé, il est naturel de le consommer (`self`). `duree` ne fait que **lire** (`&self`). Comme `Feu` est `Copy`, les deux fonctionneraient, mais la signature documente l'intention. Le `match` sans `_` garantit qu'un futur état `Clignotant` forcera la mise à jour des deux méthodes.
:::

## Diagnostic : révisions ciblées

| Question ratée | Notion à revoir | Où |
| --- | --- | --- |
| 1, 6 | règles d'emprunt, NLL, codes E0499/E0502/E0506 | Module 6 — Les codes d'erreur à reconnaître |
| 7 | emprunts disjoints vs méthodes | Module 6 — Emprunts disjoints |
| 2, 5, 10 | fonctions associées, `self`/`&self`/`&mut self` | Module 7 — Approfondissement |
| 8 | traits dérivables | Module 7 — Les traits dérivables |
| 3, 4 | gardes, ordre des bras, exhaustivité | Module 8 — Liaisons `@`, motifs imbriqués, gardes |
| 9 | binding modes, moves dans les motifs | Module 8 — Matcher une référence |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/08-m08-enums-pattern-matching-if-let-et-while-l|Module 8 — Enums, pattern matching, if let & while let]]
- **Suivant** : [[Cours/rust/md/10-m09-collections-vec-string-et-hashmap|Module 9 — Collections : Vec, String & HashMap]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
