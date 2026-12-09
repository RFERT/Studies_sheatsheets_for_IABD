---
title: Module 3 — Types composés : tuples, tableaux & slices
subtitle: Regrouper des valeurs. Introduction douce à une idée centrale : les slices.
domains: DEV
tags: fonctions, ownership, slices, sécurité, tableaux, tuples
---

### Tuples

Un **tuple** regroupe des valeurs de types éventuellement différents, avec une taille **fixe**.

```rust
let tup: (i32, f64, char) = (500, 6.4, 'z');
let (x, y, z) = tup;          // déstructuration
let premier = tup.0;          // accès par index avec un point
println!("{y}");              // 6.4
let unit = ();                // le tuple vide = type "unit", la "rien" de Rust
```

::: py Comparaison Python
Comme les tuples Python, ils sont hétérogènes et déstructurables. Différence : la taille et les types sont **fixés à la compilation**. Et le tuple vide `()` — le type « unit » — joue le rôle de `None`/`void` : c’est ce que renvoie une fonction sans valeur de retour.
:::

### Tableaux (arrays)

Un **tableau** a une taille fixe et des éléments du **même type**. Il vit généralement sur la pile (stack).

```rust
let a = [1, 2, 3, 4, 5];        // [i32; 5]
let b: [i32; 3] = [0; 3];      // [0, 0, 0] (répétition)
let premier = a[0];
let taille = a.len();          // 5
// let x = a[10];              // panique à l'exécution : index out of bounds
```

::: warn Piège fréquent
Indexer hors limites (`a[10]`) **ne corrompt pas la mémoire** comme en C : Rust vérifie et **panique** proprement (« index out of bounds »). C’est plus sûr, mais reste une erreur à éviter — souvent avec `.get(i)` qui renvoie une `Option`.
:::

### Vec vs tableau

Le tableau `[T; N]` a une taille figée. Pour une liste **dynamique**, on utilise `Vec<T>` (Module 9), l’équivalent de la `list` Python.

### Slices — l’idée clé

Un **slice** `&[T]` est une **vue empruntée** sur une portion contiguë d’un tableau, d’un `Vec` ou d’une chaîne : un couple (pointeur, longueur). Il ne possède **pas** les données — il les référence.

```rust
let a = [10, 20, 30, 40, 50];
let milieu = &a[1..4];   // &[i32] -> [20, 30, 40] (fin exclusive)
let debut  = &a[..2];    // [10, 20]
let tout   = &a[..];     // le tableau entier

let mot = String::from("bonjour");
let bon = &mot[0..3];    // &str -> "bon" (slice de chaîne)
```

::: why Le « pourquoi » de Rust
Les slices sont fondamentaux : ils permettent d’écrire des fonctions qui travaillent indifféremment sur un tableau, un `Vec` ou une sous-partie, **sans copier** les données. Une fonction qui prend `&[i32]` accepte `&mon_tableau` comme `&mon_vec`. C’est plus flexible et plus performant que de passer la collection entière.

Attention : `&str` est un slice de chaîne UTF-8. Découper au milieu d’un caractère multi-octets (ex. `&mot[0..1]` sur « é ») **panique**, car les indices sont en **octets**.
:::

::: py Comparaison Python
Le slicing Python (`liste[1:4]`) **copie** les éléments dans une nouvelle liste. Le slice Rust ne copie **rien** : c’est une fenêtre sur les données existantes, soumise au borrow checker (Module 6).
:::

## Approfondissement — la mémoire derrière les types composés

### Combien d'octets ? Pointeurs « fins » et « larges »

`std::mem::size_of` révèle la représentation réelle des types (valeurs pour une machine 64 bits) :

```rust
use std::mem::size_of;

fn main() {
    println!("{}", size_of::<[i32; 4]>());   // 16 : 4 × 4 octets, en place
    println!("{}", size_of::<&i32>());       // 8  : un pointeur « fin »
    println!("{}", size_of::<&[i32]>());     // 16 : pointeur + longueur (« fat pointer »)
    println!("{}", size_of::<&str>());       // 16 : idem, &str est une slice d'octets UTF-8
    println!("{}", size_of::<Vec<i32>>());   // 24 : pointeur + longueur + capacité
    println!("{}", size_of::<(u8, u32)>());  // 8  : 1 + 3 octets de remplissage (alignement) + 4
    println!("{}", size_of::<()>());         // 0  : le type unit n'occupe rien
}
```

```
 let a = [10, 20, 30, 40];          let s = &a[1..3];
 PILE                               PILE
 ┌────┬────┬────┬────┐              ┌──────────┬─────────┐
 │ 10 │ 20 │ 30 │ 40 │ ◄────────────┤ ptr (a+4)│ len = 2 │
 └────┴────┴────┴────┘              └──────────┴─────────┘
   a (16 octets, les données)         s (16 octets, une VUE)
```

::: def Fat pointer
Une référence vers un type dont la taille n'est pas connue à la compilation (`[T]`, `str`, `dyn Trait`) est un **pointeur large** : adresse + métadonnée (une **longueur** pour les slices, une **vtable** pour les objets-traits — Module 11). C'est pour cela que `[i32]` seul n'est pas un type qu'on peut stocker dans une variable : on le manipule toujours derrière `&`, `&mut` ou `Box`.
:::

### Les tableaux sont des valeurs (et sont `Copy`)

```rust
fn remplit(mut t: [i32; 3]) -> [i32; 3] {
    t[0] = 99;   // modifie la COPIE locale
    t
}

fn main() {
    let a = [1, 2, 3];
    let b = remplit(a);        // [i32; 3] est Copy : a est copié, pas déplacé
    println!("{a:?} {b:?}");   // [1, 2, 3] [99, 2, 3]
}
```

::: warn Piège fréquent
La taille fait partie du type : `[i32; 3]` et `[i32; 4]` sont **deux types différents**, et une fonction `fn f(t: [i32; 3])` refuse un tableau de 4. Passer un gros tableau par valeur le **copie** entièrement (sur la pile) : pour une fonction générique sur la taille, prends une slice `&[i32]`. Attention aussi à `[0u8; 10_000_000]` en variable locale : 10 Mo sur une pile de 8 Mo → *stack overflow*. Utilise `vec![0u8; 10_000_000]` (sur le tas).
:::

### La boîte à outils des slices

Les méthodes sont définies sur `[T]` : elles marchent donc sur les tableaux **et** les `Vec` (via déréférencement automatique).

```rust
fn main() {
    let v = [3, 8, 1, 9, 4];
    println!("{:?} {:?}", v.first(), v.last());         // Some(3) Some(4) : Option, jamais de panique
    let (gauche, droite) = v.split_at(2);               // ([3, 8], [1, 9, 4])
    println!("{gauche:?} {droite:?}");
    for paire in v.windows(2) { print!("{paire:?} "); } // fenêtres glissantes qui se chevauchent
    println!();
    for bloc in v.chunks(2) { print!("{bloc:?} "); }    // paquets disjoints : [3, 8] [1, 9] [4]
    println!();
    println!("{}", v.contains(&9));                     // true
    let mut tri = v;                                    // copie (tableau Copy)
    tri.sort();
    println!("{:?}", tri.binary_search(&8));            // Ok(3) : indice dans le tableau trié
    tri.swap(0, 4);
    tri.reverse();
    println!("{tri:?}");                                // [1, 8, 4, 3, 9]
}
```

### Slice patterns : déstructurer une séquence

```rust
fn decrire(v: &[i32]) -> String {
    match v {
        [] => "vide".to_string(),
        [x] => format!("un seul élément : {x}"),
        [premier, .., dernier] => format!("de {premier} à {dernier} ({} éléments)", v.len()),
    }
}

fn somme(v: &[i32]) -> i32 {
    match v {
        [] => 0,
        [tete, reste @ ..] => tete + somme(reste),   // reste : &[i32]
    }
}

fn main() {
    println!("{}", decrire(&[]));
    println!("{}", decrire(&[7]));
    println!("{}", decrire(&[1, 2, 3, 4]));
    println!("{}", somme(&[1, 2, 3, 4]));   // 10
}
```

::: py Comparaison Python
`[tete, reste @ ..]` ressemble à `tete, *reste = liste` en Python, mais **sans aucune copie** : `reste` est une vue sur la même mémoire. Et le `match` vérifie l'**exhaustivité** : oublier le cas `[]` est une erreur de compilation (E0004), pas une `ValueError` à l'exécution.
:::

### Slices mutables et la règle d'exclusivité

```rust
fn main() {
    let mut v = [1, 2, 3, 4, 5, 6];
    let (a, b) = v.split_at_mut(3);   // deux &mut disjoints sur le même tableau
    a[0] += b[0];                     // autorisé : le compilateur sait qu'ils ne se chevauchent pas
    println!("{v:?}");                // [5, 2, 3, 4, 5, 6]
}
```

On ne peut pas écrire `let a = &mut v[..3]; let b = &mut v[3..];` : le borrow checker ne raisonne pas sur les indices et voit **deux emprunts mutables de `v`** (E0499, Module 6). `split_at_mut` encapsule la preuve que les deux moitiés sont disjointes.

### Chaînes : indices d'octets et frontières de caractères

```rust
fn main() {
    let s = "été";                         // 'é' = 2 octets en UTF-8
    println!("{} {}", s.len(), s.chars().count());   // 5 3 : len() compte les OCTETS
    println!("{}", s.is_char_boundary(1));           // false : au milieu de 'é'
    // let x = &s[0..1];                   // PANIQUE : byte index 1 is not a char boundary
    for (i, c) in s.char_indices() {       // indices d'octets de chaque caractère
        print!("{i}:{c} ");                // 0:é 2:t 3:é
    }
    println!();
}
```

::: exo Exercice A — Minimum et maximum en une passe
Écris `fn min_max(v: &[i32]) -> Option<(i32, i32)>` qui renvoie `None` pour une slice vide, sinon le couple (min, max), **en un seul parcours** et sans `unwrap`.

?? Voir la correction
```rust
fn min_max(v: &[i32]) -> Option<(i32, i32)> {
    let (&premier, reste) = v.split_first()?;   // None si vide ; sinon (&T, &[T])
    let mut mini = premier;
    let mut maxi = premier;
    for &x in reste {          // le motif &x copie l'i32 hors de la référence
        if x < mini { mini = x; }
        if x > maxi { maxi = x; }
    }
    Some((mini, maxi))
}

fn main() {
    assert_eq!(min_max(&[]), None);
    assert_eq!(min_max(&[4]), Some((4, 4)));
    assert_eq!(min_max(&[3, -2, 9, 0]), Some((-2, 9)));
}
```

Points clés : prendre `&[i32]` permet d'appeler la fonction avec un tableau, un `Vec` ou une sous-slice ; `split_first` traite le cas vide **par le type** (Option) au lieu d'un `v[0]` qui paniquerait ; initialiser avec le premier élément évite des sentinelles comme `i32::MAX` qui seraient fausses pour une slice vide.
:::

::: exo Exercice B — Moyenne glissante
Avec `windows`, écris `fn moyennes_glissantes(v: &[f64], k: usize) -> Vec<f64>` (moyenne de chaque fenêtre de `k` valeurs consécutives). Que renvoie ta fonction si `k > v.len()` ? Et si `k == 0` ?

?? Voir la correction
```rust
fn moyennes_glissantes(v: &[f64], k: usize) -> Vec<f64> {
    if k == 0 {
        return Vec::new();     // windows(0) PANIQUE : on traite le cas avant
    }
    let mut res = Vec::new();
    for w in v.windows(k) {    // aucune fenêtre si k > v.len() -> Vec vide
        let somme: f64 = w.iter().sum();
        res.push(somme / k as f64);
    }
    res
}

fn main() {
    println!("{:?}", moyennes_glissantes(&[1.0, 2.0, 3.0, 4.0], 2)); // [1.5, 2.5, 3.5]
    println!("{:?}", moyennes_glissantes(&[1.0], 3));                // []
}
```

`windows(k)` produit `v.len() - k + 1` fenêtres (aucune si `k > len`) et **panique si `k == 0`** (comportement documenté) : c'est le genre de précondition qu'il faut lire dans la doc. Au Module 13, tu réécriras cela en une ligne : `v.windows(k).map(|w| w.iter().sum::<f64>() / k as f64).collect()`.
:::

## Quiz d'entraînement

::: exo Quiz 1
Quelle est la sortie ?
```rust
fn main() {
    let t = (1, 6.4, 'x');
    let (_, y, _) = t;
    println!("{y}");
}
```
?? Voir la correction
**Sortie attendue :** `6.4`

6.4

La déstructuration `let (_, y, _) = t;` lie `y` au deuxième élément (`6.4`). `_` ignore les autres. On aurait aussi pu écrire `t.1`.
:::

::: quiz Quiz 2
Que représente `&a[1..4]` pour `let a = [10,20,30,40,50];` ?
- [ ] Une copie `[20,30,40,50]`
- [x] Une vue empruntée `[20,30,40]` (fin exclusive), sans copie
- [ ] Une erreur : les slices n’existent que sur les String
- [ ] Le tableau entier
> `1..4` va de l’index 1 inclus à 4 **exclus** → éléments d’indices 1,2,3 = `[20,30,40]`. C’est un `&[i32]`, une **vue** empruntée, aucune copie.
:::

::: quiz Quiz 3
Un slice possède (owns) les données qu’il désigne.
- [ ] Vrai
- [x] Faux
> Faux. Un slice **emprunte** les données : c’est une référence (pointeur + longueur). Il dépend de la durée de vie de la collection sous-jacente (cf. borrow checker).
:::

::: quiz Quiz 4
Que fait `a[10]` si `a` n’a que 5 éléments ?
- [ ] Comportement indéfini (comme en C)
- [ ] Renvoie 0
- [x] Panique à l’exécution : « index out of bounds »
- [ ] Erreur de compilation systématique
> Rust insère une vérification de borne : accès hors limites → **panique contrôlée** à l’exécution, pas de corruption mémoire. Pour un accès sûr renvoyant une `Option`, utilise `a.get(10)`.
:::

::: exo Quiz 5
Pourquoi préfère-t-on écrire une fonction `fn somme(v: &[i32]) -> i32` plutôt que `fn somme(v: Vec<i32>) -> i32` ? Donne deux raisons.
*Indice : Pense à la flexibilité des types acceptés et à l’ownership.*
?? Voir la correction
1) `&[i32]` accepte à la fois un `Vec`, un tableau `[i32; N]` et une sous-partie, sans copie. 2) La fonction **emprunte** au lieu de **prendre possession** : l’appelant garde sa collection après l’appel. C’est plus flexible et évite un déplacement/clone inutile.

Prendre `Vec<i32>` par valeur **consomme** (move) la collection : l’appelant la perd. Prendre `&[i32]` emprunte une vue en lecture seule, réutilisable, compatible avec plusieurs types. C’est l’idiome recommandé pour les paramètres « lecture ».
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/01-m02-variables-mutabilite-shadowing-et-types|Module 2 — Variables, mutabilité, shadowing & types primitifs]]
- **Suivant** : [[Cours/rust/md/03-m04-fonctions-expressions-vs-statements-et-c|Module 4 — Fonctions, expressions vs statements & contrôle de flux]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
