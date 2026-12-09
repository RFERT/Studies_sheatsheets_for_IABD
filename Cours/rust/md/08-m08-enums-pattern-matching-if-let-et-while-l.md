---
title: Module 8 — Enums, pattern matching, if let & while let
subtitle: Modéliser « l’un parmi plusieurs cas » et déstructurer avec puissance.
domains: DEV
tags: enums, exhaustivité, if let, match, pattern matching, while let
---

### Enums qui portent des données

Un **enum** Rust n’est pas qu’une liste de constantes : chaque variante peut porter **ses propres données** (comme une union typée).

```rust
enum Message {
    Quitter,                       // aucune donnée
    Deplacer { x: i32, y: i32 },   // struct anonyme
    Ecrire(String),                // un tuple
    Couleur(u8, u8, u8),
}

let m = Message::Ecrire(String::from("salut"));
```

::: why Le « pourquoi » de Rust
Regrouper des variantes hétérogènes dans un seul type permet des états **mutuellement exclusifs** et sûrs. En C, on simule ça avec un `enum` + `union` + champ « tag » gérés à la main (source de bugs). Rust en fait un type de première classe, vérifié.
:::

::: py Comparaison Python
Proche des `Enum` Python, mais bien plus riche : les variantes portent des données typées. C’est aussi ce qui remplace, en mieux, le fait de renvoyer `None` ou de lever une exception : voir `Option` et `Result` (Module 10).
:::

### `match` — exhaustif

```rust
fn traiter(m: &Message) -> String {
    match m {
        Message::Quitter => String::from("bye"),
        Message::Deplacer { x, y } => format!("go {x},{y}"),
        Message::Ecrire(txt) => txt.clone(),
        Message::Couleur(r, g, b) => format!("#{r:02x}{g:02x}{b:02x}"),
    }
}
```

::: warn Erreur de compilation typique
`error[E0004]: non-exhaustive patterns` : si tu oublies une variante, le compilateur **refuse**. Tu dois traiter tous les cas, ou ajouter un bras attrape-tout `_ => ...`. C’est une sécurité : ajouter une variante plus tard force à mettre à jour tous les `match`.
:::

::: why Le « pourquoi » de Rust
L’**exhaustivité** du `match` est une garantie majeure : impossible d’oublier un cas silencieusement. Ajoute une variante à ton enum, et le compilateur t’indique **tous** les endroits à corriger — refactoring sûr à grande échelle.
:::

### Patterns : littéraux, intervalles, gardes, liaisons

```rust
let n = 7;
match n {
    0 => println!("zéro"),
    1 | 2 => println!("un ou deux"),         // ou
    3..=9 => println!("entre 3 et 9"),        // intervalle inclusif
    x if x % 2 == 0 => println!("pair {x}"),  // garde
    autre => println!("{autre}"),             // liaison attrape-tout
}
```

### `if let` — un seul cas qui compte

```rust
let config: Option<i32> = Some(3);
if let Some(v) = config {
    println!("valeur = {v}");
} else {
    println!("aucune");
}
```

### `while let` — boucler tant que ça correspond

```rust
let mut pile = vec![1, 2, 3];
while let Some(sommet) = pile.pop() {   // pop() renvoie Option
    println!("{sommet}");               // 3 puis 2 puis 1
}
```

::: warn Piège fréquent
`if let` est un raccourci pour un `match` à deux cas : il **abandonne l’exhaustivité**. Pratique quand un seul motif t’intéresse, mais utilise `match` quand tu veux la garantie de traiter tous les cas.
:::

::: py Comparaison Python
`match` Rust ressemble au `match` structurel de Python 3.10+, mais il est **exhaustif** et intégré au typage. `while let Some(x) = it.pop()` remplace élégamment les boucles « tant qu’il reste des éléments ».
:::

## Approfondissement — modéliser avec des types somme

### Types produit, types somme

Une **struct** est un type *produit* : un `Point { x: i32, y: i32 }` contient un `x` **ET** un `y`. Un **enum** est un type *somme* : un `Message` est un `Quitter` **OU** un `Deplacer` **OU** un `Ecrire`… Python, Java et C n'ont nativement que les types produit (classes, structs) ; la somme y est simulée par des hiérarchies de classes ou des `union` non vérifiées.

### En mémoire : une étiquette + la plus grande variante

```rust
use std::mem::size_of;

enum Forme {
    Cercle(f64),            // 8 octets
    Rectangle(f64, f64),    // 16 octets
    Point,                  // 0 octet
}

fn main() {
    println!("{}", size_of::<Forme>());            // 24 : 16 (plus grande variante) + étiquette, arrondi à l'alignement
    println!("{}", size_of::<Option<u32>>());      // 8  : 4 + étiquette + remplissage
    println!("{}", size_of::<&i32>());             // 8
    println!("{}", size_of::<Option<&i32>>());     // 8  : AUCUN surcoût !
    println!("{}", size_of::<Option<Box<i32>>>()); // 8
    let _f = [Forme::Cercle(1.0), Forme::Rectangle(2.0, 3.0), Forme::Point];
}
```

::: def Optimisation de niche
Une référence ou un `Box` ne peut **jamais** être nul. Le compilateur utilise donc la valeur 0 (impossible) pour représenter `None` : `Option<&T>` occupe exactement la taille d'un pointeur. Résultat : Rust offre la sûreté de `Option` **au même coût** que le pointeur nullable de C — mais impossible d'oublier le test, puisque le type l'impose.
:::

### Les motifs sont partout

```rust
struct Point { x: i32, y: i32 }

fn distance_origine(&(x, y): &(f64, f64)) -> f64 {   // motif dans un paramètre
    (x * x + y * y).sqrt()
}

fn main() {
    let Point { x, y: ordonnee } = Point { x: 3, y: 4 };   // let + renommage du champ
    println!("{x} {ordonnee}");
    println!("{}", distance_origine(&(3.0, 4.0)));          // 5
    let paires = vec![(1, 'a'), (2, 'b')];
    for (n, c) in &paires { print!("{n}{c} "); }            // for : motif sur chaque élément
    println!();
    let somme = paires.iter().map(|&(n, _)| n).sum::<i32>(); // closure : motif dans le paramètre
    println!("{somme}");
}
```

### Liaisons `@`, motifs imbriqués, gardes

```rust
#[derive(Debug)]
enum Commande {
    Deplacer { x: i32, y: i32 },
    Dire(String),
    Lot(Vec<Commande>),
}

fn decrire(c: &Commande) -> String {
    match c {
        Commande::Deplacer { x: 0, y: 0 } => "reste sur place".to_string(),
        Commande::Deplacer { x, y: 0 } => format!("horizontal de {x}"),
        Commande::Deplacer { x, y } if x == y => format!("diagonale de {x}"),
        Commande::Deplacer { .. } => "déplacement quelconque".to_string(),
        Commande::Dire(t) if t.is_empty() => "silence".to_string(),
        Commande::Dire(t) => format!("dit « {t} »"),
        Commande::Lot(v) => match v.len() {
            0 => "lot vide".to_string(),
            n @ 1..=3 => format!("petit lot de {n}"),   // @ : lier ET tester
            n => format!("gros lot de {n}"),
        },
    }
}

fn main() {
    let cmds = [
        Commande::Deplacer { x: 0, y: 0 },
        Commande::Deplacer { x: 5, y: 0 },
        Commande::Deplacer { x: 2, y: 2 },
        Commande::Dire(String::new()),
        Commande::Lot(vec![Commande::Dire("a".into()), Commande::Dire("b".into())]),
    ];
    for c in &cmds {
        println!("{}", decrire(c));
    }
    println!("{}", matches!(cmds[1], Commande::Deplacer { y: 0, .. }));   // true
}
```

::: warn Piège fréquent — l'ordre des bras compte
Les bras sont testés **de haut en bas**, le premier qui correspond gagne. Un motif général placé trop tôt rend les suivants inatteignables (avertissement *unreachable pattern*). Et une garde s'applique à **toute** l'alternative : `1 | 2 if b => …` signifie `(1 | 2) if b`, pas `1 | (2 if b)`. Enfin, le compilateur ne tient **pas** compte des gardes pour l'exhaustivité : `x if x > 0` et `x if x <= 0` ne suffisent pas, il faut un bras final sans garde.
:::

### Matcher une référence : les *binding modes*

```rust
fn main() {
    let opt: Option<String> = Some(String::from("donnée"));

    match &opt {                       // on matche une RÉFÉRENCE…
        Some(s) => println!("{s}"),    // … donc s : &String, rien n'est déplacé
        None => {}
    }
    println!("{opt:?}");               // opt toujours utilisable

    if let Some(s) = opt.as_deref() {  // Option<String> -> Option<&str>
        println!("{}", s.len());
    }

    match opt {                        // matcher la VALEUR…
        Some(s) => println!("pris : {s}"),   // … déplace la String hors de opt
        None => {}
    }
    // println!("{opt:?}");            // E0382 : opt a été partiellement déplacée
}
```

::: tip Règle pratique
Si tu veux seulement **lire** le contenu d'un enum, matche **`&valeur`** (ou utilise `.as_ref()`, `.as_deref()`, `.as_mut()` sur `Option`/`Result`). Ne matche la valeur elle-même que si tu veux **consommer** ses données. Les anciens mots-clés `ref` / `ref mut` dans les motifs font la même chose et se croisent encore dans du code ancien.
:::

### Rendre les états illégaux irreprésentables

Comparons deux modélisations d'une connexion réseau :

```rust
// ⚠️ Version « booléens » : 2 × 2 × 2 = 8 combinaisons, dont plusieurs absurdes
struct ConnexionFragile {
    connecte: bool,
    en_cours: bool,
    session: Option<u64>,   // une session sans être connecté ? possible ici...
}

// ✅ Version enum : exactement les états possibles, avec leurs données
enum Connexion {
    Deconnecte,
    EnCours { tentatives: u8 },
    Connecte { session: u64 },
}

impl Connexion {
    fn sur_succes(self, session: u64) -> Connexion {
        match self {
            Connexion::EnCours { .. } => Connexion::Connecte { session },
            autre => autre,     // succès inattendu : on ne change rien
        }
    }
}

fn main() {
    let c = Connexion::EnCours { tentatives: 1 };
    if let Connexion::Connecte { session } = c.sur_succes(42) {
        println!("session {session}");
    }
}
```

Avec l'enum, le champ `session` **n'existe que** dans l'état `Connecte` : impossible d'y accéder par erreur ailleurs. Et ajouter un état `Ferme` plus tard fera échouer à la compilation chaque `match` qui ne le traite pas.

::: py Comparaison Python / Java
En Python, on écrirait plusieurs classes + `isinstance`, ou un `match` structurel **non exhaustif** (un cas oublié tombe silencieusement à travers). Java 21 se rapproche de Rust avec les `sealed interface` + `record` + `switch` exhaustif sur motifs. En C, le couple `enum` + `union` fonctionne, mais rien n'empêche de lire le mauvais membre de l'union.
:::

::: exo Exercice A — Prédire la sortie
```rust
fn classer(v: (i32, i32)) -> &'static str {
    match v {
        (0, 0) => "origine",
        (x, 0) | (0, x) if x > 0 => "axe positif",
        (_, 0) | (0, _) => "axe négatif",
        (x, y) if x == y => "diagonale",
        _ => "ailleurs",
    }
}

fn main() {
    for p in [(0, 0), (3, 0), (0, -2), (4, 4), (-1, 0), (1, 2)] {
        print!("{} | ", classer(p));
    }
}
```

?? Voir la correction
Sortie : `origine | axe positif | axe négatif | diagonale | axe négatif | ailleurs | `

- `(0, 0)` est capturé par le premier bras, avant les axes.
- `(3, 0)` : l'alternative `(x, 0)` lie `x = 3`, la garde `x > 0` est vraie.
- `(0, -2)` : `(0, x)` lie `x = -2`, la garde échoue → on passe au bras suivant `(0, _)`.
- `(4, 4)` : aucun axe, la garde `x == y` est vraie.
- `(-1, 0)` : garde fausse → « axe négatif ».
- `(1, 2)` : « ailleurs ».

Note : dans une alternative `|`, chaque branche doit lier **les mêmes** variables avec le même type (ici `x` des deux côtés), sinon E0408.
:::

::: exo Exercice B — Machine à états d'une commande
Modélise le cycle de vie d'une commande : `Panier { articles: Vec<String> }` → `Payee { articles, montant: f64 }` → `Expediee { suivi: String }` → `Livree`. Écris `fn payer(self, montant: f64) -> Result<Commande, String>` qui n'accepte la transition que depuis un panier **non vide**.

?? Voir la correction
```rust
#[derive(Debug)]
enum Commande {
    Panier { articles: Vec<String> },
    Payee { articles: Vec<String>, montant: f64 },
    Expediee { suivi: String },
    Livree,
}

impl Commande {
    fn payer(self, montant: f64) -> Result<Commande, String> {
        match self {
            Commande::Panier { articles } if !articles.is_empty() => {
                Ok(Commande::Payee { articles, montant })   // articles est DÉPLACÉ, pas copié
            }
            Commande::Panier { .. } => Err("panier vide".to_string()),
            autre => Err(format!("impossible de payer dans l'état {autre:?}")),
        }
    }
}

fn main() {
    let c = Commande::Panier { articles: vec!["livre".into()] };
    let c = c.payer(19.90).unwrap();
    println!("{c:?}");
    println!("{:?}", Commande::Livree.payer(5.0));
    println!("{:?}", Commande::Panier { articles: vec![] }.payer(1.0));
}
```

`payer` prend `self` **par valeur** : l'ancien état est consommé, on ne peut plus l'utiliser par erreur après la transition. La garde `if !articles.is_empty()` lit `articles` sans le déplacer (les gardes n'ont accès qu'à des références) ; le déplacement n'a lieu qu'une fois le bras choisi.
:::

## Quiz d'entraînement

::: exo Quiz 1
Sortie ?
```rust
fn main() {
    let n = 5;
    match n {
        0 => println!("zéro"),
        1 | 2 => println!("un ou deux"),
        3..=9 => println!("entre 3 et 9"),
        _ => println!("autre"),
    }
}
```
?? Voir la correction
**Sortie attendue :** `entre 3 et 9`

entre 3 et 9

`5` ne matche ni `0`, ni `1 | 2`, mais tombe dans l’intervalle inclusif `3..=9`. Le premier bras qui correspond gagne.
:::

::: quiz Quiz 2
Pourquoi un `match` sur un enum sans traiter toutes les variantes ne compile-t-il pas ?
- [ ] Un bug du compilateur
- [x] Rust exige l’**exhaustivité** : tous les cas doivent être couverts (ou un `_`)
- [ ] Il faut toujours un `default`
- [ ] Les enums n’acceptent pas `match`
> L’exhaustivité garantit qu’aucun cas n’est oublié. Ajoute les variantes manquantes ou un bras `_ => ...`. Bénéfice : ajout futur d’une variante = erreurs ciblées à corriger.
:::

::: exo Quiz 3
Sortie (une valeur par ligne) ?
```rust
fn main() {
    let mut p = vec![1, 2, 3];
    while let Some(x) = p.pop() {
        println!("{x}");
    }
}
```
?? Voir la correction
**Sortie attendue :** `3 2 1`

3 2 1

`pop()` retire le dernier élément et renvoie `Some(v)`, puis `None` quand c’est vide (fin de boucle). Ordre LIFO : 3, 2, 1.
:::

::: quiz Quiz 4
`if let Some(v) = opt { ... }` est équivalent à :
- [ ] Un `match` exhaustif
- [x] Un `match` à un seul motif utile, qui abandonne l’exhaustivité
- [ ] Une boucle
- [ ] Un cast
> `if let` = sucre syntaxique pour `match opt { Some(v) => {...}, _ => {} }`. Idéal quand un seul cas t’intéresse ; tu perds la vérification d’exhaustivité.
:::

::: exo Quiz 5
Définis `enum Forme` avec `Cercle(f64)` (rayon) et `Rectangle(f64, f64)`. Écris `fn aire(f: &Forme) -> f64` avec un `match`.
*Indice : π ≈ 3.14159 ; utilise std::f64::consts::PI si tu veux.*
?? Voir la correction
```rust
enum Forme {
    Cercle(f64),
    Rectangle(f64, f64),
}

fn aire(f: &Forme) -> f64 {
    match f {                                         // match exhaustif : tous les cas
        Forme::Cercle(r) => std::f64::consts::PI * r * r,
        Forme::Rectangle(l, h) => l * h,
    }
}
```

Le `match` déstructure chaque variante et lie ses données (`r`, ou `l` et `h`). Comme les deux variantes sont traitées, le match est exhaustif — pas besoin de `_`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/07-m07-structs-impl-et-methodes|Module 7 — Structs, impl & méthodes]]
- **Suivant** : [[Cours/rust/md/09-cp-niveau-debutant-avance|Checkpoint — Niveau Débutant avancé]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
