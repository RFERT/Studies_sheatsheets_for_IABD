---
title: Module 3 — Types algébriques, Option, Result et combinateurs
subtitle: Modéliser les données avec des types produit et somme, rendre les états illégaux impossibles, et chaîner les calculs qui peuvent échouer sans if ni exceptions.
domains: DATA, BIG DATA, IA
tags: type algébrique, type somme, type produit, enum, struct, match, pattern matching, let-else, matches, Option, Result, map, and_then, map_err, ok_or, unwrap_or_else, opérateur ?, railway oriented programming, monade, erreur typée, From
niveau: Intermédiaire
duree: 90 min
objectifs: Distinguer **types produit** (`struct`, tuples) et **types somme** (`enum`) et compter leurs valeurs possibles ; **modéliser un domaine** pour rendre les états incohérents impossibles ; maîtriser le **pattern matching** avancé (gardes, `@`, motifs de slices, `let … else`) ; enchaîner `Option` et `Result` avec les **combinateurs** et `?` ; définir des **erreurs typées** ; reconnaître l'idée de foncteur (`map`) et de monade (`and_then`).
---

## 1. Types produit et types somme

Pourquoi « algébrique » ? Parce qu'on combine des types comme des nombres, par **produit** (« ceci **et** cela »)
et par **somme** (« ceci **ou** cela »). Compter le nombre de valeurs possibles d'un type (sa **cardinalité**)
montre la différence.

```rust
// Type PRODUIT : toutes les combinaisons (bool ET u8) → 2 × 256 = 512 valeurs
struct Reglage { actif: bool, niveau: u8 }

// Type SOMME : l'une OU l'autre variante → 2 + 256 = 258 valeurs
enum Mode { Interrupteur(bool), Curseur(u8) }

// Option<T> est une somme : None OU Some(T) → 1 + |T| valeurs
// Result<T, E> est une somme : Ok(T) OU Err(E) → |T| + |E| valeurs

fn decrire(m: &Mode) -> String {
    match m {
        Mode::Interrupteur(on) => format!("interrupteur {}", if *on { "allumé" } else { "éteint" }),
        Mode::Curseur(n) => format!("curseur à {n}"),
    }
}

fn main() {
    let r = Reglage { actif: true, niveau: 3 };
    println!("{} {} | {} | {}", r.actif, r.niveau, decrire(&Mode::Interrupteur(false)), decrire(&Mode::Curseur(7)));
    // true 3 | interrupteur éteint | curseur à 7
}
```

| Type | Construction | Cardinalité | En Python | En Rust |
|---|---|---|---|---|
| Produit | « A **et** B » | \( \lvert A \rvert \times \lvert B \rvert \) | `tuple`, `dataclass` | `struct`, tuple `(A, B)` |
| Somme | « A **ou** B » | \( \lvert A \rvert + \lvert B \rvert \) | rien de natif (Union + isinstance) | `enum` avec données |
| Unité | une seule valeur | 1 | `None` | `()` |
| Vide | aucune valeur | 0 | — | `enum Vide {}`, `!` |

::: def Type algébrique de données (*ADT*)
Type construit par combinaison de **produits** et de **sommes**. Les `enum` de Rust portent des **données
différentes par variante** : c'est beaucoup plus puissant que les `enum` du C ou de Java, qui ne sont que des
constantes nommées.
:::

## 2. Rendre les états illégaux impossibles

Modélisons une commande en ligne. Version « naïve », avec des champs optionnels :

```rust
struct CommandeNaive {
    articles: Vec<String>,
    payee: bool,
    expediee: bool,
    numero_suivi: Option<String>,   // seulement si expédiée… en théorie
    raison_annulation: Option<String>,
}
fn main() {}
```

Rien n'empêche `expediee: true` avec `payee: false`, ou un numéro de suivi sur une commande annulée :
\( 2 \times 2 \times 2 \times 2 = 16 \) combinaisons de drapeaux, dont la plupart n'ont **aucun sens**.
Chaque fonction doit alors vérifier la cohérence… et un jour, quelqu'un oublie.

```rust
enum Commande {
    Panier { articles: Vec<String> },
    Payee { articles: Vec<String>, montant_cts: u64 },
    Expediee { articles: Vec<String>, montant_cts: u64, numero_suivi: String },
    Annulee { raison: String },
}

fn statut(c: &Commande) -> String {
    match c {                                   // le compilateur exige TOUS les cas
        Commande::Panier { articles } => format!("panier de {} article(s)", articles.len()),
        Commande::Payee { montant_cts, .. } => format!("payée {:.2} €", *montant_cts as f64 / 100.0),
        Commande::Expediee { numero_suivi, .. } => format!("expédiée, suivi {numero_suivi}"),
        Commande::Annulee { raison } => format!("annulée : {raison}"),
    }
}

// Une transition = une fonction qui CONSOMME l'ancien état et renvoie le nouveau
fn payer(c: Commande, montant_cts: u64) -> Result<Commande, String> {
    match c {
        Commande::Panier { articles } if !articles.is_empty() => Ok(Commande::Payee { articles, montant_cts }),
        Commande::Panier { .. } => Err("panier vide".into()),
        _ => Err("seul un panier peut être payé".into()),
    }
}

fn main() {
    let c = Commande::Panier { articles: vec!["livre".into(), "stylo".into()] };
    println!("{}", statut(&c));                          // panier de 2 article(s)
    let c = payer(c, 2490).unwrap();
    println!("{}", statut(&c));                          // payée 24.90 €
    println!("{:?}", payer(c, 100).err());              // Some("seul un panier peut être payé")
    println!("{}", statut(&Commande::Annulee { raison: "rupture".into() }));   // annulée : rupture
}
```

::: theorem Le principe
Avec un `enum`, **chaque état ne contient que les données qui ont un sens pour lui** : impossible de construire une
commande expédiée sans numéro de suivi. Le `match` **exhaustif** garantit qu'aucun état n'est oublié : ajouter une
variante `Remboursee` provoque une erreur de compilation (**E0004**, *non-exhaustive patterns*) dans chaque `match`
qui ne la traite pas. Le compilateur devient ta liste de tâches.
:::

::: warn Le joker `_` désactive cette protection
`_ => …` attrape « tout le reste », y compris les variantes ajoutées plus tard. Préfère lister les variantes quand
c'est raisonnable, pour garder l'alerte du compilateur.
:::

## 3. Pattern matching avancé

```rust
fn analyser(v: &[i32]) -> String {
    match v {
        [] => "vide".to_string(),
        [x] => format!("un seul élément : {x}"),
        [premier, .., dernier] if premier == dernier => format!("commence et finit par {premier}"),
        [premier, reste @ ..] => format!("{premier} suivi de {} élément(s)", reste.len()),
    }
}

fn categorie(age: u32) -> &'static str {
    match age {
        0 => "nouveau-né",
        1..=17 => "mineur",
        n @ 18..=64 if n % 10 == 0 => "majeur (anniversaire rond !)",
        18..=64 => "majeur",
        _ => "senior",
    }
}

fn premier_mot_majuscule(s: &str) -> String {
    // let … else : déstructurer ou sortir immédiatement
    let Some(mot) = s.split_whitespace().next() else {
        return String::from("(aucun mot)");
    };
    mot.to_uppercase()
}

fn main() {
    println!("{} | {} | {} | {}", analyser(&[]), analyser(&[7]), analyser(&[4, 1, 4]), analyser(&[1, 2, 3]));
    // vide | un seul élément : 7 | commence et finit par 4 | 1 suivi de 2 élément(s)
    println!("{} {} {}", categorie(40), categorie(41), categorie(90));
    // majeur (anniversaire rond !) majeur senior
    println!("{} {}", premier_mot_majuscule("  rust rocks"), premier_mot_majuscule("   "));   // RUST (aucun mot)
    let notes = [12, 15, 9];
    println!("{}", notes.iter().filter(|n| matches!(n, 10..=20)).count());   // 2
}
```

| Motif | Signification |
|---|---|
| `Variante { champ, .. }` | déstructurer en ignorant les autres champs |
| `a..=b` | intervalle inclusif (entiers, `char`) |
| `x if condition` | **garde** : condition supplémentaire |
| `nom @ motif` | lier la valeur à `nom` **et** tester le motif |
| `[a, b]`, `[premier, ..]`, `[.., dernier]`, `[x, reste @ ..]` | motifs de **slices** |
| `A \| B` | l'un ou l'autre |
| `let Motif = expr else { … };` | déstructurer ou quitter (`return`, `break`, `continue`, panique) |
| `matches!(expr, motif)` | `bool` : l'expression correspond-elle ? |

::: quiz Quiz 3.1
Combien de valeurs distinctes possède `Option<(bool, bool)>` ?
- [ ] 4
- [x] 5
- [ ] 8
- [ ] 3
> `(bool, bool)` est un produit : 2 × 2 = 4 valeurs. `Option<T>` est une somme `None + Some(T)` : 1 + 4 = 5. Ce calcul n'est pas qu'un jeu : il mesure combien d'états ton programme doit savoir traiter.
:::

## 4. `Option<T>` : la valeur peut-être absente

`Option` remplace le `null` : l'absence est **dans le type**, le compilateur oblige à la traiter. Plutôt que de
multiplier les `match`, on enchaîne des **combinateurs** :

| Combinateur | Sur `Some(x)` | Sur `None` | Usage |
|---|---|---|---|
| `map(f)` | `Some(f(x))` | `None` | transformer la valeur |
| `and_then(f)` | `f(x)` (qui renvoie une `Option`) | `None` | enchaîner un calcul qui peut échouer |
| `filter(p)` | `Some(x)` si `p(&x)`, sinon `None` | `None` | valider |
| `or(o)` / `or_else(f)` | `Some(x)` | `o` / `f()` | solution de repli |
| `unwrap_or(d)` / `unwrap_or_else(f)` / `unwrap_or_default()` | `x` | `d` / `f()` / `T::default()` | sortir de l'`Option` |
| `ok_or(e)` / `ok_or_else(f)` | `Ok(x)` | `Err(e)` | passer à un `Result` |
| `zip(o)` | `Some((x, y))` si les deux | `None` | combiner deux `Option` |
| `as_ref()` / `as_deref()` | `Option<&T>` / `Option<&str>` | `None` | regarder sans consommer |
| `?` (dans une fonction `-> Option`) | `x` | **retourne** `None` | propager l'absence |

```rust
use std::collections::HashMap;

struct Utilisateur { nom: String, email: Option<String>, parrain_id: Option<u32> }

fn domaine_email(u: &Utilisateur) -> Option<&str> {
    u.email.as_deref()?.split('@').nth(1)          // ? : sort avec None si pas d'email
}

fn email_du_parrain(id: u32, base: &HashMap<u32, Utilisateur>) -> String {
    base.get(&id)                                     // Option<&Utilisateur>
        .and_then(|u| u.parrain_id)                   // Option<u32>
        .and_then(|pid| base.get(&pid))               // Option<&Utilisateur>
        .and_then(|p| p.email.clone())                // Option<String>
        .unwrap_or_else(|| String::from("(inconnu)"))
}

fn main() {
    let mut base = HashMap::new();
    base.insert(1, Utilisateur { nom: "Ada".into(), email: Some("ada@esgi.fr".into()), parrain_id: None });
    base.insert(2, Utilisateur { nom: "Bob".into(), email: None, parrain_id: Some(1) });
    base.insert(3, Utilisateur { nom: "Cy".into(), email: Some("cy@ex.com".into()), parrain_id: Some(2) });

    println!("{:?} {:?}", domaine_email(&base[&1]), domaine_email(&base[&2]));   // Some("esgi.fr") None
    println!("{} | {} | {}", email_du_parrain(2, &base), email_du_parrain(3, &base), email_du_parrain(1, &base));
    // ada@esgi.fr | (inconnu) | (inconnu)
    let nom_long = base.get(&3).map(|u| u.nom.as_str()).filter(|n| n.len() > 2);
    println!("{nom_long:?}");                          // None : "Cy" fait 2 lettres
}
```

::: tip `map` ou `and_then` ?
Regarde ce que renvoie ta closure. Si elle renvoie une valeur **simple** (`u.nom.len()`), c'est `map`. Si elle
renvoie **déjà** une `Option` (`base.get(…)`), c'est `and_then` ; avec `map`, tu obtiendrais une
`Option<Option<T>>` (qu'on peut aplatir avec `flatten()`).
:::

::: warn `unwrap()` et `expect()`
Ils paniquent sur `None` / `Err`. Acceptables dans les tests, les prototypes ou quand une absence est vraiment un
**bug** (avec `expect("message qui explique pourquoi c'est impossible")`). Dans le code de production, préfère
les combinateurs, `?` ou `let … else`.
:::

## 5. `Result<T, E>` et la programmation « à deux rails »

`Result` fonctionne comme `Option`, mais l'échec **transporte une explication** (`Err(E)`). On peut imaginer deux
rails : celui du succès et celui des erreurs. Chaque combinateur travaille sur **un** rail ; une fois qu'une
erreur est survenue, les étapes suivantes sont **court-circuitées**. Teste avec différentes saisies :

::: viz railway Tape une saisie, compare la chaîne Result et la chaîne Option
:::

Le code que représente ce schéma :

```rust
fn age_double(s: &str) -> Result<u32, String> {
    s.trim()
        .parse::<u32>()                                              // Result<u32, ParseIntError>
        .map_err(|e| format!("pas un nombre : {e}"))                 // rail des erreurs uniquement
        .and_then(|n| if n <= 150 { Ok(n) } else { Err(format!("{n} : âge irréaliste")) })
        .map(|n| n * 2)                                              // rail du succès uniquement
}

fn age_double_option(s: &str) -> u32 {
    s.trim().parse::<u32>().ok().filter(|&n| n <= 150).map(|n| n * 2).unwrap_or(0)
}

fn main() {
    for s in [" 42 ", "abc", "", "200", "-5", "+7"] {
        println!("{s:?} -> {:?} / {}", age_double(s), age_double_option(s));
    }
}
```

Sortie :

```text
" 42 " -> Ok(84) / 84
"abc" -> Err("pas un nombre : invalid digit found in string") / 0
"" -> Err("pas un nombre : cannot parse integer from empty string") / 0
"200" -> Err("200 : âge irréaliste") / 0
"-5" -> Err("pas un nombre : invalid digit found in string") / 0
"+7" -> Ok(14) / 14
```

### L'opérateur `?` : la même chose, en style impératif

```rust
use std::fmt;
use std::num::ParseIntError;

// Une erreur TYPÉE : un type somme qui énumère tout ce qui peut mal tourner
#[derive(Debug)]
enum ErreurConfig {
    LigneMalFormee(String),
    ValeurInvalide(ParseIntError),
    HorsPlage { cle: String, valeur: i64 },
}

impl fmt::Display for ErreurConfig {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ErreurConfig::LigneMalFormee(l) => write!(f, "ligne mal formée : « {l} »"),
            ErreurConfig::ValeurInvalide(e) => write!(f, "valeur invalide : {e}"),
            ErreurConfig::HorsPlage { cle, valeur } => write!(f, "{cle} = {valeur} est hors plage"),
        }
    }
}
impl std::error::Error for ErreurConfig {}

// `?` appelle From::from sur l'erreur : ParseIntError est convertie automatiquement
impl From<ParseIntError> for ErreurConfig {
    fn from(e: ParseIntError) -> Self { ErreurConfig::ValeurInvalide(e) }
}

fn lire_ligne(ligne: &str) -> Result<(String, i64), ErreurConfig> {
    let (cle, valeur) = ligne.split_once('=')
        .ok_or_else(|| ErreurConfig::LigneMalFormee(ligne.to_string()))?;   // Option → Result, puis ?
    let valeur: i64 = valeur.trim().parse()?;                               // ParseIntError → ErreurConfig
    if !(0..=100).contains(&valeur) {
        return Err(ErreurConfig::HorsPlage { cle: cle.trim().to_string(), valeur });
    }
    Ok((cle.trim().to_string(), valeur))
}

fn main() {
    for l in ["seuil = 42", "seuil 42", "seuil = abc", "seuil = 420"] {
        match lire_ligne(l) {
            Ok((c, v)) => println!("ok : {c} -> {v}"),
            Err(e) => println!("erreur : {e}"),
        }
    }
    // Lire tout un fichier : tout ou rien grâce à collect
    let tout: Result<Vec<_>, _> = ["a = 1", "b = 2"].into_iter().map(lire_ligne).collect();
    println!("{}", tout.map(|v| v.len()).unwrap_or(0));   // 2
}
```

Sortie :

```text
ok : seuil -> 42
erreur : ligne mal formée : « seuil 42 »
erreur : valeur invalide : invalid digit found in string
erreur : seuil = 420 est hors plage
2
```

::: def L'opérateur `?`
Sur un `Result` : si c'est `Ok(x)`, l'expression vaut `x` ; si c'est `Err(e)`, la fonction **retourne
immédiatement** `Err(From::from(e))`. Sur une `Option` : `None` est retourné tel quel. C'est exactement le
comportement de `and_then` en chaîne, écrit ligne par ligne.
:::

::: tip Dans les applications : `anyhow` et `thiserror`
Écrire `Display` et `From` à la main est formateur, mais verbeux. Deux crates très répandues l'automatisent :
**thiserror** (`#[derive(Error)]` pour définir des erreurs typées dans une bibliothèque) et **anyhow**
(`anyhow::Result<T>` pour une application, avec contexte : `.context("lecture du fichier de config")`).
:::

::: quiz Quiz 3.2
Quel est le type de `Some("42").map(|s| s.parse::<i32>())` ?
- [ ] `Option<i32>`
- [x] `Option<Result<i32, ParseIntError>>`
- [ ] `Result<Option<i32>, ParseIntError>`
- [ ] `Result<i32, ParseIntError>`
> `map` enveloppe le résultat de la closure (un `Result`) dans une `Option`. Pour obtenir `Option<i32>` : `.and_then(|s| s.parse().ok())`. Pour inverser les deux couches et obtenir un `Result<Option<i32>, _>`, il existe `transpose()`.
:::

::: quiz Quiz 3.3
Dans `fn f() -> Result<u32, String> { let n: u32 = "12".parse()?; Ok(n) }`, pourquoi le `?` ne compile-t-il pas ?
- [ ] Parce que `?` ne fonctionne que sur `Option`
- [x] Parce qu'il n'existe pas de conversion `From<ParseIntError>` pour `String`
- [ ] Parce qu'il faut écrire `parse::<u32>()`
- [ ] Il compile très bien
> `?` convertit l'erreur avec `From::from`. La bibliothèque standard ne fournit pas `From<ParseIntError> for String` : erreur E0277 (*`?` couldn't convert the error to `String`*). Solutions : `.map_err(|e| e.to_string())?`, un type d'erreur à toi avec `impl From`, ou `Box<dyn Error>` comme type d'erreur.
:::

::: quiz Quiz 3.4
Que vaut `"7".parse::<i32>().ok().filter(|&n| n > 10).unwrap_or(-1)` ?
- [ ] `7`
- [x] `-1`
- [ ] `None`
- [ ] Une panique
> `parse` réussit (`Ok(7)`), `ok()` donne `Some(7)`, mais `filter` le transforme en `None` car 7 n'est pas > 10. `unwrap_or(-1)` renvoie alors la valeur par défaut. Aucune panique : c'est tout l'intérêt de `unwrap_or` par rapport à `unwrap`.
:::

## 6. Foncteurs et monades, sans le jargon

Tu as remarqué que `map` existe sur `Option`, `Result` **et** les itérateurs, tout comme `and_then` / `flat_map`.
Ce n'est pas un hasard : ce sont deux structures que la PF a nommées.

| Idée | Signature (pour `Option`) | Intuition | Aussi sur |
|---|---|---|---|
| **Foncteur** : `map` | `Option<A>` + `A → B` → `Option<B>` | appliquer une fonction **dans la boîte** sans l'ouvrir | `Result`, `Iterator`, `Vec` (via `iter`) |
| **Monade** : `and_then` | `Option<A>` + `A → Option<B>` → `Option<B>` | enchaîner des calculs qui renvoient **eux-mêmes** une boîte, sans empiler les boîtes | `Result::and_then`, `Iterator::flat_map` |

::: info Pourquoi Rust ne les nomme pas
En Haskell, `Functor` et `Monad` sont des **type classes** générales : on écrit une fois du code valable pour
toutes les boîtes. Rust ne peut pas exprimer ce trait général (il faudrait des *types d'ordre supérieur*, module 5),
donc chaque type fournit ses propres `map` et `and_then`. L'opérateur `?` joue le rôle de la notation `do` de Haskell
pour `Option` et `Result`.
:::

## 7. Exercices

::: exo Exercice 3.1 — Modéliser une forme géométrique
Définis `enum Forme { Cercle { r: f64 }, Rectangle { l: f64, h: f64 }, Triangle { a: f64, b: f64, c: f64 } }`
et une fonction `aire(&Forme) -> Option<f64>` qui renvoie `None` pour un triangle **impossible** (inégalité
triangulaire non respectée). Utilise la formule de Héron. Calcule ensuite l'aire **totale** d'un `Vec<Forme>`
en ignorant les formes invalides.
?? Voir la solution
```rust
use std::f64::consts::PI;

enum Forme {
    Cercle { r: f64 },
    Rectangle { l: f64, h: f64 },
    Triangle { a: f64, b: f64, c: f64 },
}

fn aire(f: &Forme) -> Option<f64> {
    match *f {
        Forme::Cercle { r } if r >= 0.0 => Some(PI * r * r),
        Forme::Rectangle { l, h } if l >= 0.0 && h >= 0.0 => Some(l * h),
        Forme::Triangle { a, b, c } if a + b > c && a + c > b && b + c > a => {
            let s = (a + b + c) / 2.0;                       // demi-périmètre
            Some((s * (s - a) * (s - b) * (s - c)).sqrt())   // formule de Héron
        }
        _ => None,                                           // dimensions négatives ou triangle impossible
    }
}

fn main() {
    let formes = vec![
        Forme::Rectangle { l: 3.0, h: 4.0 },
        Forme::Triangle { a: 3.0, b: 4.0, c: 5.0 },
        Forme::Triangle { a: 1.0, b: 2.0, c: 10.0 },   // impossible
        Forme::Cercle { r: 1.0 },
    ];
    let total: f64 = formes.iter().filter_map(aire).sum();
    println!("{total:.3}");   // 21.142  (12 + 6 + π)
}
```

`filter_map(aire)` applique la fonction et ignore les `None` en une seule étape. Ici le joker `_` est justifié :
il regroupe tous les cas **invalides**, chaque variante valide étant traitée explicitement au-dessus.
:::

::: exo Exercice 3.2 — Parser un enregistrement CSV
Écris `fn parser(ligne: &str) -> Result<Mesure, String>` pour des lignes `capteur;horodatage;valeur`
(ex. `"T1;1700000000;21.5"`), avec `struct Mesure { capteur: String, ts: u64, valeur: f64 }`. Erreurs à
distinguer : nombre de champs incorrect, horodatage invalide, valeur invalide. Puis calcule la moyenne des lignes
valides et compte les lignes rejetées.
?? Voir la solution
```rust
#[derive(Debug)]
struct Mesure { capteur: String, ts: u64, valeur: f64 }

fn parser(ligne: &str) -> Result<Mesure, String> {
    let champs: Vec<&str> = ligne.split(';').collect();
    let [capteur, ts, valeur] = champs[..] else {                    // motif de slice + let-else
        return Err(format!("{} champ(s) au lieu de 3", champs.len()));
    };
    let ts = ts.parse::<u64>().map_err(|e| format!("horodatage « {ts} » : {e}"))?;
    let valeur = valeur.parse::<f64>().map_err(|e| format!("valeur « {valeur} » : {e}"))?;
    Ok(Mesure { capteur: capteur.to_string(), ts, valeur })
}

fn main() {
    let lignes = ["T1;1700000000;21.5", "T1;1700000060;22.5", "T2;abc;19", "T2;1700000000", "T1;1700000120;x"];
    let (ok, ko): (Vec<_>, Vec<_>) = lignes.iter().map(|l| parser(l)).partition(Result::is_ok);
    let mesures: Vec<Mesure> = ok.into_iter().map(Result::unwrap).collect();   // sûr : que des Ok
    let moyenne = mesures.iter().map(|m| m.valeur).sum::<f64>() / mesures.len() as f64;
    println!("{} valides, moyenne {moyenne}", mesures.len());   // 2 valides, moyenne 22
    for e in ko { println!("rejet : {}", e.unwrap_err()); }
    // rejet : horodatage « abc » : invalid digit found in string
    // rejet : 2 champ(s) au lieu de 3
    // rejet : valeur « x » : invalid float literal
}
```

`partition(Result::is_ok)` sépare les succès des échecs sans perdre les messages : on peut **journaliser** les
lignes rejetées au lieu de faire échouer tout le traitement (stratégie classique en ingestion de données). Pour du
« tout ou rien », on aurait utilisé `collect::<Result<Vec<_>, _>>()`.
:::

::: exo Exercice 3.3 — Sans aucun `match`
Réécris cette fonction avec uniquement des combinateurs (`and_then`, `map`, `filter`, `unwrap_or`…) :

```rust
fn note_finale(saisie: Option<&str>) -> f64 {
    match saisie {
        Some(s) => match s.trim().parse::<f64>() {
            Ok(n) => if (0.0..=20.0).contains(&n) { (n * 2.0).round() / 2.0 } else { 0.0 },
            Err(_) => 0.0,
        },
        None => 0.0,
    }
}

fn main() {
    println!("{} {} {} {}", note_finale(Some(" 13.3 ")), note_finale(Some("25")), note_finale(Some("abc")), note_finale(None));
    // 13.5 0 0 0
}
```
?? Voir la solution
```rust
fn note_finale(saisie: Option<&str>) -> f64 {
    saisie
        .and_then(|s| s.trim().parse::<f64>().ok())        // Option<f64>
        .filter(|n| (0.0..=20.0).contains(n))
        .map(|n| (n * 2.0).round() / 2.0)                   // arrondi au demi-point
        .unwrap_or(0.0)
}

fn main() {
    println!("{} {} {} {}", note_finale(Some(" 13.3 ")), note_finale(Some("25")), note_finale(Some("abc")), note_finale(None));
    // 13.5 0 0 0
}
```

Chaque étape fait une chose et se lit de haut en bas, sans indentation croissante : c'est le gain principal des
combinateurs sur les `match` imbriqués.
:::

::: info λ Côté Haskell et OCaml
Les types somme viennent de là : `data` en Haskell, `type … = … | …` en OCaml. `Maybe` / `option` sont l'`Option` de Rust, et l'opérateur `>>=` de Haskell (*bind*) est exactement `and_then`.

```haskell
data Forme = Cercle Double | Rectangle Double Double

aire :: Forme -> Double
aire (Cercle r) = pi * r * r
aire (Rectangle l h) = l * h

moitieSiPair :: Int -> Maybe Int
moitieSiPair n = if even n then Just (n `div` 2) else Nothing

main :: IO ()
main = do
  print (map aire [Rectangle 3 4, Cercle 1])          -- [12.0,3.141592653589793]
  print (Just 8 >>= moitieSiPair >>= moitieSiPair)    -- Just 2 : (>>=) est le and_then
  print (Just 6 >>= moitieSiPair >>= moitieSiPair)    -- Nothing
```

```ocaml
type forme = Cercle of float | Rectangle of float * float

let aire = function
  | Cercle r -> Float.pi *. r *. r
  | Rectangle (l, h) -> l *. h

let moitie_si_pair n = if n mod 2 = 0 then Some (n / 2) else None

let () =
  Printf.printf "%.1f\n" (aire (Rectangle (3., 4.)));                    (* 12.0 *)
  match Option.bind (Option.bind (Some 8) moitie_si_pair) moitie_si_pair with
  | Some v -> Printf.printf "Some %d\n" v                                (* Some 2 *)
  | None -> print_endline "None"
```
:::

::: culture Culture & histoire — la fin du null
- **1965** : **Tony Hoare** introduit la **référence nulle** dans ALGOL W, « parce que c'était si facile à
  implémenter ». En 2009, il la qualifie d'« **erreur à un milliard de dollars** » à cause des innombrables
  plantages qu'elle a provoqués (NullPointerException, segfaults…).
- **Années 1970-1990** : ML puis Haskell (`Maybe`) proposent l'alternative : un **type somme** qui rend l'absence
  explicite. Rust reprend l'idée avec `Option` et `Result`, et les optimise : `Option<&T>` a la même taille qu'un
  pointeur (le cas `None` est codé par la valeur nulle, invisible pour le programmeur).
- **2011** : **Yaron Minsky** (Jane Street, OCaml) popularise la maxime *make illegal states unrepresentable*.
- **2014** : **Scott Wlaschin** présente le **Railway Oriented Programming** (F#), la métaphore des deux rails
  utilisée dans le schéma de ce module.

- [Documentation : Option](https://doc.rust-lang.org/std/option/enum.Option.html) ·
  [Result](https://doc.rust-lang.org/std/result/enum.Result.html)
- [The Rust Book : gestion des erreurs avec Result](https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html)
- [Tony Hoare : Null References, the Billion Dollar Mistake (InfoQ)](https://www.infoq.com/presentations/Null-References-The-Billion-Dollar-Mistake-Tony-Hoare/)
- [Scott Wlaschin : Railway Oriented Programming](https://fsharpforfunandprofit.com/rop/)
:::

## 8. Synthèse

::: goal À retenir absolument
- **Produit** (`struct`, tuple) = « et », cardinalité multipliée ; **somme** (`enum`) = « ou », cardinalité additionnée.
- Modélise chaque état avec **ses** données : les incohérences deviennent impossibles à construire ; le `match`
  **exhaustif** signale tout cas oublié (E0004). Méfie-toi du joker `_`.
- Motifs : gardes `if`, liaisons `@`, intervalles, slices `[premier, .., dernier]`, `let … else`, `matches!`.
- `Option` / `Result` : `map` (valeur simple), `and_then` (closure qui renvoie déjà une boîte), `filter`, `ok_or`,
  `map_err`, `unwrap_or_else`… ; `?` propage l'échec et convertit l'erreur avec `From`.
- Erreurs **typées** : un `enum` + `Display` + `Error` + `From` (ou `thiserror` / `anyhow`).
- `map` = foncteur, `and_then` / `flat_map` = monade : les mêmes idées sur `Option`, `Result` et les itérateurs.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/2-iterateurs|Module 2 — Itérateurs : la paresse au service des pipelines]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/4-recursion-immutabilite|Module 4 — Récursion et structures de données immuables]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Rust : enums et erreurs** : [[Cours/rust/md/08-m08-enums-pattern-matching-if-let-et-while-l|Module 8 — Enums, pattern matching, if let & while let]] · [[Cours/rust/md/11-m10-gestion-des-erreurs-option-result-et-pro|Module 10 — Gestion des erreurs : Option, Result & propagation ★]]
