---
title: Module 12 — Foncteurs, applicatifs et monades : le motif commun
subtitle: Option, Result, les itérateurs, les parseurs et les futures partagent les mêmes deux opérations. Leur donner un nom, c'est comprendre d'un coup la moitié du cours, et lire n'importe quel code Haskell, Scala ou F#.
domains: IA, DATA
tags: foncteur, functor, map, applicatif, applicative, zip, validation, monade, monad, and_then, flat_map, bind, >>=, return, pure, opérateur ?, notation do, lois, identité, composition, associativité, effets, State, Writer, types d'ordre supérieur, HKT, GAT, théorie des catégories, Haskell
niveau: Avancé (approfondissement)
duree: 100 min
objectifs: Reconnaître un **foncteur** (`map`) et vérifier ses deux lois ; comprendre pourquoi Rust n'a pas de trait `Functor` (types d'ordre supérieur) et comment les **GAT** s'en approchent ; distinguer **applicatif** (calculs indépendants, erreurs cumulables) et **monade** (calculs dépendants, `and_then`) ; vérifier les trois lois de la monade ; voir `?` comme la notation `do` de Rust ; enchaîner des calculs à état sans mutation (monade **State**).
---

::: goal Prérequis
- **Module 2** (itérateurs, `flat_map`), **module 3** (`Option`, `Result`, `and_then`, `?`), **module 5** (traits, monoïdes), **module 7** (parseurs), **module 9** (futures).
- Ce module est un **approfondissement** : il ne présente presque aucun outil nouveau, il donne un **nom** et des **lois** à ce que tu utilises déjà.
:::

## 1. Le même motif, partout

Depuis le début du cours, tu as rencontré plusieurs « boîtes » qui contiennent zéro, une ou plusieurs valeurs, avec un **contexte** :

| Type | Contexte | `map` | Enchaîner un calcul qui renvoie lui-même une boîte |
| --- | --- | --- | --- |
| `Option<T>` | peut-être absent | `map` | `and_then` |
| `Result<T, E>` | peut échouer | `map` | `and_then`, `?` |
| itérateur | plusieurs valeurs | `map` | `flat_map` |
| parseur (module 7) | consomme une entrée | `.map(...)` | séquence de parseurs |
| `Future` (module 9) | plus tard | `async { f(x.await) }` | `.await` |

```rust
fn main() {
    let o: Option<i32> = Some(3);
    let r: Result<i32, String> = Ok(3);
    let v = vec![1, 2, 3];
    println!("{:?}", o.map(|x| x * 10));                              // Some(30)
    println!("{:?}", r.map(|x| x * 10));                              // Ok(30)
    println!("{:?}", v.iter().map(|x| x * 10).collect::<Vec<_>>());   // [10, 20, 30]
    println!("{:?}", None::<i32>.map(|x| x * 10));                    // None
}
```

Dans les trois cas, `map` applique une fonction **à l'intérieur** de la boîte sans toucher au contexte : un `None` reste `None`, une erreur reste une erreur, une liste garde sa longueur.

## 2. Les foncteurs

::: def Foncteur
Un **foncteur** est un type « boîte » `F<A>` muni d'une opération `map : F<A> × (A → B) → F<B>` qui respecte deux **lois** :

1. **Identité** : `x.map(|a| a) == x`
2. **Composition** : `x.map(f).map(g) == x.map(|a| g(f(a)))`
:::

Les lois sont ce qui rend `map` **prévisible** : elle ne peut ni ajouter, ni retirer, ni réordonner des éléments, ni « tricher » avec le contexte. La loi de composition autorise aussi une **optimisation** : fusionner deux `map` en un seul (c'est ce que font l'optimiseur de Polars et le compilateur de Rust avec les chaînes d'itérateurs, module 6).

```rust
fn main() {
    let f = |x: i32| x + 1;
    let g = |x: i32| x * 2;
    for o in [None, Some(-3), Some(0), Some(7)] {
        assert_eq!(o.map(|x| x), o);                          // identité
        assert_eq!(o.map(f).map(g), o.map(|x| g(f(x))));      // composition
    }
    let v = vec![1, 2, 3];
    assert_eq!(
        v.iter().map(|&x| f(x)).map(g).collect::<Vec<_>>(),
        v.iter().map(|&x| g(f(x))).collect::<Vec<_>>()
    );
    println!("lois du foncteur vérifiées");                   // lois du foncteur vérifiées
}
```

Pour une vraie vérification, on écrirait ces lois en **tests par propriétés** (module 8) : `proptest` génère des centaines de valeurs et de fonctions d'entrée.

### 2.1 Pourquoi Rust n'a pas de trait `Functor`

En Haskell, on écrit une fois pour toutes la classe `Functor f`, où `f` est un **constructeur de type** (`Maybe`, `[]`…), c'est-à-dire un type **qui attend un paramètre**. Rust ne permet pas d'abstraire sur `Option` « sans son paramètre » : c'est l'absence de **types d'ordre supérieur** (*higher-kinded types*, HKT).

```rust
// Ce qu'on voudrait écrire, mais qui n'est pas du Rust valide :
// trait Foncteur { fn map<A, B>(self: Self<A>, f: impl Fn(A) -> B) -> Self<B>; }
```

Depuis Rust 1.65 (2022), les **types associés génériques** (GAT) permettent une approximation : le trait déclare « la même boîte, avec un autre contenu ».

```rust
trait Foncteur {
    type Contenu;
    type Avec<B>;
    fn fmap<B>(self, f: impl FnMut(Self::Contenu) -> B) -> Self::Avec<B>;
}

impl<A> Foncteur for Option<A> {
    type Contenu = A;
    type Avec<B> = Option<B>;
    fn fmap<B>(self, f: impl FnMut(A) -> B) -> Option<B> {
        self.map(f)
    }
}

impl<A> Foncteur for Vec<A> {
    type Contenu = A;
    type Avec<B> = Vec<B>;
    fn fmap<B>(self, f: impl FnMut(A) -> B) -> Vec<B> {
        self.into_iter().map(f).collect()
    }
}

fn doubler<F: Foncteur<Contenu = i32>>(x: F) -> F::Avec<i32> {
    x.fmap(|n| n * 2)                                    // écrit UNE fois, pour tout foncteur
}

fn main() {
    println!("{:?}", doubler(Some(21)));                 // Some(42)
    println!("{:?}", doubler(vec![1, 2, 3]));            // [2, 4, 6]
}
```

En pratique, la bibliothèque standard ne le fait pas : chaque type a son `map`, avec la variante de closure la mieux adaptée (`FnOnce` pour `Option`, `FnMut` pour les itérateurs), et les **performances** priment sur l'abstraction. Retiens surtout le **vocabulaire** et les **lois**.

::: quiz Quiz 12.1 — Une fausse `map`
Un collègue écrit, pour son type `Panier<T>`, une méthode `map` qui applique la fonction à chaque article, **puis retire les doublons**. Qu'est-ce qui ne va pas ?
- [ ] Rien, c'est une optimisation
- [x] La loi de composition peut casser : retirer les doublons entre deux `map` n'équivaut pas à le faire une seule fois après la composition
- [ ] La loi d'identité est toujours respectée, donc c'est un foncteur
- [ ] Une `map` ne doit jamais modifier les valeurs
> Avec `f = |x| x % 2` puis `g = |x| x + 1` sur `[1, 3]` : `map(f)` donne `[1, 1]`, dédoublonné en `[1]`, puis `[2]`. Le résultat dépend du découpage en étapes. Pire : l'identité casse aussi dès que le panier contient déjà des doublons. Une telle méthode devrait s'appeler autrement (`map_unique`), pour ne pas tromper ceux qui raisonnent avec les lois.
:::

## 3. Les applicatifs : combiner des calculs indépendants

Avec `map`, on applique une fonction à **une** valeur en boîte. Comment combiner **plusieurs** boîtes indépendantes, par exemple deux `Option` ? C'est le rôle d'un **applicatif** : `pure` (mettre une valeur dans une boîte) et une façon de **combiner** deux boîtes. Pour `Option`, c'est `zip` :

```text
Some(2).zip(Some("a")) == Some((2, "a"))        Some(2).zip(None) == None
```

L'intérêt pratique est ailleurs : quand les calculs sont **indépendants**, on peut les exécuter **tous**, et donc **cumuler les erreurs** au lieu de s'arrêter à la première. C'est exactement ce qu'on veut pour valider un formulaire.

```rust
#[derive(Debug)]
struct Inscription {
    nom: String,
    age: u8,
    email: String,
}

fn valider_nom(s: &str) -> Result<String, String> {
    if s.trim().is_empty() { Err("nom vide".into()) } else { Ok(s.trim().to_string()) }
}

fn valider_age(s: &str) -> Result<u8, String> {
    let a: u8 = s.parse().map_err(|_| format!("âge invalide : {s}"))?;
    if a >= 16 { Ok(a) } else { Err(format!("trop jeune : {a}")) }
}

fn valider_email(s: &str) -> Result<String, String> {
    if s.contains('@') { Ok(s.to_string()) } else { Err(format!("e-mail invalide : {s}")) }
}

// Style « monade » : ? s'arrête à la PREMIÈRE erreur
fn inscrire_monade(nom: &str, age: &str, email: &str) -> Result<Inscription, String> {
    Ok(Inscription { nom: valider_nom(nom)?, age: valider_age(age)?, email: valider_email(email)? })
}

// Style « applicatif » : les trois validations sont indépendantes, on les fait TOUTES
fn inscrire_applicatif(nom: &str, age: &str, email: &str) -> Result<Inscription, Vec<String>> {
    match (valider_nom(nom), valider_age(age), valider_email(email)) {
        (Ok(nom), Ok(age), Ok(email)) => Ok(Inscription { nom, age, email }),
        (n, a, e) => Err([n.err(), a.err(), e.err()].into_iter().flatten().collect()),
    }
}

fn main() {
    println!("{:?}", inscrire_monade("", "12", "lea.fr"));
    println!("{:?}", inscrire_applicatif("", "12", "lea.fr"));
    if let Ok(i) = inscrire_applicatif("Léa", "21", "lea@esgi.fr") {
        println!("{} ({} ans, {})", i.nom, i.age, i.email);
    }
    println!("{:?} {:?}", Some(2).zip(Some("a")), Some(2).zip(None::<&str>));
}
// Err("nom vide")
// Err(["nom vide", "trop jeune : 12", "e-mail invalide : lea.fr"])
// Léa (21 ans, lea@esgi.fr)
// Some((2, "a")) None
```

L'utilisateur qui remplit mal trois champs reçoit **trois** messages d'un coup, au lieu de corriger, renvoyer, et découvrir l'erreur suivante. Les bibliothèques de validation (le crate `validator`, Pydantic en Python) fonctionnent de cette façon.

## 4. Les monades : enchaîner des calculs dépendants

L'applicatif ne suffit plus quand l'étape suivante **dépend** du résultat de la précédente : on ne peut lire le champ `ville` d'un client qu'**après** avoir trouvé le client. Il faut l'opération qu'on appelle `and_then` en Rust, `flatMap` en Scala et en JavaScript, `bind` (`>>=`) en Haskell :

```text
and_then : F<A> × (A → F<B>) → F<B>
```

Avec un simple `map`, on obtiendrait `F<F<B>>` (le fameux `Option<Option<T>>` du module 3) ; `and_then` **aplatit** au passage.

::: def Monade
Une **monade** est un type `F<A>` muni de `pure : A → F<A>` (en Rust : `Some`, `Ok`, `std::iter::once`…) et de `and_then`, qui respectent trois lois :

1. **Identité à gauche** : `pure(a).and_then(f) == f(a)`
2. **Identité à droite** : `m.and_then(pure) == m`
3. **Associativité** : `m.and_then(f).and_then(g) == m.and_then(|x| f(x).and_then(g))`
:::

L'associativité garantit qu'on peut **regrouper** les étapes comme on veut : découper une longue chaîne en fonctions auxiliaires ne change pas le résultat. C'est la même idée que pour un monoïde (module 5), mais pour des fonctions qui renvoient des boîtes.

```rust
fn moitie(x: i32) -> Option<i32> {
    if x % 2 == 0 { Some(x / 2) } else { None }
}

fn racine(x: i32) -> Option<i32> {
    if x >= 0 { Some((x as f64).sqrt() as i32) } else { None }
}

fn main() {
    let pure = Some;                                     // « return » / « pure » pour Option
    for x in [-8, -3, 0, 7, 16, 36] {
        let m = Some(x);
        assert_eq!(pure(x).and_then(moitie), moitie(x));                          // identité à gauche
        assert_eq!(m.and_then(pure), m);                                          // identité à droite
        assert_eq!(
            m.and_then(moitie).and_then(racine),
            m.and_then(|y| moitie(y).and_then(racine))                            // associativité
        );
    }
    println!("lois de la monade vérifiées pour Option");

    // ? est la notation « do » de Rust, spécialisée pour Option et Result
    let chaine = |x: i32| -> Option<i32> {
        let a = moitie(x)?;
        let b = racine(a)?;
        Some(a + b)
    };
    println!("{:?} {:?}", chaine(32), chaine(7));        // Some(20) None
}
```

### 4.1 La monade des listes : `flat_map`

Pour les itérateurs, `pure` produit une séquence d'un seul élément et `and_then` s'appelle `flat_map`. Enchaîner des `flat_map` revient à écrire des **boucles imbriquées** sous forme d'expression, comme une compréhension de liste Python :

```rust
fn main() {
    let triplets: Vec<(u32, u32, u32)> = (1..=20u32)
        .flat_map(|a| (a..=20).flat_map(move |b| (b..=20).map(move |c| (a, b, c))))
        .filter(|&(a, b, c)| a * a + b * b == c * c)
        .collect();
    println!("{:?}", triplets);
    // [(3, 4, 5), (5, 12, 13), (6, 8, 10), (8, 15, 17), (9, 12, 15), (12, 16, 20)]
}
```

### 4.2 Une monade « à état » : calculer sans muter

Un calcul **avec état** peut se décrire comme une fonction pure `S → (A, S)` : elle prend l'état courant, et rend un résultat et le nouvel état. Ces fonctions s'enchaînent avec un `and_then` qui **fait passer l'état** d'une étape à la suivante. Exemple : un générateur pseudo-aléatoire **pur**, qu'on peut rejouer à l'identique à partir de la même graine.

```rust
struct Etat<'a, S, A>(Box<dyn FnOnce(S) -> (A, S) + 'a>);

impl<'a, S: 'a, A: 'a> Etat<'a, S, A> {
    fn pure(a: A) -> Self {
        Etat(Box::new(move |s| (a, s)))
    }
    fn and_then<B: 'a>(self, f: impl FnOnce(A) -> Etat<'a, S, B> + 'a) -> Etat<'a, S, B> {
        Etat(Box::new(move |s| {
            let (a, s2) = (self.0)(s);          // on exécute la première étape…
            (f(a).0)(s2)                        // …et on passe le nouvel état à la suivante
        }))
    }
    fn executer(self, s: S) -> (A, S) {
        (self.0)(s)
    }
}

fn alea<'a>() -> Etat<'a, u64, u64> {
    // générateur congruentiel linéaire : l'état est la graine
    Etat(Box::new(|graine: u64| {
        let suivant = graine.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        (suivant >> 33, suivant)
    }))
}

fn de<'a>() -> Etat<'a, u64, u64> {
    alea().and_then(|x| Etat::pure(x % 6 + 1))
}

fn trois_des<'a>() -> Etat<'a, u64, (u64, u64, u64)> {
    de().and_then(|a| de().and_then(move |b| de().and_then(move |c| Etat::pure((a, b, c)))))
}

fn main() {
    let (tirage, graine) = trois_des().executer(42);
    println!("{:?} {}", tirage, graine);         // (5, 3, 5) 7615522811268512075
    let (tirage2, _) = trois_des().executer(42);
    println!("{}", tirage == tirage2);           // true : même graine, même tirage
}
```

En Rust, on écrirait plutôt une simple `struct` avec une méthode `&mut self` : c'est plus lisible et plus rapide, et le compilateur contrôle déjà les effets grâce à l'emprunt. Mais le principe compte en data : un calcul dont l'état est **explicite** se rejoue, se teste et se parallélise. C'est l'idée des générateurs aléatoires de JAX, où la clé est passée explicitement à chaque appel au lieu d'être un état global caché.

::: quiz Quiz 12.2 — `map` ou `and_then` ?
`trouver_client(id) -> Option<Client>` et `ville(c: &Client) -> Option<String>`. Que renvoie `trouver_client(id).map(|c| ville(&c))` ?
- [ ] `Option<String>`
- [x] `Option<Option<String>>` ; avec `and_then`, on obtient `Option<String>`
- [ ] `String`
- [ ] Une erreur de compilation
> `map` met le résultat de la closure **dans** la boîte : comme la closure renvoie déjà une `Option`, on obtient deux couches. `and_then` est exactement « `map` puis aplatir » (`flatten`). Repérer un `Option<Option<_>>` ou un `Vec<Vec<_>>` inattendu, c'est souvent le signe qu'il fallait un `and_then` ou un `flat_map`.
:::

::: quiz Quiz 12.3 — Applicatif ou monade ?
Pour un formulaire d'inscription, on veut afficher **toutes** les erreurs de saisie d'un coup. Pourquoi ne peut-on pas le faire avec `?` ?
- [ ] Parce que `?` ne fonctionne qu'avec `Option`
- [x] Parce que `?` enchaîne des étapes **dépendantes** et s'arrête à la première erreur ; pour cumuler, il faut traiter les validations comme **indépendantes** (style applicatif)
- [ ] Parce que `?` est lent
- [ ] On peut, en ajoutant `.unwrap()`
> Avec `and_then` (et donc `?`), l'étape suivante peut dépendre de la valeur précédente : si celle-ci manque, impossible de continuer. Quand les champs se valident séparément, rien n'empêche de tous les vérifier, puis de rassembler les erreurs. Choisir l'abstraction **la plus faible** qui suffit (foncteur, puis applicatif, puis monade) donne plus de liberté : cumul d'erreurs, et même exécution **parallèle** des étapes indépendantes, comme `join_all` (module 9).
:::

## 5. Pourquoi Rust n'a pas de trait `Monad`

Au-delà des types d'ordre supérieur, il y a trois raisons de fond :

- **Les closures ne sont pas toutes égales** : `Option::and_then` prend un `FnOnce`, `Iterator::flat_map` un `FnMut`, et les futures exigent souvent `Send + 'static`. Un trait unique devrait choisir, ou devenir très compliqué.
- **Le flot de contrôle** : `?`, `return`, `break` et `.await` agissent sur la **fonction englobante**. Une closure passée à `and_then` ne peut pas faire `return` de la fonction appelante. Rust a préféré des syntaxes dédiées (`?`, `async`/`.await`), plus ergonomiques que des chaînes de `and_then`.
- **Les performances** : chaque type a son implémentation, que le compilateur optimise à fond, sans allocation (`Box<dyn Fn>`) ni indirection.

Résultat : Rust a les monades **en pratique** (`Option`, `Result`, `Iterator`, `Future`), avec la syntaxe la plus agréable pour chaque cas, mais pas l'abstraction générique. Haskell, Scala (Cats) et F# (*computation expressions*) ont fait le choix inverse.

::: info λ Côté Haskell
En Haskell, les trois notions sont des **classes de types** de la bibliothèque standard (`Functor`, `Applicative`, `Monad`), et la notation `do` fonctionne pour **n'importe quelle** monade : `Maybe`, les listes, `IO`, les parseurs Parsec, l'état…

```haskell
moitie :: Int -> Maybe Int
moitie x = if even x then Just (x `div` 2) else Nothing

chaine :: Int -> Maybe Int
chaine x = do          -- le « ? » de Rust, généralisé à toute monade
  a <- moitie x
  b <- moitie a
  return (a + b)

main :: IO ()
main = do
  print (fmap (+ 1) (Just 2), fmap (+ 1) [1, 2, 3])   -- (Just 3,[2,3,4]) : foncteurs
  print ((+) <$> Just 3 <*> Just 4)                    -- Just 7 : applicatif
  print (chaine 8, chaine 6)                           -- (Just 6,Nothing) : monade
  print [(a, b) | a <- [1, 2], b <- "xy"]              -- [(1,'x'),(1,'y'),(2,'x'),(2,'y')]
```
:::

::: exo Exercice 1 — `traverse` sans le savoir
On a une liste de chaînes et une fonction `parse : &str -> Result<i32, ParseIntError>`. (a) Que renvoie `v.iter().map(|s| s.parse::<i32>())` ? (b) Comment obtenir un `Result<Vec<i32>, _>` (tout ou rien) ? (c) Comment l'appelle-t-on en Haskell ?
?? Voir la solution
(a) Un itérateur de `Result<i32, _>` : des boîtes dans une liste. (b) `collect::<Result<Vec<_>, _>>()` **retourne** les couches : une liste dans une boîte, qui s'arrête à la première erreur (module 2).
```rust
fn main() {
    let ok: Result<Vec<i32>, _> = ["1", "2", "3"].iter().map(|s| s.parse::<i32>()).collect();
    let ko: Result<Vec<i32>, _> = ["1", "x", "3"].iter().map(|s| s.parse::<i32>()).collect();
    println!("{:?}", ok);                     // Ok([1, 2, 3])
    println!("{}", ko.is_err());              // true
    let o: Option<Vec<i32>> = [Some(1), Some(2)].into_iter().collect();
    println!("{:?}", o);                      // Some([1, 2])
}
```
(c) C'est `traverse` (ou `mapM`) : `traverse parse ["1", "2", "3"]` donne `Right [1, 2, 3]`. On le retrouve dans `try_join_all` (module 9), le `traverse` des futures : une liste de futures devient une future de liste.
:::

::: exo Exercice 2 — Une monade « journal » (Writer)
Écris des fonctions qui renvoient `(valeur, Vec<String>)`, une valeur accompagnée d'un journal, et une fonction `lier` qui les enchaîne en **concaténant** les journaux. Vérifie l'associativité sur un exemple.
?? Voir la solution
```rust
type Journal<A> = (A, Vec<String>);

fn pure<A>(a: A) -> Journal<A> {
    (a, vec![])
}

fn lier<A, B>((a, mut log): Journal<A>, f: impl FnOnce(A) -> Journal<B>) -> Journal<B> {
    let (b, log2) = f(a);
    log.extend(log2);                      // les journaux forment un monoïde (concaténation)
    (b, log)
}

fn doubler(x: i32) -> Journal<i32> {
    (x * 2, vec![format!("doubler {x}")])
}

fn ajouter3(x: i32) -> Journal<i32> {
    (x + 3, vec![format!("ajouter 3 à {x}")])
}

fn main() {
    let gauche = lier(lier(pure(5), doubler), ajouter3);
    let droite = lier(pure(5), |x| lier(doubler(x), ajouter3));
    println!("{:?}", gauche);   // (13, ["doubler 5", "ajouter 3 à 10"])
    println!("{}", gauche == droite);   // true
}
```
L'associativité de la monade vient directement de celle de la concaténation (un **monoïde**, module 5). C'est la monade `Writer` de Haskell ; en Rust, on passerait plutôt un `&mut Vec<String>` ou on utiliserait le crate `tracing`.
:::

::: culture Culture & histoire
- **1945** — Samuel Eilenberg et Saunders Mac Lane fondent la **théorie des catégories**, où naissent les notions de foncteur et, un peu plus tard (Godement, 1958 ; Mac Lane popularise le nom), de **monade**.
- **1989-1991** — Eugenio Moggi montre que les monades décrivent les **effets** de calcul (exceptions, état, non-déterminisme) de façon uniforme ; **1992** — Philip Wadler en fait un outil de programmation dans *Monads for functional programming*.
- **1996** — Haskell 1.3 adopte les **entrées-sorties monadiques** (`IO`), qui permettent à un langage pur de dialoguer avec le monde ; la notation `do` suit.
- **2008** — Conor McBride et Ross Paterson publient *Applicative programming with effects* : les applicatifs entrent en scène, entre foncteurs et monades.
- **2007** — LINQ (C#) apporte `SelectMany`, un `bind` qui ne dit pas son nom ; **2015** — les `Promise` de JavaScript et leur `.then`, monade approximative ; **2016** — Rust stabilise l'opérateur `?` (Rust 1.13), successeur de la macro `try!`.
- Ressources : [Typeclassopedia (wiki Haskell)](https://wiki.haskell.org/Typeclassopedia) · [Wadler, Monads for functional programming (PDF)](https://homepages.inf.ed.ac.uk/wadler/papers/marktoberdorf/baastad.pdf) · [RFC des GAT (Rust)](https://rust-lang.github.io/rfcs/1598-generic_associated_types.html) · [Functors, Applicatives, and Monads in pictures](https://www.adit.io/posts/2013-04-17-functors,_applicatives,_and_monads_in_pictures.html)
:::

## Synthèse

::: note À retenir
- **Foncteur** : `map`, qui transforme le contenu sans toucher au contexte ; lois d'**identité** et de **composition**.
- **Applicatif** : combiner des calculs **indépendants** (`zip`) ; permet de **cumuler les erreurs** et de paralléliser.
- **Monade** : `pure` + `and_then` (`flat_map`, `>>=`) pour des calculs **dépendants** ; lois d'identité à gauche, à droite et d'**associativité**. `map` qui renvoie une boîte → `F<F<_>>` → il fallait `and_then`.
- `?` et `.await` sont les notations `do` de Rust, spécialisées ; `collect` vers `Result` / `Option` et `try_join_all` sont des `traverse`.
- Rust n'a pas de trait `Monad` (pas de HKT, closures `FnOnce` / `FnMut`, flot de contrôle, performances) ; les **GAT** permettent d'en approcher l'idée.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/11-defis|Module 11 — Défis : katas et problèmes façon Advent of Code]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/13-lambda-calcul|Module 13 — Aux fondements : λ-calcul, stratégies d'évaluation, typage et Curry-Howard]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Revoir** : [[Cours/prog-fonctionnelle/md/3-types-algebriques|Module 3 — Types algébriques, Option, Result et combinateurs]] · [[Cours/prog-fonctionnelle/md/9-async-fonctionnel|Module 9 — L'asynchrone vu sous l'angle fonctionnel]]
