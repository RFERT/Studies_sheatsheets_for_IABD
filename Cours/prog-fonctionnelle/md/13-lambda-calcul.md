---
title: Module 13 — Aux fondements : λ-calcul, stratégies d'évaluation, typage et Curry-Howard
subtitle: D'où viennent les closures, la paresse et les types ? Un interpréteur de λ-calcul en Rust, un vérificateur de types, et la découverte que chaque programme typé est une preuve.
domains: IA
tags: lambda-calcul, λ-calcul, Church, abstraction, application, β-réduction, α-conversion, variable libre, capture, substitution, forme normale, Church-Rosser, ordre normal, ordre applicatif, évaluation paresseuse, stricte, Ω, combinateur Y, entiers de Church, booléens de Church, λ-calcul simplement typé, vérification de types, inférence, Hindley-Milner, normalisation forte, Curry-Howard, propositions comme types, preuves comme programmes, Coq, Rocq, Lean, Agda, type vide
niveau: Avancé (approfondissement)
duree: 110 min
objectifs: Lire et réduire un λ-terme (β-réduction, α-conversion, capture de variable) ; programmer un **interpréteur** de λ-calcul en Rust avec une substitution correcte ; encoder booléens et entiers de **Church** ; comparer **ordre normal** (paresseux) et **ordre applicatif** (strict) sur un terme qui diverge ; écrire un **vérificateur de types** pour le λ-calcul simplement typé ; énoncer la correspondance de **Curry-Howard** et prouver de petites propositions logiques avec des fonctions Rust.
---

::: goal Prérequis
- **Module 0** (tout est expression), **module 1** (closures, curryfication), **module 3** (types somme, `match`), **module 4** (récursion, `Box`, arbres d'expressions).
- **Mathématiques** : logique propositionnelle (implication, et, ou, non).
- Ce module est un **approfondissement** théorique : il explique d'où viennent les idées de tout le cours, et pourquoi les langages fonctionnels ressemblent à ce qu'ils sont.
:::

## 1. Un langage avec seulement trois constructions

En 1936, Alonzo Church propose le **λ-calcul** pour formaliser la notion de « fonction calculable ». Il ne contient que trois sortes de termes :

| Construction | Notation | En Rust (approximativement) |
| --- | --- | --- |
| **variable** | \(x\) | `x` |
| **abstraction** (fonction anonyme) | \(\lambda x.\, M\) | `\|x\| M` |
| **application** | \(M\ N\) | `M(N)` |

Pas de nombres, pas de booléens, pas de boucles, pas de variables mutables. Et pourtant, ce langage est **Turing-complet** : tout ce qu'un ordinateur peut calculer s'y exprime. Les closures de Rust, les `lambda` de Python et les fonctions fléchées de JavaScript en sont les héritières directes.

Conventions : l'application est associative à gauche (\(M\,N\,P = (M\,N)\,P\)) et le corps d'une abstraction s'étend le plus loin possible à droite (\(\lambda x.\, x\, y = \lambda x.\,(x\, y)\)). Une fonction à plusieurs arguments est **curryfiée** (module 1) : \(\lambda x.\, \lambda y.\, x\).

### 1.1 Calculer, c'est réduire

La seule règle de calcul est la **β-réduction** : appliquer une fonction, c'est remplacer son paramètre par l'argument dans le corps.

\[
(\lambda x.\, M)\ N \;\longrightarrow_\beta\; M[x := N]
\]

Exemple : \((\lambda x.\, \lambda y.\, x)\ a\ b \to (\lambda y.\, a)\ b \to a\). Un terme qui ne contient plus aucun **redex** (une application d'une abstraction) est en **forme normale** : c'est le résultat.

### 1.2 Le piège : la capture de variable

Une variable est **liée** si elle est sous un \(\lambda\) qui la déclare, **libre** sinon. Le nom d'une variable liée n'a pas d'importance : \(\lambda x.\, x\) et \(\lambda z.\, z\) sont la même fonction. Renommer une variable liée s'appelle l'**α-conversion**.

La substitution naïve est fausse. Calculons \((\lambda x.\, \lambda y.\, x)\ y\) : on attend « la fonction constante qui renvoie le \(y\) **extérieur** ». Remplacer bêtement \(x\) par \(y\) donne \(\lambda y.\, y\), la fonction **identité** : le \(y\) libre a été **capturé** par le \(\lambda y\). Il faut d'abord renommer : \(\lambda y_1.\, y\). C'est le même problème que le masquage (*shadowing*) d'une variable dans un langage de programmation, et la raison pour laquelle les closures capturent leur **environnement**, pas des noms.

## 2. Un interpréteur de λ-calcul en Rust

Le λ-calcul est un **type somme** récursif (module 3 et 4), et la réduction un `match` :

```rust
use std::collections::HashSet;
use std::fmt;

#[derive(Clone, Debug, PartialEq)]
enum T {
    Var(String),
    Abs(String, Box<T>),
    App(Box<T>, Box<T>),
}
use T::*;

fn var(x: &str) -> T { Var(x.into()) }
fn abs(x: &str, c: T) -> T { Abs(x.into(), Box::new(c)) }
fn app(f: T, a: T) -> T { App(Box::new(f), Box::new(a)) }

impl fmt::Display for T {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            Var(x) => write!(f, "{x}"),
            Abs(x, c) => write!(f, "λ{x}.{c}"),
            App(g, a) => {
                let g_s = if matches!(**g, Abs(..)) { format!("({g})") } else { g.to_string() };
                let a_s = if matches!(**a, Var(_)) { a.to_string() } else { format!("({a})") };
                write!(f, "{g_s} {a_s}")
            }
        }
    }
}

fn libres(t: &T) -> HashSet<String> {
    match t {
        Var(x) => HashSet::from([x.clone()]),
        Abs(x, c) => {
            let mut s = libres(c);
            s.remove(x);
            s
        }
        App(g, a) => &libres(g) | &libres(a),
    }
}

fn frais(base: &str, interdits: &HashSet<String>) -> String {
    (1..).map(|i| format!("{base}{i}")).find(|n| !interdits.contains(n)).unwrap()
}

/// t[x := s], en évitant la capture de variable
fn subst(t: &T, x: &str, s: &T) -> T {
    match t {
        Var(y) => if y == x { s.clone() } else { t.clone() },
        App(g, a) => app(subst(g, x, s), subst(a, x, s)),
        Abs(y, c) => {
            if y == x {
                return t.clone();                        // x est masquée ici : rien à remplacer
            }
            if libres(s).contains(y) {                   // capture ! α-conversion de y
                let mut interdits = &libres(s) | &libres(c);
                interdits.insert(x.to_string());
                let z = frais(y, &interdits);
                let c2 = subst(c, y, &Var(z.clone()));
                abs(&z, subst(&c2, x, s))
            } else {
                abs(y, subst(c, x, s))
            }
        }
    }
}

/// Un pas de réduction en ordre NORMAL : le redex le plus à gauche, le plus externe
fn pas(t: &T) -> Option<T> {
    match t {
        App(g, a) => match &**g {
            Abs(x, c) => Some(subst(c, x, a)),           // β-réduction
            _ => pas(g)
                .map(|g2| app(g2, (**a).clone()))
                .or_else(|| pas(a).map(|a2| app((**g).clone(), a2))),
        },
        Abs(x, c) => pas(c).map(|c2| abs(x, c2)),
        Var(_) => None,
    }
}

/// Réduit jusqu'à la forme normale, avec un « carburant » maximal (le calcul peut ne jamais finir)
fn normaliser(mut t: T, carburant: usize) -> Option<(T, usize)> {
    for n in 0..carburant {
        match pas(&t) {
            Some(t2) => t = t2,
            None => return Some((t, n)),
        }
    }
    None
}

fn main() {
    let id = abs("x", var("x"));
    println!("{}", app(id.clone(), var("y")));                     // (λx.x) y
    println!("{}", normaliser(app(id, var("y")), 10).unwrap().0);  // y
    let k = abs("x", abs("y", var("x")));
    println!("{}", normaliser(app(k, var("y")), 10).unwrap().0);   // λy1.y : capture évitée
}
```

`normaliser` renvoie une `Option` : certains termes n'ont **pas** de forme normale, et aucun algorithme ne peut décider à l'avance lesquels (c'est le problème de l'arrêt, version λ-calcul). Le carburant est notre garde-fou.

## 3. Tout encoder avec des fonctions

Sans nombres ni booléens, il faut les **représenter** par des fonctions : c'est l'**encodage de Church**.

- **Booléens** : un booléen **choisit** entre deux branches. \(\mathsf{vrai} = \lambda t.\, \lambda f.\, t\), \(\mathsf{faux} = \lambda t.\, \lambda f.\, f\), et \(\mathsf{si} = \lambda b.\, \lambda a.\, \lambda s.\, b\ a\ s\).
- **Entiers** : l'entier \(n\) **applique** une fonction \(n\) fois. \(\underline{0} = \lambda f.\, \lambda x.\, x\), \(\underline{2} = \lambda f.\, \lambda x.\, f\,(f\, x)\).
- **Addition** : \(m + n\) applique \(f\) \(n\) fois, puis \(m\) fois : \(\mathsf{plus} = \lambda m.\, \lambda n.\, \lambda f.\, \lambda x.\, m\, f\, (n\, f\, x)\).
- **Multiplication** : composer : \(\mathsf{fois} = \lambda m.\, \lambda n.\, \lambda f.\, m\,(n\, f)\).

```rust
// (suite : on réutilise l'interpréteur ci-dessus)
fn church(n: usize) -> T {
    let mut corps = var("x");
    for _ in 0..n {
        corps = app(var("f"), corps);
    }
    abs("f", abs("x", corps))                                     // λf.λx.f (f (… x))
}

fn main() {
    let plus = abs("m", abs("n", abs("f", abs("x",
        app(app(var("m"), var("f")), app(app(var("n"), var("f")), var("x")))))));
    let fois = abs("m", abs("n", abs("f", app(var("m"), app(var("n"), var("f"))))));

    let (r, nb) = normaliser(app(app(plus, church(2)), church(3)), 100).unwrap();
    println!("2 + 3 = {r}  ({nb} réductions)");
    println!("{}", r == church(5));
    let (r, _) = normaliser(app(app(fois, church(2)), church(3)), 100).unwrap();
    println!("2 × 3 = 6 : {}", r == church(6));

    let vrai = abs("t", abs("f", var("t")));
    let faux = abs("t", abs("f", var("f")));
    let si = abs("b", abs("a", abs("s", app(app(var("b"), var("a")), var("s")))));
    println!("{}", normaliser(app(app(app(si.clone(), vrai), var("oui")), var("non")), 20).unwrap().0);
    println!("{}", normaliser(app(app(app(si, faux), var("oui")), var("non")), 20).unwrap().0);
}
// 2 + 3 = λf.λx.f (f (f (f (f x))))  (6 réductions)
// true
// 2 × 3 = 6 : true
// oui
// non
```

L'idée « une donnée est ce qu'on peut en faire » a une descendance très concrète : le **pattern visitor**, les fonctions `fold` (un entier de Church **est** son propre `fold`, module 2), ou `Option::map_or(défaut, f)`, qui est exactement un booléen de Church enrichi.

### 3.1 La récursion sans nom : le combinateur Y

Le λ-calcul n'a pas de fonctions nommées : comment écrire une fonction récursive ? Avec un **combinateur de point fixe**, \(Y = \lambda f.\, (\lambda x.\, f\,(x\, x))\,(\lambda x.\, f\,(x\, x))\), qui vérifie \(Y\, g =_\beta g\,(Y\, g)\) : \(Y\, g\) se « recopie » en argument de \(g\), ce qui donne à \(g\) un moyen de s'appeler. C'est la clé de la Turing-complétude. La société de capital-risque **Y Combinator** tient son nom de ce terme.

## 4. L'ordre d'évaluation compte

Un terme peut contenir plusieurs redex : lequel réduire d'abord ?

- **Ordre normal** : le plus à gauche, le plus **externe** d'abord. On applique la fonction **avant** d'évaluer l'argument : c'est l'évaluation **paresseuse** (Haskell).
- **Ordre applicatif** : on évalue d'abord les **arguments**, puis on applique : c'est l'évaluation **stricte** (Rust, Python, OCaml, Java).

Le **théorème de Church-Rosser** (1936) garantit que si deux stratégies aboutissent, elles aboutissent à la **même** forme normale (la réduction est **confluente**). Mais l'une peut aboutir quand l'autre tourne indéfiniment. Le terme \(\Omega = (\lambda x.\, x\, x)(\lambda x.\, x\, x)\) se réduit en lui-même, à l'infini. Et \((\lambda x.\, y)\ \Omega\) ?

```rust
// (suite : on réutilise l'interpréteur ci-dessus)
/// Un pas en ordre APPLICATIF : on réduit d'abord les arguments (comme Rust)
fn pas_applicatif(t: &T) -> Option<T> {
    match t {
        App(g, a) => pas_applicatif(g)
            .map(|g2| app(g2, (**a).clone()))
            .or_else(|| pas_applicatif(a).map(|a2| app((**g).clone(), a2)))
            .or_else(|| match &**g {
                Abs(x, c) => Some(subst(c, x, a)),
                _ => None,
            }),
        Abs(x, c) => pas_applicatif(c).map(|c2| abs(x, c2)),
        Var(_) => None,
    }
}

fn main() {
    let delta = abs("x", app(var("x"), var("x")));
    let omega = app(delta.clone(), delta);
    println!("Ω se réduit en Ω : {}", pas(&omega).unwrap() == omega);

    let t = app(abs("x", var("y")), omega);                       // (λx.y) Ω
    println!("ordre normal : {:?}", normaliser(t.clone(), 1000).map(|(r, n)| (r.to_string(), n)));
    let (mut u, mut n) = (t, 0);
    while let Some(u2) = pas_applicatif(&u) {
        u = u2;
        n += 1;
        if n == 1000 {
            break;
        }
    }
    println!("ordre applicatif : toujours pas fini après {n} pas");
}
// Ω se réduit en Ω : true
// ordre normal : Some(("y", 1))
// ordre applicatif : toujours pas fini après 1000 pas
```

L'ordre normal **jette** l'argument sans l'évaluer et trouve \(y\) en un pas ; l'ordre applicatif s'acharne à évaluer \(\Omega\), qui ne sert à rien. Un autre théorème (de **standardisation**) affirme que l'ordre normal trouve **toujours** la forme normale quand elle existe.

C'est exactement la différence entre `Option::unwrap_or(calcul_couteux())` (l'argument est évalué **avant** l'appel, même s'il ne sert pas) et `unwrap_or_else(|| calcul_couteux())`, où la closure **retarde** le calcul (module 3). Une closure sans argument est la façon de simuler l'ordre normal dans un langage strict, et les itérateurs paresseux (module 2) généralisent l'idée.

::: quiz Quiz 13.1 — Réduire à la main
À quoi se réduit \((\lambda x.\, x\, x)\,(\lambda y.\, y)\) ?
- [ ] \(\lambda y.\, y\ \lambda y.\, y\), qui ne se réduit plus
- [x] \(\lambda y.\, y\), en deux β-réductions
- [ ] Il diverge comme \(\Omega\)
- [ ] \(x\, x\)
> On remplace \(x\) par \(\lambda y.\, y\) : \((\lambda y.\, y)\,(\lambda y.\, y)\). L'identité appliquée à l'identité donne l'identité : \(\lambda y.\, y\). L'auto-application \(x\, x\) ne diverge que si on l'applique à elle-même (\(\Omega\)).
:::

## 5. Les types : interdire les programmes absurdes

Dans le λ-calcul pur, on peut appliquer n'importe quoi à n'importe quoi, même un booléen à un entier. Church introduit en 1940 le **λ-calcul simplement typé** : chaque variable a un type, et les types se construisent à partir de types de base et de la **flèche** \(A \to B\).

\[
\frac{\Gamma, x : A \vdash M : B}{\Gamma \vdash \lambda x{:}A.\, M : A \to B}
\qquad
\frac{\Gamma \vdash M : A \to B \quad \Gamma \vdash N : A}{\Gamma \vdash M\, N : B}
\]

La première règle se lit : « si, en supposant \(x : A\), le corps \(M\) a le type \(B\), alors la fonction a le type \(A \to B\) ». La seconde : « on ne peut appliquer une fonction de \(A\) vers \(B\) qu'à un argument de type \(A\) ». Écrire un vérificateur de types, c'est traduire ces règles en `match` :

```rust
use std::collections::HashMap;

#[derive(Clone, Debug, PartialEq)]
enum Ty {
    Bool,
    Fleche(Box<Ty>, Box<Ty>),
}

#[derive(Clone, Debug)]
enum E {
    Var(&'static str),
    Vrai,
    Faux,
    Si(Box<E>, Box<E>, Box<E>),
    Abs(&'static str, Ty, Box<E>),
    App(Box<E>, Box<E>),
}

fn typer(e: &E, ctx: &HashMap<&'static str, Ty>) -> Result<Ty, String> {
    match e {
        E::Vrai | E::Faux => Ok(Ty::Bool),
        E::Var(x) => ctx.get(x).cloned().ok_or(format!("variable inconnue : {x}")),
        E::Si(c, a, b) => {
            if typer(c, ctx)? != Ty::Bool {
                return Err("la condition doit être un Bool".into());
            }
            let (ta, tb) = (typer(a, ctx)?, typer(b, ctx)?);
            if ta == tb { Ok(ta) } else { Err(format!("branches de types différents : {ta:?} / {tb:?}")) }
        }
        E::Abs(x, t, corps) => {
            let mut ctx2 = ctx.clone();
            ctx2.insert(x, t.clone());                        // on suppose x : t…
            let tc = typer(corps, &ctx2)?;                    // …et on type le corps
            Ok(Ty::Fleche(Box::new(t.clone()), Box::new(tc)))
        }
        E::App(f, a) => {
            let (tf, ta) = (typer(f, ctx)?, typer(a, ctx)?);
            match tf {
                Ty::Fleche(dom, img) if *dom == ta => Ok(*img),
                Ty::Fleche(dom, _) => Err(format!("argument de type {dom:?} attendu, {ta:?} reçu")),
                autre => Err(format!("{autre:?} n'est pas une fonction")),
            }
        }
    }
}

fn main() {
    use E::*;
    fn b<X>(x: X) -> Box<X> {
        Box::new(x)
    }
    let ctx = HashMap::new();
    let non = Abs("x", Ty::Bool, b(Si(b(Var("x")), b(Faux), b(Vrai))));
    println!("{:?}", typer(&non, &ctx));
    println!("{:?}", typer(&App(b(non.clone()), b(Vrai)), &ctx));
    println!("{:?}", typer(&App(b(Vrai), b(Faux)), &ctx));
    println!("{:?}", typer(&App(b(non), b(Abs("y", Ty::Bool, b(Var("y"))))), &ctx));
    let auto = Abs("x", Ty::Fleche(b(Ty::Bool), b(Ty::Bool)), b(App(b(Var("x")), b(Var("x")))));
    println!("{:?}", typer(&auto, &ctx));
}
// Ok(Fleche(Bool, Bool))                                    non : Bool → Bool
// Ok(Bool)                                                  non vrai : Bool
// Err("Bool n'est pas une fonction")                        vrai faux : absurde
// Err("argument de type Bool attendu, Fleche(Bool, Bool) reçu")
// Err("argument de type Bool attendu, Fleche(Bool, Bool) reçu")   λx. x x : intypable
```

Le dernier terme est l'**auto-application** \(\lambda x.\, x\, x\), le cœur de \(\Omega\) et du combinateur \(Y\). Quel que soit le type \(A\) choisi pour \(x\), il faudrait \(A = A \to B\), un type **infini** : il n'est pas typable. Ce n'est pas un hasard : le λ-calcul simplement typé est **fortement normalisant**, tout programme bien typé termine. Le prix : il n'est plus Turing-complet. Les vrais langages réintroduisent la récursion **explicitement** (`fn` nommées en Rust, `let rec` en OCaml), en connaissance de cause.

::: info Inférer les types : Hindley-Milner
Ici, on annote le type de chaque paramètre. OCaml et Haskell **devinent** presque tous les types grâce à l'algorithme de **Hindley-Milner** (Hindley 1969, Milner 1978) : il pose des équations entre types inconnus et les résout par **unification**. Rust utilise une inférence de cette famille **à l'intérieur** des fonctions (`let v = Vec::new(); v.push(1u8);` suffit à fixer `Vec<u8>`), mais exige des signatures explicites pour les fonctions : un choix de lisibilité et de messages d'erreur locaux.
:::

::: quiz Quiz 13.2 — Paresse et stratégie
Pourquoi `opt.unwrap_or(lire_fichier())` lit-il le fichier même quand `opt` vaut `Some(_)` ?
- [ ] C'est un bug de la bibliothèque standard
- [x] Rust évalue les arguments **avant** l'appel (ordre applicatif) ; `unwrap_or_else(|| lire_fichier())` retarde le calcul dans une closure
- [ ] Parce que `unwrap_or` est une macro
- [ ] Parce que `Some` force l'évaluation
> En stratégie stricte, l'argument est calculé avant d'entrer dans la fonction, qu'il serve ou non. Emballer le calcul dans une closure sans argument (un *thunk*) simule l'ordre normal. Clippy signale d'ailleurs ce cas (`or_fun_call`).
:::

## 6. Curry-Howard : les programmes sont des preuves

Regardons les types sous un autre angle. Le type \(A \to B\) ressemble à l'implication « \(A \Rightarrow B\) », et la règle d'application ressemble au **modus ponens** : de \(A \Rightarrow B\) et de \(A\), déduire \(B\). Ce n'est pas une coïncidence. Haskell Curry (1934, 1958) puis William Howard (1969) ont établi une correspondance exacte entre la **logique** et les **types** :

| Logique | Types (Rust) |
| --- | --- |
| proposition \(A\) | type `A` |
| **preuve** de \(A\) | **valeur** (programme) de type `A` |
| \(A \Rightarrow B\) | fonction `impl Fn(A) -> B` |
| \(A \land B\) | paire `(A, B)` |
| \(A \lor B\) | type somme `enum Ou<A, B> { Gauche(A), Droite(B) }` |
| vrai | `()`, qui a une valeur |
| faux | un `enum` **vide**, qui n'a aucune valeur |
| \(\lnot A\) | `impl Fn(A) -> Faux` |

Prouver une proposition, c'est **écrire un programme** du type correspondant (sans tricher avec `panic!`, `unreachable!` ni boucle infinie). Le compilateur devient un **vérificateur de preuves**.

```rust
#![allow(dead_code)]                // certaines preuves n'ont jamais besoin d'être « exécutées »

enum Faux {}                        // aucune valeur : la proposition fausse
enum Ou<A, B> {
    Gauche(A),
    Droite(B),
}

// A, (A ⇒ B) ⊢ B : le modus ponens est… l'application de fonction
fn modus_ponens<A, B>(a: A, f: impl FnOnce(A) -> B) -> B {
    f(a)
}

// A ∧ B ⇒ B ∧ A
fn et_commute<A, B>((a, b): (A, B)) -> (B, A) {
    (b, a)
}

// A ∨ B ⇒ B ∨ A : on raisonne par cas, avec match
fn ou_commute<A, B>(p: Ou<A, B>) -> Ou<B, A> {
    match p {
        Ou::Gauche(a) => Ou::Droite(a),
        Ou::Droite(b) => Ou::Gauche(b),
    }
}

// (A ⇒ B) ⇒ (B ⇒ C) ⇒ (A ⇒ C) : la transitivité est la composition
fn syllogisme<A, B, C>(f: impl Fn(A) -> B, g: impl Fn(B) -> C) -> impl Fn(A) -> C {
    move |a| g(f(a))
}

// Faux ⇒ A : « du faux, on déduit n'importe quoi » (ex falso quodlibet)
fn ex_falso<A>(absurde: Faux) -> A {
    match absurde {}                // aucun cas à traiter : il n'existe aucune valeur de Faux
}

// (A ⇒ B) ⇒ (¬B ⇒ ¬A) : la contraposée
fn contraposee<A, B>(f: impl Fn(A) -> B, non_b: impl Fn(B) -> Faux) -> impl Fn(A) -> Faux {
    move |a| non_b(f(a))
}

fn main() {
    println!("{}", modus_ponens(20, |x| x + 1));                  // 21
    println!("{:?}", et_commute(("preuve de A", 42)));            // (42, "preuve de A")
    let h = syllogisme(|x: i32| x * 2, |y: i32| format!("<{y}>"));
    println!("{}", h(21));                                        // <42>
    if let Ou::Droite(v) = ou_commute::<i32, &str>(Ou::Gauche(1)) {
        println!("Droite({v})");                                  // Droite(1)
    }
}
```

Essaie maintenant d'écrire `fn magie<A, B>(a: A) -> B` : c'est impossible sans `panic!` ou boucle infinie, parce que « \(A \Rightarrow B\) pour tous \(A\) et \(B\) » est **faux**. De même, le **tiers exclu** \(A \lor \lnot A\) n'a pas de programme générique : la logique de Curry-Howard est la logique **intuitionniste**, où prouver « il existe » exige de **construire** un témoin.

::: why À quoi ça sert, concrètement ?
Les **assistants de preuve** (Rocq, anciennement Coq ; Lean ; Agda ; Isabelle) poussent l'idée au bout avec des types qui peuvent dépendre de **valeurs** : « une liste de longueur \(n\) », « un entier premier ». On y a prouvé le théorème des quatre couleurs (2005), construit le compilateur C **CompCert**, dont la correction est prouvée, et formalisé de grandes parties des mathématiques (bibliothèque **mathlib** de Lean). Plus près de toi : chaque fois que Rust refuse un programme (emprunt, types, `Send`), il **réfute** une « preuve » de sûreté mémoire. Et l'IA s'y met : des modèles de langage génèrent aujourd'hui des preuves en Lean, que le vérificateur de types contrôle, ce qui élimine les hallucinations par construction.
:::

::: quiz Quiz 13.3 — Lire un type comme une proposition
Que « prouve » la fonction `fn f<A, B, C>(g: impl Fn(A, B) -> C) -> impl Fn(A) -> Box<dyn Fn(B) -> C>` (si on parvient à l'écrire) ?
- [ ] \((A \lor B) \Rightarrow C\)
- [x] \(((A \land B) \Rightarrow C) \Rightarrow (A \Rightarrow (B \Rightarrow C))\) : c'est la **curryfication**
- [ ] \(A \Rightarrow B \Rightarrow C\) sans hypothèse
- [ ] Rien, car elle renvoie une `Box`
> Une fonction de deux arguments est une preuve de \((A \land B) \Rightarrow C\) ; la transformer en fonction qui prend \(A\) puis \(B\) (module 1) prouve l'équivalence logique bien connue entre \((A \land B) \Rightarrow C\) et \(A \Rightarrow (B \Rightarrow C)\). Les contraintes de Rust (le `Box`, et `A: Clone` pour pouvoir réutiliser `a`, voir l'exercice 2) ne changent pas la proposition, seulement la façon de gérer la mémoire.
:::

::: info λ Côté Haskell
Haskell exprime les entiers de Church **typés** grâce au polymorphisme de rang supérieur, et la correspondance de Curry-Howard s'y lit directement dans les signatures.

```haskell
{-# LANGUAGE RankNTypes #-}
type Church = forall a. (a -> a) -> a -> a

deux, trois :: Church
deux f = f . f
trois f = f . f . f

plus, fois :: Church -> Church -> Church
plus m n f = m f . n f
fois m n f = m (n f)

versInt :: Church -> Int
versInt n = n (+ 1) 0

-- Curry-Howard : (A ∧ B ⇒ C) ⇒ (A ⇒ B ⇒ C), c'est la fonction curry de la bibliothèque standard
preuve :: ((a, b) -> c) -> a -> b -> c
preuve = curry

main :: IO ()
main = do
  print (versInt (plus deux trois), versInt (fois deux trois))   -- (5,6)
  print (preuve fst 'A' 'B')                                      -- 'A'
```
:::

::: exo Exercice 1 — Le successeur
Le successeur s'écrit \(\mathsf{succ} = \lambda n.\, \lambda f.\, \lambda x.\, f\,(n\, f\, x)\). Réduis \(\mathsf{succ}\ \underline{1}\) à la main, puis vérifie avec l'interpréteur.
?? Voir la solution
\(\mathsf{succ}\ \underline 1 \to \lambda f.\, \lambda x.\, f\,(\underline 1\, f\, x)\), puis \(\underline 1\, f = (\lambda f.\, \lambda x.\, f\, x)\, f \to \lambda x.\, f\, x\), appliqué à \(x\) : \(f\, x\). Résultat : \(\lambda f.\, \lambda x.\, f\,(f\, x) = \underline 2\), en 3 réductions.
```rust
// (suite : on réutilise l'interpréteur ci-dessus)
fn main() {
    let un = abs("f", abs("x", app(var("f"), var("x"))));
    let succ = abs("n", abs("f", abs("x", app(var("f"), app(app(var("n"), var("f")), var("x"))))));
    let (r, nb) = normaliser(app(succ, un), 20).unwrap();
    println!("{r}  en {nb} réductions");    // λf.λx.f (f x)  en 3 réductions
}
```
:::

::: exo Exercice 2 — Prouver la curryfication dans les deux sens
Écris en Rust les preuves de \(((A \land B) \Rightarrow C) \Rightarrow (A \Rightarrow (B \Rightarrow C))\) et de la réciproque. Pourquoi faut-il `A: Clone` dans le premier sens ?
?? Voir la solution
```rust
fn curry<A: Clone + 'static, B, C>(
    g: impl Fn((A, B)) -> C + Clone + 'static,
) -> impl Fn(A) -> Box<dyn Fn(B) -> C> {
    move |a: A| {
        let g = g.clone();
        Box::new(move |b: B| g((a.clone(), b)))
    }
}

fn uncurry<A, B, C, F: Fn(B) -> C>(f: impl Fn(A) -> F) -> impl Fn((A, B)) -> C {
    move |(a, b)| f(a)(b)
}

fn main() {
    let somme = |(a, b): (i32, i32)| a + b;
    println!("{}", curry(somme)(2)(40));                    // 42
    let concat = |a: String| move |b: &str| format!("{a}{b}");
    println!("{}", uncurry(concat)(("Rust".to_string(), "acé")));   // Rustacé
}
```
Logiquement, une hypothèse peut servir **plusieurs fois**. En Rust, une valeur est **déplacée** quand on l'utilise : la fonction renvoyée par `curry(g)(a)` peut être appelée plusieurs fois, et chaque appel a besoin de **son** `a`, d'où `clone`. C'est la trace d'une autre logique, la **logique linéaire** (Girard, 1987), où chaque hypothèse ne s'utilise qu'une fois, et qui a inspiré les systèmes de types à *ownership* comme celui de Rust.
:::

::: culture Culture & histoire
- **1928-1936** — Le *problème de la décision* de Hilbert pousse à définir le « calcul » : Alonzo Church crée le **λ-calcul** (1932-1936), Alan Turing ses **machines** (1936) ; Turing prouve que les deux modèles calculent les mêmes fonctions : c'est la **thèse de Church-Turing**.
- **1936** — Church et Rosser prouvent la **confluence** ; **1940** — Church introduit le λ-calcul **simplement typé**.
- **1958** — John McCarthy crée **LISP**, inspiré du λ-calcul (le mot-clé `lambda` vient de là) ; **1964-1966** — Peter Landin montre comment compiler un langage via le λ-calcul (machine SECD, ISWIM).
- **1969** — William Howard rédige le manuscrit de la correspondance (publié en **1980**) ; **1972** — Nicolaas de Bruijn invente les **indices de de Bruijn** (des variables sans noms, plus de capture) pour son assistant de preuve **Automath**.
- **1978** — Robin Milner : inférence de types de **ML** ; **1987** — Jean-Yves Girard, la **logique linéaire** ; **1989** — premières versions de **Coq** (Inria), renommé **Rocq** en 2025 ; **2013** — **Lean** (Microsoft Research), puis Lean 4 (2021).
- Ressources : [Stanford Encyclopedia of Philosophy — The Lambda Calculus](https://plato.stanford.edu/entries/lambda-calculus/) · [Philip Wadler, Propositions as Types (PDF)](https://homepages.inf.ed.ac.uk/wadler/papers/propositions-as-types/propositions-as-types.pdf) · [Benjamin Pierce, Types and Programming Languages](https://www.cis.upenn.edu/~bcpierce/tapl/) · [Lean : Natural Number Game](https://adam.math.hhu.de/#/g/leanprover-community/nng4)
:::

## Synthèse

::: note À retenir
- **λ-calcul** : variables, abstractions \(\lambda x.\, M\), applications \(M\,N\) ; un seul calcul, la **β-réduction** \((\lambda x.\, M)\,N \to M[x := N]\), avec **α-conversion** pour éviter la capture.
- Données encodées par des fonctions (**Church**) : un booléen choisit, un entier itère ; récursion par le combinateur \(Y\).
- **Ordre normal** (paresseux) : trouve la forme normale si elle existe ; **ordre applicatif** (strict, Rust) : peut diverger inutilement → closures et itérateurs pour retarder.
- **Typage simple** : règles d'abstraction et d'application → vérificateur en `match` ; l'auto-application est intypable, tout terme typé termine. Inférence : **Hindley-Milner**.
- **Curry-Howard** : propositions = types, preuves = programmes ; \(\Rightarrow\) = fonction, \(\land\) = paire, \(\lor\) = `enum`, faux = type vide ; logique **intuitionniste** ; assistants de preuve (Rocq, Lean).
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/12-foncteurs-monades|Module 12 — Foncteurs, applicatifs et monades : le motif commun]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/14-examen|Examen final — Programmation fonctionnelle en Rust]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Revoir et approfondir** : [[Cours/prog-fonctionnelle/md/1-fonctions-closures|Module 1 — Fonctions de première classe et closures]] · [[Cours/combinatoire-complexite/md/2-complexite-calculatoire|Complexité calculatoire — P, NP, réductions et limites du calcul]] · [[Cours/mathematiques/md/module-0-fondations|Module 0 — Fondations]]
