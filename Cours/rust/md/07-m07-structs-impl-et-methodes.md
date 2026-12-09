---
title: Module 7 — Structs, impl & méthodes
subtitle: Créer ses propres types de données et leur attacher des comportements.
domains: DEV
tags: Debug, impl, méthodes, ownership, structs
---

### Définir une struct

```rust
struct Utilisateur {
    nom: String,
    age: u32,
    actif: bool,
}

let mut u = Utilisateur {
    nom: String::from("Ada"),
    age: 36,
    actif: true,
};
u.age += 1;                 // nécessite que u soit "mut"
println!("{}", u.nom);
```

::: warn Piège fréquent
La mutabilité est au niveau de la **variable entière**, pas du champ : il n’existe pas de champ « mut » individuel. `let u = ...;` (sans `mut`) rend **tous** les champs immuables.
:::

### Raccourcis utiles

```rust
fn creer(nom: String, age: u32) -> Utilisateur {
    Utilisateur { nom, age, actif: true }   // "field init shorthand" : nom = nom
}

// Mise à jour à partir d'une autre instance :
let u2 = Utilisateur { age: 40, ..u };      // reprend les autres champs de u
```

### Tuple structs & unit structs

```rust
struct Point(i32, i32);        // tuple struct
let p = Point(3, 4);
println!("{}", p.0);

struct Marqueur;               // unit struct (aucune donnée)
```

### Méthodes avec `impl`

```rust
impl Utilisateur {
    // méthode : premier paramètre = &self / &mut self / self
    fn description(&self) -> String {
        format!("{} ({} ans)", self.nom, self.age)
    }
    fn anniversaire(&mut self) {      // emprunte en mutable
        self.age += 1;
    }
    // fonction associée (pas de self) = souvent un constructeur
    fn nouveau(nom: String) -> Self {
        Self { nom, age: 0, actif: true }
    }
}

let mut u = Utilisateur::nouveau(String::from("Ada"));  // :: pour l'associée
u.anniversaire();                                        // . pour la méthode
println!("{}", u.description());
```

::: why Le « pourquoi » de Rust
`&self` vs `&mut self` vs `self` reprennent exactement les règles d’ownership : `&self` emprunte en lecture, `&mut self` en écriture, `self` **consomme** l’objet (utile pour des transformations qui « détruisent » l’ancien état). Le choix documente l’intention et est vérifié par le borrow checker.
:::

::: py Comparaison Python
Une struct + `impl` ≈ une classe Python, mais **données** (struct) et **comportement** (impl) sont **séparés**. `&self` ≈ `self` en Python, mais explicite et typé. Les « fonctions associées » sans self (ex. `Utilisateur::nouveau`) jouent le rôle des `@staticmethod`/constructeurs (`__init__`). Rust n’a pas d’héritage de classes : on compose et on utilise des **traits** (Module 11).
:::

### Déboguer une struct : `#[derive(Debug)]`

```rust
#[derive(Debug)]
struct Point { x: i32, y: i32 }

let p = Point { x: 1, y: 2 };
println!("{p:?}");     // {:?} = format Debug -> Point { x: 1, y: 2 }
println!("{p:#?}");    // joli (pretty) multi-lignes
```

::: warn Erreur de compilation typique
`error[E0277]: `Point` doesn't implement `Debug`` si tu fais `println!("{p:?}")` sans `#[derive(Debug)]`. Ajoute l’attribut au-dessus de la struct.
:::

## Approfondissement — concevoir de bons types

### Les traits dérivables : quoi, quand, pourquoi

`#[derive(...)]` demande au compilateur de **générer** l'implémentation d'un trait à partir des champs :

| Trait | Donne | Condition sur les champs |
| --- | --- | --- |
| `Debug` | `{:?}` et `{:#?}` | tous `Debug` |
| `Clone` | `.clone()` | tous `Clone` |
| `Copy` | copie implicite | tous `Copy`, pas de `Drop` |
| `PartialEq` / `Eq` | `==`, `!=` | tous `PartialEq` (`Eq` : pas de `f64`) |
| `PartialOrd` / `Ord` | `<`, `>`, `sort()`, `max()` | ordre **lexicographique** des champs, dans l'ordre de déclaration |
| `Hash` | clé de `HashMap`/`HashSet` | tous `Hash` (cohérent avec `Eq`) |
| `Default` | `Type::default()` | tous `Default` (0, `""`, `false`, vide…) |

```rust
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Default)]
struct Version {
    majeur: u32,
    mineur: u32,
    correctif: u32,
}

fn main() {
    let a = Version { majeur: 1, mineur: 10, correctif: 0 };
    let b = Version { majeur: 1, mineur: 9, correctif: 7 };
    println!("{}", a > b);                 // true : comparé champ par champ (1=1, puis 10>9)
    let mut versions = vec![a.clone(), b, Version::default()];
    versions.sort();
    println!("{versions:?}");
    let patch = Version { correctif: 3, ..Default::default() };
    println!("{patch:?}");                 // Version { majeur: 0, mineur: 0, correctif: 3 }
}
```

::: tip Bonne pratique
Pour un type public, dérive généreusement `Debug` (toujours), `Clone`, `PartialEq` et, si c'est pertinent, `Eq`, `Hash`, `Default` : tes utilisateurs ne peuvent pas ajouter ces implémentations eux-mêmes (règle de l'orphelin, Module 11). L'ordre de déclaration des champs **change** le résultat de `Ord` : place le critère principal en premier.
:::

### `Display` : l'affichage pour les humains

`Debug` est pour le développeur ; `Display` (`{}`) est pour l'utilisateur final et ne se dérive **pas** : tu décides du format.

```rust
use std::fmt;

struct Temperature {
    celsius: f64,
}

impl fmt::Display for Temperature {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{:.1} °C", self.celsius)   // write! renvoie un fmt::Result
    }
}

fn main() {
    let t = Temperature { celsius: 21.456 };
    println!("{t}");                  // 21.5 °C
    let texte: String = t.to_string(); // to_string() est offert par tout type Display
    println!("{}", texte.len());
}
```

### Encapsulation et invariants

Une struct dont les champs sont **privés** (visibilité au Module 16) ne peut être construite que par ses fonctions associées : c'est là qu'on garantit les **invariants**.

```rust
mod pourcent {
    #[derive(Debug, Clone, Copy)]
    pub struct Pourcentage(f64);          // champ privé : impossible d'écrire Pourcentage(150.0) dehors

    impl Pourcentage {
        pub fn new(v: f64) -> Result<Self, String> {
            if (0.0..=100.0).contains(&v) {
                Ok(Self(v))
            } else {
                Err(format!("{v} n'est pas dans [0, 100]"))
            }
        }
        pub fn valeur(&self) -> f64 { self.0 }
    }
}

use pourcent::Pourcentage;

fn main() {
    let p = Pourcentage::new(42.0).unwrap();
    println!("{}", p.valeur());
    println!("{:?}", Pourcentage::new(150.0));   // Err("150 n'est pas dans [0, 100]")
}
```

Toute fonction qui reçoit un `Pourcentage` **sait** qu'il est valide : la vérification n'est faite qu'une fois, à la construction (« parse, don't validate »).

### Le motif *newtype* : des unités qu'on ne peut pas confondre

```rust
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Metres(f64);
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Pieds(f64);

impl From<Pieds> for Metres {
    fn from(p: Pieds) -> Self { Metres(p.0 * 0.3048) }
}

fn altitude_securite(a: Metres) -> bool { a.0 > 300.0 }

fn main() {
    let lue = Pieds(1200.0);
    // altitude_securite(lue);                       // E0308 : expected `Metres`, found `Pieds`
    println!("{}", altitude_securite(lue.into()));   // conversion explicite : 365.76 m -> true
}
```

Coût à l'exécution : **nul** (un `Metres` a exactement la représentation d'un `f64`). Bénéfice : le compilateur refuse de mélanger les unités.

::: culture Mars Climate Orbiter (1999)
La sonde de la NASA a été perdue lors de son insertion en orbite martienne : un logiciel au sol produisait des impulsions en **livres-force·seconde** alors que le logiciel de navigation attendait des **newtons·seconde**. Les deux valeurs étaient de simples nombres flottants, rien ne distinguait leurs unités. Le motif *newtype* est précisément la réponse des systèmes de types à cette classe d'erreurs. Rapport de la commission d'enquête : [NASA — Mars Climate Orbiter Mishap Investigation Board](https://llis.nasa.gov/llis_lib/pdf/1009464main1_0641-mr.pdf).
:::

### `self` qui consomme : le motif *builder*

```rust
#[derive(Debug)]
struct Requete {
    url: String,
    methode: String,
    timeout_s: u32,
}

struct RequeteBuilder {
    url: String,
    methode: String,
    timeout_s: u32,
}

impl RequeteBuilder {
    fn new(url: &str) -> Self {
        Self { url: url.to_string(), methode: "GET".to_string(), timeout_s: 30 }
    }
    fn methode(mut self, m: &str) -> Self {   // prend self PAR VALEUR et le renvoie
        self.methode = m.to_string();
        self
    }
    fn timeout(mut self, s: u32) -> Self {
        self.timeout_s = s;
        self
    }
    fn build(self) -> Requete {               // consomme le builder
        Requete { url: self.url, methode: self.methode, timeout_s: self.timeout_s }
    }
}

fn main() {
    let r = RequeteBuilder::new("https://api.exemple.fr")
        .methode("POST")
        .timeout(5)
        .build();
    println!("{r:?}");
}
```

Le *builder* remplace les arguments nommés/par défaut de Python (`requests.post(url, timeout=5)`) : chaque option a une valeur par défaut, et les appels se chaînent. Prendre `self` par valeur évite tout `clone` : la même valeur traverse la chaîne en étant déplacée.

::: warn Piège fréquent — la syntaxe `..autre` déplace
Dans `let u2 = Utilisateur { age: 40, ..u };`, les champs repris de `u` sont **déplacés** s'ils ne sont pas `Copy`. Ici `nom: String` part dans `u2` : ensuite `u.nom` (et `u` en entier) est inutilisable — E0382 *partially moved* —, alors que `u.age` ou `u.actif` le restent. Pour garder `u` intact : `..u.clone()`.
:::

::: py Comparaison Python / Java
Pas de constructeur spécial (`__init__`, `new`) en Rust : `new` n'est qu'une **convention** de nommage pour une fonction associée qui renvoie `Self`. Pas de `null` pour un champ non initialisé : **tous** les champs doivent être fournis à la construction (E0063 *missing field*). Pas d'héritage non plus : on réutilise par **composition** (une struct contient une autre struct) et par les **traits**.
:::

::: exo Exercice A — Rectangle complet
Implémente `Rectangle { largeur: u32, hauteur: u32 }` avec :
1. une fonction associée `carre(cote: u32) -> Self` ;
2. une méthode `aire(&self) -> u32` ;
3. une méthode `peut_contenir(&self, autre: &Rectangle) -> bool` (sans rotation) ;
4. une méthode `agrandir(&mut self, facteur: u32)` ;
5. un affichage `Display` de la forme `3×4`.

Justifie le type de `self` choisi pour chaque méthode.

?? Voir la correction
```rust
use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Rectangle {
    largeur: u32,
    hauteur: u32,
}

impl Rectangle {
    fn carre(cote: u32) -> Self {                    // pas de self : fonction associée
        Self { largeur: cote, hauteur: cote }
    }
    fn aire(&self) -> u32 {                          // lecture seule -> &self
        self.largeur * self.hauteur
    }
    fn peut_contenir(&self, autre: &Rectangle) -> bool {   // deux lectures -> deux emprunts partagés
        self.largeur >= autre.largeur && self.hauteur >= autre.hauteur
    }
    fn agrandir(&mut self, facteur: u32) {           // modification en place -> &mut self
        self.largeur *= facteur;
        self.hauteur *= facteur;
    }
}

impl fmt::Display for Rectangle {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}×{}", self.largeur, self.hauteur)
    }
}

fn main() {
    let mut r = Rectangle { largeur: 3, hauteur: 4 };
    let c = Rectangle::carre(2);
    println!("{r} aire={} contient {c} ? {}", r.aire(), r.peut_contenir(&c));  // 3×4 aire=12 contient 2×2 ? true
    r.agrandir(2);
    println!("{r}");                                                         // 6×8
}
```

`agrandir` exige que `r` soit déclaré `let mut`. `self` par valeur ne serait justifié que pour une transformation qui consomme l'objet (ex. `fn tourner(self) -> Rectangle`) — mais comme `Rectangle` est `Copy`, ce serait sans conséquence ici.
:::

::: exo Exercice B — Débogage
Ce code produit trois erreurs de compilation. Trouve-les et corrige-les.

```rust
struct Compteur { valeur: u32 }

impl Compteur {
    fn incrementer(&self) {
        self.valeur += 1;
    }
}

fn main() {
    let c = Compteur { valeur: 0 };
    c.incrementer();
    println!("{:?}", c);   // ❌ ne compile pas
}
```

?? Voir la correction
1. `self.valeur += 1` dans une méthode `&self` → **E0594** *cannot assign to `self.valeur`, which is behind a `&` reference* : la méthode doit prendre `&mut self`.
2. Une fois la méthode en `&mut self`, `c.incrementer()` exige un emprunt mutable de `c`, qui n'est pas `mut` → **E0596** : écrire `let mut c`.
3. `{:?}` exige `Debug` → **E0277** : ajouter `#[derive(Debug)]`.

```rust
#[derive(Debug)]
struct Compteur { valeur: u32 }

impl Compteur {
    fn incrementer(&mut self) {
        self.valeur += 1;
    }
}

fn main() {
    let mut c = Compteur { valeur: 0 };
    c.incrementer();
    println!("{:?}", c);   // Compteur { valeur: 1 }
}
```

Remarque : le compilateur signale souvent ces erreurs **une à une** (la deuxième n'apparaît qu'après correction de la première) — d'où la boucle « corriger la première erreur, relancer `cargo check` ».
:::

## Quiz d'entraînement

::: quiz Quiz 1
Comment appelle-t-on une fonction associée sans `self`, ex. un constructeur `nouveau` ?
- [ ] `u.nouveau()`
- [x] `Utilisateur::nouveau(...)`
- [ ] `nouveau(Utilisateur)`
- [ ] `new Utilisateur()`
> Les fonctions associées (sans `self`) s’appellent avec `::` sur le type : `Utilisateur::nouveau(...)`. Les méthodes (avec `self`) s’appellent avec `.` sur l’instance.
:::

::: quiz Quiz 2
Une méthode qui modifie l’objet en place doit prendre :
- [ ] `self`
- [ ] `&self`
- [x] `&mut self`
- [ ] aucun paramètre
> `&mut self` emprunte l’instance en mutable → modification en place. `&self` = lecture seule ; `self` = consomme (détruit) l’instance.
:::

::: exo Quiz 3
Compile-t-il ?
```rust
struct P { x: i32 }
fn main() {
    let p = P { x: 5 };
    println!("{p:?}");
}
```
*Indice : Le format {:?} nécessite quoi ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0277 : P doesn’t implement Debug.

`{:?}` requiert le trait `Debug`. Ajoute `#[derive(Debug)]` au-dessus de `struct P`. C’est une erreur de trait bound, pas de syntaxe.
:::

::: exo Quiz 4
Définis `struct Rectangle { l: u32, h: u32 }` avec une méthode `aire(&self) -> u32` et un constructeur associé `carre(cote: u32) -> Self`.
*Indice : impl bloc, &self pour aire, Self pour le constructeur.*
?? Voir la correction
```rust
struct Rectangle {
    l: u32,
    h: u32,
}

impl Rectangle {
    fn aire(&self) -> u32 {           // méthode : emprunte self en lecture
        self.l * self.h
    }

    fn carre(cote: u32) -> Self {     // fonction associée : Rectangle::carre(3)
        Self { l: cote, h: cote }
    }
}
```

`aire` lit les champs → `&self`. `carre` ne reçoit pas d’instance → fonction associée renvoyant `Self`. Appels : `Rectangle::carre(4).aire()`.
:::

::: exo Quiz 5
Quand est-il pertinent qu’une méthode prenne `self` (par valeur) plutôt que `&self` ? Donne un exemple.
*Indice : Pense aux transformations qui doivent invalider l’ancien objet.*
?? Voir la correction
Quand la méthode **transforme/consomme** l’objet et qu’il ne doit plus être utilisé ensuite. Exemple : un patron « builder » `fn build(self) -> Config`, ou une conversion `fn into_bytes(self) -> Vec<u8>` sur une `String` qui réutilise la mémoire au lieu de copier.

Prendre `self` déplace l’instance dans la méthode : l’appelant ne peut plus l’utiliser. C’est voulu pour les conversions/finalisations, où réutiliser l’ancien objet n’aurait pas de sens et où on veut éviter une copie.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke|Module 6 — Borrowing, références & le borrow checker ★]]
- **Suivant** : [[Cours/rust/md/08-m08-enums-pattern-matching-if-let-et-while-l|Module 8 — Enums, pattern matching, if let & while let]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
