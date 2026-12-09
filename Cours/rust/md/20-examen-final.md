---
title: Examen final — Tout le langage
subtitle: 23 questions couvrant l’ensemble du parcours (partie 2 : approfondissement). À la fin : évaluation détaillée, niveau estimé et feuille de route.
domains: DEV
niveau: Évaluation
tags: ?, Option, RefCell, Result, borrowing, concurrence
---

::: py Consignes
Réponds sans revenir en arrière tant que possible. Les questions balaient ownership, borrowing, lifetimes, traits, iterators, error handling, collections, concurrence et organisation. Ton **niveau estimé** et une **feuille de route** personnalisée s’affichent en bas de page (mis à jour en direct).
:::

## Questions de révision

::: exo Question 1
Compile-t-il ?
```rust
fn main() {
    let s = String::from("hi");
    let s2 = s;
    println!("{s} {s2}");
}
```
*Indice : s est-il encore valide après le move ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0382 : borrow of moved value s.

`let s2 = s;` déplace la String ; `s` est invalide. Utilise `s.clone()` ou n’affiche que `s2`.
:::

::: quiz Question 2
Combien de `&mut` simultanés sur une même donnée ?
- [ ] Autant qu’on veut
- [x] Un seul
- [ ] Deux
- [ ] Zéro
> Exactement un `&mut` à la fois (et alors aucun `&`). C’est la règle qui exclut les data races.
:::

::: exo Question 3
Valeur de x ?
```rust
fn main() {
    let x = { let a = 3; let b = 4; a + b };
    println!("{x}");
}
```
?? Voir la correction
**Sortie attendue :** `7`

7

Le bloc est une expression valant sa dernière expression sans `;` : `a + b = 7`.
:::

::: quiz Question 4
Quel type pour « peut échouer avec une cause » ?
- [ ] `Option<T>`
- [x] `Result<T,E>`
- [ ] `bool`
- [ ] `Vec<T>`
> `Result<T,E>` porte l’erreur. `Option` exprime juste présence/absence.
:::

::: quiz Question 5
`?` sur un `Err(e)` dans une fonction qui renvoie `Result` :
- [ ] panique
- [ ] met la valeur par défaut
- [x] fait `return Err(e)`
- [ ] ignore l’erreur
> `?` propage l’erreur en quittant la fonction avec `Err(e)` (après conversion `From`).
:::

::: exo Question 6
Contenu de r ?
```rust
fn main() {
    let v = vec![1, 2, 3, 4];
    let r: Vec<i32> = v.iter().filter(|&&x| x % 2 == 0).copied().collect();
    println!("{r:?}");
}
```
?? Voir la correction
**Sortie attendue :** `[2, 4]`

[2, 4]

`filter` garde les pairs 2 et 4 ; `copied` transforme `&i32` en `i32` ; `collect` matérialise.
:::

::: quiz Question 7
Pourquoi un `T` générique doit-il souvent porter un trait bound (ex. `T: Display`) ?
- [ ] Pour la syntaxe uniquement
- [x] Pour déclarer explicitement les capacités utilisées, vérifiées à la compilation
- [ ] Pour rendre le code plus lent
- [ ] Ce n’est jamais nécessaire
> Un `T` non contraint n’offre aucune opération. Le bound déclare ce dont le code a besoin (affichage, comparaison…), vérifié à la définition.
:::

::: quiz Question 8
Le rôle d’une annotation de durée de vie `'a` est de :
- [ ] prolonger la vie d’une donnée
- [x] relier les durées de vie des références pour que le compilateur vérifie la validité
- [ ] allouer sur le tas
- [ ] activer le GC
> `'a` ne change rien à la vie réelle : il exprime des relations vérifiables, empêchant les références pendouillantes.
:::

::: quiz Question 9
Pour un type récursif (liste chaînée), on a besoin de :
- [ ] `Rc`
- [x] `Box`
- [ ] `RefCell`
- [ ] `Mutex`
> `Box` introduit une indirection de taille fixe → borne la taille du type récursif.
:::

::: quiz Question 10
`RefCell` déplace la vérification d’emprunt :
- [ ] à la compilation
- [x] à l’exécution (panique si violée)
- [ ] au linker
- [ ] elle est désactivée
> Mutabilité intérieure : `borrow()`/`borrow_mut()` vérifient au runtime, et paniquent en cas de violation.
:::

::: quiz Question 11
Partager un compteur mutable entre threads :
- [ ] `Rc<RefCell<i32>>`
- [x] `Arc<Mutex<i32>>`
- [ ] `Box<i32>`
- [ ] un global mutable
> `Arc` (partage thread-safe) + `Mutex` (exclusion). `Rc/RefCell` ne sont pas `Send/Sync`.
:::

::: quiz Question 12
Visibilité par défaut d’un item dans un module :
- [ ] public
- [x] privé
- [ ] protégé
- [ ] statique
> Privé par défaut ; `pub` pour exposer. Encapsulation stricte, API explicite.
:::

::: exo Question 13
Compile-t-il ?
```rust
fn main() {
    let mut v = vec![1, 2, 3];
    let r = &v[0];
    v.push(4);
    println!("{r}");
}
```
*Indice : push peut réallouer le Vec.*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0502.

`r` emprunte `v` en lecture et est utilisé après `push` (emprunt mutable) → conflit. Déplacer `println!` avant `push` corrige.
:::

::: exo Question 14
Écris `fn parse_somme(entrees: &[&str]) -> Result<i32, std::num::ParseIntError>` qui parse chaque chaîne en i32 et renvoie leur somme, en propageant la 1re erreur avec `?`.
Code de départ :
```rust
fn parse_somme(entrees: &[&str]) -> Result<i32, std::num::ParseIntError> {
    
}
```
*Indice : Boucle + let n: i32 = s.parse()?; accumulateur.*
?? Voir la correction
```rust
fn parse_somme(entrees: &[&str]) -> Result<i32, std::num::ParseIntError> {
    let mut total = 0;
    for s in entrees {
        let n: i32 = s.parse()?;   // propage la 1re erreur
        total += n;
    }
    Ok(total)
}

// Idiomatique (Sum est implémenté pour un itérateur de Result) :
// entrees.iter().map(|s| s.parse::<i32>()).sum()
```

`?` extrait l’`i32` ou quitte avec l’erreur de parsing. La version avec `.sum()` sur un itérateur de `Result` renvoie directement un `Result` et court-circuite à la première erreur.
:::

::: exo Question 15
En 3–4 phrases, explique à un développeur Python ce qui rend Rust fondamentalement différent, en citant ownership, borrowing et l’absence de GC.
*Indice : Sécurité mémoire à la compilation, coût zéro, erreurs comme valeurs.*
?? Voir la correction
Rust garantit la **sécurité mémoire sans ramasse-miettes** : l’**ownership** (un propriétaire unique, libération automatique) et le **borrowing** (lecteurs multiples XOR un écrivain) sont vérifiés **à la compilation**, éliminant use-after-free, double-free et data races sans coût à l’exécution. Là où Python résout « qui libère » via un GC au runtime et signale les échecs par exceptions, Rust résout tout statiquement et fait des erreurs des **valeurs typées** (`Result`/`Option`). Le prix est une phase d’apprentissage (ownership, lifetimes, traits) en échange de performances natives et d’une robustesse forte.

Points clés attendus : sécurité mémoire garantie à la compilation, pas de GC (coût zéro), ownership/borrowing comme mécanismes centraux, erreurs comme valeurs plutôt qu’exceptions, et le compromis apprentissage ↔ performance/robustesse. Si tu as cité tout cela, tu as le modèle mental correct de Rust.
:::

## Partie 2 — Questions d'approfondissement

::: exo Question 16
Sans compiler, donne la sortie exacte :
```rust
struct D(&'static str);
impl Drop for D {
    fn drop(&mut self) { print!("-{} ", self.0); }
}

fn passe(d: D) -> D { d }

fn main() {
    let a = D("a");
    let b = passe(D("b"));
    {
        let _c = D("c");
        let _ = D("tmp");
    }
    drop(a);
    print!("fin ");
}
```
?? Voir la correction
**Sortie attendue :** `-tmp -c -a fin -b `

- `passe` reçoit `D("b")` et le **renvoie** (move aller-retour) : rien n'est libéré.
- Dans le bloc, `let _ = D("tmp")` est détruit **immédiatement** (le motif `_` ne lie rien), puis `_c` en fin de bloc.
- `drop(a)` libère `a` avant « fin ».
- En fin de `main`, il ne reste que `b`.
:::

::: quiz Question 17
`let mut v: Vec<String> = …;` Tu veux récupérer la `String` d'indice 2 **sans cloner** et sans décaler les autres éléments, en laissant une chaîne vide à sa place. Quelle expression ?
- [ ] `let s = v[2];`
- [ ] `let s = v.remove(2);`
- [x] `let s = std::mem::take(&mut v[2]);`
- [ ] `let s = &v[2];`
> `v[2]` seul → E0507 (pas de move hors d'un index). `remove` décale tous les éléments suivants (O(n)). `&v[2]` emprunte au lieu de récupérer. `mem::take` échange la valeur avec `String::default()` : la collection reste valide, sans copie.
:::

::: exo Question 18
On écrit un itérateur de lignes sur un texte emprunté. Laquelle de ces deux signatures permet de garder plusieurs lignes en même temps (`let l1 = it.suivante(); let l2 = it.suivante(); println!("{l1:?} {l2:?}");`) ? Explique.
```rust
struct Lignes<'a> { reste: &'a str }

impl<'a> Lignes<'a> {
    // Version A
    fn suivante_a(&mut self) -> Option<&str> { todo!() }
    // Version B
    fn suivante_b(&mut self) -> Option<&'a str> { todo!() }
}
```
?? Voir la correction
**La version B.** En A, la lifetime de sortie est élidée par la règle n° 3 : elle est liée à l'emprunt **`&mut self`**. Tant que `l1` est vivant, `it` reste emprunté en exclusif et le second appel échoue (**E0499**). En B, `&'a str` dit la vérité : la ligne provient du **texte d'origine** (qui vit `'a`), pas de l'itérateur ; l'emprunt `&mut self` se termine à la fin de chaque appel. C'est d'ailleurs ainsi que `str::lines()` est conçu dans la bibliothèque standard.
:::

::: quiz Question 19
`fn forme(rond: bool) -> impl Forme { if rond { Cercle(1.0) } else { Carre(2.0) } }` ne compile pas. Pourquoi, et que faire ?
- [ ] `impl Trait` est interdit en position de retour ; utiliser un générique `<T: Forme>`
- [x] `impl Trait` désigne **un seul** type concret choisi à la compilation ; renvoyer `Box<dyn Forme>`
- [ ] Il faut ajouter `'static`
- [ ] `Cercle` et `Carre` doivent dériver `Clone`
> `impl Forme` cache le type à l'appelant mais reste **un** type (dispatch statique). Deux types différents selon une condition d'exécution exigent un dispatch **dynamique** : `Box<dyn Forme>` (pointeur + vtable). Un générique `<T: Forme>` en retour ne marche pas non plus : c'est l'**appelant** qui choisirait `T`.
:::

::: exo Question 20
Écris `fn parse_scores(texte: &str) -> Result<Vec<(String, u32)>, String>` qui parse des lignes `nom:score` (lignes vides ignorées) en **une seule chaîne d'itérateurs**, en renvoyant une erreur qui indique le numéro de la première ligne invalide.
?? Voir la correction
```rust
fn parse_scores(texte: &str) -> Result<Vec<(String, u32)>, String> {
    texte
        .lines()
        .enumerate()
        .filter(|(_, l)| !l.trim().is_empty())
        .map(|(i, l)| {
            let (nom, score) = l.split_once(':').ok_or(format!("ligne {} : ':' manquant", i + 1))?;
            let score: u32 = score.trim().parse().map_err(|e| format!("ligne {} : {e}", i + 1))?;
            Ok((nom.trim().to_string(), score))
        })
        .collect()      // Iterator<Item = Result<T, E>> -> Result<Vec<T>, E> : s'arrête à la 1re erreur
}

fn main() {
    println!("{:?}", parse_scores("ada: 17\n\nlin:12"));   // Ok([("ada", 17), ("lin", 12)])
    println!("{:?}", parse_scores("ada: 17\nlin 12"));     // Err("ligne 2 : ':' manquant")
    println!("{:?}", parse_scores("ada: -3"));             // Err("ligne 1 : invalid digit found in string")
}
```

Trois idées combinées : `?` **à l'intérieur** de la closure (qui renvoie elle-même un `Result`), `enumerate` placé **avant** `filter` pour garder les vrais numéros de ligne, et `collect` en `Result<Vec<_>, _>` pour le comportement « tout ou rien ».
:::

::: quiz Question 21
Quel est l'avantage principal de `std::thread::scope` sur `std::thread::spawn` ?
- [ ] Les threads scopés sont plus rapides
- [ ] Ils évitent d'avoir à appeler `join`… et ne peuvent donc pas paniquer
- [x] Ils peuvent **emprunter** des variables locales, car la portée garantit qu'ils sont terminés avant sa sortie
- [ ] Ils permettent d'utiliser `Rc` entre threads
> `spawn` exige `'static` (le thread pourrait survivre à la fonction), d'où `move` et `Arc`. `scope` attend automatiquement tous ses threads à la sortie : un simple `&données` suffit. `Rc` reste interdit (pas `Send`), scope ou pas.
:::

::: quiz Question 22
Parmi ces bugs, lequel le compilateur Rust **n'empêche pas** ?
- [ ] Une data race sur un `Vec` partagé entre deux threads
- [ ] Un use-after-free via une référence pendouillante
- [ ] Une itération sur un `Vec` pendant qu'on le modifie
- [x] Un interblocage entre deux threads qui prennent deux `Mutex` dans des ordres opposés
> Les trois premiers sont rejetés à la compilation (`Send`/`Sync`, lifetimes, règle d'emprunt). Les interblocages, les fuites (cycles `Rc`) et les erreurs de logique restent possibles : ce sont des propriétés **dynamiques** du programme, hors de portée du système de types.
:::

::: exo Question 23
Une bibliothèque lit un fichier de configuration (`io::Error` possible) et en parse des nombres (`ParseIntError` possible). Écris un type d'erreur `ConfigError` et les implémentations minimales pour que `fs::read_to_string(p)?` et `s.parse::<u32>()?` fonctionnent dans `fn charger(p: &str) -> Result<u32, ConfigError>`, avec un message lisible.
?? Voir la correction
```rust
use std::fmt;
use std::fs;
use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    Io(std::io::Error),
    Nombre(ParseIntError),
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ConfigError::Io(e) => write!(f, "lecture impossible : {e}"),
            ConfigError::Nombre(e) => write!(f, "nombre invalide : {e}"),
        }
    }
}

impl std::error::Error for ConfigError {}

impl From<std::io::Error> for ConfigError {
    fn from(e: std::io::Error) -> Self { ConfigError::Io(e) }
}
impl From<ParseIntError> for ConfigError {
    fn from(e: ParseIntError) -> Self { ConfigError::Nombre(e) }
}

fn charger(p: &str) -> Result<u32, ConfigError> {
    let s = fs::read_to_string(p)?;     // io::Error -> ConfigError::Io
    Ok(s.trim().parse::<u32>()?)        // ParseIntError -> ConfigError::Nombre
}

fn main() {
    match charger("absent.cfg") {
        Ok(n) => println!("{n}"),
        Err(e) => println!("{e}"),      // lecture impossible : …
    }
}
```

`Display` pour le message, `Error` pour s'intégrer à l'écosystème (`Box<dyn Error>`, `anyhow`), `From` pour que `?` convertisse. Un enum (plutôt qu'une `String`) permet à l'appelant de **réagir** différemment selon la cause. En production, `#[derive(thiserror::Error)]` génère tout ce code.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/19-cp-niveau-intermediaire-confirme|Checkpoint — Niveau Intermédiaire confirmé]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
