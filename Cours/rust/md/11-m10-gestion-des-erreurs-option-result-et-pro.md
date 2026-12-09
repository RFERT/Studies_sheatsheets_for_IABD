---
title: Module 10 — Gestion des erreurs : Option, Result & propagation ★
subtitle: Rust n’a pas d’exceptions. Les erreurs sont des valeurs typées que l’on manipule explicitement.
domains: DEV
tags: ?, Option, Result, erreurs, main, propagation
---

### Deux familles d’« absence/échec »

- `Option<T>` : une valeur **peut être absente** — `Some(T)` ou `None`.
- `Result<T, E>` : une opération **peut échouer** — `Ok(T)` ou `Err(E)`.

```rust
enum Option<T> { Some(T), None }
enum Result<T, E> { Ok(T), Err(E) }
```

::: why Le « pourquoi » de Rust
En rendant l’absence (`Option`) et l’échec (`Result`) **visibles dans le type**, Rust élimine le « null » (l’« erreur à un milliard de dollars ») et les exceptions non capturées. Le compilateur t’**oblige** à gérer le cas d’échec — impossible d’ignorer un `None` ou un `Err` par accident.
:::

::: py Comparaison Python
Python signale l’échec par des **exceptions** (`raise`/`try/except`), qui peuvent remonter silencieusement. Rust en fait des **valeurs de retour typées**. Le `None` remplace le `None` Python, mais avec vérification obligatoire. `panic!` existe (proche d’une exception), mais est réservé aux bugs irrécupérables, pas au flux normal.
:::

### Extraire une valeur

```rust
let x: Option<i32> = Some(5);

match x {
    Some(v) => println!("{v}"),
    None => println!("rien"),
}

let a = x.unwrap();            // renvoie 5, mais PANIQUE si None
let b = x.unwrap_or(0);        // 5, ou 0 si None (sûr)
let c = x.unwrap_or_else(|| calcul());  // défaut paresseux
if let Some(v) = x { /* ... */ }
```

::: warn Piège fréquent
`unwrap()` et `expect("msg")` **paniquent** en cas de `None`/`Err`. Pratiques pour un prototype ou quand l’échec est « impossible », mais en code robuste on préfère `match`, `unwrap_or`, `?`, etc. `expect` est meilleur qu’`unwrap` car il documente la raison.
:::

### L’opérateur `?` — propagation

`?` après une expression `Result`/`Option` : si `Ok(v)`/`Some(v)`, il **extrait** `v` ; sinon il **retourne immédiatement** l’erreur/`None` depuis la fonction courante.

```rust
use std::num::ParseIntError;

fn somme_texte(a: &str, b: &str) -> Result<i32, ParseIntError> {
    let x: i32 = a.parse()?;   // si Err -> return Err(...)
    let y: i32 = b.parse()?;
    Ok(x + y)
}

// Équivalent SANS ? :
fn somme_v2(a: &str) -> Result<i32, ParseIntError> {
    let x = match a.parse::<i32>() {
        Ok(v) => v,
        Err(e) => return Err(e),
    };
    Ok(x)
}
```

::: warn Erreur de compilation typique
`error[E0277]: the `?` operator can only be used in a function that returns Result or Option` — `?` exige que la fonction renvoie un type compatible. Dans `main`, écris `fn main() -> Result<(), Box<dyn std::error::Error>>` pour utiliser `?`.
:::

::: why Le « pourquoi » de Rust
`?` supprime le boilerplate des `match` répétés tout en gardant les erreurs **explicites** dans les signatures. C’est le meilleur des deux mondes : concision proche des exceptions, sûreté du typage. Le `?` convertit aussi l’erreur via le trait `From` (utile pour agréger plusieurs types d’erreurs).
:::

### Combinateurs utiles

```rust
let n: Option<i32> = Some(4);
let d = n.map(|x| x * 2);           // Some(8)
let e = n.and_then(|x| if x > 0 { Some(x) } else { None });
let r: Result<i32, String> = Ok(3);
let f = r.map_err(|e| format!("échec: {e}"));   // transforme l'erreur
```

::: warn Piège fréquent
`Option` et `Result` ne sont pas interchangeables. Conversion : `opt.ok_or(err)` transforme `Option` → `Result` ; `res.ok()` transforme `Result` → `Option` (jette l’erreur).
:::

## Approfondissement — concevoir sa gestion d'erreurs

### `panic!` ou `Result` ? La frontière

| Situation | Outil | Pourquoi |
| --- | --- | --- |
| Fichier absent, saisie invalide, réseau coupé | `Result` | échec **attendu**, l'appelant doit pouvoir réagir |
| Valeur facultative (premier élément, clé absente) | `Option` | absence normale, pas une erreur |
| Invariant violé, état « impossible », bug | `panic!` | continuer serait pire que s'arrêter |
| Tests, prototypes, exemples | `unwrap` / `expect` | l'échec doit faire planter bruyamment |
| Valeur garantie par la logique (« ce regex littéral est valide ») | `expect("raison")` | documente pourquoi l'échec est impossible |

::: why Le « pourquoi » de Rust
Une panique **déroule la pile** du thread (en appelant les `drop`) puis le termine : ce n'est pas un mécanisme de contrôle de flux, et il n'y a pas d'équivalent idiomatique au `try/except` pour les paniques. Les erreurs récupérables passent donc **toutes** par les types de retour, ce qui rend la signature honnête : `fn lire(p: &Path) -> io::Result<String>` annonce qu'elle peut échouer, `fn longueur(s: &str) -> usize` promet que non.
:::

### Un type d'erreur sur mesure

Dans une bibliothèque, on définit un **enum d'erreurs** : l'appelant peut faire un `match` sur la cause.

```rust
use std::fmt;
use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    LigneInvalide(usize),
    CleManquante(&'static str),
    Nombre(ParseIntError),
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ConfigError::LigneInvalide(n) => write!(f, "ligne {n} invalide"),
            ConfigError::CleManquante(c) => write!(f, "clé obligatoire manquante : {c}"),
            ConfigError::Nombre(e) => write!(f, "nombre invalide : {e}"),
        }
    }
}

impl std::error::Error for ConfigError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            ConfigError::Nombre(e) => Some(e),   // chaîne de causes
            _ => None,
        }
    }
}

impl From<ParseIntError> for ConfigError {     // permet à ? de convertir automatiquement
    fn from(e: ParseIntError) -> Self {
        ConfigError::Nombre(e)
    }
}

#[derive(Debug)]
struct Config {
    port: u16,
    workers: u32,
}

fn parse_config(texte: &str) -> Result<Config, ConfigError> {
    let mut port = None;
    let mut workers = None;
    for (i, ligne) in texte.lines().enumerate() {
        let ligne = ligne.trim();
        if ligne.is_empty() || ligne.starts_with('#') {
            continue;
        }
        let (cle, val) = ligne.split_once('=').ok_or(ConfigError::LigneInvalide(i + 1))?;
        match cle.trim() {
            "port" => port = Some(val.trim().parse::<u16>()?),       // ParseIntError -> ConfigError via From
            "workers" => workers = Some(val.trim().parse::<u32>()?),
            _ => return Err(ConfigError::LigneInvalide(i + 1)),
        }
    }
    Ok(Config {
        port: port.ok_or(ConfigError::CleManquante("port"))?,
        workers: workers.unwrap_or(4),                               // valeur par défaut
    })
}

fn main() {
    println!("{:?}", parse_config("# serveur\nport = 8080\nworkers=8"));
    for mauvais in ["port = 99999", "workers = 2", "port 80", "port = 80\ncouleur = bleu"] {
        match parse_config(mauvais) {
            Ok(c) => println!("ok {c:?}"),
            Err(e) => println!("erreur : {e}"),
        }
    }
}
```

Sortie :

```text
Ok(Config { port: 8080, workers: 8 })
erreur : nombre invalide : number too large to fit in target type
erreur : clé obligatoire manquante : port
erreur : ligne 1 invalide
erreur : ligne 2 invalide
```

::: def Ce que fait vraiment `?`
`expr?` sur un `Result<T, E>` dans une fonction qui renvoie `Result<U, F>` équivaut à :
`match expr { Ok(v) => v, Err(e) => return Err(From::from(e)) }`.
Le `From::from` est la clé : il suffit d'implémenter `From<E> for F` pour que `?` convertisse les erreurs de bas niveau en erreurs de ton domaine. Sur une `Option<T>`, `?` renvoie `None` ; on ne peut **pas** mélanger les deux (un `?` sur `Option` dans une fonction qui renvoie `Result` → E0277) : convertis d'abord avec `ok_or(...)`.
:::

### Application : `Box<dyn Error>` (et la crate `anyhow`)

Dans un **binaire**, on veut souvent juste propager n'importe quelle erreur jusqu'à `main` et l'afficher. `Box<dyn std::error::Error>` accepte toute erreur grâce à une implémentation `From` fournie par la bibliothèque standard :

```rust
use std::error::Error;
use std::fs;

fn lire_port(chemin: &str) -> Result<u16, Box<dyn Error>> {
    let texte = fs::read_to_string(chemin)?;      // io::Error -> Box<dyn Error>
    let port: u16 = texte.trim().parse()?;        // ParseIntError -> Box<dyn Error>
    if port < 1024 {
        return Err("port réservé (< 1024)".into()); // &str -> Box<dyn Error> aussi
    }
    Ok(port)
}

fn main() -> Result<(), Box<dyn Error>> {
    match lire_port("inexistant.txt") {
        Ok(p) => println!("port {p}"),
        Err(e) => println!("échec : {e}"),
    }
    Ok(())
}
```

Si `main` renvoie un `Err`, le programme affiche `Error: ` suivi de la représentation **Debug** de l'erreur et se termine avec le code de sortie 1.

::: tip L'écosystème : `thiserror` et `anyhow`
Deux crates quasi standard (de David Tolnay) automatisent ce qu'on vient d'écrire à la main :
- **`thiserror`** (bibliothèques) : `#[derive(thiserror::Error)]` génère `Display`, `Error` et les `From` à partir d'attributs comme `#[error("ligne {0} invalide")]` et `#[from]`.
- **`anyhow`** (applications) : un type `anyhow::Result<T>` qui accepte toute erreur, plus `.context("en lisant la config")?` pour ajouter du contexte lisible à chaque niveau.

Règle courante : **`thiserror` dans les bibliothèques** (l'appelant doit pouvoir distinguer les cas), **`anyhow` dans les binaires** (on veut surtout un bon message final).
:::

### Combinateurs : transformer sans `match`

| Sur `Option<T>` | Effet | Sur `Result<T, E>` | Effet |
| --- | --- | --- | --- |
| `map(f)` | transforme le `Some` | `map(f)` | transforme le `Ok` |
| `and_then(f)` | enchaîne une étape qui renvoie `Option` | `and_then(f)` | enchaîne une étape qui renvoie `Result` |
| `filter(p)` | `None` si le prédicat est faux | `map_err(f)` | transforme l'erreur |
| `ok_or(e)` | → `Result` | `ok()` | → `Option` (perd l'erreur) |
| `unwrap_or_default()` | valeur par défaut du type | `unwrap_or_else(f)` | défaut calculé à partir de l'erreur |
| `as_ref()`, `as_deref()` | `&Option<T>` → `Option<&T>` | `is_ok()`, `is_err()` | tests booléens |

### `collect` sur des `Result` : tout ou rien

```rust
fn main() {
    let bons = ["1", "2", "3"];
    let mauvais = ["1", "x", "3"];
    let a: Result<Vec<i32>, _> = bons.iter().map(|s| s.parse::<i32>()).collect();
    let b: Result<Vec<i32>, _> = mauvais.iter().map(|s| s.parse::<i32>()).collect();
    println!("{a:?}");    // Ok([1, 2, 3])
    println!("{b:?}");    // Err(ParseIntError { kind: InvalidDigit }) : s'arrête à la 1re erreur
    let somme: Result<i32, _> = bons.iter().map(|s| s.parse::<i32>()).sum();
    println!("{somme:?}"); // Ok(6)
    let valides: Vec<i32> = mauvais.iter().filter_map(|s| s.parse().ok()).collect();
    println!("{valides:?}"); // [1, 3] : variante « on ignore les erreurs »
}
```

::: py Comparaison Python / Java
Les **exceptions vérifiées** de Java (`throws IOException`) partaient de la même intention — rendre les erreurs visibles dans la signature —, mais elles se propagent par un canal séparé et s'agrègent mal (d'où le réflexe `catch (Exception e) {}`). En Rust, l'erreur est une **valeur ordinaire** : on peut la stocker, la transformer (`map_err`), la collecter, l'envoyer dans un channel. En Python, rien dans `def lire(chemin)` n'indique les exceptions possibles : il faut lire la doc… ou le code.
:::

::: exo Exercice A — Refactoring : supprimer les `unwrap`
Réécris cette fonction pour qu'elle **ne panique jamais** et renvoie `Result<f64, String>`, avec un message clair pour chaque cas d'erreur (champ manquant, nombre invalide, quantité nulle).

```rust
fn prix_unitaire(ligne: &str) -> f64 {
    let champs: Vec<&str> = ligne.split(',').collect();
    let total: f64 = champs[1].trim().parse().unwrap();
    let quantite: u32 = champs[2].trim().parse().unwrap();
    total / quantite as f64
}
```

?? Voir la correction
```rust
fn prix_unitaire(ligne: &str) -> Result<f64, String> {
    let champs: Vec<&str> = ligne.split(',').collect();
    let total_txt = champs.get(1).ok_or("champ total manquant")?;     // get : pas de panique hors borne
    let qte_txt = champs.get(2).ok_or("champ quantité manquant")?;
    let total: f64 = total_txt.trim().parse()
        .map_err(|e| format!("total invalide '{total_txt}' : {e}"))?;
    let quantite: u32 = qte_txt.trim().parse()
        .map_err(|e| format!("quantité invalide '{qte_txt}' : {e}"))?;
    if quantite == 0 {
        return Err("quantité nulle".to_string());
    }
    Ok(total / quantite as f64)
}

fn main() {
    println!("{:?}", prix_unitaire("stylo, 12.5, 5"));   // Ok(2.5)
    println!("{:?}", prix_unitaire("stylo, 12.5"));      // Err("champ quantité manquant")
    println!("{:?}", prix_unitaire("stylo, abc, 5"));    // Err("total invalide ' abc' : invalid float literal")
    println!("{:?}", prix_unitaire("stylo, 12.5, 0"));   // Err("quantité nulle")
}
```

Trois sources de panique ont disparu : l'indexation `champs[1]` (remplacée par `get` + `ok_or`), les deux `unwrap` (remplacés par `map_err` + `?`). `ok_or("...")?` fonctionne car `?` convertit la `&str` en `String` via `From<&str> for String`. Quant à la division par zéro : en flottants elle ne panique pas, elle donne `inf` — un résultat silencieusement faux, d'où le test explicite.
:::

::: exo Exercice B — Lire la signature
Pour chacune de ces signatures, explique ce qu'elle dit du comportement de la fonction :
1. `fn trouver(id: u32) -> Option<Utilisateur>`
2. `fn charger(id: u32) -> Result<Utilisateur, DbError>`
3. `fn charger_peut_etre(id: u32) -> Result<Option<Utilisateur>, DbError>`
4. `fn racine(x: f64) -> f64` qui contient `assert!(x >= 0.0)`

?? Voir la correction
1. L'utilisateur peut **ne pas exister** ; ce n'est pas une erreur (aucune raison n'est fournie). Typique d'une recherche en mémoire.
2. L'opération peut **échouer** pour une raison décrite par `DbError` (connexion, requête…). Ici l'absence est probablement une erreur (variante `DbError::Introuvable`).
3. La signature la plus précise pour une base de données : l'accès peut **échouer** (`Err`), et s'il réussit, l'utilisateur peut **exister ou non** (`Ok(None)`). On distingue « la base est en panne » de « cet id n'existe pas ». `transpose()` convertit entre `Result<Option<T>, E>` et `Option<Result<T, E>>`.
4. La fonction **panique** sur une entrée négative : c'est une **précondition** de l'appelant (un bug s'il l'enfreint). C'est acceptable si c'est documenté (section `# Panics` de la doc) ; sinon, préfère `Option<f64>` (comme `checked_*`).
:::

## Quiz d'entraînement

::: quiz Quiz 1
Quel type modélise « une opération qui peut échouer avec une raison » ?
- [ ] `Option<T>`
- [x] `Result<T, E>`
- [ ] `bool`
- [ ] `panic!`
> `Result<T,E>` porte l’erreur `E` en cas d’échec. `Option` exprime juste présence/absence, sans raison.
:::

::: exo Quiz 2
Que se passe-t-il à l’exécution ?
```rust
fn main() {
    let x: Option<i32> = None;
    println!("{}", x.unwrap());
}
```
*Indice : unwrap sur None ?*
?? Voir la correction
**Sortie attendue :** `panique`

Panique à l’exécution : called `Option::unwrap()` on a `None` value.

`unwrap()` sur `None` **panique**. Le code compile mais s’arrête à l’exécution. Alternatives sûres : `unwrap_or(0)`, `match`, ou `?`.
:::

::: quiz Quiz 3
Dans `let x: i32 = a.parse()?;`, que fait `?` si `parse()` renvoie `Err(e)` ?
- [ ] Il panique
- [ ] Il ignore l’erreur et met 0
- [x] Il fait `return Err(e)` depuis la fonction courante
- [ ] Il boucle
> `?` propage : sur `Err(e)` il retourne immédiatement `Err(e)` (après conversion via `From`). Sur `Ok(v)` il extrait `v`. La fonction doit renvoyer un `Result` compatible.
:::

::: exo Quiz 4
Compile-t-il ?
```rust
fn main() {
    let n: i32 = "12".parse()?;
    println!("{n}");
}
```
*Indice : Le type de retour de main permet-il ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0277 : le ? nécessite un retour Result/Option ; main renvoie ().

Pour utiliser `?` dans `main`, il faut `fn main() -> Result<(), Box<dyn std::error::Error>> { ...; Ok(()) }`. Sinon, la propagation n’a nulle part où aller.
:::

::: exo Quiz 5
Écris `fn division(a: i32, b: i32) -> Result<i32, String>` qui renvoie `Err("division par zéro")` si `b == 0`, sinon `Ok(a / b)`.
Code de départ :
```rust
fn division(a: i32, b: i32) -> Result<i32, String> {
    
}
```
*Indice : Un if qui renvoie Err, sinon Ok.*
?? Voir la correction
```rust
fn division(a: i32, b: i32) -> Result<i32, String> {
    if b == 0 {
        Err(String::from("division par zéro"))
    } else {
        Ok(a / b)
    }
}
```

On renvoie explicitement `Ok` ou `Err` — l’échec fait partie du type de retour, forçant l’appelant à le gérer. L’appelant pourra faire `division(10, x)?` pour propager.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/10-m09-collections-vec-string-et-hashmap|Module 9 — Collections : Vec, String & HashMap]]
- **Suivant** : [[Cours/rust/md/12-cp-niveau-intermediaire|Checkpoint — Niveau Intermédiaire]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
