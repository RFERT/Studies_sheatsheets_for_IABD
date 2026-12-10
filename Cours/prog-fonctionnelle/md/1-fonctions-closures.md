---
title: Module 1 — Fonctions de première classe et closures
subtitle: Passer des fonctions en argument, en renvoyer, les composer, et comprendre enfin ce que signifient Fn, FnMut, FnOnce et move.
domains: DATA, BIG DATA, IA
tags: fonction de première classe, ordre supérieur, pointeur de fonction, closure, capture, Fn, FnMut, FnOnce, move, impl Trait, dyn, Box, composition, curryfication, application partielle, mémoïsation
niveau: Intermédiaire
duree: 75 min
objectifs: Utiliser une fonction comme **valeur** (`fn`, chemins de méthodes comme `str::len`) ; écrire des **fonctions d'ordre supérieur** ; prédire ce qu'une closure **capture** et le trait qu'elle implémente (**Fn / FnMut / FnOnce**) ; choisir entre **générique**, `impl Fn`, `&dyn Fn` et `Box<dyn Fn>` ; **renvoyer** des closures (et savoir pourquoi `move` est obligatoire) ; **composer**, **curryfier** et **mémoïser**.
---

## 1. Une fonction est une valeur

En PF, une fonction se manipule comme un nombre ou une chaîne : on la range dans une variable, on la passe en
argument, on la renvoie. En Rust, le type d'un **pointeur de fonction** s'écrit `fn(Paramètres) -> Retour`.

```rust
fn doubler(x: i32) -> i32 { x * 2 }
fn carre(x: i32) -> i32 { x * x }

// Fonction d'ORDRE SUPÉRIEUR : elle reçoit une fonction en paramètre
fn appliquer_deux_fois(f: fn(i32) -> i32, x: i32) -> i32 {
    f(f(x))
}

fn main() {
    let g: fn(i32) -> i32 = doubler;          // une fonction rangée dans une variable
    println!("{}", g(5));                       // 10
    println!("{}", appliquer_deux_fois(carre, 3));  // 81

    // Une table de fonctions (dispatch) : très utile pour des menus ou des opérations nommées
    let operations: [(&str, fn(i32) -> i32); 2] = [("double", doubler), ("carré", carre)];
    for (nom, op) in operations {
        println!("{nom}(7) = {}", op(7));       // double(7) = 14, carré(7) = 49
    }
}
```

::: def Fonction d'ordre supérieur
Fonction qui **prend une fonction en paramètre** ou qui **renvoie une fonction**. `map`, `filter`, `fold`,
`sort_by_key`, `unwrap_or_else` en sont : la bibliothèque standard de Rust en est remplie.
:::

### Les chemins de fonctions et de méthodes

Pas besoin d'écrire une closure quand une fonction existante fait déjà le travail :

```rust
fn main() {
    let mots = vec!["rust", "est", "fonctionnel"];
    let longueurs: Vec<usize> = mots.iter().map(|m| m.len()).collect();   // closure
    let longueurs2: Vec<usize> = mots.iter().copied().map(str::len).collect();  // chemin de méthode
    let possedes: Vec<String> = mots.iter().copied().map(String::from).collect();
    let options: Vec<Option<i32>> = vec![1, 2].into_iter().map(Some).collect();  // Some est une fonction !
    let absolus: Vec<i32> = vec![-3, 4, -5].into_iter().map(i32::abs).collect();
    println!("{longueurs:?} {longueurs2:?} {possedes:?} {options:?} {absolus:?}");
    // [4, 3, 11] [4, 3, 11] ["rust", "est", "fonctionnel"] [Some(1), Some(2)] [3, 4, 5]
}
```

::: tip Les constructeurs sont des fonctions
`Some`, `Ok`, `Err` et les variantes « tuple » de tes propres enums (`Forme::Cercle`) sont utilisables comme des
fonctions : `.map(Some)`, `.map(Forme::Cercle)`. C'est un héritage direct de ML.
:::

## 2. Les closures : des fonctions qui se souviennent

Une **closure** (fermeture) est une fonction anonyme qui peut **capturer** des variables de son environnement.

```rust
fn main() {
    let tva = 0.20;
    let ttc = |ht: f64| ht * (1.0 + tva);       // capture `tva`
    let ajoute = |a, b| a + b;                   // types inférés à la première utilisation
    let bloc = |x: i32| -> i32 {                 // forme longue : types et bloc explicites
        let y = x * 3;
        y + 1
    };
    println!("{} {} {}", ttc(100.0), ajoute(2, 3), bloc(4));   // 120 5 13
}
```

| Fonction `fn` | Closure |
|---|---|
| `fn ttc(ht: f64) -> f64 { … }` | `\|ht\| ht * 1.2` |
| types des paramètres **obligatoires** | types **inférés** (une fois pour toutes) |
| ne capture **rien** de son environnement | capture des variables locales |
| un nom, utilisable partout dans le module | une valeur, dans une variable |

::: warn Une closure n'a qu'un seul type
Les types d'une closure sont inférés à son **premier** usage, puis figés :
`let id = |x| x; id(1); id("a");` → erreur **E0308** (*expected integer, found &str*). Chaque closure a d'ailleurs
son propre type anonyme, unique : deux closures au code identique ont deux types différents.
:::

### Ce que capture une closure

Rust capture **le moins possible** : par référence si le corps lit, par référence mutable s'il modifie, par
valeur s'il consomme. Le mot-clé `move` force la capture **par valeur** (copie pour les types `Copy`).
Explore les six cas typiques :

::: viz closure Choisis une closure : capture, trait le plus précis et ce qu'on peut en faire
:::

::: theorem Hiérarchie des traits de closures
\[ \texttt{Fn} \subset \texttt{FnMut} \subset \texttt{FnOnce} \]
- **`FnOnce`** : appelable **au moins une fois** (toute closure l'est). Peut consommer ses captures.
- **`FnMut`** : appelable plusieurs fois, peut **modifier** ses captures (doit être déclarée `let mut`).
- **`Fn`** : appelable plusieurs fois, **sans rien modifier** (peut être appelée en parallèle).

Le trait dépend de ce que fait le **corps**, pas de `move`. `move` décide **comment** on capture,
le corps décide ce qu'on **fait** des captures.
:::

::: quiz Quiz 1.1
`let v = vec![1, 2, 3]; let f = move || v.len();` — quel est le trait le plus précis de `f` ?
- [ ] `FnOnce` uniquement, à cause de `move`
- [ ] `FnMut`
- [x] `Fn`
- [ ] Aucun : `v` n'est pas `Copy`, ça ne compile pas
> `move` déplace `v` **dans** la closure (au moment de sa création), mais le corps ne fait que **lire** `v` via `len()`. La closure peut donc être appelée autant de fois qu'on veut sans rien modifier : `Fn`. En revanche, `v` n'est plus utilisable à l'extérieur après la création de `f` (E0382).
:::

## 3. Accepter une fonction en paramètre : quatre écritures

```rust
// 1. Générique avec borne de trait (dispatch statique, le plus courant)
fn appliquer<F: Fn(i32) -> i32>(f: F, x: i32) -> i32 { f(x) }

// 2. `impl Trait` en argument : même chose, syntaxe plus courte
fn appliquer2(f: impl Fn(i32) -> i32, x: i32) -> i32 { f(x) }

// 3. Référence vers un objet trait (dispatch dynamique, pas de monomorphisation)
fn appliquer3(f: &dyn Fn(i32) -> i32, x: i32) -> i32 { f(x) }

// 4. Pointeur de fonction : n'accepte que les fonctions et les closures SANS capture
fn appliquer4(f: fn(i32) -> i32, x: i32) -> i32 { f(x) }

fn main() {
    let decalage = 10;
    let plus = |x| x + decalage;            // capture `decalage`
    println!("{} {} {}", appliquer(plus, 1), appliquer2(plus, 2), appliquer3(&plus, 3)); // 11 12 13
    println!("{}", appliquer4(|x| x * 2, 4));   // 8 : closure sans capture → convertible en fn
    // appliquer4(plus, 5);                     // ✗ E0308 : une closure qui capture n'est pas un `fn`
}
```

| Écriture | Accepte | Coût | Quand l'utiliser |
|---|---|---|---|
| `F: Fn(..)` / `impl Fn(..)` | toute closure ou fonction compatible | **aucun** : code spécialisé par type (*monomorphisation*) | par défaut |
| `&dyn Fn(..)` | idem | un appel indirect (table virtuelle) | éviter de dupliquer du code, stocker des fonctions hétérogènes |
| `Box<dyn Fn(..)>` | idem, en **possédant** la closure | allocation + appel indirect | ranger des closures différentes dans un `Vec`, une `struct` |
| `fn(..)` | fonctions et closures **sans capture** | appel indirect | interfaces C, tables de fonctions simples |

::: tip Quel trait demander ?
Demande le trait **le plus permissif pour l'appelant** compatible avec ton usage :
- tu appelles la fonction **une seule fois** → `FnOnce` (accepte les trois sortes de closures) ;
- **plusieurs fois**, une modification d'état est acceptable → `FnMut` ;
- plusieurs fois et potentiellement **en parallèle** ou via `&` → `Fn`.

C'est exactement ce que fait la bibliothèque standard : `Option::map` demande `FnOnce` (appelée au plus une fois),
`Iterator::map` demande `FnMut` (appelée pour chaque élément).
:::

::: quiz Quiz 1.2
Tu écris `fn repeter<F: ???>(n: usize, mut f: F) { for _ in 0..n { f(); } }`. Quelle borne accepte le plus de closures **tout en compilant** ?
- [ ] `FnOnce()`
- [x] `FnMut()`
- [ ] `Fn()`
- [ ] `fn()`
> `f` est appelée plusieurs fois, donc `FnOnce` ne compile pas (un `FnOnce` peut être consommé dès le premier appel). `FnMut` accepte les closures `FnMut` **et** `Fn` (tout `Fn` est `FnMut`), par exemple un compteur. `Fn` refuserait le compteur. `fn()` refuserait toute closure qui capture.
:::

## 4. Renvoyer des closures

```rust
// Une « fabrique » de fonctions : renvoie une closure qui ajoute n
fn additionneur(n: i32) -> impl Fn(i32) -> i32 {
    move |x| x + n            // `move` obligatoire : n mourrait à la fin de la fonction
}

// Plusieurs closures possibles selon un paramètre → il faut un type commun : Box<dyn Fn>
// (indispensable dès qu'une closure capture quelque chose, ici `facteur`)
fn operation(nom: &str, facteur: f64) -> Box<dyn Fn(f64) -> f64> {
    match nom {
        "multiplier" => Box::new(move |x| x * facteur),
        "racine" => Box::new(f64::sqrt),
        _ => Box::new(|x| x),                  // identité
    }
}

fn main() {
    let plus5 = additionneur(5);
    let plus10 = additionneur(10);
    println!("{} {}", plus5(1), plus10(1));                     // 6 11
    println!("{} {}", operation("multiplier", 2.0)(4.0), operation("racine", 0.0)(16.0));   // 8 4
}
```

::: warn Les deux erreurs classiques
- Oublier `move` : `|x| x + n` **emprunte** `n`, une variable locale qui disparaît au retour de la fonction →
  erreur **E0373** (*closure may outlive the current function*). La solution proposée par le compilateur est
  justement d'ajouter `move`.
- Renvoyer deux closures **qui capturent** avec `impl Fn` : `if a { move |x| x + n } else { move |x| x * n }` →
  **E0308**, car *no two closures, even if identical, have the same type*. `impl Fn` désigne **un** type précis caché.
  Solution : `Box<dyn Fn(..)>`. (Subtilité : si aucune des deux ne capture, le compilateur les convertit toutes deux
  en pointeur `fn` et le code compile.)
:::

## 5. Composer des fonctions

Composer, c'est construire \( (g \circ f)(x) = g(f(x)) \). En Rust, on l'écrit avec une fonction générique :

```rust
fn composer<A, B, C>(f: impl Fn(A) -> B, g: impl Fn(B) -> C) -> impl Fn(A) -> C {
    move |x| g(f(x))
}

fn main() {
    let nettoyer = |s: &str| s.trim().to_lowercase();
    let compter = |s: String| s.split_whitespace().count();
    let mots = composer(nettoyer, compter);
    println!("{}", mots("   Rust Est FONCTIONNEL  "));   // 3

    // Un pipeline dynamique : une liste d'étapes appliquées dans l'ordre avec fold
    let etapes: Vec<Box<dyn Fn(f64) -> f64>> = vec![
        Box::new(|x| x - 32.0),
        Box::new(|x| x * 5.0 / 9.0),
        Box::new(|x| (x * 10.0).round() / 10.0),
    ];
    let fahrenheit_vers_celsius = |f: f64| etapes.iter().fold(f, |acc, etape| etape(acc));
    println!("{}", fahrenheit_vers_celsius(98.6));        // 37
}
```

::: data Les pipelines en data
Un `Pipeline` scikit-learn, une suite de transformations Spark ou une chaîne d'expressions Polars, c'est de la
**composition de fonctions** : chaque étape prend des données et en renvoie de nouvelles. La liste d'étapes
ci-dessus est un mini-pipeline : on peut ajouter, retirer ou réordonner des étapes sans toucher aux autres.
:::

## 6. Curryfication, application partielle, mémoïsation

::: def Curryfication et application partielle
- **Curryfier** une fonction à deux arguments \( f(a, b) \), c'est la transformer en une fonction qui prend
  \( a \) et **renvoie une fonction** qui attend \( b \) : \( f(a)(b) \).
- **Application partielle** : fixer certains arguments pour obtenir une fonction plus spécialisée
  (`additionneur(5)` ci-dessus fixe `n = 5`).

Haskell et OCaml curryfient **toutes** les fonctions automatiquement ; en Rust, on l'écrit explicitement avec
des closures.
:::

```rust
use std::collections::HashMap;

// Mémoïsation : mettre en cache les résultats d'une fonction PURE (même entrée → même sortie)
fn memoiser(f: impl Fn(u64) -> u64) -> impl FnMut(u64) -> u64 {
    let mut cache: HashMap<u64, u64> = HashMap::new();
    move |n| *cache.entry(n).or_insert_with(|| f(n))
}

fn calcul_lent(n: u64) -> u64 {
    (0..=n * 1_000_000).fold(0, |acc, x| acc ^ x)   // simulation d'un calcul coûteux
}

fn main() {
    let ajoute = |a: i32| move |b: i32| a + b;       // version curryfiée de l'addition
    let plus_trois = ajoute(3);                        // application partielle
    println!("{} {}", ajoute(1)(2), plus_trois(10));   // 3 13

    let mut rapide = memoiser(calcul_lent);            // FnMut : la closure modifie son cache
    println!("{}", rapide(20));                         // calcule
    println!("{}", rapide(20));                         // lit le cache, instantané
}
```

::: warn Mémoïser seulement une fonction pure
Si la fonction dépend de l'heure, du hasard ou d'un fichier, le cache renverra une valeur **périmée**. La
mémoïsation n'est correcte que grâce à la **transparence référentielle** (module 0).
:::

::: quiz Quiz 1.3
Pourquoi `memoiser` renvoie-t-elle `impl FnMut(u64) -> u64` et pas `impl Fn(u64) -> u64` ?
- [ ] Parce que `f` est appelée une seule fois
- [x] Parce que la closure renvoyée **modifie** le `HashMap` qu'elle a capturé
- [ ] Parce que `HashMap` n'est pas `Copy`
- [ ] Parce que `move` rend toute closure `FnMut`
> La closure possède le cache (capturé par `move`) et y **insère** des entrées à chaque nouvel argument : elle modifie son état, donc elle est `FnMut`, pas `Fn`. C'est pour cela qu'il faut écrire `let mut rapide = …` pour l'appeler.
:::

::: quiz Quiz 1.4
Que vaut `composer(|x: i32| x + 1, |x: i32| x * 10)(4)` avec la fonction `composer` de la section 5 ?
- [ ] 41
- [x] 50
- [ ] 14
- [ ] Erreur : deux closures n'ont pas le même type
> `composer(f, g)` renvoie `x ↦ g(f(x))` : d'abord `f` (4 + 1 = 5), puis `g` (5 × 10 = 50). Les deux closures ont bien des types différents, mais c'est prévu : `composer` est générique sur deux types de fonctions distincts.
:::

::: quiz Quiz 1.5
Que se passe-t-il pour `fn f() -> impl Fn(i32) -> i32 { let k = 2; |x| x * k }` ?
- [ ] Ça compile et renvoie une closure qui double
- [x] Erreur E0373 : la closure emprunte `k`, qui ne vit pas assez longtemps ; il faut `move`
- [ ] Erreur E0308 : mauvais type de retour
- [ ] Ça compile, car `k` est `Copy`
> Sans `move`, la closure capture `k` **par référence**, même si `i32` est `Copy`. Or `k` disparaît à la fin de `f` : la référence serait pendante. Le compilateur propose d'ajouter `move`, qui copie `k` dans la closure.
:::

## 7. Exercices

::: exo Exercice 1.1 — Compteur à fabrique
Écris `fn compteur(depart: u32) -> impl FnMut() -> u32` qui renvoie une closure : chaque appel renvoie la valeur
courante puis l'incrémente. Deux compteurs créés séparément doivent être **indépendants**.
?? Voir la solution
```rust
fn compteur(depart: u32) -> impl FnMut() -> u32 {
    let mut n = depart;
    move || {
        let actuel = n;
        n += 1;
        actuel
    }
}

fn main() {
    let mut a = compteur(0);
    let mut b = compteur(100);
    println!("{} {} {}", a(), a(), a());   // 0 1 2
    println!("{} {}", b(), a());           // 100 3
}
```

Chaque appel à `compteur` crée une **nouvelle** variable `n`, déplacée (`move`) dans une nouvelle closure :
les états sont indépendants. C'est l'équivalent d'un objet avec un champ privé, sans écrire de `struct` : une
closure est un « objet du pauvre » (et un objet est une « closure du pauvre », dit le proverbe).
:::

::: exo Exercice 1.2 — Validateurs composables
On valide des mots de passe avec une liste de règles. Écris une fonction
`fn valider(mdp: &str, regles: &[(&str, Box<dyn Fn(&str) -> bool>)]) -> Vec<String>` qui renvoie les noms des
règles **non respectées**. Règles : au moins 8 caractères, au moins un chiffre, au moins une majuscule.
?? Voir la solution
```rust
fn valider(mdp: &str, regles: &[(&str, Box<dyn Fn(&str) -> bool>)]) -> Vec<String> {
    regles.iter()
        .filter(|(_, ok)| !ok(mdp))           // garde les règles qui échouent
        .map(|(nom, _)| nom.to_string())
        .collect()
}

fn main() {
    let regles: Vec<(&str, Box<dyn Fn(&str) -> bool>)> = vec![
        ("8 caractères minimum", Box::new(|s| s.chars().count() >= 8)),
        ("un chiffre", Box::new(|s| s.chars().any(|c| c.is_ascii_digit()))),
        ("une majuscule", Box::new(|s| s.chars().any(char::is_uppercase))),
    ];
    println!("{:?}", valider("rustacean", &regles));   // ["un chiffre", "une majuscule"]
    println!("{:?}", valider("Rust2026!", &regles));   // []
}
```

`Box<dyn Fn>` permet de ranger des closures de types différents dans le même `Vec`. Ajouter une règle = ajouter
une ligne, sans toucher à `valider` : c'est le principe ouvert/fermé, obtenu avec des fonctions plutôt qu'avec
une hiérarchie de classes.
:::

::: exo Exercice 1.3 — Prédire le trait
Pour chaque closure, donne le trait le plus précis (`Fn`, `FnMut` ou `FnOnce`) :
1. `let s = String::from("a"); let c1 = || println!("{s}");`
2. `let mut v = vec![]; let mut c2 = |x| v.push(x);`
3. `let s = String::from("a"); let c3 = move || s;`
4. `let s = String::from("a"); let c4 = move || s.len();`
?? Voir la solution
1. **`Fn`** : le corps lit `s` (capture `&s`).
2. **`FnMut`** : `push` modifie `v` (capture `&mut v`).
3. **`FnOnce`** : le corps **renvoie** `s`, donc le sort de la closure ; au second appel, il n'y aurait plus rien.
4. **`Fn`** : `move` déplace `s` dans la closure, mais le corps se contente de le lire.

Vérifie avec le widget de la section 2 et souviens-toi : `move` = comment on capture, le corps = quel trait.
:::

::: info λ Côté Haskell et OCaml
Les deux langages **curryfient** toutes les fonctions : `ajoute 3` est déjà une fonction, sans closure à écrire. Haskell compose avec l'opérateur `.` (\( f \circ g \)).

```haskell
ajoute :: Int -> Int -> Int
ajoute a b = a + b

main :: IO ()
main = do
  let plusTrois = ajoute 3          -- application partielle : aucune closure à écrire
  print (plusTrois 10)              -- 13
  print (map (* 2) [1, 2, 3])       -- [2,4,6] : section d'opérateur
  print ((show . (+ 1)) 41)         -- "42" : composition avec l'opérateur (.)
```

```ocaml
let ajoute a b = a + b                       (* curryfiée automatiquement *)
let plus_trois = ajoute 3                    (* application partielle *)
let composer f g x = g (f x)

let () = Printf.printf "%d %d\n" (plus_trois 10) (composer (fun x -> x + 1) (fun x -> x * 10) 4)   (* 13 50 *)
```
:::

::: culture Culture & histoire — d'où viennent les closures ?
- **1964** : **Peter Landin** utilise le terme *closure* pour désigner une expression lambda « fermée » par son
  environnement, dans sa machine abstraite SECD qui évalue des expressions fonctionnelles.
- **1975** : **Gerald Sussman** et **Guy Steele** créent **Scheme** au MIT, premier Lisp à **portée lexicale** :
  les closures deviennent un outil central de programmation.
- **2011-2014** : les langages « grand public » adoptent les lambdas : C++11 (2011), Java 8 (2014).
- **Rust** : les trois traits `Fn`, `FnMut`, `FnOnce` sont une originalité. Ils encodent dans le **type** ce que la
  closure fait de son environnement, ce qui permet au compilateur de garantir l'absence de course aux données
  quand on envoie une closure à un thread.

- [The Rust Book : closures](https://doc.rust-lang.org/book/ch13-01-closures.html)
- [Référence Rust : types de closures et modes de capture](https://doc.rust-lang.org/reference/types/closure.html)
- [Rust by Example : fonctions d'ordre supérieur](https://doc.rust-lang.org/rust-by-example/fn/hof.html)
:::

## 8. Synthèse

::: goal À retenir absolument
- Une fonction est une valeur : type `fn(A) -> B` ; `str::len`, `String::from`, `Some` s'utilisent directement dans `map`.
- Une **closure** capture son environnement **le moins possible** : `&`, puis `&mut`, puis par valeur. `move` force la
  capture par valeur.
- `Fn ⊂ FnMut ⊂ FnOnce` ; le trait dépend du **corps**. Demande le trait le plus permissif possible (`FnOnce` si un seul appel).
- Paramètres : `impl Fn` / générique (statique, sans coût), `&dyn Fn` ou `Box<dyn Fn>` (dynamique, types hétérogènes),
  `fn` (sans capture).
- Renvoyer une closure : `impl Fn` + **`move`** (sinon E0373) ; plusieurs closures qui capturent → `Box<dyn Fn>` (sinon E0308).
- Composition `move |x| g(f(x))`, curryfication `|a| move |b| a + b`, mémoïsation d'une fonction **pure** avec un cache capturé.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/0-penser-fonctionnel|Module 0 — Penser fonctionnel (et pourquoi Rust s'y prête)]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/2-iterateurs|Module 2 — Itérateurs : la paresse au service des pipelines]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Rust : closures** : [[Cours/rust/md/15-m13-closures-et-iterators|Module 13 — Closures & iterators ★]] · [[Cours/rust/md/17-m15-concurrence-threads-et-channels|Module 15 — Concurrence : threads & channels]]
