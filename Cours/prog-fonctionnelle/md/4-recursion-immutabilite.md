---
title: Module 4 — Récursion et structures de données immuables
subtitle: Penser récursivement, connaître la limite de la pile en Rust, construire des arbres avec Box, replier une structure et partager des données immuables avec Rc.
domains: DATA, BIG DATA, IA
tags: récursion, récursivité, cas de base, appel terminal, tail call, débordement de pile, stack overflow, type récursif, Box, E0072, arbre, arbre d'expression, évaluateur, catamorphisme, fold, structure persistante, partage structurel, Rc, Cow, builder
niveau: Intermédiaire
duree: 85 min
objectifs: Écrire des fonctions **récursives** correctes (cas de base, motifs de slices) ; savoir pourquoi Rust ne garantit pas l'**optimisation des appels terminaux** et comment transformer une récursion en `fold` ou en boucle ; définir des **types récursifs** avec `Box` ; écrire un **évaluateur d'expressions** et un **repli** générique sur un arbre ; comprendre le **partage structurel** avec `Rc` ; utiliser `Cow` et le motif « consommer puis renvoyer `self` ».
---

## 1. Penser récursivement

Une fonction récursive se définit **en fonction d'elle-même** sur un problème plus petit, jusqu'à un **cas de base**.
Avec les motifs de slices, la récursion structurelle sur une liste devient très lisible :

```rust
fn somme(v: &[i64]) -> i64 {
    match v {
        [] => 0,                                  // cas de base
        [tete, reste @ ..] => tete + somme(reste) // cas récursif : la liste rétrécit
    }
}

fn maximum(v: &[i64]) -> Option<i64> {
    match v {
        [] => None,
        [x] => Some(*x),
        [tete, reste @ ..] => maximum(reste).map(|m| m.max(*tete)),
    }
}

fn est_palindrome(s: &[char]) -> bool {
    match s {
        [] | [_] => true,
        [premier, milieu @ .., dernier] => premier == dernier && est_palindrome(milieu),
    }
}

fn main() {
    let lettres: Vec<char> = "kayak".chars().collect();
    println!("{} {:?} {}", somme(&[1, 2, 3, 4]), maximum(&[3, 9, 2]), est_palindrome(&lettres));
    // 10 Some(9) true
}
```

::: theorem Recette d'une récursion correcte
1. **Cas de base** : une entrée qu'on sait traiter directement (liste vide, n = 0, feuille).
2. **Progression** : chaque appel récursif porte sur une entrée **strictement plus petite**.
3. **Combinaison** : on construit le résultat à partir du résultat de l'appel récursif.

Si l'un manque : récursion infinie, donc débordement de pile.
:::

## 2. La limite : pas d'optimisation garantie des appels terminaux

Chaque appel de fonction occupe un **cadre de pile** (*stack frame*). La pile du thread principal est limitée
(quelques Mo, souvent 8 Mo sous Linux et 1 Mo sous Windows). `somme` sur un million d'éléments empile un million de
cadres : le programme s'arrête avec `thread 'main' has overflowed its stack`.

::: def Appel terminal (*tail call*)
Un appel est **terminal** s'il est la **dernière** opération de la fonction : son résultat est renvoyé tel quel.
`tete + somme(reste)` n'est **pas** terminal (il reste une addition à faire après l'appel). Les langages comme
Scheme ou OCaml **garantissent** qu'un appel terminal réutilise le cadre courant : la récursion consomme alors une
pile constante.
:::

```rust
// Version « à accumulateur » : l'appel récursif est terminal
fn somme_acc(v: &[i64], acc: i64) -> i64 {
    match v {
        [] => acc,
        [tete, reste @ ..] => somme_acc(reste, acc + tete),   // appel terminal
    }
}

// En Rust idiomatique, la récursion terminale s'écrit… avec fold
fn somme_fold(v: &[i64]) -> i64 {
    v.iter().fold(0, |acc, x| acc + x)
}

fn main() {
    let grand: Vec<i64> = (1..=1_000_000).collect();
    println!("{}", somme_fold(&grand));          // 500000500000, sans souci de pile
    println!("{}", somme_acc(&grand[..1000], 0)); // 500500 ; sur 1 million : risqué !
}
```

::: warn En Rust, l'optimisation n'est pas promise
LLVM transforme **souvent** une récursion terminale en boucle en mode `--release`, mais ce n'est **pas garanti**
par le langage, et le mode debug ne le fait pas. La règle pratique : récursion pour les structures dont la
profondeur est **petite** (arbres équilibrés, expressions, répertoires) ; `fold`, `loop` ou une pile explicite
(`Vec`) quand la profondeur peut être grande. Un mot-clé `become` pour des appels terminaux garantis est en
cours d'expérimentation (RFC 3407, version nightly seulement).
:::

::: quiz Quiz 4.1
Lequel de ces appels récursifs est **terminal** ?
- [ ] `n * fact(n - 1)`
- [ ] `1 + longueur(reste)`
- [x] `pgcd(b, a % b)`
- [ ] `fib(n - 1) + fib(n - 2)`
> `pgcd(b, a % b)` est renvoyé tel quel : rien ne reste à faire après l'appel. Dans les trois autres, il faut encore multiplier, ajouter 1 ou additionner deux résultats. Attention : même terminale, une récursion n'est pas garantie sans risque en Rust.
:::

## 3. Types récursifs : `Box` à la rescousse

```rust
// enum Liste { Vide, Cons(i32, Liste) }     // ✗ E0072 : recursive type has infinite size
#[derive(Debug)]
enum Liste {
    Vide,
    Cons(i32, Box<Liste>),       // Box = pointeur vers le tas : taille fixe (8 octets)
}

use Liste::{Cons, Vide};

fn longueur(l: &Liste) -> usize {
    match l {
        Vide => 0,
        Cons(_, suite) => 1 + longueur(suite),
    }
}

fn main() {
    let l = Cons(1, Box::new(Cons(2, Box::new(Cons(3, Box::new(Vide))))));
    println!("{} {:?}", longueur(&l), l);   // 3 Cons(1, Cons(2, Cons(3, Vide)))
}
```

::: why Pourquoi `Box` ?
Pour réserver une variable sur la pile, le compilateur doit connaître sa **taille**. Une `Liste` qui contient une
`Liste` qui contient une `Liste`… aurait une taille infinie. `Box<Liste>` est un pointeur de taille fixe vers une
`Liste` rangée sur le **tas** : la récursion passe par une indirection, et la taille devient calculable.
:::

## 4. Le grand classique : un arbre d'expressions

Les compilateurs, les moteurs SQL, Polars ou TensorFlow représentent les calculs par des **arbres d'expressions**.
C'est le terrain de jeu favori de la PF : un `enum` récursif et des fonctions récursives par `match`.

```rust
use std::collections::HashMap;
use std::fmt;

#[derive(Debug, Clone, PartialEq)]
enum Expr {
    Nombre(f64),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

use Expr::*;

// Petits constructeurs pour écrire les arbres lisiblement
fn n(x: f64) -> Expr { Nombre(x) }
fn v(nom: &str) -> Expr { Var(nom.to_string()) }
fn add(a: Expr, b: Expr) -> Expr { Add(Box::new(a), Box::new(b)) }
fn mul(a: Expr, b: Expr) -> Expr { Mul(Box::new(a), Box::new(b)) }

// Évaluer : une fonction PURE, récursive sur la structure
fn eval(e: &Expr, env: &HashMap<&str, f64>) -> Result<f64, String> {
    Ok(match e {
        Nombre(x) => *x,
        Var(nom) => *env.get(nom.as_str()).ok_or(format!("variable inconnue : {nom}"))?,
        Add(a, b) => eval(a, env)? + eval(b, env)?,
        Mul(a, b) => eval(a, env)? * eval(b, env)?,
        Neg(a) => -eval(a, env)?,
    })
}

// Simplifier : renvoie un NOUVEL arbre (l'ancien n'est pas modifié)
fn simplifier(e: &Expr) -> Expr {
    match e {
        Add(a, b) => match (simplifier(a), simplifier(b)) {
            (Nombre(x), Nombre(y)) => Nombre(x + y),           // pliage de constantes
            (Nombre(z), autre) | (autre, Nombre(z)) if z == 0.0 => autre,   // x + 0 = x
            (a, b) => add(a, b),
        },
        Mul(a, b) => match (simplifier(a), simplifier(b)) {
            (Nombre(x), Nombre(y)) => Nombre(x * y),
            (Nombre(z), _) | (_, Nombre(z)) if z == 0.0 => Nombre(0.0),     // x × 0 = 0
            (Nombre(u), autre) | (autre, Nombre(u)) if u == 1.0 => autre,   // x × 1 = x
            (a, b) => mul(a, b),
        },
        Neg(a) => match simplifier(a) {
            Nombre(x) => Nombre(-x),
            Neg(b) => *b,                                       // −(−x) = x
            autre => Neg(Box::new(autre)),
        },
        autre => autre.clone(),
    }
}

impl fmt::Display for Expr {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Nombre(x) => write!(f, "{x}"),
            Var(s) => write!(f, "{s}"),
            Add(a, b) => write!(f, "({a} + {b})"),
            Mul(a, b) => write!(f, "{a} × {b}"),
            Neg(a) => write!(f, "−{a}"),
        }
    }
}

fn main() {
    // (x × 1 + 0) × (2 + 3) + y × 0
    let e = add(mul(add(mul(v("x"), n(1.0)), n(0.0)), add(n(2.0), n(3.0))), mul(v("y"), n(0.0)));
    let env = HashMap::from([("x", 4.0), ("y", 7.0)]);
    println!("{e}");                         // ((x × 1 + 0) × (2 + 3) + y × 0)
    println!("{}", simplifier(&e));          // x × 5
    println!("{:?}", eval(&e, &env));        // Ok(20.0)
    println!("{:?}", eval(&v("z"), &env));   // Err("variable inconnue : z")
}
```

::: data Où trouve-t-on ces arbres ?
- **Polars / Spark** : `pl.col("prix") * 1.2 + 5` construit un arbre d'expressions que l'**optimiseur** réécrit
  (pliage de constantes, filtres remontés au plus tôt…) avant toute exécution : exactement `simplifier`, à grande échelle.
- **Deep Learning** : PyTorch enregistre le graphe des opérations pour calculer les gradients (différentiation
  automatique), en le parcourant récursivement.
- **Compilateurs et SQL** : arbre syntaxique, plan de requête.
:::

## 5. Replier un arbre : le `fold` des structures

Sur une liste, `fold` remplace « vide » par une valeur et « ajouter un élément » par une fonction. On peut faire
la même chose sur un arbre : remplacer chaque **feuille** et chaque **nœud** par une fonction. Écrit une fois, ce
repli (un *catamorphisme* en jargon) donne gratuitement taille, somme, hauteur, conversion en liste…

```rust
#[derive(Debug)]
enum Arbre {
    Feuille,
    Noeud(Box<Arbre>, i32, Box<Arbre>),
}

use Arbre::{Feuille, Noeud};

impl Arbre {
    // Insertion « persistante » : consomme l'ancien arbre, renvoie le nouveau (pas de &mut)
    fn inserer(self, x: i32) -> Arbre {
        match self {
            Feuille => Noeud(Box::new(Feuille), x, Box::new(Feuille)),
            Noeud(g, val, d) if x < val => Noeud(Box::new(g.inserer(x)), val, d),
            Noeud(g, val, d) if x > val => Noeud(g, val, Box::new(d.inserer(x))),
            noeud => noeud,                                  // déjà présent : inchangé
        }
    }

    // Le repli générique : une valeur pour les feuilles, une fonction pour les nœuds
    fn plier<R>(&self, feuille: &impl Fn() -> R, noeud: &impl Fn(R, i32, R) -> R) -> R {
        match self {
            Feuille => feuille(),
            Noeud(g, x, d) => noeud(g.plier(feuille, noeud), *x, d.plier(feuille, noeud)),
        }
    }
}

fn main() {
    let arbre = [50, 30, 70, 20, 40, 60, 80, 45].into_iter().fold(Feuille, Arbre::inserer);

    let taille = arbre.plier(&|| 0, &|g, _, d| g + 1 + d);
    let somme = arbre.plier(&|| 0, &|g, x, d| g + x + d);
    let hauteur = arbre.plier(&|| 0, &|g: u32, _, d: u32| 1 + g.max(d));
    let tries = arbre.plier(&Vec::new, &|mut g: Vec<i32>, x, d: Vec<i32>| { g.push(x); g.extend(d); g });

    println!("{taille} {somme} {hauteur}");   // 8 395 4
    println!("{tries:?}");                     // [20, 30, 40, 45, 50, 60, 70, 80]
}
```

::: tip `fold(Feuille, Arbre::inserer)`
Construire l'arbre est lui-même un `fold` : on part d'un arbre vide et on insère chaque valeur. `Arbre::inserer`
a exactement la signature attendue `(Arbre, i32) -> Arbre` : pas besoin de closure.
:::

::: quiz Quiz 4.2
Avec la méthode `plier` ci-dessus, que calcule `arbre.plier(&|| 1, &|g, _, d| g + d)` ?
- [ ] Le nombre de nœuds
- [x] Le nombre de feuilles (emplacements vides)
- [ ] La hauteur
- [ ] La somme des valeurs
> Chaque `Feuille` vaut 1 et chaque nœud additionne les résultats de ses deux sous-arbres sans rien ajouter pour lui-même : on compte les feuilles. Un arbre binaire à n nœuds en a toujours n + 1 (ici 9).
:::

## 6. Structures persistantes et partage avec `Rc`

En PF, « modifier » une structure, c'est en créer une **nouvelle version**. Copier tout serait coûteux : on
**partage** les parties inchangées. C'est sûr justement parce que rien n'est modifié.

```rust
use std::rc::Rc;

#[derive(Debug)]
enum Liste {
    Vide,
    Cons(i32, Rc<Liste>),      // Rc : plusieurs propriétaires, compteur de références
}

use Liste::{Cons, Vide};

fn ajouter_devant(x: i32, l: &Rc<Liste>) -> Rc<Liste> {
    Rc::new(Cons(x, Rc::clone(l)))     // O(1) : on ne copie pas la liste, on la partage
}

fn vers_vec(l: &Liste) -> Vec<i32> {
    let mut out = Vec::new();
    let mut courant = l;
    while let Cons(x, suite) = courant { out.push(*x); courant = suite; }   // itératif : pas de souci de pile
    out
}

fn main() {
    let queue = Rc::new(Cons(3, Rc::new(Cons(4, Rc::new(Vide)))));   // [3, 4]
    let a = ajouter_devant(1, &queue);                               // [1, 3, 4]
    let b = ajouter_devant(2, &queue);                               // [2, 3, 4]
    println!("{:?} {:?} {:?}", vers_vec(&a), vers_vec(&b), vers_vec(&queue));
    println!("la queue a {} propriétaires", Rc::strong_count(&queue));   // 3 : queue, a et b
}
```

```text
   a ──► [1] ─┐
              ├──► [3] ──► [4] ──► Vide      ← une seule copie en mémoire, partagée
   b ──► [2] ─┘
```

::: info Pour aller plus loin
- `Rc` n'est utilisable que dans **un** thread ; `Arc` (compteur atomique) le remplace entre threads.
- Les crates **im** et **rpds** fournissent des `Vector`, `HashMap` et `OrdMap` persistants performants
  (arbres à fort facteur de branchement, comme ceux de Clojure ou Scala) : `clone()` y est en \( O(1) \).
- `Rc::make_mut` réalise du **copy-on-write** : il modifie en place si on est le seul propriétaire, sinon il clone.
:::

## 7. Immuable à l'extérieur, efficace à l'intérieur

Rust offre deux outils pour garder le style fonctionnel sans copies inutiles.

```rust
use std::borrow::Cow;

// Cow (« clone on write ») : on n'alloue que si on doit vraiment modifier
fn normaliser(s: &str) -> Cow<'_, str> {
    if s.contains(char::is_uppercase) || s.contains(' ') {
        Cow::Owned(s.to_lowercase().replace(' ', "_"))   // nouvelle String
    } else {
        Cow::Borrowed(s)                                   // aucune allocation
    }
}

// Le motif « consommer self, renvoyer Self » : des transformations chaînables, sans &mut visible
#[derive(Debug, Default)]
struct Requete { table: String, filtres: Vec<String>, limite: Option<u32> }

impl Requete {
    fn depuis(table: &str) -> Self { Requete { table: table.into(), ..Default::default() } }
    fn filtrer(mut self, f: &str) -> Self { self.filtres.push(f.into()); self }
    fn limiter(self, n: u32) -> Self { Requete { limite: Some(n), ..self } }
    fn sql(&self) -> String {
        let ou = if self.filtres.is_empty() { String::new() } else { format!(" WHERE {}", self.filtres.join(" AND ")) };
        let lim = self.limite.map(|n| format!(" LIMIT {n}")).unwrap_or_default();
        format!("SELECT * FROM {}{ou}{lim}", self.table)
    }
}

fn main() {
    for s in ["deja_propre", "Nom Complet"] {
        let r = normaliser(s);
        let genre = if matches!(r, Cow::Borrowed(_)) { "emprunté" } else { "alloué" };
        println!("{r} ({genre})");   // deja_propre (emprunté) / nom_complet (alloué)
    }
    let q = Requete::depuis("ventes").filtrer("annee = 2026").filtrer("montant > 100").limiter(10);
    println!("{}", q.sql());   // SELECT * FROM ventes WHERE annee = 2026 AND montant > 100 LIMIT 10
}
```

::: theorem Mutation locale = pureté préservée
`filtrer(mut self, …)` modifie `self`… mais `self` a été **déplacé** dans la fonction : personne d'autre ne peut
l'observer. Vu de l'appelant, c'est une fonction pure qui prend une requête et en renvoie une nouvelle. Rust te
donne la sécurité de l'immutabilité avec la performance de la mutation en place : c'est sa grande différence avec
les langages fonctionnels à ramasse-miettes.
:::

::: quiz Quiz 4.3
Pourquoi `enum Arbre { Feuille, Noeud(Arbre, i32, Arbre) }` ne compile-t-il pas ?
- [ ] Parce qu'un `enum` ne peut pas contenir de tuple
- [x] Parce que le type aurait une taille infinie (E0072) : il faut une indirection comme `Box`
- [ ] Parce qu'il faut dériver `Clone`
- [ ] Parce que les types récursifs sont interdits en Rust
> Les types récursifs sont autorisés, à condition de passer par un pointeur (`Box`, `Rc`, `Vec`…) dont la taille est fixe. Sans indirection, un `Noeud` contiendrait directement deux `Arbre`, contenant chacun deux `Arbre`… : taille infinie.
:::

::: quiz Quiz 4.4
Dans la section 6, combien de nœuds `Cons` existent en mémoire pour représenter `a`, `b` et `queue` ?
- [ ] 7
- [x] 4
- [ ] 6
- [ ] 3
> `queue` = [3] → [4] (2 nœuds), `a` ajoute [1] et `b` ajoute [2], qui pointent tous deux vers la même queue : 4 nœuds au total, contre 7 si chaque liste était copiée. C'est le **partage structurel**.
:::

## 8. Exercices

::: exo Exercice 4.1 — Dériver une expression
Ajoute à l'arbre d'expressions de la section 4 une fonction `deriver(e: &Expr, x: &str) -> Expr` qui calcule la
dérivée par rapport à la variable `x`, avec les règles \( (u + v)' = u' + v' \), \( (uv)' = u'v + uv' \),
\( (-u)' = -u' \). Simplifie le résultat. Teste avec \( 3x^2 + x \) écrit `3 × x × x + x`.
?? Voir la solution
```rust
#[derive(Debug, Clone, PartialEq)]
enum Expr { Nombre(f64), Var(String), Add(Box<Expr>, Box<Expr>), Mul(Box<Expr>, Box<Expr>), Neg(Box<Expr>) }
use Expr::*;
fn n(x: f64) -> Expr { Nombre(x) }
fn v(s: &str) -> Expr { Var(s.into()) }
fn add(a: Expr, b: Expr) -> Expr { Add(Box::new(a), Box::new(b)) }
fn mul(a: Expr, b: Expr) -> Expr { Mul(Box::new(a), Box::new(b)) }

fn deriver(e: &Expr, x: &str) -> Expr {
    match e {
        Nombre(_) => n(0.0),
        Var(nom) => n(if nom == x { 1.0 } else { 0.0 }),
        Add(u, w) => add(deriver(u, x), deriver(w, x)),
        Mul(u, w) => add(mul(deriver(u, x), (**w).clone()), mul((**u).clone(), deriver(w, x))),
        Neg(u) => Neg(Box::new(deriver(u, x))),
    }
}

fn simplifier(e: &Expr) -> Expr {      // version abrégée de la section 4
    match e {
        Add(a, b) => match (simplifier(a), simplifier(b)) {
            (Nombre(p), Nombre(q)) => Nombre(p + q),
            (Nombre(z), o) | (o, Nombre(z)) if z == 0.0 => o,
            (a, b) => add(a, b),
        },
        Mul(a, b) => match (simplifier(a), simplifier(b)) {
            (Nombre(p), Nombre(q)) => Nombre(p * q),
            (Nombre(z), _) | (_, Nombre(z)) if z == 0.0 => Nombre(0.0),
            (Nombre(u), o) | (o, Nombre(u)) if u == 1.0 => o,
            (a, b) => mul(a, b),
        },
        autre => autre.clone(),
    }
}

fn eval(e: &Expr, x: f64) -> f64 {
    match e {
        Nombre(c) => *c, Var(_) => x,
        Add(a, b) => eval(a, x) + eval(b, x), Mul(a, b) => eval(a, x) * eval(b, x),
        Neg(a) => -eval(a, x),
    }
}

fn main() {
    let f = add(mul(mul(n(3.0), v("x")), v("x")), v("x"));   // 3x² + x
    let d = simplifier(&deriver(&f, "x"));
    println!("{d:?}");
    println!("f'(2) = {}", eval(&d, 2.0));   // f'(2) = 13  (6x + 1)
}
```

Le résultat n'est pas affiché sous la forme la plus compacte (`3x + 3x + 1` au lieu de `6x + 1`) : une vraie
simplification demande de normaliser les sommes. C'est tout le travail d'un système de calcul formel… ou d'un
optimiseur de requêtes. L'important : `deriver` et `simplifier` sont **pures**, récursives et ne modifient jamais
l'arbre d'origine.
:::

::: exo Exercice 4.2 — Ensemble des parties, sans récursion profonde
Écris `fn parties(v: &[char]) -> Vec<Vec<char>>` qui renvoie les \( 2^n \) sous-ensembles d'une liste, d'abord
récursivement (motif `[tete, reste @ ..]`), puis avec `fold` (sans récursion).
?? Voir la solution
```rust
fn parties_rec(v: &[char]) -> Vec<Vec<char>> {
    match v {
        [] => vec![vec![]],
        [tete, reste @ ..] => {
            let sans = parties_rec(reste);                      // les parties qui ne contiennent pas `tete`
            let avec: Vec<Vec<char>> = sans.iter()
                .map(|p| { let mut q = vec![*tete]; q.extend(p); q })
                .collect();
            sans.into_iter().chain(avec).collect()
        }
    }
}

fn parties_fold(v: &[char]) -> Vec<Vec<char>> {
    v.iter().fold(vec![vec![]], |acc, &c| {
        let avec: Vec<Vec<char>> = acc.iter().map(|p| { let mut q = p.clone(); q.push(c); q }).collect();
        acc.into_iter().chain(avec).collect()
    })
}

fn main() {
    println!("{:?}", parties_rec(&['a', 'b', 'c']));
    // [[], ['c'], ['b'], ['b', 'c'], ['a'], ['a', 'c'], ['a', 'b'], ['a', 'b', 'c']]
    println!("{}", parties_fold(&['a', 'b', 'c', 'd']).len());   // 16
}
```

Les deux versions suivent la même idée : chaque élément **double** le nombre de parties (avec ou sans lui).
La profondeur de récursion vaut n, et n reste petit puisque le résultat a \( 2^n \) éléments : la récursion
est ici parfaitement raisonnable.
:::

::: info λ Côté Haskell et OCaml
Dans ces langages, les listes sont des listes chaînées immuables et la récursion est le mode d'itération naturel. **OCaml garantit** l'optimisation des appels terminaux : la version à accumulateur traite un million d'éléments sans souci de pile, ce que Rust ne promet pas. Pas besoin de `Box` en Haskell : le ramasse-miettes gère les types récursifs.

```haskell
data Arbre = Feuille | Noeud Arbre Int Arbre

inserer :: Int -> Arbre -> Arbre
inserer x Feuille = Noeud Feuille x Feuille
inserer x n@(Noeud g v d)
  | x < v = Noeud (inserer x g) v d
  | x > v = Noeud g v (inserer x d)
  | otherwise = n

enListe :: Arbre -> [Int]
enListe Feuille = []
enListe (Noeud g v d) = enListe g ++ [v] ++ enListe d

main :: IO ()
main = print (enListe (foldr inserer Feuille [45, 80, 60, 40, 20, 70, 30, 50]))
-- [20,30,40,45,50,60,70,80]
```

```ocaml
(* OCaml GARANTIT l'optimisation des appels terminaux : pas de débordement de pile *)
let rec somme_acc acc = function
  | [] -> acc
  | x :: reste -> somme_acc (acc + x) reste

let () = Printf.printf "%d\n" (somme_acc 0 (List.init 1_000_000 (fun i -> i + 1)))   (* 500000500000 *)
```
:::

::: culture Culture & histoire — récursion et données persistantes
- **1960** : l'article de **McCarthy** sur Lisp s'intitule *Recursive Functions of Symbolic Expressions and Their
  Computation by Machine* : la récursion est au cœur de la PF dès l'origine.
- **1977** : **Guy Steele**, dans la série des *Lambda Papers*, montre qu'un appel terminal peut être compilé en
  simple saut. La norme **Scheme** exigera ensuite l'optimisation des appels terminaux.
- **1998** : **Chris Okasaki** publie *Purely Functional Data Structures*, référence sur les structures
  persistantes efficaces.
- **2007** : **Rich Hickey** crée **Clojure** avec des vecteurs et tables persistants fondés sur les *Hash Array
  Mapped Tries* de **Phil Bagwell** (2001). Les crates Rust `im` et `rpds` en reprennent les idées.

- [The Rust Book : Box et types récursifs](https://doc.rust-lang.org/book/ch15-01-box.html)
- [The Rust Book : Rc, le pointeur à comptage de références](https://doc.rust-lang.org/book/ch15-04-rc.html)
- [RFC 3407 : appels terminaux explicites (`become`)](https://github.com/rust-lang/rfcs/pull/3407)
- [Crate rpds (structures persistantes)](https://docs.rs/rpds/latest/rpds/)
:::

## 9. Synthèse

::: goal À retenir absolument
- Récursion = **cas de base** + entrée **plus petite** + **combinaison** ; les motifs `[tete, reste @ ..]` la rendent lisible.
- Rust **ne garantit pas** l'optimisation des appels terminaux : récursion pour les profondeurs petites, `fold` /
  boucle / pile explicite sinon.
- Type récursif → indirection obligatoire (`Box`, `Rc`, `Vec`), sinon **E0072**.
- Arbres d'expressions : `enum` récursif + fonctions pures récursives (`eval`, `simplifier`, `deriver`) ; c'est le
  cœur des optimiseurs de requêtes et de la différentiation automatique.
- Un **repli** générique (`plier`) sur un arbre donne taille, somme, hauteur, parcours trié.
- **Partage structurel** avec `Rc` : les versions d'une structure immuable partagent leurs parties communes.
- `Cow` évite les allocations inutiles ; « consommer `self`, renvoyer `Self` » donne des transformations pures et efficaces.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/3-types-algebriques|Module 3 — Types algébriques, Option, Result et combinateurs]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/5-traits-abstractions|Module 5 — Traits et abstractions fonctionnelles]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Rust et algorithmique** : [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]] · [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
