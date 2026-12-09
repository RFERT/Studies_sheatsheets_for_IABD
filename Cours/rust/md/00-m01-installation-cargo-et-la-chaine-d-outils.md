---
title: Module 1 — Installation, Cargo & la chaîne d’outils
subtitle: Mettre en place un environnement Rust professionnel et comprendre le rôle de chaque outil.
domains: DEV
tags: Cargo, macros, outils, projet, qualité, release
---

Rust est un langage **compilé**, **statiquement typé** et sans ramasse-miettes (garbage collector). Avant d’écrire du code, il faut comprendre son écosystème d’outils, qui est l’un des plus soignés de l’industrie.

### Installer Rust : `rustup`

`rustup` est le gestionnaire d’installation officiel. Il installe et met à jour le compilateur et les outils, et gère plusieurs versions (« toolchains »).

```bash
# Installer Rust (Linux/macOS)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Vérifier les versions
rustc --version   # le compilateur
cargo --version   # le gestionnaire de projet
rustup update     # mettre à jour
```

### Les outils clés

| Outil | Rôle | Équivalent Python (approx.) |
| --- | --- | --- |
| `rustc` | Le compilateur bas niveau | `CPython` |
| `cargo` | Build system + gestionnaire de paquets + lanceur de tests | `pip` + `venv` + `build` + `pytest` réunis |
| `rustfmt` | Formateur automatique (`cargo fmt`) | `black` |
| `clippy` | Linter très riche (`cargo clippy`) | `ruff` / `pylint` |
| `rust-analyzer` | Serveur de langage pour l’IDE (autocomplétion, erreurs en direct) | `pylance` |

### Créer et lancer un projet

```bash
cargo new mon_projet      # crée un projet binaire (avec un main)
cargo new ma_lib --lib    # crée une bibliothèque

cd mon_projet
cargo run                 # compile PUIS exécute
cargo build               # compile seulement (cible debug)
cargo build --release     # compile optimisé (plus lent à compiler, rapide à l'exécution)
cargo check               # vérifie la compilation SANS produire de binaire (très rapide)
cargo test                # lance les tests
cargo fmt                 # reformate le code
cargo clippy              # analyse le code
```

### Structure d’un projet Cargo

```
mon_projet/
├── Cargo.toml      # manifeste : nom, version, dépendances
├── Cargo.lock      # versions exactes verrouillées (comme requirements.lock / poetry.lock)
└── src/
    └── main.rs     # point d'entrée
```

Le fichier `Cargo.toml` décrit le paquet. Ajouter une dépendance (un « crate ») :

```bash
# Dans Cargo.toml
[dependencies]
rand = "0.8"

# ou en ligne de commande :
# cargo add rand
```

### Le premier programme

```rust
fn main() {
    println!("Bonjour, Rust !");
}
```

::: py Comparaison Python
En Python, un script `hello.py` s’exécute directement avec `python hello.py`, sans compilation ni `main` obligatoire. En Rust, tout binaire a une fonction `main`, et le code est **compilé** en exécutable natif avant de tourner. `println!` est une **macro** (le `!` le signale), pas une fonction.
:::

::: why Le « pourquoi » de Rust
`cargo check` existe parce que la compilation complète de Rust peut être lente (vérifications poussées + optimisations). `check` effectue toute l’analyse de types et d’emprunts **sans** générer de code machine : c’est la boucle de feedback rapide qu’on utilise en développement.
:::

::: warn Piège fréquent
Ne confonds pas **debug** et **release**. Par défaut `cargo run` compile en mode debug : le binaire est lent et gros mais compile vite et garde les vérifications de débordement. Pour mesurer les performances, utilise toujours `--release`.
:::

## Approfondissement — ce qui se passe vraiment

### Du code source au binaire : le pipeline de compilation

Comprendre le pipeline explique pourquoi Rust compile « lentement » mais attrape autant de bugs :

```
main.rs ──parse──► AST ──expansion des macros──► HIR ──typage, traits──►
MIR ──borrow checker, optimisations──► LLVM IR ──LLVM──► code machine ──édition de liens──► binaire
```

| Étape | Ce qui est vérifié / produit |
| --- | --- |
| Expansion | `println!`, `vec!`, `#[derive]` sont **réécrits** en code Rust ordinaire |
| HIR | résolution des noms, **inférence de types**, résolution des traits |
| MIR | représentation simplifiée sur laquelle tourne le **borrow checker** |
| LLVM | optimisations agressives (inlining, vectorisation) — l'essentiel du temps en `--release` |

`cargo check` s'arrête **après le MIR** : tu as toutes les erreurs de types et d'emprunts, sans payer LLVM. C'est pour cela qu'il est 3 à 10 fois plus rapide qu'un `build`.

::: def Crate, package, dépendance
Un **crate** est l'unité de compilation (un binaire ou une bibliothèque). Un **package** est un dossier avec un `Cargo.toml` qui contient un ou plusieurs crates. Les dépendances téléchargées depuis **crates.io** sont aussi des crates : elles sont compilées **depuis les sources** sur ta machine (puis mises en cache dans `target/`).
:::

### Anatomie d'un `Cargo.toml`

```toml
[package]
name = "analyse_logs"
version = "0.1.0"        # SemVer : MAJEUR.MINEUR.CORRECTIF
edition = "2021"         # édition du langage (2015, 2018, 2021, 2024)

[dependencies]
serde = { version = "1.0", features = ["derive"] }  # fonctionnalités optionnelles
regex = "1"

[dev-dependencies]       # uniquement pour les tests/benchmarks
proptest = "1"

[profile.release]
lto = true               # optimisation à l'édition de liens (binaire plus rapide)
```

::: info Les exigences de version (SemVer « caret »)
`regex = "1.10.2"` ne veut **pas** dire « exactement 1.10.2 » : c'est `^1.10.2`, soit « ≥ 1.10.2 et < 2.0.0 » (toute version compatible). Pour les versions `0.x`, le mineur compte comme majeur : `"0.8"` = « ≥ 0.8.0 et < 0.9.0 ». La version **exacte** effectivement utilisée est figée dans `Cargo.lock` ; `cargo update` la fait avancer dans les bornes autorisées.
:::

::: tip Faut-il versionner `Cargo.lock` ?
Oui, en règle générale. Depuis 2023, l'équipe Cargo recommande de le commiter **aussi pour les bibliothèques** (builds reproductibles en CI) ; pour un binaire, c'est indispensable. Il n'est jamais utilisé par les crates qui *dépendent* de ta bibliothèque : eux résolvent leurs propres versions.
:::

### Debug vs release : ce qui change réellement

| Profil | Commande | `opt-level` | Débordement d'entier | Usage |
| --- | --- | --- | --- | --- |
| `dev` | `cargo build` / `run` | 0 | **panique** | développement, débogage |
| `release` | `cargo build --release` | 3 | **boucle** (wrapping) | mesures, production |

Les binaires vont dans `target/debug/` et `target/release/`. Un écart de vitesse de ×10 à ×50 entre les deux est courant : **ne mesure jamais** les performances en debug.

### Lire une erreur du compilateur

Le compilateur Rust est réputé pour ses messages : apprends à les lire en entier, ils contiennent souvent **la correction**.

```text
error[E0384]: cannot assign twice to immutable variable `x`
 --> src/main.rs:3:5
  |
2 |     let x = 5;
  |         - first assignment to `x`
3 |     x = 6;
  |     ^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
2 |     let mut x = 5;
  |         +++
```

1. Le **code d'erreur** (`E0384`) : `rustc --explain E0384` affiche une explication longue avec exemples.
2. La **position** `fichier:ligne:colonne`.
3. Les **étiquettes** (`-` et `^^^`) relient plusieurs endroits du code : ici la cause et le symptôme.
4. Le **help** propose un correctif (les `+++` indiquent le texte à ajouter).

::: warn Piège fréquent
Ne corrige pas la **dernière** erreur affichée en premier : une seule erreur de type en amont peut en provoquer dix en cascade. Corrige **la première**, relance `cargo check`, recommence.
:::

### Toolchains, éditions et outils annexes

- **Canaux** : `stable` (nouvelle version toutes les **6 semaines**), `beta`, `nightly` (fonctionnalités expérimentales). `rustup toolchain install nightly`, `cargo +nightly build`.
- **Épingler une version** pour un projet : un fichier `rust-toolchain.toml` à la racine (`[toolchain]` puis `channel = "1.85"`).
- **Éditions** : elles permettent des changements incompatibles (nouveaux mots-clés…) **sans** casser l'écosystème : des crates d'éditions différentes se lient sans problème. `cargo fix --edition` aide à migrer.
- `cargo doc --open` : génère la documentation HTML de ton projet **et de toutes tes dépendances**, consultable hors ligne.
- `cargo tree` : arbre des dépendances (utile pour repérer les doublons de versions).
- `cargo install ripgrep` : installe un binaire publié sur crates.io dans `~/.cargo/bin`.

::: py Comparaison Python / C / Java
- **Python** : `pip` + `venv` + `pyproject.toml` + `pytest` + `black` + `ruff` = une demi-douzaine d'outils à assembler. En Rust, **Cargo** fait tout, de façon standardisée : chaque projet Rust se construit avec `cargo build`.
- **C/C++** : pas de gestionnaire de paquets standard (Make, CMake, vcpkg, Conan…). Ajouter une bibliothèque en C est un projet ; en Rust, c'est une ligne.
- **Java** : Maven/Gradle sont l'équivalent le plus proche, mais Java compile vers du bytecode exécuté par une JVM (JIT, GC). Rust produit un **exécutable natif autonome**, sans runtime à installer.
:::

::: exo Exercice A — Lire un manifeste
Voici un extrait de `Cargo.toml` :

```toml
[dependencies]
rand = "0.8.5"
serde = { version = "1.0.190", features = ["derive"] }
[dev-dependencies]
criterion = "0.5"
```

1. Quelle plage de versions de `rand` est acceptée ? Cargo peut-il choisir `0.9.0` ?
2. Même question pour `serde` : `1.0.215` est-elle acceptable ? et `2.0.0` ?
3. `criterion` sera-t-il compilé dans le binaire livré par `cargo build --release` ?
4. Ton collègue obtient une version de `rand` différente de la tienne. Quel fichier aurait dû être versionné ?

?? Voir la correction
1. `"0.8.5"` = `^0.8.5` → **≥ 0.8.5 et < 0.9.0**. Pour les versions `0.x`, un changement de mineur est considéré comme cassant : `0.9.0` est **refusée**.
2. `^1.0.190` → **≥ 1.0.190 et < 2.0.0** : `1.0.215` est acceptée, `2.0.0` non (changement majeur = API potentiellement incompatible). `features = ["derive"]` active en plus le code optionnel des macros `#[derive(Serialize, Deserialize)]`.
3. **Non** : les `dev-dependencies` ne servent qu'aux tests, exemples et benchmarks (`cargo test`, `cargo bench`).
4. **`Cargo.lock`** : il fige la version exacte résolue de chaque dépendance (transitive comprise). Sans lui, chacun résout « la plus récente compatible » au moment du build.
:::

::: exo Exercice B — Quelle commande ?
Pour chaque situation, donne la commande Cargo la plus adaptée :
1. Tu tapes du code et veux savoir au plus vite s'il compile.
2. Tu veux comparer la vitesse de deux algorithmes.
3. Tu veux voir pourquoi `syn` est compilé deux fois en versions différentes.
4. Tu ne comprends pas l'erreur `E0502`.
5. Tu veux que tout le code de l'équipe ait la même mise en forme, vérifiée en CI.

?? Voir la correction
1. `cargo check` — analyse complète (types, emprunts) sans génération de code.
2. `cargo run --release` (ou un benchmark `cargo bench`) — jamais en debug, où l'absence d'optimisation fausse tout.
3. `cargo tree` (par exemple `cargo tree -d` pour n'afficher que les doublons).
4. `rustc --explain E0502`.
5. `cargo fmt` en local, et `cargo fmt --check` en CI (échoue si un fichier n'est pas formaté). On y ajoute souvent `cargo clippy -- -D warnings`.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Quelle commande vérifie que le code compile **sans** produire d’exécutable, pour un retour rapide ?
- [ ] `cargo build`
- [x] `cargo check`
- [ ] `cargo run`
- [ ] `rustc --fast`
> `cargo check` effectue toute l’analyse (types, emprunts) mais saute la génération de code machine, ce qui le rend bien plus rapide que `build`. `build` produit un binaire, `run` compile puis exécute.
:::

::: quiz Quiz 2
Dans `println!("hi")`, que signifie le `!` ?
- [ ] Une négation logique
- [x] Que `println` est une **macro**, pas une fonction
- [ ] Que la ligne peut échouer
- [ ] Rien, c’est décoratif
> Le `!` indique un appel de **macro**. Les macros sont développées à la compilation et peuvent, par exemple, accepter un nombre variable d’arguments typés — ce qu’une fonction Rust ordinaire ne peut pas faire.
:::

::: quiz Quiz 3
`cargo run` produit par défaut un binaire optimisé pour la production.
- [ ] Vrai
- [x] Faux
> Faux. Par défaut c’est le profil **debug** (non optimisé, avec vérifications). Il faut `cargo run --release` pour le profil optimisé.
:::

::: exo Quiz 4
Explique en une ou deux phrases la différence de rôle entre `Cargo.toml` et `Cargo.lock`.
*Indice : Pense à requirements.txt vs un fichier de verrouillage.*
?? Voir la correction
**Cargo.toml** = manifeste écrit à la main : nom, version du paquet, et contraintes de dépendances (ex. `rand = "0.8"`). **Cargo.lock** = généré automatiquement, il fige les versions **exactes** résolues pour des builds reproductibles.

C’est l’analogue de `pyproject.toml`/`requirements.txt` (souhaits) vs `poetry.lock`/`requirements.lock` (versions verrouillées). On commit `Cargo.lock` pour un binaire, pas nécessairement pour une bibliothèque.
:::

::: quiz Quiz 5
Quel outil signale des tournures non idiomatiques et des améliorations possibles (au-delà du simple formatage) ?
- [ ] `rustfmt`
- [x] `clippy`
- [ ] `rustup`
- [ ] `rust-analyzer`
> `clippy` est le **linter** : il propose des centaines de « lints » idiomatiques. `rustfmt` ne fait que reformater. `rustup` gère les versions du toolchain, `rust-analyzer` alimente l’IDE.
:::

::: culture Culture & histoire de Rust
Rust n'est pas né dans un grand labo, mais du **ras-le-bol** d'un développeur : vers 2006, **Graydon Hoare**, excédé qu'un logiciel bogué fasse régulièrement tomber en panne l'ascenseur de son immeuble, se demande pourquoi on continue d'écrire des programmes qui plantent pour de simples erreurs de mémoire. Il lance Rust comme projet personnel.
#### Repères & grands noms
- **Graydon Hoare** (2006) — créateur de Rust. Le nom viendrait de la « rouille » (*rust fungus*), un organisme réputé increvable.
- **Mozilla** (2009→) — sponsorise le projet et s'en sert pour moderniser Firefox (moteur Servo, puis Stylo en 2017).
- **Rust 1.0** (mai 2015) — première version stable : les garanties de compatibilité commencent.
- **Rust Foundation** (2021) — fondée par AWS, Google, Microsoft, Mozilla et Huawei pour gouverner le langage.
- **Le noyau Linux** (2022) — accepte officiellement Rust comme 2ᵉ langage après le C : une véritable consécration.
#### La philosophie
Rust marie deux mondes : la **performance** du C/C++ et la **sûreté** des langages fonctionnels (ML, Haskell : types riches, pattern matching). Sa grande idée — l'*ownership* vérifié à la compilation — offre la « sécurité mémoire sans ramasse-miettes » et la « *fearless concurrency* » (concurrence sans peur), le tout en *zero-cost abstractions*.
#### Pourquoi un tel engouement
Microsoft et Google estiment qu'environ **70 %** de leurs failles de sécurité viennent de bugs mémoire — exactement ce que Rust élimine **à la compilation**. D'où son adoption dans l'infrastructure critique (Linux, Android, Windows, AWS Firecracker, Cloudflare, Discord, Dropbox). Bonus : élu langage « le plus admiré » du sondage Stack Overflow huit années de suite (2016-2023).
- [Rust (Wikipédia)](https://fr.wikipedia.org/wiki/Rust_(langage))
- [Histoire de Rust (EN)](https://en.wikipedia.org/wiki/Rust_(programming_language))
- [Rust Foundation](https://foundation.rust-lang.org/)
- [rust-lang.org](https://www.rust-lang.org/)
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/rust/md/01-m02-variables-mutabilite-shadowing-et-types|Module 2 — Variables, mutabilité, shadowing & types primitifs]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
