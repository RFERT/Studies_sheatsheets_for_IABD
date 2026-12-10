---
title: Module 0 — Penser fonctionnel (et pourquoi Rust s'y prête)
subtitle: Ce qu'est vraiment la programmation fonctionnelle, ses idées clés, et la place très particulière de Rust entre impératif et fonctionnel.
domains: DATA, BIG DATA, IA
tags: programmation fonctionnelle, paradigme, impératif, déclaratif, fonction pure, effet de bord, transparence référentielle, immutabilité, expression, shadowing, Haskell, OCaml, ML, lambda-calcul
niveau: Intermédiaire
duree: 50 min
objectifs: Distinguer style **impératif** et style **fonctionnel** sur un même problème ; définir **fonction pure**, **effet de bord**, **transparence référentielle** et **immutabilité** ; reconnaître ces idées dans la syntaxe de Rust (**tout est expression**, `let` immuable, shadowing) ; situer Rust parmi Haskell, OCaml, Scala ou Python ; savoir **quand ne pas** forcer le style fonctionnel.
---

## 1. Pourquoi un cours de programmation fonctionnelle… en Rust ?

Tu utilises déjà la programmation fonctionnelle (PF) sans forcément le savoir :

- en Python : `map`, `filter`, `sorted(key=lambda …)`, les compréhensions de liste ;
- en data : `df.groupby(...).agg(...)`, les **pipelines** scikit-learn, les **RDD** et **DataFrames** de Spark
  (`map`, `filter`, `reduceByKey`), les expressions **Polars** ;
- en Rust : chaque `.iter().map(...).collect()`, chaque `Option`, chaque `match`.

Rust n'est pas un langage « purement » fonctionnel, mais il a emprunté à la famille **ML** (OCaml, Standard ML)
ses meilleures idées : types algébriques, pattern matching, closures, itérateurs paresseux, inférence de types.
Et il y ajoute une chose qu'aucun langage fonctionnel classique n'a : l'**ownership**, qui rend la mutation
**sûre** au lieu de l'interdire.

::: goal Ce que ce cours va t'apporter
1. Écrire du Rust **idiomatique** : les chaînes d'itérateurs, les combinateurs d'`Option` / `Result`, les closures.
2. Comprendre les **idées** de la PF (pureté, composition, types algébriques), réutilisables en Python, Scala, Spark.
3. Écrire des traitements de données **parallélisables** sans peur (module 6) : une fonction pure se parallélise
   trivialement.
:::

::: info Prérequis
Le cours [Rust](cours.html?c=RUST) jusqu'au module 10 (ownership, borrowing, enums, `Option` / `Result`).
Le module 13 de ce cours (closures et itérateurs) est un bon échauffement : ici, on va **beaucoup** plus loin.
:::

## 2. Deux façons de penser un même calcul

Problème : la **somme des carrés des nombres pairs** d'une liste.

```rust
fn somme_carres_pairs_imperatif(v: &[i64]) -> i64 {
    let mut total = 0;                 // un état qui change
    for i in 0..v.len() {              // on décrit COMMENT parcourir
        if v[i] % 2 == 0 {
            total += v[i] * v[i];      // on modifie l'état
        }
    }
    total
}

fn somme_carres_pairs_fonctionnel(v: &[i64]) -> i64 {
    v.iter()
        .filter(|&&x| x % 2 == 0)      // on décrit QUOI garder
        .map(|&x| x * x)               // QUOI calculer
        .sum()                         // COMMENT combiner
}

fn main() {
    let v = [1, 2, 3, 4, 5, 6];
    println!("{}", somme_carres_pairs_imperatif(&v));   // 56
    println!("{}", somme_carres_pairs_fonctionnel(&v)); // 56
}
```

| | Impératif | Fonctionnel |
|---|---|---|
| Question posée | **comment** faire (étapes, indices, variables) | **quoi** obtenir (transformations) |
| État | variables modifiées au fil de la boucle | valeurs nouvelles à chaque étape |
| Brique de base | instruction (`total += …`) | expression et fonction (`filter`, `map`) |
| Erreurs typiques | indice hors limites, oubli d'initialisation | closure mal typée (détectée à la compilation) |
| Lecture | il faut « exécuter » la boucle dans sa tête | se lit comme une phrase |

::: tip Pas de perte de performance
En Rust, la version fonctionnelle est en général compilée en un code machine **aussi efficace** que la boucle :
c'est le principe des **abstractions à coût nul** (*zero-cost abstractions*). Les itérateurs évitent aussi les
vérifications de bornes que l'indexation `v[i]` peut imposer. On en reparle au module 2.
:::

::: py Côté Python
```python
v = [1, 2, 3, 4, 5, 6]
total = sum(x * x for x in v if x % 2 == 0)                         # compréhension (idiomatique)
total = sum(map(lambda x: x * x, filter(lambda x: x % 2 == 0, v)))  # style map/filter
```
La compréhension Python et la chaîne d'itérateurs Rust expriment la même idée. Différence majeure : en Python
c'est **lent** (interprété) ; en Rust, c'est compilé en boucle native.
:::

## 3. Les idées clés de la programmation fonctionnelle

::: def Fonction pure
Une fonction est **pure** si :
1. son résultat ne dépend **que de ses arguments** (pas d'état global, pas d'horloge, pas de hasard, pas de fichier) ;
2. elle n'a **aucun effet de bord** observable (elle ne modifie rien en dehors d'elle, n'affiche rien, n'écrit rien).
:::

::: def Effet de bord (*side effect*)
Toute interaction avec le monde extérieur à la fonction : modifier une variable globale ou un argument,
écrire dans un fichier, afficher, lire le clavier, envoyer une requête réseau, tirer un nombre aléatoire.
:::

::: def Transparence référentielle
Une expression est **référentiellement transparente** si on peut la remplacer par sa valeur sans changer le
comportement du programme. `carre(3)` peut être remplacé par `9` partout : c'est ce qui permet de
**raisonner** sur le code comme sur une équation, de le **tester** facilement et de le **paralléliser**.
:::

| Idée | En une phrase | En Rust |
|---|---|---|
| Fonctions pures | même entrée → même sortie, sans effet | rien ne l'impose, mais `&T` en paramètre garantit qu'on ne modifie pas l'argument |
| Immutabilité | une valeur ne change pas : on en crée une nouvelle | `let` est immuable par défaut ; `mut` doit être écrit |
| Fonctions de 1re classe | une fonction est une valeur comme une autre | `fn`, closures, `impl Fn`, `Box<dyn Fn>` (module 1) |
| Ordre supérieur | une fonction prend ou renvoie des fonctions | `map`, `filter`, `fold`, `sort_by_key`… |
| Composition | construire de gros traitements en enchaînant de petits | chaînes d'itérateurs, `and_then` |
| Tout est expression | chaque construction produit une valeur | `if`, `match`, `loop`, blocs `{}` |
| Types algébriques | modéliser « ceci **et** cela » / « ceci **ou** cela » | `struct` / `enum` + `match` exhaustif (module 3) |
| Paresse | ne calculer que ce qui est demandé | itérateurs (module 2) |
| Récursion | se définir en fonction de soi-même | possible, mais pas de garantie d'optimisation (module 4) |

### Pur ou impur ? Des exemples

```rust
use std::time::{SystemTime, UNIX_EPOCH};

fn carre(x: i32) -> i32 { x * x }                        // pure

fn moyenne(v: &[f64]) -> Option<f64> {                    // pure : ne lit que son argument
    if v.is_empty() { None } else { Some(v.iter().sum::<f64>() / v.len() as f64) }
}

fn ajouter_bonus(notes: &mut Vec<f64>) {                  // IMPURE : modifie son argument
    for n in notes.iter_mut() { *n += 1.0; }
}

fn horodatage() -> u64 {                                  // IMPURE : dépend de l'horloge
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs()
}

fn saluer(nom: &str) {                                    // IMPURE : affiche (effet de bord)
    println!("Bonjour {nom}");
}

fn main() {
    let mut notes = vec![12.0, 15.5];
    ajouter_bonus(&mut notes);
    println!("{} {:?} {:?}", carre(4), moyenne(&notes), notes);  // 16 Some(14.75) [13.0, 16.5]
    saluer("Ada");
    println!("{}", horodatage() > 0);                    // true
}
```

::: info Rust rend les effets visibles
Rust ne vérifie pas la pureté (contrairement à Haskell), mais la signature en dit beaucoup : un paramètre
`&mut Vec<f64>` **annonce** qu'il sera modifié, et l'appelant doit l'écrire explicitement : `ajouter_bonus(&mut notes)`.
En Python, n'importe quelle fonction peut modifier la liste que tu lui passes, sans que rien ne le signale.
:::

::: quiz Quiz 0.1
Laquelle de ces fonctions est **pure** ?
- [ ] `fn f(v: &mut Vec<i32>) { v.push(0); }`
- [x] `fn f(v: &[i32]) -> i32 { v.iter().max().copied().unwrap_or(0) }`
- [ ] `fn f() -> u32 { rand::random() }`
- [ ] `fn f(x: i32) -> i32 { println!("{x}"); x }`
> La 2e ne lit que son argument (un emprunt partagé, non modifiable) et renvoie toujours le même résultat pour la même entrée. La 1re modifie son argument, la 3e dépend du hasard, la 4e affiche : trois effets de bord. Remarque : la 4e **renvoie** bien `x`, mais l'affichage reste un effet observable.
:::

## 4. En Rust, (presque) tout est une expression

Dans un langage impératif classique, `if` est une **instruction** : elle fait quelque chose. En PF, c'est une
**expression** : elle **vaut** quelque chose. Rust suit la PF :

```rust
fn mention(note: f64) -> &'static str {
    // `match` est une expression : sa valeur est renvoyée (pas de `return`)
    match note {
        n if n >= 16.0 => "Très bien",
        n if n >= 14.0 => "Bien",
        n if n >= 12.0 => "Assez bien",
        n if n >= 10.0 => "Passable",
        _ => "Ajourné",
    }
}

fn main() {
    let x = 7;
    let parite = if x % 2 == 0 { "pair" } else { "impair" };   // pas besoin d'opérateur ternaire
    let carre_plus_un = {                                       // un bloc est une expression
        let c = x * x;
        c + 1                                                    // pas de `;` : c'est la valeur du bloc
    };
    let mut i = 0;
    let premier_multiple_de_5 = loop {                          // `loop` peut renvoyer une valeur
        i += 1;
        if (x * i) % 5 == 0 { break x * i; }
    };
    println!("{parite} {carre_plus_un} {premier_multiple_de_5} {}", mention(14.5));
    // impair 50 35 Bien
}
```

::: warn Le point-virgule change tout
`c + 1` est une expression qui vaut `c + 1`. `c + 1;` est une **instruction** qui vaut `()` (l'unité, « rien »).
Une fonction `-> i32` dont la dernière ligne se termine par `;` provoque l'erreur `mismatched types:
expected i32, found ()`.
:::

## 5. Immutabilité par défaut et *shadowing*

```rust
fn main() {
    let prix = 100.0;          // immuable
    // prix = 120.0;          // ✗ erreur E0384 : cannot assign twice to immutable variable
    let prix = prix * 1.2;     // shadowing : un NOUVEAU `prix`, l'ancien est masqué
    let prix = format!("{prix:.2} €");   // on peut même changer de type
    println!("{prix}");        // 120.00 €
}
```

Le **shadowing** est très « fonctionnel » : au lieu de modifier une variable, on crée une **nouvelle valeur**
à chaque étape d'une transformation, comme dans `let x = f(x); let x = g(x);`. Chaque étape est immuable et on ne
peut pas réutiliser par erreur une version intermédiaire.

::: why Pourquoi l'immutabilité aide
- **Raisonnement local** : une valeur immuable ne peut pas changer « dans ton dos » pendant que tu lis le code.
- **Partage sans risque** : plusieurs parties du programme (ou plusieurs threads) peuvent lire la même donnée.
- **Moins de bugs** : la majorité des bugs d'état viennent d'une modification inattendue.
:::

::: theorem La règle d'or de Rust : partage XOR mutation
À un instant donné, une valeur a **soit** plusieurs lecteurs (`&T`), **soit** un seul écrivain (`&mut T`),
jamais les deux. Les langages fonctionnels obtiennent la sécurité en **interdisant** la mutation ; Rust l'obtient
en interdisant la mutation **partagée**. Une mutation locale, invisible de l'extérieur, est donc parfaitement
acceptable en Rust idiomatique : une fonction qui crée un `Vec`, le remplit avec une boucle puis le renvoie
reste **pure vue de l'extérieur**.
:::

::: quiz Quiz 0.2
Que vaut `y` ?

`let y = { let a = 3; let b = a * 2; b + 1; };`
- [ ] `7`
- [x] `()` (le type unité)
- [ ] Erreur de compilation : un bloc ne peut pas être affecté
- [ ] `6`
> La dernière ligne `b + 1;` se termine par un point-virgule : c'est une instruction, et le bloc vaut alors `()`. Sans le `;`, `y` vaudrait `7`. Rust accepte ce code (avec des avertissements), d'où ce piège classique.
:::

::: quiz Quiz 0.3
Pourquoi une fonction pure est-elle facile à **paralléliser** ?
- [ ] Parce que le compilateur Rust la parallélise automatiquement
- [x] Parce qu'elle ne lit ni ne modifie d'état partagé : deux appels simultanés ne peuvent pas interférer
- [ ] Parce qu'elle est forcément plus rapide
- [ ] Parce qu'elle n'utilise pas de mémoire
> Sans état partagé ni effet de bord, l'ordre et la simultanéité des appels n'ont aucune importance : pas de course aux données possible. Rien n'est automatique pour autant : il faut le demander, par exemple avec `rayon` et `par_iter()` (module 6).
:::

## 6. Rust parmi les langages fonctionnels

| Langage | Pur ? | Évaluation | Mémoire | Ce que Rust lui doit |
|---|---|---|---|---|
| **Haskell** | oui (effets dans le type `IO`) | paresseuse | ramasse-miettes | les **type classes** (≈ traits), `Maybe` (≈ `Option`) |
| **OCaml / Standard ML** | non | stricte | ramasse-miettes | types algébriques, `match`, inférence ; le **premier compilateur Rust était écrit en OCaml** |
| **Scala / F#** | non | stricte | ramasse-miettes (JVM / .NET) | même philosophie multi-paradigme |
| **Clojure / Lisp** | non | stricte | ramasse-miettes | structures de données immuables, fonctions d'ordre supérieur |
| **Python / JavaScript** | non | stricte (générateurs paresseux) | ramasse-miettes | — (ils ont emprunté `map` / `filter` / lambdas à la PF) |
| **Rust** | non | stricte, itérateurs **paresseux** | **ownership** (pas de ramasse-miettes) | — |

Ce que Rust **n'a pas** (et qu'on contournera) :

- pas de **garantie d'optimisation des appels terminaux** : une récursion profonde peut déborder la pile (module 4) ;
- pas de **types d'ordre supérieur** (HKT) : impossible d'écrire un trait `Functor` général comme en Haskell (module 5) ;
- pas de **curryfication** automatique : `f(a)(b)` n'existe pas tout seul, on l'écrit avec des closures (module 1) ;
- pas de **structures persistantes** dans la bibliothèque standard (des crates existent, module 4).

::: tip Idiomatique, pas dogmatique
Le Rust idiomatique est **multi-paradigme**. Une boucle `for` qui modifie un `Vec` local est parfaitement correcte
si elle est plus lisible. Le style fonctionnel brille pour **transformer des collections**, **gérer les erreurs**
(`Option` / `Result`) et **modéliser des données** (enums). Il devient pénible pour des algorithmes à état complexe
(automates, simulations avec beaucoup de variables mutées). Vise la clarté.
:::

::: quiz Quiz 0.4
Quelle affirmation sur Rust est **vraie** ?
- [ ] Rust est un langage fonctionnel pur, comme Haskell
- [ ] Rust interdit la mutation, comme les langages fonctionnels purs
- [x] Rust autorise la mutation mais interdit qu'une valeur soit modifiée pendant qu'elle est partagée
- [ ] Rust garantit l'optimisation de toute récursion terminale
> Rust est multi-paradigme. Il ne vérifie pas la pureté, autorise `mut`, mais la règle « plusieurs lecteurs **ou** un seul écrivain » rend la mutation sûre. L'optimisation des appels terminaux n'est **pas garantie** (LLVM la fait parfois en mode release, sans promesse).
:::

## 7. Exercices

::: exo Exercice 0.1 — Réécrire en style fonctionnel
Réécris cette fonction sans `mut` ni indice, avec une chaîne d'itérateurs. Elle compte les mots de plus de
4 lettres (ASCII) d'un texte.

```rust
fn compter_longs(texte: &str) -> usize {
    let mots: Vec<&str> = texte.split_whitespace().collect();
    let mut n = 0;
    for i in 0..mots.len() {
        if mots[i].len() > 4 {
            n += 1;
        }
    }
    n
}

fn main() {
    println!("{}", compter_longs("le langage rust est rapide et fiable"));   // 3
}
```
?? Voir la solution
```rust
fn compter_longs(texte: &str) -> usize {
    texte.split_whitespace()           // itérateur paresseux de &str (aucun Vec créé)
        .filter(|m| m.len() > 4)
        .count()
}

fn main() {
    println!("{}", compter_longs("le langage rust est rapide et fiable"));   // 3
}
```

« langage », « rapide » et « fiable » ont plus de 4 lettres. Bonus : la version fonctionnelle n'alloue plus de
`Vec` intermédiaire, `split_whitespace` produit les mots à la demande. Attention : `len()` compte des **octets** ;
pour des lettres accentuées, il faudrait `m.chars().count()`.
:::

::: exo Exercice 0.2 — Isoler les effets de bord
Ce programme mélange calcul et affichage. Sépare-le en une fonction **pure** `bilan(notes: &[f64]) -> (f64, f64, usize)`
(min, max, nombre de notes ≥ 10) et un `main` qui affiche. Pourquoi est-ce mieux ?

```rust
fn main() {
    let notes = [8.5, 14.0, 11.0, 6.0, 17.5];
    let mut min = f64::MAX;
    let mut max = f64::MIN;
    let mut recus = 0;
    for &n in &notes {
        if n < min { min = n; }
        if n > max { max = n; }
        if n >= 10.0 { recus += 1; println!("Reçu : {n}"); }
    }
    println!("min {min}, max {max}, {recus} reçus");
}
```
?? Voir la solution
```rust
fn bilan(notes: &[f64]) -> (f64, f64, usize) {
    let min = notes.iter().copied().fold(f64::INFINITY, f64::min);
    let max = notes.iter().copied().fold(f64::NEG_INFINITY, f64::max);
    let recus = notes.iter().filter(|&&n| n >= 10.0).count();
    (min, max, recus)
}

fn main() {
    let notes = [8.5, 14.0, 11.0, 6.0, 17.5];
    for n in notes.iter().filter(|&&n| n >= 10.0) {
        println!("Reçu : {n}");
    }
    let (min, max, recus) = bilan(&notes);
    println!("min {min}, max {max}, {recus} reçus");   // min 6, max 17.5, 3 reçus
}
```

`bilan` est **testable** sans capturer la sortie (`assert_eq!(bilan(&[10.0]), (10.0, 10.0, 1))`), réutilisable
(une API web, un rapport PDF…) et parallélisable. Les effets (affichage) sont repoussés **à la périphérie** du
programme : c'est le motif « noyau fonctionnel, coquille impérative » (*functional core, imperative shell*).
Note : les `f64` n'implémentent pas `Ord` (à cause de `NaN`), d'où `fold` avec `f64::min` au lieu de `.min()`.
:::

::: info λ Côté Haskell et OCaml
En **Haskell**, la pureté est **vérifiée par le type** : une fonction qui affiche doit renvoyer `IO …`. En **OCaml**, comme en Rust, rien ne l'impose, mais les `let` sont immuables et l'opérateur `|>` enchaîne les transformations.

```haskell
carre :: Int -> Int          -- pure : le type ne mentionne aucun effet
carre x = x * x

saluer :: String -> IO ()    -- effet : visible dans le type IO
saluer nom = putStrLn ("Bonjour " ++ nom)

main :: IO ()
main = do
  print (carre 4)            -- 16
  saluer "Ada"               -- Bonjour Ada
```

```ocaml
let somme_carres_pairs v =
  v |> List.filter (fun x -> x mod 2 = 0) |> List.map (fun x -> x * x) |> List.fold_left ( + ) 0

let () = Printf.printf "%d\n" (somme_carres_pairs [1; 2; 3; 4; 5; 6])   (* 56 *)
```
:::

::: culture Culture & histoire — des lambdas aux itérateurs Rust
- **Années 1930** : **Alonzo Church** invente le **λ-calcul**, un modèle du calcul fondé uniquement sur les
  fonctions. C'est l'ancêtre théorique de toute la PF (et l'origine du mot « lambda » pour une fonction anonyme).
- **1958** : **John McCarthy** crée **Lisp** au MIT : fonctions de première classe, récursion, listes.
- **1973** : **Robin Milner** conçoit **ML** à Édimbourg, avec l'**inférence de types** (Hindley-Milner) et les
  types algébriques. ML donnera Standard ML, puis **OCaml** (Inria, 1996).
- **1977** : **John Backus** (inventeur de Fortran) reçoit le prix Turing et donne la conférence
  *Can Programming Be Liberated from the von Neumann Style?*, plaidoyer célèbre pour le style fonctionnel.
- **1990** : première version de **Haskell**, langage fonctionnel pur et paresseux, conçu par un comité.
- **2006** : **Graydon Hoare** commence Rust comme projet personnel ; Mozilla le soutient dès 2009. Le premier
  compilateur est écrit en **OCaml**, avant que Rust ne se compile lui-même (2011). **Rust 1.0** sort le
  15 mai 2015.

- [The Rust Book, chapitre 13 : fonctionnalités des langages fonctionnels](https://doc.rust-lang.org/book/ch13-00-functional-features.html)
- [Le λ-calcul (Wikipédia)](https://fr.wikipedia.org/wiki/Lambda-calcul)
- [Backus (1978), Can Programming Be Liberated from the von Neumann Style?](https://dl.acm.org/doi/10.1145/359576.359579)
- [Rust Blog : annonce de Rust 1.0](https://blog.rust-lang.org/2015/05/15/Rust-1.0/)
:::

## 8. Synthèse

::: goal À retenir absolument
- Le style **fonctionnel** décrit **quoi** calculer (transformations), l'**impératif** décrit **comment** (étapes, état).
- **Fonction pure** : résultat dépendant seulement des arguments, aucun **effet de bord**. Avantages : test,
  raisonnement, parallélisme.
- En Rust, **tout est expression** (`if`, `match`, blocs, `loop` avec `break valeur`) ; attention au `;` final.
- `let` est **immuable** par défaut ; le **shadowing** crée une nouvelle valeur à chaque étape.
- Rust remplace « interdire la mutation » par « interdire la mutation **partagée** » (`&T` **ou** `&mut T`).
- Rust hérite de la famille **ML** mais n'a ni ramasse-miettes, ni optimisation garantie de la récursion
  terminale, ni types d'ordre supérieur.
- Repousser les effets (affichage, fichiers) à la périphérie : **noyau fonctionnel, coquille impérative**.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/1-fonctions-closures|Module 1 — Fonctions de première classe et closures]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Rust : les bases** : [[Cours/rust/md/01-m02-variables-mutabilite-shadowing-et-types|Module 2 — Variables, mutabilité, shadowing & types primitifs]] · [[Cours/rust/md/03-m04-fonctions-expressions-vs-statements-et-c|Module 4 — Fonctions, expressions vs statements & contrôle de flux]]
