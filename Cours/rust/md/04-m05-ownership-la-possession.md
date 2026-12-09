---
title: Module 5 — Ownership (la possession) ★
subtitle: Le concept le plus différenciant de Rust. Prends ton temps ici.
domains: DEV
tags: clone, copy, fonctions, move, ownership, sécurité
---

Rust gère la mémoire **sans ramasse-miettes** et **sans `malloc/free` manuels**. Le mécanisme s’appelle l’**ownership** (possession). C’est un ensemble de règles vérifiées **à la compilation** — coût nul à l’exécution.

### Pile vs tas (stack vs heap)

Les données de taille connue et fixe vont sur la **pile** (rapide). Les données de taille variable (ex. `String`) vont sur le **tas** (heap), et il faut savoir **quand les libérer**. C’est ce que l’ownership résout.

### Les trois règles

1. Chaque valeur a une **unique variable propriétaire** (owner).
2. Il ne peut y avoir qu’**un seul** propriétaire à la fois.
3. Quand le propriétaire sort de sa **portée**, la valeur est **libérée** automatiquement (appel de `drop`).

```rust
{
    let s = String::from("hello");  // s possède la String (allouée sur le tas)
    // ... on utilise s ...
}   // fin de portée : s est "droppé", la mémoire est libérée automatiquement
```

### Le « move » (déplacement)

Affecter une valeur du tas à une autre variable **déplace** la possession. L’ancienne variable devient **invalide**.

```rust
let s1 = String::from("hello");
let s2 = s1;              // MOVE : s1 est déplacé dans s2
// println!("{s1}");      // ERREUR : borrow of moved value: `s1`
println!("{s2}");         // OK
```

::: warn Erreur de compilation typique
**`error[E0382]`** : *borrow of moved value: `s1`* — Cause : `s1` a été déplacé dans `s2`. Solutions : soit utiliser `s2`, soit cloner explicitement `let s2 = s1.clone();` (copie profonde), soit emprunter (Module 6).
:::

::: why Le « pourquoi » de Rust
Pourquoi invalider `s1` ? Parce que `String` possède un pointeur vers le tas. Si `s1` et `s2` pointaient tous deux vers la même mémoire, à la fin de portée on la libérerait **deux fois** (« double free », bug de sécurité classique en C++). Le move garantit un **unique** propriétaire, donc une **unique** libération.
:::

::: viz ownership Move, clone et Copy : la mémoire pas à pas
exemple: move
Avance ligne par ligne et regarde la pile (à gauche) et le tas (à droite). Au move, seule la petite structure (pointeur, longueur, capacité) est copiée et `s1` est invalidée ; à la fin de portée, le tas n'est libéré **qu'une fois**. Change d'exemple pour comparer avec `clone()` (deux tampons) et avec un `i32` (type `Copy`, rien sur le tas).
:::

### Copy vs Move

Les types simples entièrement sur la pile (entiers, `bool`, `char`, `f64`, tuples de Copy…) implémentent le trait `Copy` : ils sont **copiés**, pas déplacés.

```rust
let x = 5;
let y = x;         // COPY : x reste valide (i32 est Copy)
println!("{x} {y}");   // 5 5  -> OK

let s1 = String::from("hi");
let s2 = s1;       // MOVE : String n'est PAS Copy
// x est copié, s1 est déplacé
```

::: py Comparaison Python
En Python, `s2 = s1` crée deux références vers le **même** objet (compté par le garbage collector). En Rust, il n’y a pas de comptage automatique par défaut : soit copie (types `Copy`), soit transfert de propriété (move). Le GC de Python résout le « qui libère » à l’exécution ; Rust le résout à la **compilation**, sans coût.
:::

### Ownership et fonctions

```rust
fn prendre(s: String) {      // s prend possession
    println!("{s}");
}                             // s est droppé ici

fn main() {
    let a = String::from("x");
    prendre(a);               // a est MOVE dans la fonction
    // println!("{a}");       // ERREUR : a n'est plus valide
}
```

::: warn Piège fréquent
Passer une `String` (ou tout type non-Copy) à une fonction **par valeur** la **consomme**. Si tu veux la réutiliser après, il faut soit la faire **renvoyer**, soit — bien mieux — la passer par **référence** (`&String` ou `&str`), ce qu’on voit au Module 6.
:::

::: why Le « pourquoi » de Rust
Ce modèle élimine des classes entières de bugs **à la compilation** : use-after-free, double-free, fuites, data races. C’est le cœur de la promesse de Rust : « sécurité mémoire sans GC ». Le prix à payer est l’apprentissage de ces règles — d’où l’importance de ce module.
:::

::: viz ownership Passer une String à une fonction
exemple: fonction
Passer par valeur, c'est un **move** : le paramètre devient propriétaire et libère le tas à la fin de la fonction. Repère l'étape où `s` devient inutilisable dans `main`, puis demande-toi comment l'éviter (`&s`, ou renvoyer la valeur).
:::

## Approfondissement — ownership en profondeur

### Le modèle mental : « qui libère ? »

Tout langage doit répondre à la question : **quand la mémoire d'une valeur est-elle rendue ?**

| Langage | Réponse | Coût / risque |
| --- | --- | --- |
| C | le programmeur appelle `free` | fuites, double free, use-after-free |
| C++ moderne | destructeurs (RAII) + pointeurs intelligents | règles complexes, copies implicites |
| Java, Go | un **ramasse-miettes** (GC) parcourt la mémoire | pauses, surconsommation, pas de destruction déterministe |
| Python | comptage de références + GC pour les cycles | coût à chaque affectation, GIL |
| **Rust** | le **propriétaire unique**, à la fin de sa portée, **vérifié à la compilation** | courbe d'apprentissage |

L'idée-clé : l'endroit où la mémoire est libérée est **connu statiquement**. Le compilateur insère lui-même l'appel à `drop` au bon endroit, exactement comme tu l'aurais fait à la main en C — mais sans jamais oublier ni doubler.

### Observer les `drop` : ordre et RAII

```rust
struct Bruyant(&'static str);

impl Drop for Bruyant {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let _a = Bruyant("a");
    let b = Bruyant("b");
    {
        let _c = Bruyant("c");
        println!("fin du bloc");
    }                          // _c sort de portée ici
    let d = b;                 // move : rien n'est libéré, d devient propriétaire
    drop(d);                   // libération anticipée explicite
    let _ = Bruyant("e");      // `_` ne lie RIEN : la valeur est droppée immédiatement
    println!("fin de main");
}                              // _a droppé en dernier
```

Sortie :

```text
fin du bloc
drop c
drop b
drop e
fin de main
drop a
```

::: def RAII (Resource Acquisition Is Initialization)
La ressource est acquise à la création de la valeur et **libérée dans son `drop`**. En Rust, ce n'est pas seulement la mémoire : un `File` se ferme, un verrou `MutexGuard` se relâche, une connexion se termine — automatiquement, à la fin de la portée du propriétaire, même en cas d'erreur propagée par `?` ou de panique. C'est l'équivalent garanti du `with open(...)` de Python… sans avoir à écrire le `with`.
:::

::: warn Piège fréquent
`let _ = valeur;` et `let _x = valeur;` ne font **pas** la même chose : `_` est un motif qui ne lie rien, la valeur temporaire est donc détruite immédiatement ; `_x` est une vraie variable (le `_` initial ne fait que taire l'avertissement « unused »), détruite en fin de portée. Avec un verrou (`let _ = mutex.lock()`), la première forme relâche le verrou tout de suite — bug subtil.
:::

### Où se produisent les moves ?

Un move a lieu à **chaque** transfert d'une valeur non-`Copy` :

```rust
fn consomme(s: String) -> usize { s.len() }

fn main() {
    let a = String::from("un");
    let b = a;                         // 1) affectation
    let n = consomme(b);               // 2) passage en argument
    let v = vec![String::from("x")];   // 3) construction d'une collection
    for s in v {                       // 4) for sur la collection elle-même (into_iter)
        println!("{s}");
    }
    // println!("{v:?}");              // E0382 : v a été consommé par le for
    println!("{n}");
}
```

Mécaniquement, un move est une **copie bit à bit** de la partie sur la pile (pour une `String` : 24 octets — pointeur, longueur, capacité) suivie de l'**invalidation statique** de la source. Aucune donnée du tas n'est touchée : un move est toujours bon marché, quelle que soit la taille de la chaîne.

::: warn Erreur de compilation typique — move dans une boucle
```rust
fn consomme(s: String) {}

fn main() {
    let s = String::from("x");
    for _ in 0..2 {
        consomme(s);   // ❌ ne compile pas : E0382 value moved here, in previous iteration of loop
    }
}
```
À la deuxième itération, `s` a déjà été donnée. Solutions selon l'intention : emprunter (`fn consomme(s: &str)`), cloner à chaque tour (`consomme(s.clone())`), ou déplacer l'appel hors de la boucle.
:::

### Moves partiels et sortir une valeur d'une collection

```rust
struct Personne {
    nom: String,
    age: u32,
}

fn main() {
    let p = Personne { nom: String::from("Ada"), age: 36 };
    let nom = p.nom;              // move PARTIEL : seul le champ nom est déplacé
    println!("{} {}", nom, p.age);   // p.age reste utilisable (u32 est Copy)
    // let q = p;                 // E0382 : use of partially moved value: `p`
}
```

```rust
fn main() {
    let v = vec![String::from("a"), String::from("b")];
    // let s = v[0];              // E0507 : cannot move out of index of `Vec<String>`
    let r = &v[0];                // 1) emprunter (le plus courant)
    let c = v[0].clone();         // 2) copier explicitement
    let mut v = v;
    let premier = std::mem::take(&mut v[0]);   // 3) prendre en laissant String::new() à la place
    let dernier = v.pop();                      // 4) retirer de la collection -> Option<String>
    println!("{c} {premier} {dernier:?} {:?}", v);   // a a Some("b") [""]
}
```

::: why Le « pourquoi » de Rust
Pourquoi `let s = v[0];` est-il interdit ? Si on déplaçait l'élément, le `Vec` contiendrait un « trou » : une case dont il croit encore posséder la `String` et qu'il libérerait à son propre `drop` → double free. Rust refuse donc de déplacer **hors** d'une référence ou d'un index (E0507), et propose des opérations qui laissent la collection dans un état valide : `remove`, `pop`, `swap_remove`, `std::mem::take` (remplace par `Default`) ou `std::mem::replace` (remplace par la valeur de ton choix).
:::

::: viz ownership clone() : deux propriétaires, deux tampons
exemple: clone
Compare avec le scénario « move » plus haut : ici `clone()` alloue un **second** tampon sur le tas. Chaque variable possède le sien, et la fin de portée libère les deux, dans l'ordre inverse de déclaration.
:::

### `Copy` vs `Clone`

| | `Copy` | `Clone` |
| --- | --- | --- |
| Déclenchement | **implicite** (affectation, argument) | **explicite** : `.clone()` |
| Coût | copie bit à bit, toujours bon marché | quelconque (peut allouer, O(n)) |
| Condition | tous les champs `Copy`, et **pas** de `Drop` | aucune |
| Exemples | entiers, `f64`, `bool`, `char`, `&T`, tuples/tableaux de `Copy` | `String`, `Vec<T>`, `HashMap`… |

```rust
#[derive(Debug, Clone, Copy)]   // Copy exige aussi Clone
struct Point { x: f64, y: f64 }

fn main() {
    let a = Point { x: 1.0, y: 2.0 };
    let b = a;                  // copie implicite : a reste valide
    println!("{a:?} {b:?}");
}
```

::: warn Erreur de compilation typique
`#[derive(Clone, Copy)] struct Nom { s: String }` → **E0204** *the trait `Copy` cannot be implemented for this type* : `String` possède un tampon sur le tas, la copier bit à bit créerait deux propriétaires du même tampon. Un `&mut T` n'est jamais `Copy` non plus (ce serait deux emprunts exclusifs).
:::

### Rendre la propriété : le style « consommer et renvoyer »

```rust
fn ajouter_signature(mut texte: String) -> String {
    texte.push_str("\n-- Ada");   // on possède texte : on peut le modifier
    texte                          // et on rend la propriété à l'appelant
}

fn main() {
    let lettre = String::from("Bonjour");
    let lettre = ajouter_signature(lettre);   // move aller, move retour (shadowing)
    println!("{lettre}");
}
```

Ce style est idiomatique pour les **transformations** (et pour les *builders*, Module 7) ; pour une simple lecture, on préfère emprunter (`&str`), ce qui évite tout aller-retour.

::: exo Exercice A — Prédire l'ordre des drops
Quelle est la sortie exacte ?

```rust
struct T(u8);
impl Drop for T {
    fn drop(&mut self) { println!("drop {}", self.0); }
}

fn fabrique(n: u8) -> T {
    let _tmp = T(n * 10);
    T(n)
}

fn main() {
    let x = fabrique(1);
    let v = vec![T(2), T(3)];
    let y = T(4);
    drop(x);
    println!("milieu");
}
```

?? Voir la correction
```text
drop 10
drop 1
milieu
drop 4
drop 2
drop 3
```

- Dans `fabrique(1)`, `_tmp` (10) est locale : droppée à la fin de la fonction. La valeur `T(1)` est **renvoyée** (move vers `x`), donc pas droppée.
- `drop(x)` libère 1 immédiatement, avant « milieu ».
- En fin de `main`, les variables sont droppées dans l'ordre **inverse de déclaration** : `y` (4) d'abord, puis `v`. Un `Vec` droppe ses éléments dans l'ordre **de l'index** (2 puis 3). `x`, déjà déplacée dans `drop`, n'est pas libérée une seconde fois.
:::

::: exo Exercice B — Corriger sans `clone`
Ce code ne compile pas. Explique l'erreur puis corrige-le **sans aucun `clone`** en changeant la signature de `compter_voyelles`.

```rust
fn compter_voyelles(s: String) -> usize {
    s.chars().filter(|c| "aeiouy".contains(*c)).count()
}

fn main() {
    let mot = String::from("ownership");
    let n = compter_voyelles(mot);
    println!("{mot} contient {n} voyelles");   // ❌ ne compile pas
}
```

?? Voir la correction
Erreur **E0382** *borrow of moved value: `mot`* : `compter_voyelles` prend la `String` **par valeur**, donc `mot` y est déplacé puis libéré à la fin de la fonction. La fonction ne fait que **lire** : elle doit emprunter.

```rust
fn compter_voyelles(s: &str) -> usize {
    s.chars().filter(|c| "aeiouy".contains(*c)).count()
}

fn main() {
    let mot = String::from("ownership");
    let n = compter_voyelles(&mot);   // &String se convertit automatiquement en &str
    println!("{mot} contient {n} voyelles");   // ownership contient 3 voyelles
    println!("{}", compter_voyelles("littéral aussi"));   // &str marche directement
}
```

Prendre `&str` plutôt que `&String` est l'idiome : la fonction accepte alors une `String` empruntée **et** un littéral (« deref coercion » `&String → &str`). Les voyelles de « ownership » sont `o`, `e`, `i` → 3.
:::

## Quiz d'entraînement

::: exo Quiz 1
Compile-t-il ?
```rust
fn main() {
    let s1 = String::from("hi");
    let s2 = s1;
    println!("{s1}");
}
```
*Indice : Que devient s1 après le move ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur : `E0382 borrow of moved value: s1`.

`let s2 = s1;` **déplace** la `String` : `s1` devient invalide. Utiliser `s1` ensuite est interdit. Solutions : afficher `s2`, ou `let s2 = s1.clone();`, ou emprunter `&s1`.
:::

::: exo Quiz 2
Quelle est la sortie ?
```rust
fn main() {
    let x = 5;
    let y = x;
    println!("{x} {y}");
}
```
?? Voir la correction
**Sortie attendue :** `5 5`

5 5

`i32` implémente `Copy` : `let y = x;` effectue une **copie**, pas un move. `x` reste valide → `5 5`. La différence avec `String` est cruciale.
:::

::: quiz Quiz 3
Pourquoi Rust invalide-t-il `s1` après `let s2 = s1;` pour une `String` ?
- [ ] Pour économiser de la RAM
- [x] Pour éviter que la mémoire du tas soit libérée deux fois (double free)
- [ ] Parce que String est un mot-clé réservé
- [ ] Pour forcer l’usage du GC
> Une `String` possède un pointeur vers le tas. Deux propriétaires → double libération en fin de portée (« double free », faille classique). En imposant un **propriétaire unique**, Rust garantit une libération unique et sûre.
:::

::: quiz Quiz 4
Après `prendre(a);` où `fn prendre(s: String)` et `a: String`, quel est l’état de `a` ?
- [ ] `a` est toujours utilisable
- [x] `a` a été déplacé (moved) dans la fonction et n’est plus utilisable
- [ ] `a` vaut maintenant `None`
- [ ] `a` a été copié
> Passer par valeur un type non-`Copy` le **déplace**. `a` est consommé par `prendre` et droppé à la fin de la fonction ; on ne peut plus l’utiliser dans `main`. Pour l’éviter : passer `&a`.
:::

::: exo Quiz 5
Explique la différence entre `Copy` et `Clone`, et quand chacun s’applique.
*Indice : L’un est implicite et peu coûteux, l’autre explicite et potentiellement coûteux.*
?? Voir la correction
**Copy** : copie bit-à-bit **implicite**, réservée aux types entièrement sur la pile et peu coûteux (i32, bool, char, f64, tuples de Copy). L’ancienne variable **reste valide**. **Clone** : copie **explicite** (`.clone()`), potentiellement **profonde** et coûteuse (alloue sur le tas pour une String, un Vec…).

Un type `Copy` est aussi `Clone`, mais l’inverse est faux : `String` est `Clone` mais pas `Copy` (car elle possède de la mémoire tas). Rust rend le coût **visible** : tu écris `.clone()` quand tu duplique de la mémoire, ce qui évite les copies cachées coûteuses des autres langages.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/03-m04-fonctions-expressions-vs-statements-et-c|Module 4 — Fonctions, expressions vs statements & contrôle de flux]]
- **Suivant** : [[Cours/rust/md/05-cp-niveau-debutant|Checkpoint — Niveau Débutant]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Mémoire : Rust et C** : [[Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke|Module 6 — Borrowing, références & le borrow checker ★]] · [[Cours/rust/md/14-m12-lifetimes-durees-de-vie|Module 12 — Lifetimes (durées de vie) ★]] · [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]] · [[Cours/langage-c/md/1-premiers-programmes|Module 1 — Premiers programmes, types et opérateurs]] · [[Cours/langage-c/md/2-entrees-sorties|Module 2 — Entrées/sorties console : printf, scanf, fgets]]
