---
title: Module 9 — L'asynchrone vu sous l'angle fonctionnel
subtitle: Les futures sont des valeurs paresseuses, les streams sont des itérateurs asynchrones : on retrouve map, fold, collect et Result, appliqués aux entrées/sorties concurrentes.
domains: DATA, BIG DATA, IA
tags: async, await, Future, paresse, tokio, futures, join_all, try_join_all, Stream, StreamExt, buffered, buffer_unordered, concurrence, parallélisme, timeout, closures asynchrones, I/O, rayon, spawn_blocking
niveau: Avancé
duree: 80 min
objectifs: Expliquer qu'une **future** est une valeur **paresseuse** qui ne fait rien avant `.await` ; écrire des fonctions `async` avec **tokio** ; combiner des futures comme des valeurs (`join_all`, `try_join_all`, `timeout`) ; traiter un **Stream** comme un itérateur asynchrone (`map`, `buffered`, `filter`, `fold`, `collect`) en **limitant la concurrence** ; choisir entre **async** (attentes d'I/O) et **rayon** (calcul).
---

## 1. Le problème : attendre sans bloquer

Un pipeline de données passe beaucoup de temps à **attendre** : une réponse d'API, une requête en base, un fichier
sur le réseau. Pendant qu'une requête attend, le processeur ne fait rien. La programmation **asynchrone** permet
de lancer d'autres attentes en même temps, avec un seul thread ou quelques-uns.

| | `rayon` (module 6) | `async` / `await` |
|---|---|---|
| Problème | calculs **lourds** (CPU) | **attentes** (réseau, disque, base) |
| Moyen | plusieurs threads qui calculent en parallèle | une tâche qui attend laisse la main aux autres |
| Exemple | parser 10 Go de logs, entraîner un modèle | interroger 1 000 API, lire des fichiers distants |

::: def Future
Une **future** (`impl Future<Output = T>`) est une **valeur** qui représente un résultat de type `T` **disponible plus
tard**. Comme un itérateur (module 2), elle est **paresseuse** : la créer ne lance rien. C'est `.await` (ou un
exécuteur comme tokio) qui la fait avancer.
:::

## 2. Une future ne fait rien tant qu'on ne l'attend pas

```toml
[dependencies]
tokio = { version = "1", features = ["full"] }
futures = "0.3"
```

```rust
use std::time::Duration;

async fn telecharger(id: u32) -> String {
    println!("  début du téléchargement {id}");
    tokio::time::sleep(Duration::from_millis(100)).await;   // simule une attente réseau
    format!("page {id}")
}

#[tokio::main]                    // démarre l'exécuteur tokio et lance main
async fn main() {
    let f = telecharger(1);       // la future est CRÉÉE… mais rien ne s'exécute
    println!("future créée");
    let page = f.await;           // maintenant seulement, le corps s'exécute
    println!("{page}");
}
```

Sortie :

```text
future créée
  début du téléchargement 1
page 1
```

::: tip Même paresse que les itérateurs
`v.iter().map(f)` ne calcule rien sans consommateur ; `telecharger(1)` ne télécharge rien sans `.await`. Le
compilateur prévient dans les deux cas (*futures do nothing unless you `.await` or poll them*). Cette paresse est
ce qui permet de **construire** des combinaisons de futures avant de les exécuter.
:::

## 3. Combiner des futures comme des valeurs

```rust
use futures::future::{join_all, try_join_all};
use std::time::{Duration, Instant};

async fn telecharger(id: u32) -> String {
    tokio::time::sleep(Duration::from_millis(100)).await;
    format!("page {id}")
}

async fn lire_capteur(id: u32) -> Result<f64, String> {
    tokio::time::sleep(Duration::from_millis(10)).await;
    if id == 3 { Err(format!("capteur {id} muet")) } else { Ok(id as f64 * 1.5) }
}

fn ms(t: Instant) -> u128 { (t.elapsed().as_millis() + 50) / 100 * 100 }   // arrondi à 100 ms

#[tokio::main]
async fn main() {
    // Séquentiel : on attend chaque page avant de demander la suivante
    let t = Instant::now();
    let mut pages = Vec::new();
    for id in 1..=3 { pages.push(telecharger(id).await); }
    println!("séquentiel : {pages:?} en ~{} ms", ms(t));

    // Concurrent : map sur un itérateur crée 3 futures, join_all les attend ENSEMBLE
    let t = Instant::now();
    let pages = join_all((1..=3).map(telecharger)).await;
    println!("concurrent : {pages:?} en ~{} ms", ms(t));

    // try_join_all : le « collect dans un Result » des futures (tout ou rien, module 2)
    println!("{:?}", try_join_all((1..=2).map(lire_capteur)).await);   // Ok([1.5, 3.0])
    println!("{:?}", try_join_all((1..=4).map(lire_capteur)).await);   // Err("capteur 3 muet")
}
```

Sortie :

```text
séquentiel : ["page 1", "page 2", "page 3"] en ~300 ms
concurrent : ["page 1", "page 2", "page 3"] en ~100 ms
Ok([1.5, 3.0])
Err("capteur 3 muet")
```

::: theorem Les correspondances à retenir
| Monde synchrone | Monde asynchrone | Rôle |
|---|---|---|
| valeur `T` | `impl Future<Output = T>` | résultat (plus tard) |
| `Result<T, E>` + `?` | `async fn -> Result<T, E>` + `?` | erreurs, court-circuit |
| `Iterator<Item = T>` | `Stream<Item = T>` | plusieurs valeurs (plus tard) |
| `collect::<Vec<_>>()` | `join_all(…)` / `stream.collect()` | rassembler |
| `collect::<Result<Vec<_>, _>>()` | `try_join_all(…)` | tout ou rien |
| `fold` | `stream.fold(…)` | agréger |
:::

::: warn Concurrent ne veut pas dire parallèle
Dans `join_all`, les trois attentes **se chevauchent** : c'est de la **concurrence**. Si chaque future faisait un
long calcul au lieu d'attendre, elles se partageraient le même thread et on ne gagnerait rien. Pour du calcul, on
utilise rayon, ou `tokio::task::spawn_blocking` pour isoler un calcul lourd dans un programme asynchrone.
:::

## 4. Les erreurs : `?` fonctionne aussi en asynchrone

```rust
use futures::future::try_join_all;
use std::time::Duration;

async fn lire_capteur(id: u32) -> Result<f64, String> {
    tokio::time::sleep(Duration::from_millis(10)).await;
    if id == 3 { Err(format!("capteur {id} muet")) } else { Ok(id as f64 * 1.5) }
}

async fn moyenne(ids: &[u32]) -> Result<f64, String> {
    let valeurs = try_join_all(ids.iter().map(|&id| lire_capteur(id))).await?;   // ? après .await
    if valeurs.is_empty() { return Err("aucun capteur".into()); }
    Ok(valeurs.iter().sum::<f64>() / valeurs.len() as f64)
}

#[tokio::main]
async fn main() {
    println!("{:?}", moyenne(&[1, 2, 4]).await);   // Ok(3.5)
    println!("{:?}", moyenne(&[1, 3]).await);      // Err("capteur 3 muet")
    // Une limite de temps est elle aussi un combinateur : timeout(durée, future) → Result
    let lent = tokio::time::sleep(Duration::from_millis(500));
    println!("{}", tokio::time::timeout(Duration::from_millis(50), lent).await.is_err());   // true : trop lent
}
```

## 5. Les streams : des itérateurs asynchrones

Un **stream** produit plusieurs valeurs au fil du temps : lignes reçues sur le réseau, messages Kafka, pages d'une
API paginée. `futures::StreamExt` lui donne les mêmes méthodes qu'un itérateur.

```rust
use futures::future::ready;
use futures::stream::{self, StreamExt};
use std::time::{Duration, Instant};

async fn telecharger(id: u32) -> (u32, usize) {
    tokio::time::sleep(Duration::from_millis(100)).await;
    (id, (id as usize * 37) % 1000)                     // (identifiant, taille simulée en Ko)
}

fn ms(t: Instant) -> u128 { (t.elapsed().as_millis() + 50) / 100 * 100 }

#[tokio::main]
async fn main() {
    let t = Instant::now();
    let tailles: Vec<(u32, usize)> = stream::iter(1..=10)   // un stream à partir d'un itérateur
        .map(telecharger)                                   // stream de futures
        .buffered(3)                                        // au plus 3 téléchargements en même temps
        .filter(|&(_, ko)| ready(ko >= 100))                // filtre : la closure renvoie une future
        .collect()
        .await;
    println!("{} pages ≥ 100 Ko en ~{} ms", tailles.len(), ms(t));   // 8 pages ≥ 100 Ko en ~400 ms

    let total = stream::iter(tailles)
        .fold(0, |acc, (_, ko)| async move { acc + ko })     // fold asynchrone
        .await;
    println!("total : {total} Ko");                          // total : 1924 Ko
}
```

::: tip `buffered(n)` : la concurrence **bornée**
Lancer 10 000 requêtes d'un coup ferait tomber le serveur distant (ou ton quota d'API). `buffered(3)` en garde au
plus 3 en cours : 10 téléchargements de 100 ms prennent ~400 ms (4 vagues), au lieu de 1 000 ms en séquentiel.
`buffered` rend les résultats **dans l'ordre** ; `buffer_unordered(3)` les rend **dans l'ordre d'arrivée**, ce qui
évite qu'une requête lente bloque les suivantes.
:::

::: data Dans un pipeline de données réel
Interroger une API pour enrichir des millions de lignes, télécharger des fichiers depuis un stockage objet (S3),
consommer un topic Kafka : c'est exactement `stream::iter(ids).map(appel).buffer_unordered(50).try_collect()`. Les
clients Rust de bases de données, d'Arrow Flight ou de stockage cloud sont presque tous asynchrones.
:::

## 6. Les closures asynchrones

Depuis **Rust 1.85** (février 2025), on peut écrire des closures asynchrones `async |x| …`, l'équivalent asynchrone
des closures du module 1, avec les traits `AsyncFn`, `AsyncFnMut`, `AsyncFnOnce`.

```rust
async fn appliquer(f: impl AsyncFn(u32) -> u32, x: u32) -> u32 {
    f(x).await + f(x + 1).await
}

#[tokio::main]
async fn main() {
    let facteur = 10;
    let fois = async |x: u32| {
        tokio::task::yield_now().await;     // une vraie attente asynchrone
        x * facteur                          // capture `facteur` comme une closure ordinaire
    };
    println!("{}", appliquer(fois, 2).await);   // 2 × 10 + 3 × 10 = 50
}
```

::: info λ Côté Haskell, Python et JavaScript
- **Haskell** : `mapConcurrently telecharger [1, 2, 3]` (bibliothèque `async`) lance les actions en même temps ; le
  type `IO a` joue le rôle de la future : une description d'action, exécutée seulement par le runtime.
- **Python** : `await asyncio.gather(*(telecharger(i) for i in range(1, 4)))` est le `join_all` de `asyncio`.
- **JavaScript** : `Promise.all(ids.map(telecharger))` ; `.then(f)` est le `and_then` des promesses, d'où le
  rapprochement souvent fait entre promesses et monades.
:::

::: quiz Quiz 9.1
Qu'affiche `let f = telecharger(1); println!("A"); f.await; println!("B");` avec le `telecharger` de la section 2 ?
- [ ] `début du téléchargement 1`, `A`, `B`
- [x] `A`, `début du téléchargement 1`, `B`
- [ ] `A`, `B`, puis `début du téléchargement 1`
- [ ] Rien : il faut `tokio::spawn`
> Créer la future n'exécute pas son corps : `A` s'affiche d'abord. `.await` exécute ensuite le corps (qui affiche le message) jusqu'au bout, puis `B`. C'est la même paresse que les itérateurs du module 2.
:::

::: quiz Quiz 9.2
10 appels d'API de 200 ms chacun, avec `stream::iter(ids).map(appel).buffered(5)`. Durée approximative ?
- [ ] 200 ms
- [x] 400 ms
- [ ] 1 000 ms
- [ ] 2 000 ms
> 5 appels au plus en même temps : deux vagues de 200 ms. Sans limite (`join_all`), ce serait ~200 ms (mais 10 requêtes simultanées) ; en séquentiel, 2 000 ms.
:::

::: quiz Quiz 9.3
Tu dois calculer un hachage SHA-256 sur 50 000 fichiers **déjà en mémoire**. Quel outil ?
- [ ] `join_all` avec une future par fichier
- [x] `rayon` (`par_iter`), car c'est du calcul pur : il faut plusieurs cœurs, pas des attentes concurrentes
- [ ] `buffer_unordered(100)`
- [ ] `tokio::time::timeout`
> Il n'y a rien à attendre : tout le temps est passé à calculer. Des futures se partageraient le même thread sans gain. `rayon` répartit le calcul sur tous les cœurs. Si les fichiers étaient sur le réseau, on combinerait : async pour les télécharger, rayon (ou `spawn_blocking`) pour hacher.
:::

## 7. Exercices

::: exo Exercice 9.1 — Récupérer des pages avec des échecs tolérés
`async fn page(id: u32) -> Result<String, String>` échoue pour les `id` multiples de 4. Avec un stream et
`buffered(2)`, récupère les pages 1 à 9, **garde** les succès, **compte** les échecs, sans tout faire échouer.
?? Voir la solution
```rust
use futures::stream::{self, StreamExt};
use std::time::Duration;

async fn page(id: u32) -> Result<String, String> {
    tokio::time::sleep(Duration::from_millis(20)).await;
    if id % 4 == 0 { Err(format!("erreur 503 sur {id}")) } else { Ok(format!("page {id}")) }
}

#[tokio::main]
async fn main() {
    let resultats: Vec<Result<String, String>> = stream::iter(1..=9).map(page).buffered(2).collect().await;
    let (ok, ko): (Vec<_>, Vec<_>) = resultats.into_iter().partition(Result::is_ok);
    let pages: Vec<String> = ok.into_iter().map(Result::unwrap).collect();
    println!("{} pages, {} échecs", pages.len(), ko.len());   // 7 pages, 2 échecs
    println!("{:?}", pages.last());                            // Some("page 9")
}
```

Collecter les `Result` **tels quels** puis `partition` (module 3) donne une stratégie tolérante ; `try_collect` ou
`try_join_all` donneraient le « tout ou rien ». C'est le même choix qu'en ingestion de fichiers.
:::

::: exo Exercice 9.2 — Réessayer avec un délai croissant
Écris `async fn avec_reessais(n: u32, f: impl AsyncFn() -> Result<u32, String>) -> Result<u32, String>` qui appelle
`f` jusqu'à `n` fois, en attendant 10 ms, puis 20 ms, puis 40 ms… entre deux échecs (*backoff exponentiel*).
Teste avec une opération qui échoue deux fois puis réussit.
?? Voir la solution
```rust
use std::cell::Cell;
use std::time::Duration;

async fn avec_reessais(n: u32, f: impl AsyncFn() -> Result<u32, String>) -> Result<u32, String> {
    let mut derniere = Err("aucun essai".to_string());
    for essai in 0..n {
        derniere = f().await;
        if derniere.is_ok() { break; }
        tokio::time::sleep(Duration::from_millis(10 * 2u64.pow(essai))).await;   // 10, 20, 40 ms…
    }
    derniere
}

#[tokio::main]
async fn main() {
    let appels = Cell::new(0);
    let instable = async || {
        appels.set(appels.get() + 1);
        if appels.get() < 3 { Err(format!("échec {}", appels.get())) } else { Ok(42) }
    };
    println!("{:?} après {} appels", avec_reessais(5, &instable).await, appels.get());   // Ok(42) après 3 appels
    appels.set(0);
    println!("{:?}", avec_reessais(2, &instable).await);                              // Err("échec 2")
}
```

`Cell` permet de compter les appels dans une closure qui n'est pas `mut` (mutabilité intérieure, module 14 du cours
Rust). On passe `&instable` : une référence vers une closure asynchrone implémente aussi `AsyncFn`. Le réessai avec
backoff est indispensable face aux API qui limitent le débit (erreurs 429 / 503).
:::

::: culture Culture & histoire — futures, promesses et async/await
- **1976-1977** : **Daniel Friedman** et **David Wise** parlent de *promise*, **Henry Baker** et **Carl Hewitt** de
  *future* : une valeur dont le calcul est en cours.
- **1988** : **Barbara Liskov** et **Liuba Shrira** introduisent les *promises* pour les appels distants.
- **2007-2012** : F# puis **C# 5** popularisent la syntaxe **`async` / `await`**, reprise ensuite par Python (2015),
  JavaScript (2017) et **Rust 1.39** (novembre 2019).
- **Rust** : ses futures sont **paresseuses** et **sans allocation** par défaut (une machine à états générée par le
  compilateur), contrairement aux promesses JavaScript qui démarrent dès leur création. **Tokio** (2016, Carl Lerche)
  est devenu l'exécuteur de référence.

- [Asynchronous Programming in Rust (le livre officiel)](https://rust-lang.github.io/async-book/)
- [Tutoriel Tokio](https://tokio.rs/tokio/tutorial)
- [Documentation de StreamExt](https://docs.rs/futures/latest/futures/stream/trait.StreamExt.html)
:::

## 8. Synthèse

::: goal À retenir absolument
- Une **future** est une valeur **paresseuse** : rien ne s'exécute avant `.await` (ou un exécuteur).
- `join_all` = concurrence sur un ensemble de futures ; `try_join_all` = tout ou rien sur des `Result` ; `?` marche
  après `.await` ; `timeout` est un combinateur.
- Un **Stream** = un itérateur asynchrone : `map`, `filter`, `fold`, `collect` ; `buffered(n)` / `buffer_unordered(n)`
  bornent la concurrence.
- **async** pour attendre (I/O), **rayon** pour calculer (CPU) ; `spawn_blocking` pour isoler un calcul dans du code async.
- Closures asynchrones `async |x| …` (Rust 1.85) et traits `AsyncFn*`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/8-tests-proprietes|Module 8 — Tester par propriétés (proptest)]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/10-pf-python|Module 10 — Compagnon : la programmation fonctionnelle en Python]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Concurrence et API** : [[Cours/rust/md/17-m15-concurrence-threads-et-channels|Module 15 — Concurrence : threads & channels]] · [[Cours/api/md/0-http-rest|HTTP et conception d'une API REST]] · [[Cours/prog-fonctionnelle/md/6-fp-data|Module 6 — La programmation fonctionnelle au service de la data]]
