---
title: Checkpoint — Niveau Intermédiaire confirmé
subtitle: Synthèse des modules 11 à 16 : traits, lifetimes, iterators, smart pointers, concurrence, organisation.
domains: DEV
niveau: Révision
tags: bonnes pratiques, concurrence, dispatch, enums, génériques, iterators
---

::: why Attendu
Écrire du code générique contraint par des **traits**, comprendre les **lifetimes** et leurs messages d’erreur, manier **closures/iterators** idiomatiques, choisir le bon **smart pointer**, écrire de la **concurrence sûre**, et **organiser** un projet proprement. C’est le seuil du niveau avancé.
:::

## Questions de révision

::: quiz Question 1
`Vec<Box<dyn Trait>>` vs `Vec<T> où T: Trait` — différence essentielle ?
- [ ] Aucune
- [x] Le premier autorise des types **hétérogènes** (dispatch dynamique), le second un seul type concret (dispatch statique)
- [ ] Le second est plus lent
- [ ] Le premier ne compile pas
> `dyn` = objets-traits hétérogènes via vtable (dynamique). Génériques monomorphisés = un seul type par instanciation (statique, plus rapide, mais homogène).
:::

::: exo Question 2
Sortie ?
```rust
fn main() {
    let v = vec![1, 2, 3, 4, 5];
    let s: i32 = v.iter().filter(|&&x| x > 2).sum();
    println!("{s}");
}
```
?? Voir la correction
**Sortie attendue :** `12`

12

`filter(x > 2)` garde 3, 4, 5 ; `sum` les additionne → 12. Les adaptateurs sont paresseux : le calcul se fait au moment du `sum`.
:::

::: quiz Question 3
`fn f<'a>(x: &'a str, y: &str) -> &'a str` garantit que le résultat :
- [ ] vit aussi longtemps que `y`
- [x] vit aussi longtemps que `x`
- [ ] est `'static`
- [ ] ne peut pas être une référence
> Seul `x` porte `'a`, partagé avec la sortie. Le résultat est lié à `x`, pas à `y`. Renvoyer `y` ici ne compilerait pas.
:::

::: quiz Question 4
Associe le bon outil : « partager un état mutable entre threads ».
- [ ] `Rc<RefCell<T>>`
- [ ] `Box<T>`
- [x] `Arc<Mutex<T>>`
- [ ] `&mut T`
> `Arc` (partage thread-safe) + `Mutex` (exclusion mutuelle). `Rc/RefCell` = mono-thread uniquement.
:::

::: exo Question 5
Écris `fn afficher_tous<T: std::fmt::Display>(items: &[T])` qui affiche chaque élément sur sa ligne. Puis explique pourquoi le trait bound est nécessaire.
Code de départ :
```rust
use std::fmt::Display;

fn afficher_tous<T: Display>(items: &[T]) {
    
}
```
*Indice : for + println!("{}", x). Le {} exige Display.*
?? Voir la correction
```rust
use std::fmt::Display;

fn afficher_tous<T: Display>(items: &[T]) {
    for x in items {
        println!("{x}");
    }
}
// Le bound T: Display est requis car le formatage {} n'est
// possible que si T sait s'afficher (implémente Display).
```

Sans `T: Display`, le compilateur refuse `println!("{x}")` (`E0277`) car un `T` arbitraire ne sait pas forcément se formater. Le trait bound déclare précisément la capacité utilisée.
:::

::: exo Question 6
Que veut dire l’idiome « make illegal states unrepresentable » et comment les enums y aident ?
*Indice : Pense à un état qui ne devrait jamais coexister avec un autre.*
?? Voir la correction
Concevoir les types pour qu’un état invalide ne puisse même pas être écrit. Les **enums** à variantes portant des données modélisent des états **mutuellement exclusifs** : ex. `enum Connexion { Deconnecte, EnCours, Connecte { session: Id } }` — impossible d’avoir un `session` quand on est `Deconnecte`. Le compilateur interdit les combinaisons absurdes.

Plutôt qu’un struct avec des booléens/champs optionnels qui peuvent se contredire (ex. `connecte=true` mais `session=None`), l’enum encode la logique dans le type. Les bugs d’état deviennent des erreurs de compilation. C’est un pilier du design idiomatique en Rust.
:::

## Questions d'approfondissement

::: exo Question 7
Sans compiler, donne la sortie exacte :
```rust
fn main() {
    let v = [2, 4, 5, 6, 8];
    let a: Vec<i32> = v.iter().copied().take_while(|x| x % 2 == 0).collect();
    let b: Vec<i32> = v.iter().copied().filter(|x| x % 2 == 0).collect();
    let c = v.iter().position(|&x| x > 4);
    let d: i32 = v.iter().rev().skip(1).step_by(2).sum();
    println!("{a:?} {b:?} {c:?} {d}");
}
```
?? Voir la correction
**Sortie attendue :** `[2, 4] [2, 4, 6, 8] Some(2) 10`

- `take_while` s'arrête **définitivement** au premier élément qui échoue (5) : `[2, 4]`.
- `filter` examine tout : `[2, 4, 6, 8]`.
- `position` renvoie l'**indice** du premier élément > 4 : `5` est à l'indice 2.
- `rev()` donne 8, 6, 5, 4, 2 ; `skip(1)` → 6, 5, 4, 2 ; `step_by(2)` garde le 1er, le 3e… → 6, 4 ; somme **10**.
:::

::: quiz Question 8
Dans `impl Annuaire`, la méthode `fn cherche(&self, cle: &str) -> &str { cle }` ne compile pas. Pourquoi ?
- [ ] On ne peut pas renvoyer un paramètre
- [x] Par la règle d'élision n° 3, la sortie est liée à `&self`, mais on renvoie `cle`, qui a une autre lifetime
- [ ] Il manque `'static`
- [ ] `&str` ne peut pas être renvoyé depuis une méthode
> Avec `&self` en entrée, la lifetime de sortie élidée est celle de `self`. Renvoyer `cle` viole ce contrat. Correction : `fn cherche<'a>(&self, cle: &'a str) -> &'a str`. Les règles d'élision sont des **conventions** : quand elles ne décrivent pas la réalité, on annote.
:::

::: quiz Question 9
Que signifie la borne `T: 'static` dans `fn stocker<T: 'static>(x: T)` ?
- [ ] `x` ne sera jamais libéré
- [ ] `x` doit être une constante de compilation
- [x] `T` ne contient aucune référence non-`'static` : on peut conserver `x` aussi longtemps qu'on veut
- [ ] `T` doit être un littéral de chaîne
> Une `String` ou un `Vec<i32>` satisfont `'static` (ils possèdent leurs données) et seront pourtant libérés normalement. Un `&'a str` vers une variable locale ne la satisfait pas. C'est la borne qu'exige `thread::spawn`.
:::

::: quiz Question 10
Deux nœuds `Rc<Noeud>` se référencent mutuellement via des `RefCell<Option<Rc<Noeud>>>`. À la fin de `main` :
- [ ] Rust détecte le cycle et libère les deux nœuds
- [ ] Le programme panique
- [x] Aucun des deux n'est libéré : fuite mémoire (sûre, mais réelle)
- [ ] Le compilateur refuse le programme
> Chaque compteur fort reste à 1, jamais à 0 : aucun `drop` n'est exécuté. Rust garantit l'absence d'accès invalide, pas l'absence de fuite. Correction : un des deux liens doit être un `Weak` (obtenu par `Rc::downgrade`).
:::

::: exo Question 11
Classe chaque closure selon le trait **le plus permissif** qu'elle implémente (`Fn`, `FnMut` ou `FnOnce`) et justifie :
```rust
fn main() {
    let nom = String::from("Ada");
    let mut total = 0;
    let f1 = || println!("{nom}");
    let mut f2 = |x: i32| total += x;
    f1();
    f2(5);
    let f3 = move || nom;
    let _n = f3();
}
```
?? Voir la correction
- `f1` : **`Fn`** — elle ne fait que **lire** `nom` (capture `&nom`). Appelable à volonté.
- `f2` : **`FnMut`** — elle **modifie** `total` (capture `&mut total`), d'où le `let mut f2`.
- `f3` : **`FnOnce`** — son corps **renvoie** `nom`, donc le déplace hors de la closure ; un second appel est impossible (E0382). Le `move` n'y est pour rien : c'est l'usage dans le corps qui décide du trait.

Remarque : `f1` doit avoir servi **avant** la création de `f3`, puisque `f3` déplace `nom` en elle (sinon E0505). Une fonction qui accepte `F: FnOnce()` accepte les trois ; `F: Fn()` n'accepte que `f1`.
:::

::: exo Question 12
Ce programme ne compile pas. Explique l'erreur à l'aide des traits `Send`/`Sync`, puis propose **deux** corrections : l'une avec `Arc`, l'autre sans aucun compteur de références.
```rust
use std::rc::Rc;
use std::thread;

fn main() {
    let config = Rc::new(vec![1, 2, 3]);
    let c = Rc::clone(&config);
    let h = thread::spawn(move || c.len());   // ❌ ne compile pas
    println!("{}", h.join().unwrap() + config.len());
}
```
?? Voir la correction
**E0277** : `Rc<Vec<i32>>` n'est pas `Send`. Son compteur de références n'est pas atomique : si deux threads clonaient/droppaient en même temps, le compteur serait corrompu (libération prématurée ou fuite). `thread::spawn` exige une closure `Send + 'static`.

```rust
use std::sync::Arc;
use std::thread;

fn main() {
    // Correction 1 : Arc (compteur atomique), Send + Sync si le contenu l'est
    let config = Arc::new(vec![1, 2, 3]);
    let c = Arc::clone(&config);
    let h = thread::spawn(move || c.len());
    println!("{}", h.join().unwrap() + config.len());   // 6

    // Correction 2 : thread scopé — on emprunte simplement le Vec, pas de compteur du tout
    let config2 = vec![1, 2, 3];
    let n = thread::scope(|s| s.spawn(|| config2.len()).join().unwrap());
    println!("{}", n + config2.len());                   // 6
}
```

La version scopée est la plus simple quand les threads ne doivent pas survivre à la fonction : la portée garantit qu'ils sont terminés avant que `config2` soit libéré, donc un simple emprunt `&Vec` (qui est `Send` car `Vec<i32>` est `Sync`) suffit.
:::

## Diagnostic : révisions ciblées

| Question ratée | Notion à revoir | Où |
| --- | --- | --- |
| 1, 5 | génériques vs `dyn`, trait bounds, vtable | Module 11 — `dyn Trait` en détail |
| 3, 8 | annotations et règles d'élision | Module 12 — Les trois règles d'élision |
| 9 | les deux sens de `'static` | Module 12 — `'static` |
| 2, 7 | paresse, catalogue d'adaptateurs | Module 13 — La paresse, observée |
| 11 | `Fn` / `FnMut` / `FnOnce` | Module 13 — Ce qu'est vraiment une closure |
| 10 | cycles `Rc`, `Weak` | Module 14 — `Rc` : les cycles fuient |
| 4, 12 | `Send`/`Sync`, `Arc`, threads scopés | Module 15 — Approfondissement |
| 6 | conception par types, organisation | Module 8 — États illégaux ; Module 16 |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/18-m16-modules-crates-packages-et-organisation|Module 16 — Modules, crates, packages & organisation]]
- **Suivant** : [[Cours/rust/md/20-examen-final|Examen final — Tout le langage]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
