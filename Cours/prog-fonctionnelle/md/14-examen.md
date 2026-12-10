---
title: Examen final — Programmation fonctionnelle en Rust
subtitle: 26 questions et 3 exercices de synthèse sur l'ensemble du cours, avec un diagnostic pour savoir quoi réviser.
domains: DATA, BIG DATA, IA
tags: examen, révision, closures, itérateurs, Option, Result, types algébriques, récursion, monoïde, rayon, Polars, nom, proptest, async, Python, foncteur, monade, lambda-calcul, Curry-Howard
niveau: Avancé
duree: 90 min
objectifs: Vérifier la maîtrise de l'ensemble du cours : pureté, closures et traits `Fn`, paresse des itérateurs, `fold` / `reduce` / `scan` / `collect`, `Option` / `Result` et `?`, types algébriques et pattern matching, récursion, monoïdes et parallélisme, parseurs, tests par propriétés, asynchrone, PF en Python, foncteurs et monades, λ-calcul et Curry-Howard. Objectif : **au moins 19/26** avant de passer à la suite.
---

## Mode d'emploi

Réponds **sans compiler**, en une heure, puis lis les corrections : elles expliquent aussi pourquoi les autres
réponses sont fausses. À la fin, le tableau de diagnostic te renvoie vers les modules à revoir.

## Partie 1 — Questions

::: quiz Question 1
`fn trie(v: &[i32]) -> Vec<i32> { let mut r = v.to_vec(); r.sort(); r }` est-elle une fonction pure ?
- [ ] Non, car elle contient `mut`
- [x] Oui : elle ne modifie que sa copie locale et renvoie toujours le même résultat pour la même entrée
- [ ] Non, car elle alloue de la mémoire
- [ ] Non, car `sort` a un effet de bord
> La pureté se juge **de l'extérieur** : aucun état partagé n'est lu ou modifié (`v` est emprunté en lecture seule) et le résultat ne dépend que de `v`. Une mutation **locale**, invisible pour l'appelant, ne casse pas la pureté (module 0). Allouer de la mémoire n'est pas considéré comme un effet observable.
:::

::: quiz Question 2
Que vaut `(1..=10).filter(|x| x % 3 == 0).map(|x| x * x).sum::<i32>()` ?
- [ ] 18
- [x] 126
- [ ] 385
- [ ] 30
> Les multiples de 3 entre 1 et 10 sont 3, 6, 9 ; leurs carrés 9, 36, 81 ; somme 126. 18 serait la somme sans les carrés, 385 la somme de tous les carrés de 1 à 10.
:::

::: quiz Question 3
Combien de lignes affiche `let n = (1..=5).map(|x| { println!("{x}"); x }).take(2).count();` ?
- [ ] 0, car les itérateurs sont paresseux
- [x] 2
- [ ] 3
- [ ] 5
> `count` consomme la chaîne, donc elle s'exécute. Mais `take(2)` s'arrête dès le 2e élément fourni : la closure de `map` n'est appelée que pour 1 et 2. Sans consommateur (sans `count`), il n'y aurait eu aucun affichage (module 2).
:::

::: quiz Question 4
`let mut journal = Vec::new(); let mut log = |m: &str| journal.push(m.to_string());` — quel est le trait le plus précis de `log` ?
- [ ] `Fn`
- [x] `FnMut`
- [ ] `FnOnce`
- [ ] Aucun : il manque `move`
> Le corps **modifie** `journal` (capturé par `&mut`), donc la closure est `FnMut` (et `FnOnce`), pas `Fn`. `move` n'est pas nécessaire : la closure vit dans la même fonction que `journal`. Et `move` ne changerait pas le trait (module 1).
:::

::: quiz Question 5
Que renvoie `Vec::<i32>::new().into_iter().reduce(|a, b| a + b)` ?
- [ ] `0`
- [x] `None`
- [ ] Une panique
- [ ] `Some(0)`
> `reduce` n'a pas de valeur initiale : il prend le premier élément comme accumulateur. Sur un itérateur vide, il n'y a rien : `None`. `fold(0, …)` aurait renvoyé `0`, et `sum()` aussi (module 2).
:::

::: quiz Question 6
Que vaut `Some(4).map(|x| x * 2).filter(|x| *x > 10).unwrap_or(1)` ?
- [ ] 8
- [ ] 4
- [x] 1
- [ ] `None`
> `map` donne `Some(8)` ; 8 n'est pas > 10, donc `filter` renvoie `None` ; `unwrap_or(1)` renvoie la valeur de repli 1 (module 3).
:::

::: quiz Question 7
Que vaut `["1", "2", "x", "4"].iter().map(|s| s.parse::<i32>()).collect::<Result<Vec<_>, _>>()` ?
- [ ] `Ok([1, 2, 4])`
- [ ] `Ok([1, 2])`
- [x] `Err(…)` : la première erreur (le parsing de `"x"`)
- [ ] `[Ok(1), Ok(2), Err(…), Ok(4)]`
> Collecter dans un `Result<Vec<_>, _>` donne « tout ou rien » : la collecte s'arrête à la première `Err` et la renvoie. Pour garder les lignes valides, il faut `filter_map(|s| s.parse().ok())`, et pour obtenir la dernière forme, `collect::<Vec<Result<_, _>>>()` (modules 2 et 3).
:::

::: quiz Question 8
Combien de valeurs distinctes possède `Result<bool, Option<bool>>` ?
- [ ] 4
- [x] 5
- [ ] 6
- [ ] 3
> Somme : `Ok(bool)` donne 2 valeurs, `Err(Option<bool>)` donne 1 + 2 = 3 valeurs. Total 2 + 3 = 5 (module 3).
:::

::: quiz Question 9
On ajoute une variante `Remboursee` à un `enum Commande` utilisé dans dix `match` sans joker `_`. Que se passe-t-il ?
- [ ] Rien, les `match` ignorent la nouvelle variante
- [ ] Une panique à l'exécution quand la variante apparaît
- [x] Une erreur de compilation E0004 (motifs non exhaustifs) dans chacun des dix `match`
- [ ] Un simple avertissement
> Le `match` doit être **exhaustif** : le compilateur liste chaque endroit à mettre à jour. C'est un atout majeur des types somme, perdu si on a écrit `_ => …` (module 3).
:::

::: quiz Question 10
Pourquoi faut-il préférer `fold` à une récursion non terminale pour sommer un `Vec` d'un million d'éléments ?
- [ ] Parce que la récursion est interdite sur les slices
- [x] Parce que chaque appel récursif occupe la pile et Rust ne garantit pas l'optimisation des appels terminaux : risque de débordement de pile
- [ ] Parce que `fold` est parallèle
- [ ] Parce que la récursion donne un résultat faux
> Un million de cadres de pile dépasse la taille de pile habituelle (1 à 8 Mo). `fold` est une boucle : mémoire de pile constante. La récursion reste parfaite pour des profondeurs faibles, comme un arbre équilibré (module 4).
:::

::: quiz Question 11
Laquelle de ces agrégations peut être calculée **par morceaux puis fusionnée** sans erreur ?
- [ ] La moyenne, en faisant la moyenne des moyennes
- [ ] La médiane, en prenant la médiane des médianes
- [x] Le minimum, avec min comme opération et +∞ comme neutre
- [ ] La soustraction successive des valeurs
> (min, +∞) est un **monoïde** : associatif, avec un neutre. La moyenne des moyennes est fausse si les morceaux n'ont pas la même taille (il faut agréger (somme, effectif)), la médiane des médianes n'est pas la médiane, et la soustraction n'est pas associative (module 5).
:::

::: quiz Question 12
Quelle borne de trait rayon exige-t-il pour la closure de `par_iter().for_each(…)` ?
- [ ] `FnOnce`
- [ ] `FnMut + Send`
- [x] `Fn + Send + Sync`
- [ ] Aucune, rayon accepte toute closure
> Plusieurs threads appellent la même closure **en même temps** : elle ne doit rien modifier (`Fn`) et pouvoir être partagée entre threads (`Send + Sync`). Une closure qui modifie une variable capturée est refusée à la compilation : pas de course aux données possible (module 6).
:::

::: quiz Question 13
Pourquoi `pl.scan_csv("f.csv").filter(pl.col("x") > 0).select("x").collect()` est-il plus efficace que lire tout le fichier puis filtrer ?
- [ ] Parce que Polars utilise le GPU par défaut
- [x] Parce que l'API paresseuse laisse l'optimiseur pousser le filtre et la sélection de colonnes jusque dans la lecture
- [ ] Parce que `scan_csv` compresse le fichier
- [ ] Ce n'est pas plus efficace
> Comme un itérateur Rust, un `LazyFrame` ne fait que décrire le calcul. À `collect()`, l'optimiseur réécrit le plan : seule la colonne `x` est lue (*projection pushdown*) et les lignes sont filtrées pendant la lecture (*predicate pushdown*) (module 6).
:::

::: quiz Question 14
`let v = vec![1, 2, 3]; let f = move || v.iter().sum::<i32>();` — que peut-on faire ensuite ?
- [ ] Appeler `f` une seule fois
- [x] Appeler `f` plusieurs fois, mais plus utiliser `v`
- [ ] Appeler `f` et continuer à utiliser `v`
- [ ] Rien : ça ne compile pas
> `move` a déplacé `v` **dans** la closure : `v` n'est plus accessible à l'extérieur (E0382). Mais le corps ne fait que lire `v` : la closure est `Fn`, appelable autant de fois qu'on veut. `move` décide comment on capture, pas le trait (module 1).
:::

::: quiz Question 15
Une fonction `fn f(a: bool, n: i32) -> ???` doit renvoyer `move |x| x + n` ou `move |x| x * n` selon `a`. Quel type de retour convient ?
- [ ] `impl Fn(i32) -> i32`
- [x] `Box<dyn Fn(i32) -> i32>`
- [ ] `fn(i32) -> i32`
- [ ] `Fn(i32) -> i32`
> Deux closures ont toujours deux types différents, alors que `impl Fn` désigne **un seul** type caché : E0308 (*no two closures, even if identical, have the same type*). `Box<dyn Fn>` les unifie derrière un pointeur. `fn(i32) -> i32` est impossible car les closures **capturent** `n` (sans capture, elles seraient convertibles en `fn` et `impl Fn` compilerait même). `Fn(i32) -> i32` seul n'est pas un type utilisable en retour (module 1).
:::

::: quiz Question 16
Que vaut `[1, 2, 3].iter().scan(0, |s, &x| { *s += x; Some(*s) }).collect::<Vec<_>>()` ?
- [ ] `6`
- [ ] `[0, 1, 3]`
- [x] `[1, 3, 6]`
- [ ] `Some(6)`
> `scan` est un `fold` qui **émet** l'état après chaque élément : sommes cumulées 1, 1 + 2 = 3, 3 + 3 = 6. `fold` n'aurait renvoyé que le dernier état, 6 (module 2).
:::

::: quiz Question 17
Avec les combinateurs maison du module 7, que renvoie `paire(nombre, caractere(':'))("12:30")` ?
- [ ] `Ok(("", (12, 30)))`
- [x] `Ok(("30", (12, ':')))`
- [ ] `Err(...)`, car il reste du texte
- [ ] `Ok((":30", 12))`
> `nombre` lit `12`, puis `caractere(':')` lit `:` ; la paire renvoie les deux valeurs `(12, ':')` et le **reste** non consommé `"30"`. Un parseur ne se soucie pas de la suite : c'est le rôle de `all_consuming` (module 7).
:::

::: quiz Question 18
Pourquoi le parseur d'expressions utilise-t-il `fold_many0` pour la règle `expr = terme (("+" | "-") terme)*` ?
- [ ] Pour aller plus vite
- [x] Pour obtenir l'associativité à gauche : `10 - 2 - 3` doit valoir `(10 - 2) - 3 = 5`
- [ ] Parce que nom n'a pas de récursion
- [ ] Pour gérer les parenthèses
> `fold_many0` replie les opérations de gauche à droite à partir du premier terme, comme le `fold` des itérateurs. Une règle récursive `terme "-" expr` regrouperait à droite et donnerait `10 - (2 - 3) = 11` (module 7).
:::

::: quiz Question 19
Une propriété proptest passe 256 fois, pourtant un bug existe sur les longues plages de caractères identiques. Cause la plus probable ?
- [ ] proptest ne teste pas les chaînes
- [x] Le générateur produit très rarement ce cas (des lettres aléatoires forment rarement dix fois la même lettre d'affilée)
- [ ] 256 essais suffisent toujours
- [ ] Le *shrinking* a masqué le bug
> Un test par propriétés ne vaut que par son générateur. Il faut une stratégie qui fabrique les cas intéressants (ici des plages), ou une propriété plus stricte (module 8).
:::

::: quiz Question 20
Trois futures qui attendent chacune 100 ms sont passées à `join_all`. Durée totale approximative ?
- [x] ~100 ms
- [ ] ~300 ms
- [ ] 0 ms, car rien n'est attendu
- [ ] Impossible à dire sans threads
> Les trois attentes se chevauchent : c'est de la concurrence, même sur un seul thread. En séquentiel (`.await` l'une après l'autre), ce serait ~300 ms (module 9).
:::

::: quiz Question 21
`let f = calcul_async(); println!("A");` — que s'est-il passé quand `A` s'affiche ?
- [ ] `calcul_async` a fini son travail
- [ ] `calcul_async` tourne en arrière-plan
- [x] Rien : la future a été créée mais son corps ne s'exécutera qu'à `f.await`
- [ ] Une erreur de compilation : il faut `.await` immédiatement
> En Rust, les futures sont paresseuses, comme les itérateurs. Le compilateur avertit seulement si la future n'est jamais attendue. Pour la lancer en arrière-plan, il faudrait `tokio::spawn` (module 9).
:::

::: quiz Question 22
En Python, que renvoie `[k for k, _ in groupby([1, 1, 2, 1])]` ?
- [ ] `[1, 2]`
- [x] `[1, 2, 1]`
- [ ] `{1: 3, 2: 1}`
- [ ] Une erreur, car la liste n'est pas triée
> `itertools.groupby` regroupe seulement les éléments **consécutifs** : `1, 1`, puis `2`, puis `1`. Pour un vrai regroupement, trier d'abord ou utiliser `Counter` (module 10).
:::

::: quiz Question 23
Laquelle de ces égalités est une **loi** que toute `map` de foncteur doit respecter ?
- [ ] `x.map(f).map(g) == x.map(g).map(f)`
- [x] `x.map(f).map(g) == x.map(|a| g(f(a)))`
- [ ] `x.map(f) == f(x)`
- [ ] `x.map(f).len() == 1`
> C'est la loi de **composition** (avec l'**identité** `x.map(|a| a) == x`). L'ordre des fonctions compte : `map(f).map(g)` applique `f` d'abord. Ces lois autorisent la fusion de deux `map` en un seul (module 12).
:::

::: quiz Question 24
Pourquoi peut-on cumuler toutes les erreurs d'un formulaire avec un style **applicatif**, mais pas avec une chaîne de `?` ?
- [ ] Parce que `?` ne marche qu'avec `Option`
- [x] Parce que `?` (comme `and_then`) enchaîne des étapes **dépendantes** et s'arrête à la première erreur, alors que des validations indépendantes peuvent toutes s'exécuter
- [ ] Parce que l'applicatif utilise des threads
- [ ] On peut, `?` cumule déjà les erreurs
> Une monade permet à l'étape suivante de dépendre du résultat précédent ; si celui-ci manque, impossible de continuer. Quand les validations sont indépendantes, on les exécute toutes et on rassemble les erreurs (module 12).
:::

::: quiz Question 25
En ordre **normal**, à quoi se réduit \((\lambda x.\, y)\ \Omega\), où \(\Omega = (\lambda x.\, x\, x)(\lambda x.\, x\, x)\) ?
- [x] À \(y\), en un pas
- [ ] Il diverge, comme \(\Omega\)
- [ ] À \(\Omega\)
- [ ] À \(\lambda x.\, y\)
> L'ordre normal applique la fonction avant d'évaluer l'argument : comme \(x\) n'apparaît pas dans le corps, \(\Omega\) est jeté sans être évalué. L'ordre applicatif (celui de Rust) évaluerait \(\Omega\) d'abord et ne terminerait jamais. C'est pourquoi on écrit `unwrap_or_else(|| …)` (module 13).
:::

::: quiz Question 26
Selon la correspondance de Curry-Howard, que représente le type `(A, B)` en logique ?
- [ ] \(A \lor B\)
- [x] \(A \land B\) : pour construire une paire, il faut une preuve de \(A\) **et** une preuve de \(B\)
- [ ] \(A \Rightarrow B\)
- [ ] La proposition fausse
> Les paires sont des conjonctions, les fonctions des implications, les `enum` à deux variantes des disjonctions et un `enum` vide la proposition fausse (module 13).
:::

## Partie 2 — Exercices de synthèse

::: exo Exercice A — Du style impératif au style fonctionnel
Réécris cette fonction sans `mut` en dehors d'un accumulateur de `fold`, puis ajoute la température **moyenne**
de chaque ville.

```rust
use std::collections::BTreeMap;

fn maxima(releves: &[(&str, f64)]) -> BTreeMap<String, f64> {
    let mut res = BTreeMap::new();
    for i in 0..releves.len() {
        let (ville, t) = releves[i];
        if !res.contains_key(ville) || t > res[ville] {
            res.insert(ville.to_string(), t);
        }
    }
    res
}

fn main() {
    let r = [("Lyon", 21.0), ("Lille", 15.5), ("Lyon", 24.5), ("Lille", 14.0), ("Nice", 26.0)];
    println!("{:?}", maxima(&r));   // {"Lille": 15.5, "Lyon": 24.5, "Nice": 26.0}
}
```
?? Voir la solution
```rust
use std::collections::BTreeMap;

#[derive(Debug, Clone, Copy)]
struct Resume { max: f64, somme: f64, n: u32 }

fn resumer<'a>(releves: &[(&'a str, f64)]) -> BTreeMap<&'a str, Resume> {
    releves.iter().fold(BTreeMap::new(), |mut acc, &(ville, t)| {
        acc.entry(ville)
            .and_modify(|r: &mut Resume| { r.max = r.max.max(t); r.somme += t; r.n += 1; })
            .or_insert(Resume { max: t, somme: t, n: 1 });
        acc
    })
}

fn main() {
    let r = [("Lyon", 21.0), ("Lille", 15.5), ("Lyon", 24.5), ("Lille", 14.0), ("Nice", 26.0)];
    for (ville, s) in resumer(&r) {
        println!("{ville} : max {} moyenne {:.2}", s.max, s.somme / s.n as f64);
    }
    // Lille : max 15.5 moyenne 14.75
    // Lyon : max 24.5 moyenne 22.75
    // Nice : max 26 moyenne 26.00
}
```

`entry(..).and_modify(..).or_insert(..)` traite « déjà vu » et « première fois » en une expression. La durée de vie
`'a` indique que les clés du résultat empruntent les noms de villes des relevés (aucune copie de chaîne). Le résumé
(max, somme, effectif) est un **monoïde** : la même fonction parallélisée avec rayon donnerait le même résultat.
:::

::: exo Exercice B — Une machine à états sûre
Modélise un feu tricolore piéton avec `enum Feu { Rouge { attente_s: u32 }, Vert { restant_s: u32 }, Orange }`.
Écris `fn suivant(f: Feu, appui_bouton: bool) -> Feu` : Rouge passe au Vert si le bouton a été pressé et que
l'attente dépasse 30 s (sinon l'attente augmente de 10 s) ; Vert décompte de 10 s puis passe à l'Orange ; Orange
passe au Rouge. Simule 8 pas avec `iter::successors` en appuyant au 2e pas.
?? Voir la solution
```rust
use std::iter;

#[derive(Debug, Clone, Copy, PartialEq)]
enum Feu { Rouge { attente_s: u32 }, Vert { restant_s: u32 }, Orange }

fn suivant(f: Feu, appui_bouton: bool) -> Feu {
    match f {
        Feu::Rouge { attente_s } if appui_bouton && attente_s >= 30 => Feu::Vert { restant_s: 20 },
        Feu::Rouge { attente_s } => Feu::Rouge { attente_s: attente_s + 10 },
        Feu::Vert { restant_s } if restant_s > 10 => Feu::Vert { restant_s: restant_s - 10 },
        Feu::Vert { .. } => Feu::Orange,
        Feu::Orange => Feu::Rouge { attente_s: 0 },
    }
}

fn main() {
    let etats: Vec<(u32, Feu)> = iter::successors(Some((0u32, Feu::Rouge { attente_s: 0 })), |&(pas, f)| {
        let appui = pas >= 2;                       // le bouton est pressé à partir du 2e pas
        Some((pas + 1, suivant(f, appui)))
    }).take(8).collect();
    for (pas, f) in etats { println!("{pas} {f:?}"); }
    // 0 Rouge { attente_s: 0 }
    // 1 Rouge { attente_s: 10 }
    // 2 Rouge { attente_s: 20 }
    // 3 Rouge { attente_s: 30 }
    // 4 Vert { restant_s: 20 }
    // 5 Vert { restant_s: 10 }
    // 6 Orange
    // 7 Rouge { attente_s: 0 }
}
```

Chaque état ne transporte que ses données (pas de « temps restant » sur un feu rouge) ; la transition est une
fonction **pure** `(état, événement) → état` (le principe de Redux, d'Elm ou des automates), donc facile à tester
et à rejouer ; `successors` déroule la simulation sans boucle ni variable mutable.
:::

::: exo Exercice C — Composer une liste de fonctions
Écris `fn composer_tout(fs: Vec<Box<dyn Fn(i32) -> i32>>) -> impl Fn(i32) -> i32` qui renvoie la fonction qui
applique toutes les fonctions de la liste **dans l'ordre**. Que renvoie-t-elle pour une liste vide ?
?? Voir la solution
```rust
fn composer_tout(fs: Vec<Box<dyn Fn(i32) -> i32>>) -> impl Fn(i32) -> i32 {
    move |x| fs.iter().fold(x, |acc, f| f(acc))
}

fn main() {
    let pipeline = composer_tout(vec![Box::new(|x| x + 1), Box::new(|x| x * 10), Box::new(|x| x - 3)]);
    println!("{}", pipeline(4));                  // ((4 + 1) × 10) − 3 = 47
    let identite = composer_tout(vec![]);
    println!("{}", identite(4));                  // 4
}
```

Avec une liste vide, `fold` renvoie sa valeur initiale : la fonction composée est l'**identité**. C'est l'élément
neutre de la composition : (fonctions, ∘, identité) forme un **monoïde**, comme (entiers, +, 0). `move` est
indispensable : la closure renvoyée doit posséder le `Vec` de fonctions.
:::

## Diagnostic : quoi réviser

| Questions ratées | Notion | Module |
|---|---|---|
| 1 | pureté, effets de bord, mutation locale | [Module 0 — Penser fonctionnel](cours.html?c=RUSTFP&m=penser-fonctionnel) |
| 4, 14, 15, exercice C | closures, `Fn` / `FnMut` / `FnOnce`, `move`, renvoyer des closures | [Module 1 — Fonctions et closures](cours.html?c=RUSTFP&m=fonctions-closures) |
| 2, 3, 5, 16 | paresse, `fold` / `reduce` / `scan` | [Module 2 — Itérateurs](cours.html?c=RUSTFP&m=iterateurs) |
| 6, 7, 8, 9, exercice B | `Option`, `Result`, `collect` en `Result`, types somme, exhaustivité | [Module 3 — Types algébriques](cours.html?c=RUSTFP&m=types-algebriques) |
| 10 | récursion, pile, appels terminaux | [Module 4 — Récursion](cours.html?c=RUSTFP&m=recursion-immutabilite) |
| 11, exercice A | monoïdes, agrégations fusionnables | [Module 5 — Traits et abstractions](cours.html?c=RUSTFP&m=traits-abstractions) |
| 12, 13 | rayon, Polars, paresse à grande échelle | [Module 6 — PF et data](cours.html?c=RUSTFP&m=fp-data) |
| 17, 18 | parseurs, combinateurs, nom | [Module 7 — Parseurs](cours.html?c=RUSTFP&m=parseurs-nom) |
| 19 | tests par propriétés, générateurs | [Module 8 — proptest](cours.html?c=RUSTFP&m=tests-proprietes) |
| 20, 21 | futures paresseuses, concurrence | [Module 9 — Asynchrone](cours.html?c=RUSTFP&m=async-fonctionnel) |
| 22 | itertools, générateurs Python | [Module 10 — PF en Python](cours.html?c=RUSTFP&m=pf-python) |
| 23, 24 | foncteurs, applicatifs, monades | [Module 12 — Foncteurs et monades](cours.html?c=RUSTFP&m=foncteurs-monades) |
| 25, 26 | λ-calcul, évaluation, Curry-Howard | [Module 13 — Fondements](cours.html?c=RUSTFP&m=lambda-calcul) |

::: tip Et ensuite ?
- Pratiquer : les puzzles d'[Advent of Code](https://adventofcode.com/) se résolvent très bien avec des chaînes
  d'itérateurs, et les [exercices Rust d'Exercism](https://exercism.org/tracks/rust) sont corrigés par des mentors.
- Explorer : la crate `itertools`, `rayon` sur un vrai jeu de données, Polars sur un CSV de plusieurs millions de lignes.
- Comparer : un module d'OCaml ou de Haskell montre les mêmes idées poussées à l'extrême (pureté, types d'ordre supérieur).
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/13-lambda-calcul|Module 13 — Aux fondements : λ-calcul, stratégies d'évaluation, typage et Curry-Howard]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
