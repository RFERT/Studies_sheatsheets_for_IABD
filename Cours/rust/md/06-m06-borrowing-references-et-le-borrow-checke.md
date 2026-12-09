---
title: Module 6 — Borrowing, références & le borrow checker ★
subtitle: Utiliser une valeur sans la posséder. Les règles qui font la réputation de Rust.
domains: DEV
tags: &mut, borrowing, data race, mut, règles
---

Consommer (move) une valeur à chaque usage serait pénible. La solution : **emprunter** (borrow) via une **référence**. Une référence pointe vers une valeur **sans en prendre possession**.

### Références immuables `&T`

```rust
fn longueur(s: &String) -> usize {   // emprunte, ne possède pas
    s.len()
}                                     // s sort de portée mais NE libère RIEN (n'est pas propriétaire)

fn main() {
    let texte = String::from("hello");
    let n = longueur(&texte);          // on prête &texte
    println!("{texte} fait {n}");      // texte TOUJOURS valide
}
```

### Références mutables `&mut T`

```rust
fn ajoute(s: &mut String) {
    s.push_str(" !");
}
fn main() {
    let mut t = String::from("hi");
    ajoute(&mut t);        // prêt mutable
    println!("{t}");       // "hi !"
}
```

### Les règles du borrow checker

À tout instant, pour une donnée, tu peux avoir **SOIT** :

- **autant de références immuables `&T` que tu veux**, **OU**
- **exactement une référence mutable `&mut T`**,

… mais **jamais les deux en même temps**. Et aucune référence ne peut **survivre** à la valeur qu’elle désigne (pas de « dangling reference »).

```rust
let mut s = String::from("hi");
let r1 = &s;        // ok
let r2 = &s;        // ok, plusieurs lecteurs
// let rm = &mut s; // ERREUR ici si r1/r2 encore utilisés
println!("{r1} {r2}");   // dernière utilisation de r1/r2
let rm = &mut s;    // maintenant OK (r1/r2 ne sont plus utilisés)
rm.push('!');
```

::: warn Erreur de compilation typique
`error[E0502]: cannot borrow `s` as mutable because it is also borrowed as immutable` Cause : un `&mut` coexiste avec un `&` actif. Solution : réduire la portée d’usage des emprunts immuables (les utiliser plus tôt), ou réorganiser le code. Le compilateur t’indique la ligne fautive.
:::

::: why Le « pourquoi » de Rust
Cette règle « lecteurs multiples **xor** un seul écrivain » est exactement ce qui interdit les **data races** — **à la compilation**, même en mono-thread pour les invariants (ex. invalidation d’itérateur). Si une donnée est modifiable par un seul chemin à la fois, personne ne peut lire un état incohérent. C’est le même principe que « readers–writer lock », mais vérifié statiquement, coût zéro à l’exécution.
:::

::: viz ownership Emprunts partagés et fin d'emprunt (NLL)
exemple: emprunt
Les références `r1` et `r2` pointent vers `s` sans rien posséder ; tant qu'elles servent, `s` est **gelée** (cadre orange). Repère l'étape où les emprunts se terminent : c'est leur **dernière utilisation**, pas l'accolade fermante.
:::

### NLL : les emprunts finissent à leur dernière utilisation

Depuis « Non-Lexical Lifetimes », un emprunt s’arrête à sa **dernière utilisation**, pas à la fin du bloc. D’où le fait que l’exemple ci-dessus compile.

```rust
let mut v = vec![1, 2, 3];
let first = &v[0];      // emprunt immuable
println!("{first}");    // dernière utilisation de first -> emprunt terminé
v.push(4);              // OK : plus d'emprunt actif
```

::: warn Piège fréquent
Le classique : emprunter un élément puis modifier la collection. `let first = &v[0]; v.push(4); println!("{first}");` → **ERREUR**. `push` peut réallouer le tampon et invalider `first`. Rust refuse à la compilation ce qui, en C++, serait un pointeur pendouillant silencieux.
:::

::: py Comparaison Python
Python n’a pas ce problème car tout est référence comptée par le GC : tu peux garder une référence à un élément et modifier la liste (au risque d’un bug logique). Rust rend ces situations **impossibles à compiler**, t’obligeant à un code correct. C’est déroutant au début (« fighting the borrow checker »), puis libérateur.
:::

::: why Le « pourquoi » de Rust
Pas de `&mut` sur une valeur non déclarée `mut` : la mutabilité de la variable et celle de la référence doivent être cohérentes. `let x = 5; let r = &mut x;` échoue → il faut `let mut x`.
:::

::: viz ownership Pourquoi E0502 protège d'un vrai bug
exemple: realloc
`premier` pointe **dans** le tampon du vecteur. Un `push` peut réallouer ce tampon et libérer l'ancien : la référence pointerait alors vers de la mémoire libérée. Va jusqu'à l'étape du `push` pour voir l'ancien bloc libéré — exactement le scénario que le borrow checker interdit.
:::

## Approfondissement — penser comme le borrow checker

### Le principe unique : « aliasing XOR mutation »

Toutes les règles se résument à un invariant : une donnée peut être **partagée** (plusieurs `&T`) **ou** **modifiée** (un seul `&mut T`), jamais les deux à la fois. Ce n'est pas qu'une affaire de threads : même en mono-thread, modifier une donnée pendant qu'on la lit ailleurs crée des bugs.

```rust
fn main() {
    let mut forme: Option<String> = Some(String::from("cercle"));
    if let Some(nom) = &forme {     // nom : &String pointe DANS l'Option
        // forme = None;            // E0506 : cannot assign to `forme` because it is borrowed
        println!("{nom}");          // nom pointerait vers une String déjà libérée !
    }
    forme = None;                   // ok ici : plus aucun emprunt
    println!("{forme:?}");
}
```

::: viz ownership &mut : l'emprunt exclusif
exemple: mutref
Pendant que `r` (un `&mut`) est vivant, même le propriétaire `s` ne peut plus lire sa propre valeur. Avance jusqu'à la ligne commentée pour voir pourquoi `println!("{s}")` provoquerait E0502, puis observe `s` retrouver ses droits après la dernière utilisation de `r`.
:::

### Les codes d'erreur à reconnaître

| Code | Message (abrégé) | Situation typique | Piste de correction |
| --- | --- | --- | --- |
| E0382 | use of moved value | utiliser après un move | emprunter, `clone`, réordonner |
| E0499 | cannot borrow as mutable more than once | deux `&mut` vivants | réduire la portée, `split_at_mut`, séquencer |
| E0502 | cannot borrow as mutable because also borrowed as immutable | `&` et `&mut` mêlés | finir la lecture avant d'écrire, copier la valeur lue |
| E0505 | cannot move out because it is borrowed | déplacer une valeur empruntée | déplacer après la dernière utilisation de l'emprunt |
| E0506 | cannot assign because it is borrowed | réaffecter une valeur empruntée | idem |
| E0596 | cannot borrow as mutable (not declared as mutable) | `&mut` sur une variable non `mut` | `let mut` |
| E0597 | does not live long enough | référence qui survit à sa donnée | allonger la vie de la donnée ou posséder |
| E0716 | temporary value dropped while borrowed | emprunter un temporaire | stocker le temporaire dans une variable |

```rust
fn main() {
    // E0716 : le temporaire String est détruit à la fin de l'instruction
    // let s: &str = String::from("abc").as_str();
    let possede = String::from("abc");   // correction : donner un propriétaire nommé
    let s: &str = possede.as_str();
    println!("{s}");
}
```

### Auto-référencement, auto-déréférencement, reborrow

L'opérateur `.` emprunte et déréférence **automatiquement** : `s.len()` est en réalité `String::len(&s)`, et sur un `&&&String`, `.len()` marche toujours. En revanche, pour les opérateurs, il faut déréférencer soi-même :

```rust
fn incremente(n: &mut i32) {
    *n += 1;              // * : on modifie l'i32 pointé, pas la référence
}

fn ajoute_deux(v: &mut Vec<i32>) {
    v.push(1);            // auto-déréférencement pour les méthodes
    v.push(2);
}

fn main() {
    let mut x = 10;
    let r = &mut x;
    incremente(r);        // « reborrow » implicite : &mut *r est prêté pour l'appel…
    incremente(r);        // … donc r est encore utilisable ensuite
    println!("{x}");      // 12

    let mut v = Vec::new();
    let rv = &mut v;
    ajoute_deux(rv);
    ajoute_deux(rv);
    v.push(v.len() as i32);   // « two-phase borrow » : v.len() est évalué avant l'emprunt mutable de push
    println!("{v:?}");        // [1, 2, 1, 2, 4]
}
```

::: def Reborrow
`&T` est `Copy` (on peut dupliquer une référence partagée), mais `&mut T` **ne l'est pas** (deux exclusifs = contradiction). Pour qu'on puisse quand même passer plusieurs fois un `&mut` à des fonctions, le compilateur crée à chaque appel un **ré-emprunt** temporaire `&mut *r`, qui se termine au retour de l'appel. Le `&mut` d'origine est « suspendu » pendant ce temps, puis redevient utilisable.
:::

### Emprunts disjoints : champs oui, méthodes non

```rust
struct Joueur { pv: i32, mana: i32 }

impl Joueur {
    fn pv_mut(&mut self) -> &mut i32 { &mut self.pv }
    fn mana_mut(&mut self) -> &mut i32 { &mut self.mana }
}

fn main() {
    let mut j = Joueur { pv: 100, mana: 50 };
    let a = &mut j.pv;          // emprunt du champ pv
    let b = &mut j.mana;        // emprunt du champ mana : DISJOINT, accepté
    *a -= 10;
    *b += 5;
    println!("{} {}", j.pv, j.mana);   // 90 55

    let a = j.pv_mut();         // emprunte TOUT j (la signature dit &mut self)
    // let b = j.mana_mut();    // E0499 : second emprunt mutable de j
    *a -= 1;
}
```

::: why Le « pourquoi » de Rust
Le borrow checker raisonne **localement**, à partir des signatures, sans lire le corps des fonctions appelées. Dans `main`, il voit que `j.pv` et `j.mana` sont des chemins distincts. Mais `pv_mut(&mut self)` promet seulement « j'emprunte tout `self` » : le compilateur ne peut pas savoir que seul `pv` est concerné. Cette analyse locale rend la compilation prévisible et les signatures **contractuelles** : changer le corps d'une méthode ne casse jamais le code des appelants.
:::

### Le motif « lire puis écrire » sur une collection

```rust
fn main() {
    let mut v = vec![1, 2, 3];
    // for x in &v { v.push(*x * 10); }   // E0502 : on modifie v pendant qu'on l'itère
    let ajouts: Vec<i32> = v.iter().map(|x| x * 10).collect();   // 1) lire (emprunt partagé)
    v.extend(ajouts);                                             // 2) écrire (emprunt exclusif)
    println!("{v:?}");                                            // [1, 2, 3, 10, 20, 30]

    let n = v.len();
    for i in 0..n {          // alternative : itérer sur des INDICES (copies de usize)
        let double = v[i] * 2;   // lecture terminée…
        v[i] = double;           // … avant l'écriture
    }
    println!("{v:?}");       // [2, 4, 6, 20, 40, 60]
}
```

::: py Comparaison Python / Java
En Python, `for x in lst: lst.append(x)` boucle **indéfiniment** (la liste grandit pendant le parcours) ; supprimer pendant l'itération saute des éléments en silence. Java lève `ConcurrentModificationException` **à l'exécution**, et seulement si on a de la chance. Rust rejette ces programmes **à la compilation** : la catégorie de bug « itérateur invalidé » n'existe pas.
:::

::: exo Exercice A — Compile ou pas ?
Pour chaque fragment (à l'intérieur d'un `fn main`), dis s'il compile ; sinon, donne le code d'erreur.

```rust
// Quatre fragments indépendants — certains ❌ ne compilent pas
// (a)
let mut s = String::from("a");
let r1 = &mut s;
let r2 = &mut s;
r1.push('b');

// (b)
let mut s = String::from("a");
let r1 = &mut s;
r1.push('b');
let r2 = &mut s;
r2.push('c');

// (c)
let s = String::from("a");
let r = &s;
let t = s;
println!("{r}");

// (d)
let mut v = vec![1, 2, 3];
let total: i32 = v.iter().sum();
v.push(total);
```

?? Voir la correction
- **(a)** ❌ **E0499** : `r1` est encore utilisé (ligne `r1.push`) après la création de `r2` → deux emprunts mutables simultanés.
- **(b)** ✅ compile : la dernière utilisation de `r1` précède la création de `r2` (NLL) ; les deux emprunts ne se chevauchent pas.
- **(c)** ❌ **E0505** *cannot move out of `s` because it is borrowed* : on déplace `s` alors que `r` sera encore utilisé. Déplacer `let t = s;` **après** le `println!` corrige.
- **(d)** ✅ compile : `v.iter().sum()` produit un `i32` (une copie), l'emprunt partagé se termine avec l'instruction ; `push` peut ensuite emprunter `v` en exclusif.
:::

::: exo Exercice B — Échanger deux éléments
Écris `fn echange_extremes(v: &mut [i32])` qui échange le premier et le dernier élément (rien à faire si la slice a moins de 2 éléments). Pourquoi la version naïve `let a = &mut v[0]; let b = &mut v[n - 1]; std::mem::swap(a, b);` est-elle refusée ? Donne deux corrections.

?? Voir la correction
La version naïve crée **deux `&mut v[...]`** simultanés : le borrow checker ne compare pas les indices (ils ne sont connus qu'à l'exécution, et pourraient être égaux si `n == 1`) → **E0499**.

```rust
fn echange_extremes(v: &mut [i32]) {
    let n = v.len();
    if n >= 2 {
        v.swap(0, n - 1);        // 1) méthode dédiée : vérifie les indices en interne
    }
}

fn echange_extremes_v2(v: &mut [i32]) {
    if let [premier, .., dernier] = v {   // 2) slice pattern : deux &mut DISJOINTS prouvés par le motif
        std::mem::swap(premier, dernier);
    }
}

fn main() {
    let mut a = [1, 2, 3, 4];
    echange_extremes(&mut a);
    println!("{a:?}");          // [4, 2, 3, 1]
    echange_extremes_v2(&mut a);
    println!("{a:?}");          // [1, 2, 3, 4]
    let mut seul = [7];
    echange_extremes_v2(&mut seul);   // le motif exige ≥ 2 éléments : ne correspond pas
    println!("{seul:?}");       // [7]
}
```

Le motif `[premier, .., dernier]` ne correspond qu'aux slices d'au moins 2 éléments ; il produit deux `&mut i32` dont le compilateur **sait** qu'ils sont distincts. C'est le même principe que `split_at_mut` : une API sûre qui encapsule une preuve de disjonction.
:::

## Quiz d'entraînement

::: exo Quiz 1
Compile-t-il ?
```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let first = &v[0];
    v.push(4);
    println!("{first}");
}
```
*Indice : Que peut faire push à la mémoire du Vec ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0502 : cannot borrow v as mutable because it is also borrowed as immutable.

`first` emprunte `v` en lecture et est **encore utilisé** après le `push` (qui emprunte en mutable). `push` pourrait réallouer et invalider `first`. Rust refuse. Déplacer le `println!("{first}")` **avant** le `push` compilerait (NLL).
:::

::: quiz Quiz 2
Quelle combinaison d’emprunts **simultanés** est autorisée ?
- [ ] Un `&mut` et un `&`
- [ ] Deux `&mut`
- [x] Plusieurs `&` (immuables)
- [ ] Un `&mut` et plusieurs `&`
> Règle : lecteurs multiples **OU** un seul écrivain, jamais les deux. Donc plusieurs `&` immuables simultanés = OK ; tout ce qui mêle un `&mut` à un autre emprunt actif = interdit.
:::

::: quiz Quiz 3
Quel bug la règle « un seul `&mut` à la fois » empêche-t-elle en priorité ?
- [ ] Les fuites mémoire uniquement
- [x] Les data races et l’observation d’un état incohérent (ex. itérateur invalidé)
- [ ] Les dépassements de pile
- [ ] Les erreurs de syntaxe
> Aliasing + mutation = source des data races et des invalidations. Interdire l’écriture concurrente à toute lecture rend ces bugs impossibles, vérifié statiquement.
:::

::: exo Quiz 4
Écris `fn double_tout(v: &mut Vec<i32>)` qui multiplie chaque élément par 2 **en place**.
Code de départ :
```rust
fn double_tout(v: &mut Vec<i32>) {
    
}
```
*Indice : Itère sur &mut v et déréférence avec *.*
?? Voir la correction
```rust
fn double_tout(v: &mut Vec<i32>) {
    for x in v.iter_mut() {   // x : &mut i32
        *x *= 2;              // on modifie la valeur pointée (déréférencement)
    }
}
```

`iter_mut()` donne des `&mut i32`. Il faut **déréférencer** avec `*x` pour modifier la valeur pointée. La fonction emprunte le Vec en mutable ; l’appelant le conserve.
:::

::: exo Quiz 5
Compile-t-il ?
```rust
fn main() {
    let x = 10;
    let r = &mut x;
    *r += 1;
}
```
*Indice : x est-il déclaré mutable ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur : cannot borrow x as mutable, as it is not declared as mutable (E0596).

On ne peut pas prendre `&mut` sur une variable non déclarée `mut`. Correction : `let mut x = 10;`. La mutabilité de la variable et de la référence doivent concorder.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/05-cp-niveau-debutant|Checkpoint — Niveau Débutant]]
- **Suivant** : [[Cours/rust/md/07-m07-structs-impl-et-methodes|Module 7 — Structs, impl & méthodes]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Mémoire : Rust et C** : [[Cours/rust/md/04-m05-ownership-la-possession|Module 5 — Ownership (la possession) ★]] · [[Cours/rust/md/14-m12-lifetimes-durees-de-vie|Module 12 — Lifetimes (durées de vie) ★]] · [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]] · [[Cours/langage-c/md/1-premiers-programmes|Module 1 — Premiers programmes, types et opérateurs]] · [[Cours/langage-c/md/2-entrees-sorties|Module 2 — Entrées/sorties console : printf, scanf, fgets]]
