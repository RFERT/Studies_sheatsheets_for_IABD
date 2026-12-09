---
title: Checkpoint — Niveau Intermédiaire
subtitle: Synthèse des modules 9 et 10 : collections et gestion des erreurs.
domains: DEV
niveau: Révision
tags: &str, ?, HashMap, Option, Result, String
---

::: why Attendu
Choisir la bonne collection et l’accès sûr (`get`, `entry`), distinguer `String`/`&str`, et surtout maîtriser **Option/Result**, l’opérateur `?` et les combinateurs. À ce stade tu écris du Rust « qui gère ses erreurs proprement ».
:::

## Questions de révision

::: quiz Question 1
Pourquoi préférer `&str` à `&String` comme paramètre de lecture ?
- [ ] C’est identique
- [x] `&str` accepte aussi les littéraux et sous-slices, pas seulement les `String`
- [ ] `&String` n’existe pas
- [ ] `&str` copie la chaîne
> `&str` est plus général : une `String` se déréférence en `&str`, mais l’inverse est faux. Idiome : `fn f(s: &str)`.
:::

::: exo Question 2
Quelle variante renvoie `run("x", "3")` ? (réponds Ok ou Err)
```rust
fn run(a: &str, b: &str) -> Result<i32, std::num::ParseIntError> {
    let x: i32 = a.parse()?;
    let y: i32 = b.parse()?;
    Ok(x + y)
}
```
*Indice : "x" est-il un entier valide ?*
?? Voir la correction
**Sortie attendue :** `Err`

Err (le parse de "x" échoue, ? propage l’erreur).

`"x".parse::()` échoue → `?` retourne immédiatement `Err(...)`. La 2e ligne n’est jamais atteinte. Avec `"5","3"`, on aurait `Ok(8)`.
:::

::: quiz Question 3
Que renvoie `map.get("absent")` pour une clé absente ?
- [ ] Panique
- [x] `None`
- [ ] `0`
- [ ] Chaîne vide
> `get` renvoie `Option<&V>` → `None` si absent. Pas de `KeyError`. Pour une valeur par défaut : `.copied().unwrap_or(0)`.
:::

::: quiz Question 4
Comment transformer une `Option<T>` en `Result<T, E>` ?
- [ ] `opt.ok()`
- [x] `opt.ok_or(err)`
- [ ] `opt.unwrap()`
- [ ] impossible
> `opt.ok_or(err)` : `Some(v)→Ok(v)`, `None→Err(err)`. L’inverse est `res.ok()` (Result→Option, jette l’erreur).
:::

::: exo Question 5
Écris `fn premier_pair(v: &[i32]) -> Option<i32>` qui renvoie le premier nombre pair, ou `None`.
Code de départ :
```rust
fn premier_pair(v: &[i32]) -> Option<i32> {
    
}
```
*Indice : Boucle + return Some(...), ou iterators (Module 13).*
?? Voir la correction
```rust
fn premier_pair(v: &[i32]) -> Option<i32> {
    for &x in v {
        if x % 2 == 0 {
            return Some(x);
        }
    }
    None
}

// Version idiomatique :
// v.iter().copied().find(|x| x % 2 == 0)
```

On renvoie `Some(x)` dès qu’on trouve un pair, sinon `None` à la fin. La version avec `.find(...)` (Module 13) est plus concise et exprime la même chose.
:::

## Questions d'approfondissement

::: quiz Question 6
Un test compare `format!("{:?}", map)` (un `HashMap` de 3 entrées) à une chaîne fixe. Il passe parfois et échoue parfois. Pourquoi ?
- [ ] `format!` est non déterministe
- [x] L'ordre d'itération d'un `HashMap` est arbitraire et change d'une exécution à l'autre (graine aléatoire du hacheur)
- [ ] Les clés sont réordonnées à chaque insertion
- [ ] C'est un bug de la bibliothèque standard
> Le hacheur par défaut (SipHash) est initialisé aléatoirement pour résister aux attaques par collisions (HashDoS). Pour un ordre stable : `BTreeMap`, ou collecter les paires dans un `Vec` puis trier.
:::

::: exo Question 7
Sans compiler, donne la sortie :
```rust
fn main() {
    let a: Result<Vec<i32>, _> = ["4", "8"].iter().map(|s| s.parse::<i32>()).collect();
    let b: Result<Vec<i32>, _> = ["4", "huit", "x"].iter().map(|s| s.parse::<i32>()).collect();
    let c: Vec<i32> = ["4", "huit", "15"].iter().filter_map(|s| s.parse().ok()).collect();
    println!("{:?} {} {:?}", a, b.is_err(), c);
}
```
?? Voir la correction
**Sortie attendue :** `Ok([4, 8]) true [4, 15]`

`collect` vers `Result<Vec<_>, _>` est **tout ou rien** : il s'arrête à la première erreur (« huit ») et renvoie `Err`, sans même examiner « x ». `filter_map(... .ok())` est la stratégie inverse : on **ignore** silencieusement les échecs. Choisir l'une ou l'autre est une décision métier (une ligne invalide doit-elle invalider tout le fichier ?).
:::

::: quiz Question 8
Dans `fn f() -> Result<u16, MonErreur>`, la ligne `let n: u16 = texte.parse()?;` compile. Qu'est-ce que cela implique ?
- [ ] `MonErreur` est un alias de `ParseIntError`
- [x] Il existe une implémentation `From<ParseIntError> for MonErreur`
- [ ] `?` ignore l'erreur et renvoie 0
- [ ] `parse` renvoie directement une `MonErreur`
> `?` appelle `From::from` sur l'erreur avant de la renvoyer. C'est ce mécanisme qui permet de convertir les erreurs de bas niveau (`io::Error`, `ParseIntError`…) vers le type d'erreur de ton domaine, sans `map_err` à chaque ligne.
:::

::: exo Question 9
Écris `fn compter_par_initiale(mots: &[&str]) -> BTreeMap<char, Vec<String>>` qui regroupe les mots par leur première lettre en minuscule (les mots vides sont ignorés), en utilisant l'API `entry`. Pourquoi un `BTreeMap` ici ?
?? Voir la correction
```rust
use std::collections::BTreeMap;

fn compter_par_initiale(mots: &[&str]) -> BTreeMap<char, Vec<String>> {
    let mut m: BTreeMap<char, Vec<String>> = BTreeMap::new();
    for mot in mots {
        let Some(c) = mot.chars().next() else { continue };   // ignore les mots vides
        let cle = c.to_lowercase().next().unwrap_or(c);
        m.entry(cle).or_default().push(mot.to_string());
    }
    m
}

fn main() {
    let r = compter_par_initiale(&["Rust", "python", "rayon", "", "Pandas"]);
    println!("{r:?}");   // {'p': ["python", "Pandas"], 'r': ["Rust", "rayon"]}
}
```

`entry(cle).or_default()` crée le `Vec` vide si la clé est absente et renvoie un `&mut Vec` dans tous les cas : une seule recherche. Le `BTreeMap` garde les clés **triées** : l'affichage est déterministe, pratique pour un rapport ou un test. `to_lowercase()` renvoie un itérateur car certaines minuscules font plusieurs caractères (ex. « İ »).
:::

::: exo Question 10
Explique la différence entre ces trois signatures et donne un cas d'usage pour chacune :
`fn a(id: u32) -> Option<User>`, `fn b(id: u32) -> Result<User, DbError>`, `fn c(id: u32) -> Result<Option<User>, DbError>`.
?? Voir la correction
- **`Option<User>`** : l'utilisateur peut être **absent**, et ce n'est pas une erreur ; aucune cause à fournir. Ex. : recherche dans un `HashMap` en mémoire.
- **`Result<User, DbError>`** : l'opération peut **échouer** pour une raison (connexion, requête) ; l'absence est elle-même traitée comme une erreur (`DbError::Introuvable`). Ex. : « charger l'utilisateur connecté », qui doit exister.
- **`Result<Option<User>, DbError>`** : distingue **l'échec technique** (`Err`) de **l'absence normale** (`Ok(None)`). Ex. : `SELECT … WHERE id = ?` — la base peut être en panne, ou simplement ne rien trouver.

Choisir le bon type, c'est documenter le contrat : l'appelant sait exactement quels cas il doit traiter, et le compilateur l'y oblige.
:::

## Diagnostic : révisions ciblées

| Question ratée | Notion à revoir | Où |
| --- | --- | --- |
| 1 | `String` vs `&str`, deref coercion | Module 9 — `String` : un `Vec<u8>` qui garantit l'UTF-8 |
| 3, 6, 9 | `HashMap`, `entry`, ordre d'itération, `BTreeMap` | Module 9 — Le bon conteneur pour le bon usage |
| 2, 8 | `?`, conversion `From`, types d'erreur | Module 10 — Un type d'erreur sur mesure |
| 4, 5, 7 | combinateurs, `collect` sur des `Result` | Module 10 — Combinateurs / tout ou rien |
| 10 | concevoir une signature d'erreur | Module 10 — Exercice B |

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/11-m10-gestion-des-erreurs-option-result-et-pro|Module 10 — Gestion des erreurs : Option, Result & propagation ★]]
- **Suivant** : [[Cours/rust/md/13-m11-generiques-traits-et-trait-bounds|Module 11 — Génériques, traits & trait bounds ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
