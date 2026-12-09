---
title: Module 16 — Modules, crates, packages & organisation
subtitle: Structurer un vrai projet Rust et adopter les conventions idiomatiques.
domains: DEV
tags: bonnes pratiques, chemins, crate, modules, organisation, package
---

### Le vocabulaire

| Terme | Définition |
| --- | --- |
| **Crate** | Unité de compilation : soit un **binaire** (`main.rs`), soit une **bibliothèque** (`lib.rs`). |
| **Package** | Un ou plusieurs crates + un `Cargo.toml`. (max 1 lib, plusieurs bins possibles.) |
| **Module** | Espace de noms interne à un crate (`mod`), pour organiser et contrôler la visibilité. |

### Déclarer des modules

```rust
// src/main.rs
mod reseau {                    // module
    pub fn connecter() {}       // pub = visible à l'extérieur du module
    fn secret() {}              // privé par défaut

    pub mod client {            // sous-module
        pub fn envoyer() {
            super::connecter(); // super:: = module parent
        }
    }
}

fn main() {
    reseau::connecter();               // chemin absolu depuis la racine
    reseau::client::envoyer();
}
```

::: why Le « pourquoi » de Rust
Tout est **privé par défaut** en Rust : un item n’est visible hors de son module que si tu écris `pub`. Ce choix inverse la tendance de beaucoup de langages et pousse à une **encapsulation stricte** : ton API publique est explicite et minimale, le reste reste un détail d’implémentation modifiable.
:::

### Découper en fichiers

```rust
// src/main.rs
mod reseau;              // charge src/reseau.rs OU src/reseau/mod.rs

// src/reseau.rs
pub mod client;         // charge src/reseau/client.rs
pub fn connecter() {}

// src/reseau/client.rs
pub fn envoyer() {}
```

### `use` — raccourcir les chemins

```rust
use std::collections::HashMap;
use reseau::client::envoyer;
use std::io::{self, Write};        // groupes
use std::fmt::Result as FmtResult; // alias

envoyer();                          // au lieu de reseau::client::envoyer()
```

::: py Comparaison Python
`mod` ≈ un module/package Python, mais la structure est déclarée **explicitement** (`mod nom;`) plutôt que déduite de l’arborescence + `__init__.py`. `use` ≈ `import`. Différence forte : la **visibilité privée par défaut** (Python n’a que la convention `_prefixe`).
:::

### Organisation d’un projet réaliste

```
mon_app/
├── Cargo.toml
├── src/
│   ├── main.rs         # binaire : orchestre
│   ├── lib.rs          # bibliothèque : logique testable
│   ├── config.rs       # mod config;
│   └── domaine/
│       ├── mod.rs      # mod domaine;
│       └── modele.rs
├── tests/              # tests d'INTÉGRATION (boîte noire)
│   └── api.rs
├── benches/            # benchmarks
└── examples/           # exemples exécutables
```

### Bonnes pratiques idiomatiques

- Nommage : `snake_case` (fonctions/variables), `CamelCase` (types/traits), `SCREAMING_CASE` (constantes).
- Préfère emprunter (`&str`, `&[T]`) plutôt que consommer, quand tu lis seulement.
- Modélise les états impossibles hors d’atteinte avec des **enums** (« make illegal states unrepresentable »).
- Gère les erreurs avec `Result` + `?` ; réserve `panic!/unwrap` aux bugs/prototypes. En biblio, exporte des erreurs typées (crates `thiserror`/`anyhow`).
- Lance `cargo fmt` et `cargo clippy` systématiquement ; écris des tests (`#[test]`) et de la doc (`///` + `cargo doc`).
- Mets la logique dans `lib.rs` (testable), garde `main.rs` mince.

````rust
/// Additionne deux entiers. (commentaire de doc -> apparait dans cargo doc)
///
/// # Exemples
/// ```
/// assert_eq!(mon_crate::add(2, 3), 5);
/// ```
pub fn add(a: i32, b: i32) -> i32 { a + b }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn test_add() {
        assert_eq!(add(2, 2), 4);
    }
}
````

::: warn Piège fréquent
Erreur fréquente du débutant : oublier `pub` et obtenir `error[E0603]: function is private`. Rends public **uniquement** ce qui doit l’être ; garde le reste privé pour préserver ta liberté de refactoring.
:::

## Approfondissement — structurer un vrai projet

### Les niveaux de visibilité

| Écriture | Visible depuis |
| --- | --- |
| *(rien)* | le module courant et ses descendants |
| `pub(super)` | le module parent |
| `pub(crate)` | tout le crate, mais pas les utilisateurs du crate |
| `pub(in crate::chemin)` | le module indiqué |
| `pub` | partout, y compris les autres crates (si le chemin est accessible) |

```rust
mod banque {
    pub struct Compte {
        pub titulaire: String,   // champ public
        solde: i64,              // champ PRIVÉ : seul le module banque y touche
    }

    impl Compte {
        pub fn ouvrir(titulaire: &str) -> Self {
            Self { titulaire: titulaire.to_string(), solde: 0 }
        }
        pub fn deposer(&mut self, montant: i64) {
            assert!(montant > 0, "dépôt négatif");
            self.solde += montant;
            journal::noter("dépôt");
        }
        pub fn solde(&self) -> i64 { self.solde }   // accesseur en lecture seule
    }

    mod journal {                                     // sous-module privé
        pub(super) fn noter(evt: &str) {             // visible uniquement par banque
            println!("[journal] {evt}");
        }
    }

    pub(crate) fn taux_interne() -> f64 { 0.03 }

    pub enum TypeCompte { Courant, Epargne }         // variantes d'un enum pub : publiques d'office
}

fn main() {
    let mut c = banque::Compte::ouvrir("Ada");
    c.deposer(100);
    println!("{} a {} €", c.titulaire, c.solde());   // Ada a 100 €
    println!("{}", banque::taux_interne());
    let _t = banque::TypeCompte::Epargne;
    // c.solde = 1_000_000;                          // E0616 : field `solde` of struct `Compte` is private
    // let x = banque::Compte { titulaire: "x".into(), solde: 0 };   // E0451 : champ privé
    // banque::journal::noter("piratage");           // E0603 : module `journal` is private
}
```

::: why Le « pourquoi » de Rust
Un champ privé, c'est la garantie qu'aucun code extérieur ne peut violer un **invariant** (ici, un solde qui ne change que par `deposer`). Comme une struct à champ privé ne peut pas être construite littéralement de l'extérieur, toute instance passe forcément par ton constructeur. En Python, `_solde` n'est qu'une convention ; en Java, la réflexion peut contourner `private`. En Rust (hors `unsafe`), la barrière est absolue.
:::

### `pub use` : séparer l'organisation interne de l'API publique

```rust
mod geometrie {
    pub mod formes {
        pub struct Cercle { pub r: f64 }
    }
    pub mod calculs {
        use super::formes::Cercle;
        pub fn aire(c: &Cercle) -> f64 { std::f64::consts::PI * c.r * c.r }
    }
    pub use calculs::aire;      // ré-exports : l'utilisateur écrit geometrie::aire
    pub use formes::Cercle;     // au lieu de geometrie::formes::Cercle
}

use geometrie::{aire, Cercle};

fn main() {
    println!("{:.2}", aire(&Cercle { r: 2.0 }));   // 12.57
}
```

Tu peux réorganiser les fichiers internes sans casser les utilisateurs : seule la **façade** de ré-exports fait partie de l'API. Beaucoup de crates proposent aussi un module `prelude` (`use ma_crate::prelude::*;`) qui ré-exporte l'essentiel.

### Bibliothèque + binaire dans un même package

```text
mon_outil/
├── Cargo.toml          # name = "mon_outil"
└── src/
    ├── lib.rs          # crate bibliothèque « mon_outil » : TOUTE la logique
    └── main.rs         # crate binaire : fn main() { mon_outil::run() }
```

Dans `main.rs`, on importe la bibliothèque **par le nom du package** (`use mon_outil::Config;`), comme une dépendance externe. Avantages : la logique est testable (tests d'intégration), réutilisable, et `main.rs` se limite à lire les arguments et afficher les erreurs.

### Workspaces et features

```toml
# Cargo.toml à la racine : plusieurs crates, un seul Cargo.lock et un seul target/
[workspace]
members = ["coeur", "api", "cli"]
resolver = "2"

# Dans coeur/Cargo.toml : fonctionnalités optionnelles
[features]
default = []
json = ["dep:serde_json"]      # active une dépendance optionnelle

[dependencies]
serde_json = { version = "1", optional = true }
```

```rust
#[cfg(feature = "json")]            // compilé seulement si la feature est activée
pub fn exporter_json() { /* … */ }

#[cfg(target_os = "windows")]       // compilation conditionnelle selon la plateforme
fn separateur() -> char { '\\' }
#[cfg(not(target_os = "windows"))]
fn separateur() -> char { '/' }
```

### Les trois sortes de tests

````rust
/// Calcule la moyenne d'une slice.
///
/// # Exemples
///
/// ```
/// assert_eq!(stats::moyenne(&[2.0, 4.0]), Some(3.0));   // test de DOC : exécuté par cargo test
/// ```
///
/// # Erreurs
/// Renvoie `None` si la slice est vide.
pub fn moyenne(v: &[f64]) -> Option<f64> {
    if v.is_empty() { None } else { Some(v.iter().sum::<f64>() / v.len() as f64) }
}

#[cfg(test)]                       // module compilé uniquement pour `cargo test`
mod tests {
    use super::*;                  // accès aux items PRIVÉS du module parent

    #[test]
    fn moyenne_simple() {
        assert_eq!(moyenne(&[1.0, 2.0, 3.0]), Some(2.0));
    }

    #[test]
    fn vide() {
        assert!(moyenne(&[]).is_none());
    }

    #[test]
    #[should_panic(expected = "index out of bounds")]
    fn panique_attendue() {
        let v: Vec<i32> = Vec::new();
        let _ = v[0];
    }

    #[test]
    fn avec_result() -> Result<(), std::num::ParseIntError> {
        let n: i32 = "42".parse()?;   // un test peut utiliser ? s'il renvoie Result
        assert_eq!(n, 42);
        Ok(())
    }
}
````

| Type | Où | Accès | Lancement |
| --- | --- | --- | --- |
| **Unitaire** | `#[cfg(test)] mod tests` dans le fichier | items privés compris | `cargo test` |
| **Intégration** | dossier `tests/*.rs` | API **publique** seulement (comme un utilisateur) | `cargo test` |
| **Doc** | blocs de code des commentaires `///` | API publique | `cargo test --doc` |

`cargo test moyenne` ne lance que les tests dont le nom contient « moyenne » ; `cargo test -- --nocapture` affiche les `println!` des tests.

### Le réflexe qualité

```bash
cargo fmt --check                       # formatage conforme ?
cargo clippy --all-targets -- -D warnings   # lints, avertissements traités comme des erreurs
cargo test                              # tests unitaires, d'intégration et de doc
cargo doc --no-deps --open              # documentation de TON crate
```

Clippy connaît plusieurs centaines de lints : `needless_return` (un `return` final inutile), `redundant_clone`, `manual_map` (un `match` qui réécrit `Option::map`), `len_zero` (`v.len() == 0` → `v.is_empty()`)… Lire ses suggestions est l'un des moyens les plus rapides d'apprendre le Rust idiomatique.

### L'écosystème à connaître

| Domaine | Crates de référence |
| --- | --- |
| Sérialisation | `serde`, `serde_json`, `toml`, `csv` |
| Erreurs | `thiserror` (bibliothèques), `anyhow` (applications) |
| CLI | `clap` (arguments), `indicatif` (barres de progression) |
| Async / réseau | `tokio`, `reqwest` (client HTTP), `axum` (serveur web) |
| Parallélisme | `rayon` |
| Bases de données | `sqlx`, `diesel`, `rusqlite` |
| Data / calcul | `polars` (DataFrames), `ndarray`, `arrow` |
| Journalisation | `tracing`, `log` + `env_logger` |
| Tests / perf | `proptest` (tests de propriétés), `criterion` (benchmarks) |
| Python | `pyo3` + `maturin` : écrire des modules Python en Rust (c'est ainsi que sont faits `polars`, `pydantic-core`, `ruff`) |

::: culture Rust et Python : des alliés
Une grande partie de l'outillage Python moderne est écrite en Rust : **Ruff** (linter/formateur), **uv** (gestionnaire de paquets), **Polars** (DataFrames), **pydantic-core** (validation de pydantic v2), **tokenizers** de Hugging Face. Le schéma est toujours le même : une API Python confortable, un cœur Rust rapide et sûr, relié par **PyO3**. Pour un profil IABD, c'est l'usage le plus direct de Rust. Ressources : [PyO3 user guide](https://pyo3.rs), [maturin](https://www.maturin.rs), [crates.io](https://crates.io), [lib.rs](https://lib.rs) (catalogue de crates par catégorie), [blessed.rs](https://blessed.rs) (sélection de crates recommandées).
:::

::: exo Exercice A — Corriger la visibilité
Ce fichier provoque trois erreurs. Corrige-les en exposant le **minimum** nécessaire (l'invariant « `secret` ne peut être modifié que via `changer` » doit rester garanti).

```rust
mod coffre {
    pub struct Coffre {
        secret: String,
    }
    impl Coffre {
        fn new(s: &str) -> Self { Coffre { secret: s.to_string() } }
        pub fn changer(&mut self, s: &str) { self.secret = s.to_string(); }
    }
    mod outils {
        fn masquer(s: &str) -> String { "*".repeat(s.len()) }
    }
}

fn main() {
    let mut c = coffre::Coffre::new("abc");             // ❌ ne compile pas
    c.changer("xyz");
    println!("{}", coffre::outils::masquer(&c.secret));
}
```

?? Voir la correction
Erreurs : `new` est privée (**E0624**), le module `outils` et la fonction `masquer` sont privés (**E0603**), le champ `secret` est privé (**E0616**). La mauvaise correction serait de rendre `secret` public : n'importe qui pourrait le modifier. La bonne : exposer une **méthode** qui renvoie la version masquée.

```rust
mod coffre {
    pub struct Coffre {
        secret: String,                       // reste privé : invariant préservé
    }
    impl Coffre {
        pub fn new(s: &str) -> Self { Coffre { secret: s.to_string() } }
        pub fn changer(&mut self, s: &str) { self.secret = s.to_string(); }
        pub fn masque(&self) -> String { outils::masquer(&self.secret) }
    }
    mod outils {
        pub(super) fn masquer(s: &str) -> String { "*".repeat(s.chars().count()) }
    }
}

fn main() {
    let mut c = coffre::Coffre::new("abc");
    c.changer("xyzt");
    println!("{}", c.masque());   // ****
}
```

`outils` reste un détail d'implémentation (`pub(super)` suffit) ; on a aussi corrigé un bug latent : `s.len()` compte les **octets**, `chars().count()` les caractères.
:::

::: exo Exercice B — Concevoir l'arborescence
Tu écris `logstat`, un outil en ligne de commande qui lit des fichiers de logs, les parse (lignes `NIVEAU horodatage message`), calcule des statistiques et les affiche en texte ou en JSON. Propose l'arborescence `src/`, ce qui va dans `lib.rs` et `main.rs`, et la place des tests.

?? Voir la correction
```text
logstat/
├── Cargo.toml        # [dependencies] clap, serde (features derive), serde_json, thiserror ; [dev-dependencies] proptest
├── src/
│   ├── main.rs       # parse les arguments (clap), appelle logstat::run(config), affiche l'erreur et fixe le code de sortie
│   ├── lib.rs        # pub mod … ; pub use … ; pub fn run(config: Config) -> Result<(), Erreur>
│   ├── config.rs     # struct Config (fichiers, format de sortie)
│   ├── erreur.rs     # enum Erreur (thiserror) : Io, LigneInvalide { numero, contenu }…
│   ├── parse.rs      # enum Niveau, struct Entree ; fn parse_ligne(&str) -> Result<Entree, Erreur> + tests unitaires
│   ├── stats.rs      # struct Stats ; fn calculer(&[Entree]) -> Stats + tests unitaires
│   └── sortie.rs     # fn texte(&Stats) -> String ; fn json(&Stats) -> String
└── tests/
    ├── cli.rs        # test d'intégration : run() sur des fichiers d'exemple
    └── donnees/      # fichiers de logs d'exemple
```

Principes appliqués : `main.rs` **mince** (aucune logique, donc rien à tester dedans) ; logique pure (`parse`, `stats`) séparée des entrées-sorties (`run`, `sortie`) pour la tester sans fichiers ; un type d'erreur unique pour la bibliothèque ; tests unitaires à côté du code, tests d'intégration qui utilisent uniquement l'API publique.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Par défaut, un item (fonction, struct…) dans un module est :
- [ ] public
- [x] privé (visible seulement dans son module et ses enfants)
- [ ] déprécié
- [ ] statique
> Tout est **privé par défaut**. Il faut `pub` pour exposer hors du module. Cela force une API publique explicite et minimale.
:::

::: quiz Quiz 2
Quelle affirmation est correcte ?
- [ ] Un package contient exactement un crate
- [x] Un crate est soit un binaire, soit une bibliothèque ; un package peut contenir plusieurs crates (max 1 lib)
- [ ] Un module et un crate sont synonymes
- [ ] Un package ne peut pas avoir de binaire et de lib
> **Crate** = unité de compilation (bin ou lib). **Package** = Cargo.toml + ses crates (au plus une lib, plusieurs bins). **Module** = découpage interne d’un crate.
:::

::: exo Quiz 3
Compile-t-il ?
```rust
mod outils {
    fn aide() -> i32 { 42 }
}
fn main() {
    println!("{}", outils::aide());
}
```
*Indice : aide est-elle publique ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0603 : function aide is private.

`aide` n’est pas `pub` → invisible hors du module `outils`. Correction : `pub fn aide()`. C’est la privacité par défaut de Rust.
:::

::: quiz Quiz 4
À quoi sert `use` ?
- [ ] À exécuter du code
- [x] À raccourcir un chemin en l’amenant dans la portée courante (comme `import`)
- [ ] À rendre un item public
- [ ] À créer un module
> `use` importe un chemin dans la portée pour éviter de le réécrire en entier. Il ne change pas la visibilité (sauf `pub use`, ré-export).
:::

::: exo Quiz 5
Pourquoi met-on la logique dans `lib.rs` et garde-t-on `main.rs` mince ? Cite un bénéfice concret.
*Indice : Pense aux tests d’intégration et à la réutilisation.*
?? Voir la correction
La logique dans `lib.rs` devient une **bibliothèque** réutilisable et surtout **testable** : les tests d’intégration dans `tests/` et d’autres binaires peuvent l’importer. `main.rs` ne fait qu’orchestrer (parsing d’arguments, I/O), ce qui est difficile à tester.

Séparer « logique pure » (lib) de « point d’entrée » (bin) améliore testabilité, réutilisation (plusieurs binaires, exemples, benchmarks partagent la lib) et clarté de l’API publique. C’est une convention idiomatique répandue.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/17-m15-concurrence-threads-et-channels|Module 15 — Concurrence : threads & channels]]
- **Suivant** : [[Cours/rust/md/19-cp-niveau-intermediaire-confirme|Checkpoint — Niveau Intermédiaire confirmé]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
