---
title: Module 11 — Génériques, traits & trait bounds ★
subtitle: Le polymorphisme de Rust : du code réutilisable et des comportements partagés, vérifiés statiquement.
domains: DEV
tags: dispatch, dyn, génériques, impl, performance, trait bounds
---

### Génériques

Un **paramètre de type** `<T>` permet d’écrire une fonction/struct valable pour de nombreux types, sans duplication.

```rust
fn premier<T>(v: &[T]) -> &T {
    &v[0]
}

struct Paire<T> { a: T, b: T }

// Contrainte : T doit être comparable (PartialOrd) pour utiliser >
fn plus_grand<T: PartialOrd>(a: T, b: T) -> T {
    if a > b { a } else { b }
}
```

::: why Le « pourquoi » de Rust
Les génériques Rust sont **monomorphisés** : le compilateur génère une version spécialisée par type concret utilisé. Résultat : **zéro coût à l’exécution** (pas de boxing ni de vérification dynamique), contrairement aux génériques « effacés » de Java. Le prix : des binaires potentiellement plus gros et des temps de compilation plus longs.
:::

### Traits — des interfaces

Un **trait** définit un ensemble de méthodes qu’un type peut **implémenter**. C’est l’équivalent des interfaces (Java) / protocoles (Python) / typeclasses (Haskell).

```rust
trait Resume {
    fn resume(&self) -> String;              // méthode requise
    fn apercu(&self) -> String {             // méthode par défaut
        format!("Lire : {}", self.resume())
    }
}

struct Article { titre: String }
impl Resume for Article {
    fn resume(&self) -> String {
        self.titre.clone()
    }
}

let a = Article { titre: String::from("Rust") };
println!("{}", a.apercu());
```

::: py Comparaison Python
Un trait ≈ une classe de base abstraite / un `Protocol` Python, mais **vérifié à la compilation** et sans héritage de champs. Différence majeure : on peut implémenter un trait pour un type **déjà existant** (même de la bibliothèque standard), tant que le trait ou le type est défini chez toi (« règle de cohérence/orphan rule »).
:::

### Trait bounds — contraindre les génériques

```rust
use std::fmt::Display;

fn afficher_tout<T: Display>(items: &[T]) {
    for x in items { println!("{x}"); }
}

// Plusieurs contraintes : + , ou clause where pour lisibilité
fn traiter<T>(x: T) where T: Display + Clone {
    let copie = x.clone();
    println!("{copie}");
}

// Syntaxe "impl Trait" (sucre) :
fn creer_resume() -> impl Resume { Article { titre: String::from("x") } }
```

::: warn Erreur de compilation typique
`error[E0369]: binary operation `>` cannot be applied to type `T`` — tu utilises `>` sur un `T` sans contrainte. Ajoute `<T: PartialOrd>`. De même, `{}` exige `T: Display`, `{:?}` exige `T: Debug`.
:::

::: why Le « pourquoi » de Rust
Les trait bounds rendent le polymorphisme **sûr et explicite** : la signature déclare précisément ce dont le code a besoin (`T: Display + Clone`). Le compilateur vérifie **au site de définition**, pas seulement à l’appel — les erreurs sont locales et claires, contrairement au « duck typing » de Python où l’erreur surgit à l’exécution.
:::

### Dispatch statique vs dynamique

```rust
// Statique (monomorphisé, rapide) :
fn notifier(item: &impl Resume) { println!("{}", item.resume()); }

// Dynamique (objet-trait, une seule copie de code, indirection) :
fn notifier_dyn(item: &dyn Resume) { println!("{}", item.resume()); }

let liste: Vec<Box<dyn Resume>> = vec![Box::new(Article{titre:"a".into()})];
```

::: warn Piège fréquent
`impl Trait` / génériques = **dispatch statique** (le type est connu, monomorphisé). `dyn Trait` = **dispatch dynamique** (table virtuelle, un seul code, léger surcoût). Utilise `dyn` quand tu veux stocker des **types différents** dans une même collection (`Vec<Box<dyn Trait>>`).
:::

## Approfondissement — les traits, colonne vertébrale du langage

### Monomorphisation : ce que génère le compilateur

```rust
fn plus_grand<T: PartialOrd + Copy>(v: &[T]) -> Option<T> {
    let mut m = *v.first()?;
    for &x in v {
        if x > m { m = x; }
    }
    Some(m)
}

fn main() {
    println!("{:?}", plus_grand(&[3, 9, 2]));        // Some(9)  -> génère plus_grand::<i32>
    println!("{:?}", plus_grand(&[1.5, -2.0]));      // Some(1.5) -> génère plus_grand::<f64>
    println!("{:?}", plus_grand(&['r', 'u', 's']));  // Some('u') -> génère plus_grand::<char>
    println!("{:?}", plus_grand::<u8>(&[]));         // None
}
```

Le binaire contient **trois** copies spécialisées de `plus_grand`, chacune optimisée comme si tu l'avais écrite à la main pour ce type. C'est l'inverse de Java, où `List<Integer>` et `List<String>` partagent un même code qui manipule des `Object` (effacement de type + boxing).

### Les traits de la bibliothèque standard à connaître

| Trait | Sert à | Exemple d'usage |
| --- | --- | --- |
| `Debug`, `Display` | affichage `{:?}` / `{}` | `println!` |
| `Clone`, `Copy` | duplication explicite / implicite | `.clone()` |
| `PartialEq`, `Eq`, `PartialOrd`, `Ord`, `Hash` | comparaison, tri, hachage | `==`, `sort()`, clés de `HashMap` |
| `Default` | valeur par défaut | `..Default::default()` |
| `From` / `Into`, `TryFrom` / `TryInto` | conversions | `String::from`, `?` |
| `Add`, `Sub`, `Mul`, `Neg`, `Index`… (`std::ops`) | surcharge d'opérateurs | `a + b`, `v[i]` |
| `Iterator`, `IntoIterator` | itération | `for x in …` |
| `Deref`, `Drop` | smart pointers, nettoyage | `Box`, `String` → `&str` |
| `AsRef<T>` | « tout ce qui peut se voir comme un `&T` » | `fn ouvrir<P: AsRef<Path>>(p: P)` |
| `Send`, `Sync` | sûreté entre threads (Module 15) | `thread::spawn` |

### Surcharge d'opérateurs et type associé

```rust
use std::ops::{Add, Mul};

#[derive(Debug, Clone, Copy, PartialEq)]
struct V2 {
    x: f64,
    y: f64,
}

impl Add for V2 {
    type Output = V2;                 // type ASSOCIÉ : le résultat de a + b
    fn add(self, o: V2) -> V2 {
        V2 { x: self.x + o.x, y: self.y + o.y }
    }
}

impl Mul<f64> for V2 {               // V2 * f64 (le paramètre générique = type de droite)
    type Output = V2;
    fn mul(self, k: f64) -> V2 {
        V2 { x: self.x * k, y: self.y * k }
    }
}

fn main() {
    let a = V2 { x: 1.0, y: 2.0 };
    let b = V2 { x: 0.5, y: -1.0 };
    println!("{:?}", (a + b) * 2.0);  // V2 { x: 3.0, y: 2.0 }
    // println!("{:?}", 2.0 * a);     // E0277 : f64 n'implémente pas Mul<V2> (il faudrait impl Mul<V2> for f64)
}
```

::: def Type associé vs paramètre générique
`trait Iterator { type Item; … }` : pour un type donné, il n'y a **qu'un seul** `Item` possible (un itérateur sur des `u32` ne produit que des `u32`). `trait Mul<Rhs> { … }` : un type peut implémenter `Mul` **plusieurs fois**, pour différents `Rhs` (`V2 * f64`, `V2 * V2`…). Règle : type associé quand le choix est déterminé par l'implémenteur, paramètre générique quand plusieurs implémentations ont un sens.
:::

### Implémentations génériques (*blanket impls*) et règle de l'orphelin

La bibliothèque standard contient `impl<T: Display + ?Sized> ToString for T` : **tout** type qui implémente `Display` reçoit gratuitement `.to_string()`. Tu peux faire pareil :

```rust
use std::fmt::Display;

trait Encadre {
    fn encadre(&self) -> String;
}

impl<T: Display> Encadre for T {      // pour TOUS les types affichables
    fn encadre(&self) -> String {
        let s = self.to_string();
        let barre = "─".repeat(s.chars().count() + 2);
        format!("┌{barre}┐\n│ {s} │\n└{barre}┘")
    }
}

fn main() {
    println!("{}", 42.encadre());
    println!("{}", "Rust".encadre());
}
```

::: warn Erreur de compilation typique — E0117 (règle de l'orphelin)
`impl std::fmt::Display for Vec<i32> { … }` est refusé : ni le trait (`Display`) ni le type (`Vec`) ne sont définis dans ta crate. Sans cette règle, deux crates pourraient fournir deux implémentations contradictoires et le compilateur ne saurait laquelle choisir (*cohérence*). Contournement standard : un **newtype** local, `struct MaListe(Vec<i32>);`, pour lequel tu peux implémenter ce que tu veux.
:::

### Méthodes conditionnelles et supertraits

```rust
use std::fmt;

struct Paire<T> {
    a: T,
    b: T,
}

impl<T> Paire<T> {                      // pour TOUT T
    fn new(a: T, b: T) -> Self { Self { a, b } }
}

impl<T: PartialOrd + fmt::Display> Paire<T> {   // seulement si T est comparable ET affichable
    fn afficher_max(&self) {
        let m = if self.a >= self.b { &self.a } else { &self.b };
        println!("max = {m}");
    }
}

trait Animal: fmt::Display {            // supertrait : tout Animal doit être Display
    fn cri(&self) -> String;
    fn presenter(&self) -> String {     // méthode par défaut qui utilise le supertrait
        format!("{self} fait « {} »", self.cri())
    }
}

struct Chat;
impl fmt::Display for Chat {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "le chat") }
}
impl Animal for Chat {
    fn cri(&self) -> String { "miaou".into() }
}

fn main() {
    Paire::new(3, 8).afficher_max();    // max = 8
    let p = Paire::new(vec![1], vec![2]);
    // p.afficher_max();                // E0599 : Vec<i32> n'implémente pas Display
    println!("{}", p.a.len() + p.b.len());
    println!("{}", Chat.presenter());   // le chat fait « miaou »
}
```

### `dyn Trait` en détail : vtable et dyn-compatibilité

Un `&dyn Forme` est un **pointeur large** : (adresse des données, adresse d'une **vtable**). La vtable est une table générée par type concret, qui contient les pointeurs vers ses méthodes, sa taille et son destructeur. Appeler une méthode = une lecture dans la vtable + un appel indirect (impossible à *inliner*).

Tous les traits ne peuvent pas devenir des `dyn Trait`. Un trait est **dyn-compatible** (« object safe ») si, notamment, ses méthodes n'ont **pas de paramètre de type générique** et ne **renvoient pas `Self`** par valeur : la vtable doit avoir un nombre fini d'entrées de taille connue. `Clone` n'est pas dyn-compatible (`fn clone(&self) -> Self`) : `Box<dyn Clone>` → **E0038**.

```rust
trait Forme {
    fn aire(&self) -> f64;
    fn nom(&self) -> String { "forme".into() }
}

struct Cercle(f64);
struct Carre(f64);

impl Forme for Cercle {
    fn aire(&self) -> f64 { std::f64::consts::PI * self.0 * self.0 }
    fn nom(&self) -> String { "cercle".into() }
}
impl Forme for Carre {
    fn aire(&self) -> f64 { self.0 * self.0 }
}

fn fabrique(rond: bool) -> Box<dyn Forme> {   // le type concret est choisi À L'EXÉCUTION
    if rond { Box::new(Cercle(1.0)) } else { Box::new(Carre(2.0)) }
}
// fn fabrique_impl(rond: bool) -> impl Forme {
//     if rond { Cercle(1.0) } else { Carre(2.0) }   // E0308 : impl Trait = UN SEUL type concret
// }

fn main() {
    let formes: Vec<Box<dyn Forme>> = vec![fabrique(true), fabrique(false)];
    let total: f64 = formes.iter().map(|f| f.aire()).sum();
    for f in &formes { println!("{} {:.2}", f.nom(), f.aire()); }
    println!("total {total:.2}");               // total 7.14
    println!("{}", std::mem::size_of::<&dyn Forme>());   // 16 : données + vtable
}
```

::: tip Statique ou dynamique : comment choisir ?
Commence par les **génériques** (`impl Trait`, `<T: Trait>`) : plus rapides, et le compilateur vérifie tout. Passe à **`dyn Trait`** quand tu as besoin d'une **collection hétérogène**, d'un type choisi **à l'exécution** (plugin, configuration), ou pour réduire la taille du binaire / le temps de compilation quand un générique est instancié pour des dizaines de types.
:::

::: py Comparaison Python / Java / C++
- **Python** : *duck typing* — « si ça a une méthode `aire`, ça marche » — vérifié à l'exécution (`AttributeError`). `typing.Protocol` s'en approche, mais seul un outil externe (mypy) le vérifie.
- **Java** : interfaces + génériques **effacés** (un seul code, boxing des primitifs, pas de `List<int>`). Les appels passent toujours par une indirection (ou sont dévirtualisés par le JIT).
- **C++** : templates monomorphisés comme Rust, mais vérifiés **à l'instanciation** (erreurs gigantesques) ; les *concepts* de C++20 se rapprochent des trait bounds. Rust vérifie le corps d'une fonction générique **une fois**, contre ses bornes.
:::

::: exo Exercice A — Un trait de statistiques générique
Définis un trait `Statistiques` avec une méthode `moyenne(&self) -> Option<f64>` et implémente-le **une seule fois** pour toutes les slices de nombres convertibles en `f64` (`i32`, `u8`, `f32`…). Teste avec `[1, 2, 3]` et `[2.5f32, 3.5]`.

?? Voir la correction
```rust
trait Statistiques {
    fn moyenne(&self) -> Option<f64>;
}

impl<T: Copy + Into<f64>> Statistiques for [T] {   // blanket impl sur les slices
    fn moyenne(&self) -> Option<f64> {
        if self.is_empty() {
            return None;
        }
        let somme: f64 = self.iter().map(|&x| x.into()).sum();
        Some(somme / self.len() as f64)
    }
}

fn main() {
    println!("{:?}", [1, 2, 3].moyenne());          // Some(2.0)
    println!("{:?}", [2.5f32, 3.5].moyenne());      // Some(3.0)
    let vide: [u8; 0] = [];
    println!("{:?}", vide.moyenne());               // None
    println!("{:?}", vec![10u8, 20].moyenne());     // Some(15.0) : Vec<T> se déréférence en [T]
}
```

`Into<f64>` est implémenté pour les types convertibles **sans perte** (`i32`, `u32`, `u8`, `f32`…) mais **pas** pour `i64` ni `u64` (un `f64` ne représente pas exactement tous les entiers 64 bits) : `[1i64].moyenne()` ne compilerait pas — la borne exprime précisément la contrainte mathématique. `Copy` permet d'extraire `x` de la référence avec le motif `|&x|`.
:::

::: exo Exercice B — Débogage de bornes
Ce code ne compile pas. Donne les erreurs et la correction **minimale** (sans changer le corps).

```rust
fn resumer<T>(items: &[T]) -> String {
    let mut tries = items.to_vec();
    tries.sort();
    format!("{:?} min={}", tries, tries[0])   // ❌ ne compile pas
}
```

?? Voir la correction
Le corps utilise quatre capacités que `T` sans borne ne garantit pas :
- `to_vec()` copie les éléments → `T: Clone` ;
- `sort()` → `T: Ord` (E0277) ;
- `{:?}` → `T: Debug` ; `{}` → `T: Display`.

```rust
use std::fmt::{Debug, Display};

fn resumer<T>(items: &[T]) -> String
where
    T: Clone + Ord + Debug + Display,
{
    let mut tries = items.to_vec();
    tries.sort();
    format!("{:?} min={}", tries, tries[0])
}

fn main() {
    println!("{}", resumer(&[3, 1, 2]));   // [1, 2, 3] min=1
}
```

La clause `where` rend les signatures à bornes multiples lisibles. Le compilateur ne « devine » jamais une borne à partir du corps : la signature est un **contrat**, et c'est elle qui est vérifiée aux sites d'appel. Remarque : `tries[0]` panique si `items` est vide ; une version robuste renverrait `Option<String>`.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Pourquoi `fn max<T>(a: T, b: T) -> T { if a > b {a} else {b} }` ne compile-t-il pas tel quel ?
- [ ] Il manque `mut`
- [x] `T` n’est pas contraint : il faut `T: PartialOrd` pour utiliser `>`
- [ ] Les génériques sont interdits dans les fonctions
- [ ] Il faut renvoyer une référence
> Sans contrainte, `T` pourrait être un type non comparable. Le trait bound `T: PartialOrd` autorise `>`. Le compilateur vérifie ça à la définition.
:::

::: quiz Quiz 2
Un trait peut fournir :
- [ ] Uniquement des signatures abstraites
- [x] Des méthodes requises **et** des méthodes par défaut
- [ ] Uniquement des champs
- [ ] De l’héritage de champs
> Un trait peut déclarer des méthodes requises (à implémenter) et fournir des **implémentations par défaut** réutilisables. Il ne contient pas de champs de données.
:::

::: quiz Quiz 3
La « monomorphisation » des génériques signifie que :
- [ ] Le type est vérifié à l’exécution
- [x] Le compilateur génère une version spécialisée par type concret → coût d’exécution nul
- [ ] Tout devient `dyn`
- [ ] Les génériques sont plus lents que les fonctions concrètes
> Rust duplique le code pour chaque type utilisé (comme les templates C++), éliminant l’indirection. Compromis : binaire plus gros, compilation plus longue, mais exécution optimale.
:::

::: quiz Quiz 4
Pour stocker dans un même `Vec` plusieurs types implémentant le trait `Dessin`, on utilise :
- [ ] `Vec<impl Dessin>`
- [x] `Vec<Box<dyn Dessin>>`
- [ ] `Vec<Dessin>`
- [ ] C’est impossible
> Des types **différents** ont des tailles différentes : il faut les « boxer » derrière un objet-trait `Box<dyn Dessin>` (dispatch dynamique). `Vec<impl Dessin>` impose un seul type concret.
:::

::: exo Quiz 5
Définis un trait `Aire { fn aire(&self) -> f64; }` et implémente-le pour `struct Carre { cote: f64 }`.
*Indice : trait Aire { ... } puis impl Aire for Carre { ... }*
?? Voir la correction
trait Aire { fn aire(&self) -> f64; } struct Carre { cote: f64 } impl Aire for Carre { fn aire(&self) -> f64 { self.cote * self.cote } }

On sépare le **contrat** (trait) de son **implémentation** pour un type donné (`impl Aire for Carre`). N’importe quelle fonction générique `fn f<T: Aire>(...)` accepte désormais `Carre`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/12-cp-niveau-intermediaire|Checkpoint — Niveau Intermédiaire]]
- **Suivant** : [[Cours/rust/md/14-m12-lifetimes-durees-de-vie|Module 12 — Lifetimes (durées de vie) ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Abstractions Rust & Python** : [[Cours/rust/md/15-m13-closures-et-iterators|Module 13 — Closures & iterators ★]] · [[Cours/python/md/module-0-python-avance|Module 0 — Python avancé & idiomatique]]
