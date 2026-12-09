---
title: Module 14 — Smart pointers : Box, Rc, RefCell
subtitle: Des pointeurs « intelligents » pour l’allocation sur le tas, le partage et la mutabilité contrôlée.
domains: DEV
tags: Arc, Box, Rc, RefCell, concurrence
---

Un **smart pointer** est une struct qui agit comme un pointeur mais ajoute des capacités (allocation, comptage de références, vérifications). Ils implémentent `Deref` (accès transparent) et souvent `Drop` (nettoyage).

### `Box<T>` — allouer sur le tas

Stocke une valeur sur le **tas**. Utile pour : les types **récursifs** (taille inconnue à la compilation), les grosses données à ne pas copier, ou les objets-traits.

```rust
let b = Box::new(5);        // 5 est sur le tas, b sur la pile
println!("{b}");             // Deref automatique

// Type récursif : impossible sans indirection
enum Liste {
    Cons(i32, Box<Liste>),   // Box brise la récursion infinie de taille
    Nil,
}
use Liste::*;
let l = Cons(1, Box::new(Cons(2, Box::new(Nil))));
```

::: warn Erreur de compilation typique
`error[E0072]: recursive type `Liste` has infinite size` — un enum qui se contient directement aurait une taille infinie. `Box` introduit une indirection (un pointeur de taille fixe) qui résout le problème.
:::

### `Rc<T>` — propriété partagée (mono-thread)

`Rc` (Reference Counted) permet à **plusieurs** propriétaires de partager une donnée immuable. Il compte les références ; la donnée est libérée quand le compteur tombe à 0.

```rust
use std::rc::Rc;
let a = Rc::new(String::from("partagé"));
let b = Rc::clone(&a);      // n'copie PAS la donnée : incrémente le compteur
let c = Rc::clone(&a);
println!("compteur = {}", Rc::strong_count(&a));  // 3
```

::: why Le « pourquoi » de Rust
`Rc::clone` est **bon marché** : il ne duplique pas la donnée, juste le compteur. C’est le plus proche du modèle Python (comptage de références) — mais **uniquement mono-thread**. Pour du multi-thread, on utilise `Arc` (Atomic Rc), au compteur thread-safe (Module 15).
:::

### `RefCell<T>` — mutabilité intérieure

Normalement, la règle d’emprunt est vérifiée à la **compilation**. `RefCell` la déplace à l’**exécution** : tu peux muter une donnée derrière une référence immuable, mais violer la règle « un seul écrivain » **panique** au runtime.

```rust
use std::cell::RefCell;
let c = RefCell::new(5);
*c.borrow_mut() += 10;              // emprunt mutable vérifié à l'exécution
println!("{}", c.borrow());         // 15

// PANIQUE : deux emprunts mutables simultanés
// let m1 = c.borrow_mut();
// let m2 = c.borrow_mut();         // thread panicked: already borrowed
```

::: warn Piège fréquent
`RefCell` échange une garantie **compile-time** contre une vérification **runtime** : une violation de l’emprunt ne se voit plus à la compilation mais **panique** à l’exécution. À n’utiliser que quand le compilateur est trop strict pour un motif que tu sais correct.
:::

### Le combo `Rc<RefCell<T>>`

Motif classique : **plusieurs propriétaires** (`Rc`) d’une donnée **mutable** (`RefCell`). Fréquent pour les graphes/arbres partagés.

```rust
use std::rc::Rc;
use std::cell::RefCell;
let partage = Rc::new(RefCell::new(vec![1, 2, 3]));
let autre = Rc::clone(&partage);
partage.borrow_mut().push(4);
println!("{:?}", autre.borrow());   // [1, 2, 3, 4]
```

::: py Comparaison Python
En Python, tout objet est déjà un `Rc<RefCell<T>>` implicite : partagé (comptage de refs) et librement mutable. Rust rend ces choix **explicites** et te fait payer exactement ce que tu utilises : `Box` (tas), `Rc` (partage), `RefCell` (mutabilité contrôlée).
:::

::: why Le « pourquoi » de Rust
Ces types matérialisent des compromis : `Box` = possession unique + tas ; `Rc` = partage + immuable ; `RefCell` = mutabilité intérieure + vérif runtime. En les combinant, tu obtiens précisément la sémantique voulue, sans GC généralisé.
:::

## Approfondissement — choisir le bon pointeur

### Ce qui fait un smart pointer : `Deref` et `Drop`

```rust
use std::ops::Deref;

struct Journalise<T> {
    valeur: T,
    nom: &'static str,
}

impl<T> Deref for Journalise<T> {
    type Target = T;
    fn deref(&self) -> &T { &self.valeur }   // *j et les appels de méthodes passent par ici
}

impl<T> Drop for Journalise<T> {
    fn drop(&mut self) { println!("libération de {}", self.nom); }
}

fn longueur(s: &str) -> usize { s.len() }

fn main() {
    let j = Journalise { valeur: String::from("donnée"), nom: "j" };
    println!("{}", j.to_uppercase());   // méthode de String, atteinte via Deref
    println!("{}", longueur(&j));       // « deref coercion » : &Journalise<String> -> &String -> &str
    // j.drop();                        // E0040 : appel explicite de destructeur interdit
    drop(j);                            // std::mem::drop : prend la propriété, donc libère
    println!("après");
}
```

Sortie : `DONNÉE`, `7`, `libération de j`, `après`. La *deref coercion* s'applique en chaîne, automatiquement, partout où une référence est attendue : c'est pour cela qu'un `&String`, un `&Box<String>` ou un `&Rc<String>` se passent tous à une fonction qui attend un `&str`.

::: warn Piège fréquent
`Deref` n'est **pas** un mécanisme d'héritage : l'implémenter pour « hériter » des méthodes d'un champ (anti-pattern *Deref polymorphism*) rend le code confus. Réserve-le aux types qui sont réellement des **pointeurs** ou des **enveloppes transparentes**.
:::

### `Box` : le cas d'école de l'arbre d'expressions

```rust
enum Expr {
    Nombre(f64),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

use Expr::*;

fn eval(e: &Expr) -> f64 {
    match e {
        Nombre(n) => *n,
        Add(a, b) => eval(a) + eval(b),   // a : &Box<Expr>, auto-déréférencé en &Expr
        Mul(a, b) => eval(a) * eval(b),
        Neg(a) => -eval(a),
    }
}

fn afficher(e: &Expr) -> String {
    match e {
        Nombre(n) => n.to_string(),
        Add(a, b) => format!("({} + {})", afficher(a), afficher(b)),
        Mul(a, b) => format!("{} × {}", afficher(a), afficher(b)),
        Neg(a) => format!("-{}", afficher(a)),
    }
}

fn main() {
    // (2 + 3) × -4
    let e = Mul(
        Box::new(Add(Box::new(Nombre(2.0)), Box::new(Nombre(3.0)))),
        Box::new(Neg(Box::new(Nombre(4.0)))),
    );
    println!("{} = {}", afficher(&e), eval(&e));   // (2 + 3) × -4 = -20
    println!("{}", std::mem::size_of::<Expr>());   // 24 : étiquette + 2 pointeurs, quelle que soit la profondeur
}
```

Sans `Box`, `Expr` contiendrait directement des `Expr` : taille infinie (E0072). Avec `Box`, chaque nœud a une taille fixe et les sous-arbres vivent sur le tas. Quand `e` est droppé, tout l'arbre est libéré récursivement — aucun code de nettoyage à écrire. C'est exactement la structure d'un AST de compilateur ou d'un arbre de décision.

### `Rc` : les cycles fuient

Le comptage de références ne sait pas libérer un **cycle** : A tient B, B tient A, aucun compteur ne tombe à zéro.

```rust
use std::cell::RefCell;
use std::rc::Rc;

struct N {
    nom: &'static str,
    voisin: RefCell<Option<Rc<N>>>,
}

impl Drop for N {
    fn drop(&mut self) { println!("drop {}", self.nom); }
}

fn main() {
    let a = Rc::new(N { nom: "a", voisin: RefCell::new(None) });
    let b = Rc::new(N { nom: "b", voisin: RefCell::new(Some(Rc::clone(&a))) });
    *a.voisin.borrow_mut() = Some(Rc::clone(&b));      // cycle a -> b -> a
    println!("compteurs : a={} b={}", Rc::strong_count(&a), Rc::strong_count(&b));  // 2 2
    println!("fin de main");
}   // a et b (les variables) sont droppées : compteurs 2 -> 1… jamais 0. Aucun « drop » affiché !
```

::: warn Une fuite n'est pas « unsafe »
Rust garantit l'absence d'accès mémoire invalide, **pas** l'absence de fuites : `std::mem::forget` et `Box::leak` sont des fonctions sûres. Les cycles de `Rc` sont la façon la plus courante de fuir accidentellement. Python, lui, a un collecteur de cycles en plus du comptage ; Rust n'en a pas : c'est à toi de casser les cycles avec `Weak`.
:::

::: viz ownership Rc : compter les propriétaires
exemple: rc
Observe le compteur `strong` monter à chaque `Rc::clone` et descendre à chaque fin de portée ou `drop`. La donnée n'est libérée qu'au passage à 0 — et tu comprends pourquoi un cycle (deux blocs qui se tiennent mutuellement) n'y arrive jamais.
:::

### `Weak` : référencer sans posséder

Un `Weak<T>` (obtenu par `Rc::downgrade`) pointe vers la donnée **sans** compter comme propriétaire. Pour l'utiliser, on appelle `upgrade()`, qui renvoie `Option<Rc<T>>` : `None` si la donnée a déjà été libérée.

```rust
use std::cell::RefCell;
use std::rc::{Rc, Weak};

#[derive(Debug)]
struct Noeud {
    valeur: i32,
    parent: RefCell<Weak<Noeud>>,          // l'enfant ne possède PAS son parent
    enfants: RefCell<Vec<Rc<Noeud>>>,      // le parent possède ses enfants
}

fn main() {
    let feuille = Rc::new(Noeud { valeur: 3, parent: RefCell::new(Weak::new()), enfants: RefCell::new(vec![]) });
    {
        let racine = Rc::new(Noeud {
            valeur: 5,
            parent: RefCell::new(Weak::new()),
            enfants: RefCell::new(vec![Rc::clone(&feuille)]),
        });
        *feuille.parent.borrow_mut() = Rc::downgrade(&racine);
        println!("parent = {:?}", feuille.parent.borrow().upgrade().map(|p| p.valeur));        // Some(5)
        println!("racine fort={} faible={}", Rc::strong_count(&racine), Rc::weak_count(&racine)); // 1 1
    }   // racine libérée : son seul propriétaire fort a disparu
    println!("parent = {:?}", feuille.parent.borrow().upgrade().map(|p| p.valeur));            // None
    println!("feuille fort={}", Rc::strong_count(&feuille));                                    // 1
}
```

Règle de conception : les liens « vers le haut » ou « retour » (parent, observateur, cache) sont des `Weak` ; les liens de **possession** (parent → enfants) sont des `Rc`.

### Mutabilité intérieure : `Cell` vs `RefCell`

| Type | Accès | Vérification | Pour |
| --- | --- | --- | --- |
| `Cell<T>` | `get()` (copie) / `set()` / `replace()` | aucune (on ne prête jamais de référence) | petits types `Copy` : compteurs, drapeaux |
| `RefCell<T>` | `borrow()` / `borrow_mut()` | **à l'exécution** (panique si violation) | tout type, mono-thread |
| `Mutex<T>` / `RwLock<T>` | `lock()` / `read()` / `write()` | à l'exécution, **bloque** au lieu de paniquer | partage entre threads (Module 15) |

```rust
use std::cell::{Cell, RefCell};
use std::collections::HashMap;

struct Service {
    appels: Cell<u32>,                         // compteur modifiable derrière &self
    cache: RefCell<HashMap<u64, u64>>,         // mémoïsation derrière &self
}

impl Service {
    fn carre_lent(&self, n: u64) -> u64 {      // &self : l'API reste « en lecture »
        self.appels.set(self.appels.get() + 1);
        if let Some(&v) = self.cache.borrow().get(&n) {
            return v;
        }
        let v = n * n;                         // imagine un calcul coûteux
        self.cache.borrow_mut().insert(n, v);
        v
    }
}

fn main() {
    let s = Service { appels: Cell::new(0), cache: RefCell::new(HashMap::new()) };
    println!("{} {} {}", s.carre_lent(12), s.carre_lent(12), s.carre_lent(3));  // 144 144 9
    println!("appels={} en cache={}", s.appels.get(), s.cache.borrow().len());   // appels=3 en cache=2
}
```

::: why Le « pourquoi » de Rust
La mutabilité intérieure permet de garder une API `&self` (« cet objet ne change pas, vu de l'extérieur ») alors que son état **caché** évolue : cache, compteur de statistiques, objet simulé (*mock*) dans les tests. Le contrat reste le même — jamais d'écriture pendant une lecture —, mais il est vérifié au moment de l'exécution, là où le compilateur ne peut pas le prouver.
:::

### Récapitulatif : quel pointeur ?

| Besoin | Choix |
| --- | --- |
| un seul propriétaire, donnée sur le tas (récursion, gros objet, `dyn Trait`) | `Box<T>` |
| plusieurs propriétaires, lecture seule, un thread | `Rc<T>` |
| plusieurs propriétaires + modification, un thread | `Rc<RefCell<T>>` |
| plusieurs propriétaires, plusieurs threads | `Arc<T>`, `Arc<Mutex<T>>`, `Arc<RwLock<T>>` |
| lien sans possession (parent, cache, observateur) | `Weak<T>` |
| simple compteur/drapeau modifiable via `&self` | `Cell<T>` |

::: exo Exercice A — Déboguer une panique `RefCell`
Ce programme compile, mais panique à l'exécution. Explique pourquoi, puis corrige-le de deux façons.

```rust
use std::cell::RefCell;

fn main() {
    let v = RefCell::new(vec![1, 2, 3]);
    for x in v.borrow().iter() {
        if *x == 2 {
            v.borrow_mut().push(20);
        }
    }
    println!("{:?}", v.borrow());
}
```

?? Voir la correction
`v.borrow()` crée un garde `Ref` qui vit **pendant toute la boucle** `for` (le temporaire de l'expression itérée vit jusqu'à la fin de la boucle). À l'intérieur, `borrow_mut()` demande un emprunt exclusif alors qu'un emprunt partagé est actif → panique `RefCell already borrowed` (formulation des versions récentes ; les anciennes affichaient `already borrowed: BorrowMutError`). C'est **exactement** l'erreur E0502 qu'aurait signalée le compilateur avec un `Vec` ordinaire, déplacée à l'exécution.

```rust
use std::cell::RefCell;

fn main() {
    // Correction 1 : lire d'abord (emprunt partagé terminé), écrire ensuite
    let v = RefCell::new(vec![1, 2, 3]);
    let a_ajouter = v.borrow().iter().filter(|&&x| x == 2).count();
    for _ in 0..a_ajouter {
        v.borrow_mut().push(20);
    }
    println!("{:?}", v.borrow());     // [1, 2, 3, 20]

    // Correction 2 : un seul emprunt mutable pour tout le traitement
    let w = RefCell::new(vec![1, 2, 3]);
    {
        let mut g = w.borrow_mut();
        let n = g.iter().filter(|&&x| x == 2).count();
        g.extend(std::iter::repeat(20).take(n));
    }                                  // g relâché ici
    println!("{:?}", w.borrow());     // [1, 2, 3, 20]
}
```

Bonne pratique : garder les gardes `Ref`/`RefMut` **le moins longtemps possible**, et ne jamais appeler du code inconnu (une closure, une méthode d'un autre objet) pendant qu'on en tient un. `try_borrow_mut()` renvoie un `Result` au lieu de paniquer, utile pour diagnostiquer.
:::

::: exo Exercice B — Choisir le pointeur
Pour chaque situation, choisis le type le plus adapté et justifie :
1. Une liste de `Box<dyn Plugin>` chargés selon un fichier de configuration.
2. Un graphe de dépendances où plusieurs tâches partagent la même tâche prérequise, en lecture seule.
3. Une liste doublement chaînée.
4. Un compteur de cache « hits » dans une méthode `fn get(&self, k)`.
5. Une configuration lue au démarrage puis partagée par 8 threads de travail.

?? Voir la correction
1. **`Vec<Box<dyn Plugin>>`** : types concrets différents, choisis à l'exécution, un seul propriétaire (le gestionnaire de plugins).
2. **`Rc<Tache>`** : plusieurs propriétaires, aucune modification, un seul thread. (S'il y a des cycles possibles, attention aux fuites : un graphe général se représente souvent mieux avec un `Vec<Tache>` et des **indices** `usize`.)
3. Suivant : `Option<Rc<RefCell<Noeud>>>` ; précédent : `Option<Weak<RefCell<Noeud>>>` — sinon chaque paire de nœuds forme un cycle. En pratique, on utilise `VecDeque` ou `std::collections::LinkedList` : écrire une liste doublement chaînée sûre en Rust est un exercice notoirement difficile (cf. le livre en ligne *Learning Rust With Entirely Too Many Linked Lists*).
4. **`Cell<u64>`** : un entier `Copy` modifié derrière `&self`, sans besoin de prêter de référence.
5. **`Arc<Config>`** : partage multi-thread en lecture seule. Pas besoin de `Mutex` si personne ne modifie la configuration.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Pourquoi un enum récursif comme une liste chaînée nécessite-t-il `Box` ?
- [ ] Pour la vitesse
- [x] Sans indirection, sa taille serait infinie ; `Box` (pointeur, taille fixe) la borne
- [ ] Parce que les enums sont interdits
- [ ] Pour partager la propriété
> Un type qui se contient directement aurait une taille non bornée. `Box` stocke la suite sur le tas et n’occupe qu’un pointeur de taille fixe dans la variante.
:::

::: quiz Quiz 2
Que fait `Rc::clone(&a)` ?
- [ ] Copie profondément la donnée
- [x] Incrémente le compteur de références et partage la même donnée
- [ ] Déplace `a`
- [ ] Crée un thread
> `Rc::clone` est peu coûteux : il n’duplique pas la donnée, il ajoute un propriétaire (compteur +1). La donnée vit tant que le compteur > 0.
:::

::: quiz Quiz 3
Quelle est la différence clé entre le borrow checker normal et `RefCell` ?
- [ ] Aucune
- [x] `RefCell` vérifie les règles d’emprunt à l’**exécution** (et panique si violées), pas à la compilation
- [ ] `RefCell` désactive toute vérification
- [ ] `RefCell` est thread-safe
> `RefCell` = « mutabilité intérieure » : la règle un-écrivain-xor-plusieurs-lecteurs est vérifiée **au runtime** via `borrow()`/`borrow_mut()`, et une violation panique. `RefCell` n’est PAS thread-safe.
:::

::: exo Quiz 4
Sortie ?
```rust
use std::rc::Rc;
use std::cell::RefCell;
fn main() {
    let a = Rc::new(RefCell::new(vec![1, 2, 3]));
    let b = Rc::clone(&a);
    b.borrow_mut().push(4);
    println!("{:?}", a.borrow());
}
```
?? Voir la correction
**Sortie attendue :** `[1, 2, 3, 4]`

[1, 2, 3, 4]

`a` et `b` partagent le **même** `RefCell` (Rc). Muter via `b` se voit via `a`. `Rc` = partage, `RefCell` = mutation intérieure : le combo pour données mutables partagées mono-thread.
:::

::: exo Quiz 5
Pourquoi utilise-t-on `Arc` plutôt que `Rc` pour partager entre threads ?
*Indice : Pense à la sûreté du compteur en présence de plusieurs threads.*
?? Voir la correction
`Rc` utilise un compteur **non atomique** (rapide mais non thread-safe) : deux threads pourraient le corrompre. `Arc` (Atomic Reference Counted) utilise un compteur **atomique**, sûr en concurrence — il implémente `Send`/`Sync`. Le compilateur refuse `Rc` entre threads.

C’est un compromis performance/sûreté : `Rc` évite le coût des opérations atomiques quand tu es mono-thread ; `Arc` paie ce coût pour la sûreté multi-thread. Rust t’oblige à choisir le bon — passer un `Rc` à un thread ne compile pas.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/15-m13-closures-et-iterators|Module 13 — Closures & iterators ★]]
- **Suivant** : [[Cours/rust/md/17-m15-concurrence-threads-et-channels|Module 15 — Concurrence : threads & channels]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Mémoire : Rust et C** : [[Cours/rust/md/04-m05-ownership-la-possession|Module 5 — Ownership (la possession) ★]] · [[Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke|Module 6 — Borrowing, références & le borrow checker ★]] · [[Cours/rust/md/14-m12-lifetimes-durees-de-vie|Module 12 — Lifetimes (durées de vie) ★]] · [[Cours/langage-c/md/1-premiers-programmes|Module 1 — Premiers programmes, types et opérateurs]] · [[Cours/langage-c/md/2-entrees-sorties|Module 2 — Entrées/sorties console : printf, scanf, fgets]]
