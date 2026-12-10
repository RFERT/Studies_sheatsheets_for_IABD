---
title: Module 2 — Itérateurs : la paresse au service des pipelines
subtitle: Le trait Iterator, les adaptateurs et consommateurs à connaître, la paresse observée pas à pas, fold et collect, et comment écrire ses propres itérateurs.
domains: DATA, BIG DATA, IA
tags: Iterator, next, paresse, lazy, adaptateur, consommateur, map, filter, filter_map, flat_map, zip, enumerate, windows, fold, reduce, scan, collect, sum, partition, from_fn, successors, itertools, zero-cost
niveau: Intermédiaire
duree: 90 min
objectifs: Expliquer le trait `Iterator` (une seule méthode obligatoire, `next`) et la différence `iter` / `iter_mut` / `into_iter` ; **prédire l'ordre d'exécution** d'une chaîne paresseuse ; maîtriser le **catalogue** des adaptateurs et consommateurs ; utiliser `fold`, `reduce`, `scan` et les nombreuses formes de **`collect`** (Vec, String, HashMap, `Result`) ; écrire ses **propres itérateurs** (struct, `from_fn`, `successors`) ; éviter les pièges classiques.
---

## 1. Le trait `Iterator` : une seule méthode obligatoire

```rust
pub trait Iterator {
    type Item;                                   // le type des éléments produits
    fn next(&mut self) -> Option<Self::Item>;    // Some(élément) ou None quand c'est fini
    // … plus de 70 méthodes fournies (map, filter, fold, sum…), toutes écrites à partir de next()
}
fn main() {}
```

Tout itérateur est une **machine à états** : chaque appel à `next()` renvoie l'élément suivant (`Some(x)`) ou
annonce la fin (`None`). Une boucle `for` n'est que du sucre syntaxique :

```rust
fn main() {
    let v = vec![10, 20, 30];
    let mut it = v.iter();             // un itérateur qui EMPRUNTE v
    while let Some(x) = it.next() {    // ce que fait vraiment `for x in v.iter()`
        print!("{x} ");
    }
    println!();                         // 10 20 30
}
```

| Méthode | Produit | Effet sur la collection | Boucle équivalente |
|---|---|---|---|
| `v.iter()` | `&T` | emprunt partagé, `v` reste utilisable | `for x in &v` |
| `v.iter_mut()` | `&mut T` | emprunt exclusif : on peut modifier les éléments | `for x in &mut v` |
| `v.into_iter()` | `T` | **consomme** `v` (déplacé) | `for x in v` |

::: tip Itérer sur autre chose qu'un Vec
Presque tout est itérable : les intervalles `0..n` et `0..=n`, les chaînes (`s.chars()`, `s.bytes()`,
`s.lines()`, `s.split(',')`), les `HashMap` (`map.iter()` donne des couples `(&K, &V)`, aussi `keys()` et
`values()`), les `Option` (0 ou 1 élément), les lignes d'un fichier (`BufReader::lines()`).
:::

## 2. La paresse : rien ne se passe avant la consommation

Les **adaptateurs** (`map`, `filter`, `take`…) ne calculent **rien** : ils renvoient un nouvel itérateur qui
**enveloppe** le précédent. Le travail ne commence que lorsqu'un **consommateur** (`collect`, `sum`, `for`…)
appelle `next()`. Chaque élément traverse alors **toute** la chaîne avant que le suivant ne soit tiré.

```rust
fn main() {
    let v: Vec<i32> = (1..=6)
        .map(|x| { println!("  map({x})"); x * 10 })
        .filter(|x| { println!("  filter({x})"); x % 20 == 0 })
        .take(2)
        .collect();
    println!("{v:?}");
}
```

Sortie (lis-la verticalement : chaque élément va jusqu'au bout avant le suivant) :

```text
  map(1)
  filter(10)
  map(2)
  filter(20)
  map(3)
  filter(30)
  map(4)
  filter(40)
[20, 40]
```

Les éléments 5 et 6 ne sont **jamais** calculés : `take(2)` a cessé de tirer la source. Déroule toi-même ce
mécanisme, et compare avec une exécution « impatiente » qui créerait un `Vec` à chaque étape :

::: viz iterateur Déroule la chaîne élément par élément, puis passe en mode impatient pour comparer
:::

::: warn Un itérateur non consommé ne fait rien
`v.iter().map(|x| println!("{x}"));` n'affiche **rien** : la chaîne n'est jamais consommée. Le compilateur prévient
(*unused `Map` that must be used: iterators are lazy and do nothing unless consumed*). Pour un effet de bord,
utilise une boucle `for` ou `for_each`.
:::

::: py Côté Python
Les générateurs Python (`(x * 10 for x in range(1, 7))`, `map`, `filter`, `itertools`) sont aussi paresseux, avec
le même ordre d'évaluation « élément par élément ». En revanche, une compréhension de liste `[…]` est **impatiente**
et crée une liste complète à chaque étape. Différence de taille : en Rust, la chaîne est compilée en une seule
boucle native, sans objet générateur à l'exécution.
:::

::: quiz Quiz 2.1
Combien de fois la closure de `map` est-elle appelée dans `(1..=1_000_000).map(|x| x * x).find(|&c| c > 50)` ?
- [ ] 1 000 000 fois
- [x] 8 fois
- [ ] 7 fois
- [ ] Une seule fois
> Grâce à la paresse, `find` tire les éléments un par un et s'arrête dès que le prédicat est vrai. 7² = 49 ne convient pas, 8² = 64 > 50 : `map` a été appelée pour x = 1 à 8, soit 8 fois. Le million d'éléments n'existe jamais en mémoire.
:::

## 3. Le catalogue des adaptateurs

| Adaptateur | Rôle | Exemple → résultat |
|---|---|---|
| `map(f)` | transformer chaque élément | `[1, 2].map(\|x\| x * 2)` → `2, 4` |
| `filter(p)` | garder si `p` est vrai | `[1, 2, 3].filter(\|x\| x % 2 == 1)` → `1, 3` |
| `filter_map(f)` | transformer **et** filtrer (`f` renvoie une `Option`) | `["4", "a"].filter_map(\|s\| s.parse().ok())` → `4` |
| `flat_map(f)` / `flatten()` | aplatir un niveau d'imbrication | `[[1, 2], [3]].flatten()` → `1, 2, 3` |
| `enumerate()` | ajouter l'indice | `["a", "b"]` → `(0, "a"), (1, "b")` |
| `zip(autre)` | marcher en parallèle (s'arrête au plus court) | `[1, 2].zip(["a", "b"])` → `(1, "a"), (2, "b")` |
| `chain(autre)` | mettre bout à bout | `[1].chain([2, 3])` → `1, 2, 3` |
| `take(n)` / `skip(n)` | les n premiers / tout sauf les n premiers | `(1..).take(3)` → `1, 2, 3` |
| `take_while(p)` / `skip_while(p)` | tant que `p` est vrai | `[1, 2, 5, 1].take_while(\|x\| x < 3)` → `1, 2` |
| `step_by(n)` | un élément sur n | `(0..10).step_by(3)` → `0, 3, 6, 9` |
| `rev()` | à l'envers (itérateurs « doubles ») | `(1..4).rev()` → `3, 2, 1` |
| `copied()` / `cloned()` | `&T` → `T` (copie / clone) | `v.iter().copied()` |
| `peekable()` | regarder le suivant sans le consommer (`peek`) | analyseurs lexicaux |
| `inspect(f)` | observer au passage (débogage) | `.inspect(\|x\| println!("{x:?}"))` |
| `scan(état, f)` | comme `fold` mais émet chaque état | sommes cumulées |
| `windows(n)` / `chunks(n)` | **sur les slices** : fenêtres glissantes / paquets | `[1, 2, 3].windows(2)` → `[1, 2], [2, 3]` |

```rust
fn main() {
    let lignes = ["3;Ada", "x;Bob", "17;Cy", "8;Dee"];
    // filter_map : parser et ignorer les lignes invalides en une étape
    let ages: Vec<u32> = lignes.iter()
        .filter_map(|l| l.split(';').next()?.parse().ok())
        .collect();
    println!("{ages:?}");                                         // [3, 17, 8]

    // windows : moyennes mobiles sur 3 points (séries temporelles)
    let temp = [12.0, 14.0, 13.0, 17.0, 19.0];
    let moyennes: Vec<f64> = temp.windows(3).map(|w| w.iter().sum::<f64>() / 3.0).collect();
    println!("{moyennes:?}");                                     // [13.0, 14.666666666666666, 16.333333333333332]

    // zip + enumerate : comparer deux séries élément par élément
    let prevu = [10, 20, 30];
    let reel = [11, 18, 30];
    for (i, (p, r)) in prevu.iter().zip(reel.iter()).enumerate() {
        println!("jour {i} : écart {}", r - p);                   // 1, -2, 0
    }

    // flat_map : tous les mots de toutes les phrases
    let phrases = ["le chat dort", "le chien"];
    let mots: Vec<&str> = phrases.iter().flat_map(|p| p.split_whitespace()).collect();
    println!("{mots:?}");                                         // ["le", "chat", "dort", "le", "chien"]
}
```

::: tip Le `?` dans une closure qui renvoie une `Option`
Dans `filter_map(|l| l.split(';').next()?.parse().ok())`, le `?` fonctionne car la closure renvoie une `Option` :
si `next()` renvoie `None`, la closure renvoie `None` immédiatement. On y revient au module 3.
:::

## 4. Les consommateurs, `fold` et `collect`

| Consommateur | Renvoie | Remarque |
|---|---|---|
| `collect()` | une collection (`Vec`, `String`, `HashMap`…) | le type cible doit être connu (annotation ou turbofish `collect::<Vec<_>>()`) |
| `sum()` / `product()` | un nombre | type souvent à préciser : `sum::<i32>()` |
| `count()` | `usize` | consomme tout |
| `min()` / `max()` | `Option<T>` | exige `Ord` : **pas** pour `f64` → `max_by(\|a, b\| a.total_cmp(b))` |
| `min_by_key(f)` / `max_by_key(f)` | `Option<T>` | l'élément qui minimise / maximise une clé |
| `find(p)` / `position(p)` / `find_map(f)` | `Option` | s'arrêtent au premier succès |
| `any(p)` / `all(p)` | `bool` | court-circuitent |
| `fold(init, f)` | une valeur | **le** consommateur universel |
| `reduce(f)` | `Option<T>` | comme `fold`, avec le 1er élément comme valeur initiale |
| `partition(p)` | `(B, B)` | sépare en deux collections |
| `unzip()` | `(A, B)` | sépare des couples |
| `last()` / `nth(n)` | `Option<T>` | |
| `for_each(f)` | `()` | pour un effet de bord en fin de chaîne |

### `fold` : le consommateur universel

`fold(init, f)` part de `init` et combine chaque élément avec l'**accumulateur** :
\[ \text{fold}(a_0, f, [x_1, \dots, x_n]) = f(\dots f(f(a_0, x_1), x_2) \dots, x_n) \]
`sum`, `count`, `max`, `collect` pourraient tous s'écrire avec `fold`. Suis l'accumulateur :

::: viz fold Avance élément par élément, change d'opération, coche « entrée vide »
:::

::: theorem `fold` contre `reduce`
`fold` a une valeur initiale : sur un itérateur vide, il la renvoie. `reduce` n'en a pas : sur un itérateur vide,
il n'a rien à renvoyer, d'où son type de retour **`Option<T>`**. Même logique pour `max`, `min`, `last`.
:::

### Les mille visages de `collect`

```rust
use std::collections::{BTreeMap, HashSet};

fn main() {
    let mots = ["rust", "data", "rust", "ia"];

    let v: Vec<&str> = mots.iter().copied().collect();
    let uniques: HashSet<&str> = mots.iter().copied().collect();
    let phrase: String = mots.iter().map(|m| m.to_uppercase()).collect::<Vec<_>>().join(" ");
    let initiales: String = mots.iter().filter_map(|m| m.chars().next()).collect();
    let longueurs: BTreeMap<&str, usize> = mots.iter().map(|m| (*m, m.len())).collect();

    // collect dans un Result : s'arrête à la PREMIÈRE erreur
    let ok: Result<Vec<i32>, _> = ["1", "2", "3"].iter().map(|s| s.parse::<i32>()).collect();
    let ko: Result<Vec<i32>, _> = ["1", "x", "3"].iter().map(|s| s.parse::<i32>()).collect();

    let (pairs, impairs): (Vec<i32>, Vec<i32>) = (1..=6).partition(|x| x % 2 == 0);

    println!("{} {} {phrase} {initiales}", v.len(), uniques.len());   // 4 3 RUST DATA RUST IA rdri
    println!("{longueurs:?}");          // {"data": 4, "ia": 2, "rust": 4}
    println!("{ok:?} {}", ko.is_err()); // Ok([1, 2, 3]) true
    println!("{pairs:?} {impairs:?}");  // [2, 4, 6] [1, 3, 5]
}
```

::: tip `collect` dans un `Result` (ou une `Option`)
Un itérateur de `Result<T, E>` peut être collecté en `Result<Vec<T>, E>` : on obtient `Ok(vec)` si **tout** a réussi,
sinon la **première** `Err`, et la lecture s'arrête là. C'est la façon idiomatique de valider tout un fichier :
« tout ou rien ».
:::

::: quiz Quiz 2.2
Que vaut `[3, 7, 2].iter().fold(String::new(), |acc, x| format!("{acc}{x}"))` ?
- [ ] `12`
- [x] `"372"`
- [ ] `"273"`
- [ ] `Some("372")`
> `fold` part de la chaîne vide et ajoute chaque élément à droite, dans l'ordre : `"" → "3" → "37" → "372"`. Il renvoie directement la valeur finale (pas d'`Option`, car il y a une valeur initiale). Note : `format!` crée une nouvelle `String` à chaque tour ; `push_str` sur l'accumulateur évite ces allocations.
:::

::: quiz Quiz 2.3
Pourquoi `let m = vec![1.5, 0.2].iter().max();` ne compile-t-il pas ?
- [ ] `max` n'existe que sur les entiers non signés
- [x] `f64` n'implémente pas `Ord`, car `NaN` n'est comparable à rien
- [ ] Il faut écrire `into_iter()`
- [ ] Il faut d'abord trier le vecteur
> `max` exige un ordre **total** (`Ord`). Les flottants n'ont qu'un ordre partiel (`PartialOrd`) à cause de `NaN`. Solutions : `max_by(|a, b| a.total_cmp(b))`, ou `fold(f64::NEG_INFINITY, f64::max)`.
:::

## 5. Un pipeline complet : analyser des notes

```rust
use std::collections::HashMap;

#[derive(Debug)]
struct Eleve { nom: &'static str, note: f64, groupe: char }

fn main() {
    let eleves = vec![
        Eleve { nom: "Ada", note: 17.5, groupe: 'A' },
        Eleve { nom: "Bob", note: 8.0, groupe: 'B' },
        Eleve { nom: "Cy", note: 12.5, groupe: 'A' },
        Eleve { nom: "Dee", note: 15.0, groupe: 'B' },
        Eleve { nom: "Eve", note: 9.5, groupe: 'A' },
    ];

    // Top 3 (trier une copie des références, pas les données)
    let mut tries: Vec<&Eleve> = eleves.iter().collect();
    tries.sort_by(|a, b| b.note.total_cmp(&a.note));
    let podium: Vec<&str> = tries.iter().take(3).map(|e| e.nom).collect();

    // Moyenne
    let moyenne = eleves.iter().map(|e| e.note).sum::<f64>() / eleves.len() as f64;

    // « GROUP BY groupe » avec fold : (somme, effectif) par groupe
    let par_groupe: HashMap<char, (f64, u32)> = eleves.iter().fold(HashMap::new(), |mut acc, e| {
        let entree = acc.entry(e.groupe).or_insert((0.0, 0));
        entree.0 += e.note;
        entree.1 += 1;
        acc
    });
    let mut moyennes: Vec<(char, f64)> = par_groupe.iter().map(|(g, (s, n))| (*g, s / *n as f64)).collect();
    moyennes.sort_by_key(|(g, _)| *g);

    // Reçus / ajournés
    let (recus, ajournes): (Vec<&Eleve>, Vec<&Eleve>) = eleves.iter().partition(|e| e.note >= 10.0);

    println!("podium {podium:?}, moyenne {moyenne:.2}");   // podium ["Ada", "Dee", "Cy"], moyenne 12.50
    println!("{moyennes:?}");                               // [('A', 13.166666666666666), ('B', 11.5)]
    println!("{} reçus, {} ajournés", recus.len(), ajournes.len());   // 3 reçus, 2 ajournés
}
```

::: data C'est du SQL / Pandas en Rust
Ce programme fait l'équivalent de `ORDER BY note DESC LIMIT 3`, `AVG(note)`, `GROUP BY groupe` et d'un filtre
booléen, avec les mêmes idées que `df.groupby("groupe")["note"].mean()`. Spark, Polars ou DataFusion (écrits en
Scala et en Rust) exécutent ces mêmes opérations fonctionnelles, mais sur des milliards de lignes et en parallèle.
:::

## 6. Écrire ses propres itérateurs

### Avec une `struct` et `impl Iterator`

```rust
struct Fibonacci { a: u64, b: u64 }

impl Iterator for Fibonacci {
    type Item = u64;
    fn next(&mut self) -> Option<u64> {
        let actuel = self.a;
        let suivant = self.a.checked_add(self.b)?;   // s'arrête proprement avant de déborder
        self.a = self.b;
        self.b = suivant;
        Some(actuel)
    }
}

fn fibonacci() -> Fibonacci { Fibonacci { a: 0, b: 1 } }

fn main() {
    // On écrit `next`, on obtient GRATUITEMENT les 70+ autres méthodes
    let premiers: Vec<u64> = fibonacci().take(10).collect();
    let somme_pairs: u64 = fibonacci().take_while(|&x| x < 4_000_000).filter(|x| x % 2 == 0).sum();
    println!("{premiers:?}");          // [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]
    println!("{somme_pairs}");         // 4613732
    println!("{}", fibonacci().count());   // 92 : on s'arrête dès que le calcul du terme suivant déborderait
}
```

### Sans `struct` : `from_fn`, `successors`, `repeat_with`

```rust
use std::iter;

fn main() {
    // successors : chaque élément est calculé à partir du précédent (suite de Syracuse / Collatz)
    let syracuse: Vec<u64> = iter::successors(Some(6u64), |&n| {
        if n == 1 { None } else if n % 2 == 0 { Some(n / 2) } else { Some(3 * n + 1) }
    }).collect();
    println!("{syracuse:?}");          // [6, 3, 10, 5, 16, 8, 4, 2, 1]

    // from_fn : un état capturé par une closure FnMut
    let mut graine = 42u32;
    let pseudo_alea: Vec<u32> = iter::from_fn(|| {
        graine = graine.wrapping_mul(1_103_515_245).wrapping_add(12_345);   // générateur congruentiel
        Some(graine % 100)
    }).take(5).collect();
    println!("{}", pseudo_alea.len());   // 5

    // Itérateurs infinis + take : (1..) ne s'arrête jamais tout seul
    let puissances: Vec<u32> = iter::successors(Some(1u32), |x| x.checked_mul(2)).take(6).collect();
    let carres: Vec<u32> = (1..).map(|x| x * x).take_while(|&c| c < 50).collect();
    println!("{puissances:?} {carres:?}");   // [1, 2, 4, 8, 16, 32] [1, 4, 9, 16, 25, 36, 49]
}
```

## 7. Performance et pièges

::: info Abstractions à coût nul
Chaque adaptateur est une petite `struct` générique (`Map<Filter<Range<i32>, F1>, F2>`) et chaque closure a son propre
type : le compilateur voit tout le pipeline et l'**intègre** (*inlining*) en une seule boucle, souvent vectorisée en
mode `--release`. Les itérateurs suppriment aussi les vérifications de bornes de l'indexation `v[i]`. Pour le
vérifier soi-même : [Compiler Explorer](https://godbolt.org/) compare le code machine des deux versions.
:::

| Piège | Symptôme | Solution |
|---|---|---|
| Chaîne jamais consommée | rien ne se passe, warning *must be used* | `for`, `for_each`, ou un consommateur |
| Type de `collect` inconnu | E0282 / E0283 *type annotations needed* | `let v: Vec<_> = …` ou `collect::<Vec<_>>()` |
| `iter()` donne des références | `&i32` au lieu de `i32`, doubles `&&` dans `filter` | `copied()`, `cloned()`, motifs `\|&&x\|` |
| Modifier la collection pendant qu'on l'itère | E0502 (emprunt) | collecter d'abord les changements, ou `retain` |
| `into_iter()` consomme | E0382 si on réutilise le `Vec` | `iter()` si on en a encore besoin |
| `max` / `sort` sur des `f64` | E0277 : `Ord` non implémenté | `total_cmp`, `max_by` |
| Effets de bord dans `map` | ordre surprenant, rien si non consommé | garder `map` pur ; effets dans `for` |
| `collect` puis `iter` à chaque étape | allocations inutiles | enchaîner les adaptateurs |

::: quiz Quiz 2.4
Que produit `(0..5).zip("abc".chars()).map(|(i, c)| format!("{c}{i}")).collect::<Vec<_>>()` ?
- [ ] `["a0", "b1", "c2", "3", "4"]`
- [x] `["a0", "b1", "c2"]`
- [ ] Une erreur : les deux itérateurs n'ont pas la même longueur
- [ ] `["0a", "1b", "2c"]`
> `zip` s'arrête dès que l'**un** des deux itérateurs est épuisé (ici `"abc"`, 3 caractères). Pas d'erreur, pas de remplissage : si tu veux le contraire, la crate `itertools` propose `zip_longest`. Le `format!` met le caractère en premier.
:::

::: quiz Quiz 2.5
Tu veux savoir si **au moins une** ligne d'un très gros fichier contient « ERROR ». Quel consommateur est le plus adapté ?
- [ ] `lignes.filter(|l| l.contains("ERROR")).count() > 0`
- [x] `lignes.any(|l| l.contains("ERROR"))`
- [ ] `lignes.collect::<Vec<_>>().contains(...)`
- [ ] `lignes.fold(false, |acc, l| acc || l.contains("ERROR"))`
> `any` **court-circuite** : il s'arrête à la première ligne qui correspond. `count` et `fold` lisent tout le fichier, `collect` le charge entièrement en mémoire. Sur un fichier de plusieurs Go, la différence est énorme.
:::

## 8. Exercices

::: exo Exercice 2.1 — Les k mots les plus fréquents
Écris `fn top_mots(texte: &str, k: usize) -> Vec<(String, usize)>` : mots en minuscules, ponctuation retirée
(garder les caractères alphabétiques), triés par fréquence décroissante puis ordre alphabétique en cas d'égalité.
?? Voir la solution
```rust
use std::collections::HashMap;

fn top_mots(texte: &str, k: usize) -> Vec<(String, usize)> {
    let freq: HashMap<String, usize> = texte
        .split(|c: char| !c.is_alphabetic())      // découpe sur tout ce qui n'est pas une lettre
        .filter(|m| !m.is_empty())
        .map(str::to_lowercase)
        .fold(HashMap::new(), |mut acc, m| { *acc.entry(m).or_insert(0) += 1; acc });
    let mut v: Vec<(String, usize)> = freq.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    v.into_iter().take(k).collect()
}

fn main() {
    let t = "Le chat voit le chien. Le chien voit le chat, puis LE chat dort.";
    println!("{:?}", top_mots(t, 3));   // [("le", 5), ("chat", 3), ("chien", 2)]
}
```

`then_with` enchaîne un second critère de tri seulement en cas d'égalité : c'est le `ORDER BY freq DESC, mot ASC`
de SQL. Le tri final est indispensable : l'ordre d'un `HashMap` n'est pas défini.
:::

::: exo Exercice 2.2 — Détecter des séries
À partir d'une série de températures journalières, trouve la **plus longue série de hausses consécutives**
(chaque jour strictement plus chaud que la veille). Pour `[3, 5, 7, 6, 8, 9, 10, 4]`, la réponse est 3
(6 → 8 → 9 → 10). Indice : `windows(2)` puis `fold` avec un état `(courant, meilleur)`.
?? Voir la solution
```rust
fn plus_longue_hausse(t: &[i32]) -> usize {
    t.windows(2)
        .fold((0, 0), |(courant, meilleur), w| {
            let courant = if w[1] > w[0] { courant + 1 } else { 0 };
            (courant, meilleur.max(courant))
        })
        .1
}

fn main() {
    println!("{}", plus_longue_hausse(&[3, 5, 7, 6, 8, 9, 10, 4]));   // 3
    println!("{}", plus_longue_hausse(&[5]));                          // 0
}
```

L'accumulateur de `fold` peut être un **tuple** : c'est l'état complet de l'algorithme, sans aucune variable `mut`.
Avec une seule valeur, `windows(2)` ne produit rien et le résultat est la valeur initiale (0).
:::

::: exo Exercice 2.3 — Un itérateur maison
Écris un itérateur `Pas { courant: f64, fin: f64, pas: f64 }` qui produit `courant, courant + pas, …` tant que la
valeur est ≤ `fin` (l'équivalent de `numpy.arange` inclusif). Utilise-le pour calculer \( \sum x^2 \) pour
\( x = 0; 0{,}5; \dots; 2 \).
?? Voir la solution
```rust
struct Pas { courant: f64, fin: f64, pas: f64 }

impl Iterator for Pas {
    type Item = f64;
    fn next(&mut self) -> Option<f64> {
        if self.courant > self.fin + 1e-12 { return None; }   // tolérance : les flottants ne sont pas exacts
        let x = self.courant;
        self.courant += self.pas;
        Some(x)
    }
}

fn main() {
    let somme: f64 = Pas { courant: 0.0, fin: 2.0, pas: 0.5 }.map(|x| x * x).sum();
    println!("{somme}");   // 7.5  (0 + 0,25 + 1 + 2,25 + 4)
}
```

La tolérance `1e-12` évite de perdre le dernier point à cause des erreurs d'arrondi (par exemple avec un pas de 0,1).
Une version plus robuste calcule `debut + i * pas` à partir d'un compteur entier `i`, sans accumuler les erreurs.
:::

::: info λ Côté Haskell et OCaml
En **Haskell**, toutes les listes sont paresseuses : `[1 ..]` est infinie. `foldl` est le `fold` et `scanl` le `scan`. En **OCaml**, les listes sont strictes et le module `Seq` joue le rôle des itérateurs paresseux.

```haskell
main :: IO ()
main = do
  print (take 5 (filter even (map (^ 2) [1 ..])))   -- [4,16,36,64,100] : liste infinie, paresseuse
  print (foldl (+) 0 [1 .. 10])                     -- 55
  print (scanl (+) 0 [1, 2, 3])                     -- [0,1,3,6]
```

```ocaml
let () =
  Seq.ints 1                                  (* suite infinie et paresseuse : 1, 2, 3, … *)
  |> Seq.map (fun x -> x * x)
  |> Seq.filter (fun x -> x mod 2 = 0)
  |> Seq.take 5
  |> Seq.iter (Printf.printf "%d ");
  print_newline ()                            (* 4 16 36 64 100 *)
```
:::

::: culture Culture & histoire — l'itérateur, un motif qui a voyagé
- **1975** : le langage **CLU** de **Barbara Liskov** (MIT) introduit les itérateurs comme construction du langage.
  Liskov recevra le prix Turing en 2008.
- **1994** : le livre *Design Patterns* (le « Gang of Four ») popularise le **motif Itérateur** dans le monde objet.
- **Années 1990** : **Haskell** rend toutes les listes paresseuses : `take 5 [1..]` sur une liste infinie est banal.
- **2001** : Python ajoute les **générateurs** (`yield`, PEP 255), puis `itertools`.
- **Rust** : les itérateurs « externes » (on appelle `next`) plutôt qu'internes (on passe une fonction) permettent
  `zip`, `peekable` et l'arrêt anticipé, tout en étant optimisés jusqu'à la boucle native. La crate
  **itertools** ajoute des dizaines d'adaptateurs (`group_by`, `sorted`, `tuple_windows`…).

- [Documentation du trait Iterator](https://doc.rust-lang.org/std/iter/trait.Iterator.html)
- [The Rust Book : traiter une série d'éléments avec des itérateurs](https://doc.rust-lang.org/book/ch13-02-iterators.html)
- [Crate itertools](https://docs.rs/itertools/latest/itertools/)
- [Compiler Explorer (godbolt)](https://godbolt.org/)
:::

## 9. Synthèse

::: goal À retenir absolument
- `Iterator` = `type Item` + `fn next(&mut self) -> Option<Item>` ; tout le reste est fourni.
- `iter()` → `&T`, `iter_mut()` → `&mut T`, `into_iter()` → `T` (consomme la collection).
- Les adaptateurs sont **paresseux** : chaque élément traverse toute la chaîne ; `take`, `find`, `any` s'arrêtent tôt.
- `fold(init, f)` est le consommateur universel ; `reduce` renvoie une `Option` (pas de valeur initiale) ; `scan`
  émet chaque état.
- `collect` sait construire `Vec`, `String`, `HashMap`, `HashSet`, `BTreeMap`… et `Result<Vec<_>, E>` (tout ou rien).
- `f64` n'est pas `Ord` : `total_cmp` / `max_by`. Pas d'effet de bord dans `map`.
- Écrire `next` suffit pour obtenir tout le catalogue ; `iter::from_fn` et `iter::successors` évitent même la `struct`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/1-fonctions-closures|Module 1 — Fonctions de première classe et closures]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/3-types-algebriques|Module 3 — Types algébriques, Option, Result et combinateurs]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Rust : itérateurs** : [[Cours/rust/md/15-m13-closures-et-iterators|Module 13 — Closures & iterators ★]] · [[Cours/rust/md/10-m09-collections-vec-string-et-hashmap|Module 9 — Collections : Vec, String & HashMap]]
