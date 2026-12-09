---
title: Module 15 — Concurrence : threads & channels
subtitle: La « concurrence sans peur » : le borrow checker élimine les data races à la compilation.
domains: DEV
tags: Arc, Mutex, Send, Sync, channels, concurrence
---

### Lancer des threads

```rust
use std::thread;

fn main() {
    let handle = thread::spawn(|| {
        for i in 1..5 { println!("thread: {i}"); }
    });
    for i in 1..3 { println!("main: {i}"); }
    handle.join().unwrap();     // attend la fin du thread
}
```

### `move` pour capturer

Un thread peut survivre à la portée qui l’a créé : il doit donc **posséder** les données qu’il utilise. D’où le `move`.

```rust
let v = vec![1, 2, 3];
let handle = thread::spawn(move || {   // move : v est déplacé dans le thread
    println!("{v:?}");
});
handle.join().unwrap();
```

::: warn Erreur de compilation typique
`error[E0373]: closure may outlive the current function, but it borrows `v`` — sans `move`, la closure emprunte `v`, mais le thread pourrait vivre plus longtemps que `v`. Le compilateur suggère d’ajouter `move`.
:::

### Channels — communiquer par messages

Idiome Rust : « **ne communiquez pas en partageant la mémoire, partagez la mémoire en communiquant** ». Un **channel** transfère la **propriété** des messages d’un thread à l’autre.

```rust
use std::sync::mpsc;   // multi-producer, single-consumer
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        for i in 0..3 {
            tx.send(i).unwrap();   // envoie i (le transfère)
        }
    });
    for recu in rx {               // itère jusqu'à fermeture du canal
        println!("reçu: {recu}");
    }
}
```

::: why Le « pourquoi » de Rust
Le `send` **déplace** la valeur : après envoi, l’émetteur ne peut plus l’utiliser. Impossible d’avoir deux threads qui modifient la même donnée par accident — l’ownership rend la **data race** inexprimable. C’est ce que Rust appelle la « fearless concurrency ».
:::

### État partagé : `Arc<Mutex<T>>`

Quand il faut vraiment partager un état mutable, on combine `Arc` (partage multi-thread) et `Mutex` (verrou d’accès exclusif).

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let compteur = Arc::new(Mutex::new(0));
    let mut handles = vec![];
    for _ in 0..10 {
        let c = Arc::clone(&compteur);
        handles.push(thread::spawn(move || {
            let mut n = c.lock().unwrap();  // verrouille (bloque si occupé)
            *n += 1;
        }));                                 // verrou relâché en fin de portée
    }
    for h in handles { h.join().unwrap(); }
    println!("{}", *compteur.lock().unwrap());   // 10
}
```

::: warn Piège fréquent
Deux traits marqueurs gouvernent la sûreté : `Send` (transférable entre threads) et `Sync` (partageable par référence). `Rc` n’est ni l’un ni l’autre → le compilateur t’empêche de l’utiliser entre threads. Oublier de `join()` peut laisser un thread inachevé ; un `Mutex` jamais déverrouillé (garde gardée trop longtemps) peut créer un interblocage.
:::

::: py Comparaison Python
Rappelle-toi du GIL de Python : la vraie parallélisation CPU y est limitée (souvent multiprocessing). Rust n’a pas de GIL : vrai parallélisme, et la sûreté est garantie par le typage (`Send`/`Sync`) au lieu d’être laissée à la discipline du développeur.
:::

## Approfondissement — la concurrence sans peur, en pratique

### `Send` et `Sync` : les deux traits qui font tout

::: def Définitions
- `T: Send` : une valeur de type `T` peut être **déplacée** vers un autre thread.
- `T: Sync` : une valeur de type `T` peut être **partagée par référence** entre threads ; formellement, `T` est `Sync` si et seulement si `&T` est `Send`.

Ce sont des **traits automatiques** : le compilateur les déduit de la composition du type (une struct est `Send` si tous ses champs le sont). `thread::spawn` exige que la closure et sa valeur de retour soient `Send + 'static`.
:::

| Type | `Send` | `Sync` | Pourquoi |
| --- | --- | --- | --- |
| `i32`, `String`, `Vec<T>` (si `T` l'est) | ✅ | ✅ | aucune mutation cachée |
| `Rc<T>` | ❌ | ❌ | compteur non atomique : deux threads qui clonent en même temps le corrompent |
| `Arc<T>` (si `T: Send + Sync`) | ✅ | ✅ | compteur **atomique** |
| `Cell<T>`, `RefCell<T>` | ✅ | ❌ | mutation via `&` non synchronisée |
| `Mutex<T>` (si `T: Send`) | ✅ | ✅ | l'accès est sérialisé par le verrou |
| `MutexGuard<T>` | ❌ | ✅ | un verrou doit être relâché par le thread qui l'a pris |

```rust
use std::rc::Rc;
use std::thread;

fn main() {
    let r = Rc::new(5);
    let h = thread::spawn(move || println!("{r}"));   // ❌ ne compile pas : E0277 `Rc<i32>` cannot be sent between threads safely
    h.join().unwrap();
}
```

La correction est mécanique : remplacer `Rc` par `Arc` (et `RefCell` par `Mutex` ou `RwLock`). Le point remarquable : **la bibliothèque `thread` ne connaît pas `Rc`**. C'est la combinaison de deux traits génériques qui interdit, à la compilation, toute une classe de bugs.

### Threads *scopés* : emprunter sans `Arc` ni `move` (Rust 1.63+)

`thread::spawn` exige `'static` car le thread peut survivre à la fonction. `thread::scope` garantit au contraire que **tous** les threads lancés dans la portée sont terminés à sa sortie : ils peuvent donc **emprunter** des variables locales.

```rust
use std::thread;

fn main() {
    let donnees: Vec<u64> = (1..=1_000_000).collect();
    let n_threads = 4;
    let taille = donnees.len().div_ceil(n_threads);

    let total: u64 = thread::scope(|s| {
        let handles: Vec<_> = donnees
            .chunks(taille)                                        // 4 sous-slices empruntées
            .map(|morceau| s.spawn(move || morceau.iter().sum::<u64>()))
            .collect();                                            // collect : lancer TOUS les threads d'abord
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    });                                                            // tous les threads sont terminés ici

    println!("{total}");                                           // 500000500000
    println!("{}", donnees.len());                                 // donnees toujours utilisable
}
```

::: warn Piège fréquent — la paresse sérialise les threads
Si on écrivait `.map(|m| s.spawn(...)).map(|h| h.join().unwrap()).sum()` en une seule chaîne, l'itérateur paresseux lancerait un thread **puis attendrait sa fin** avant de lancer le suivant : zéro parallélisme. Le `collect()` intermédiaire force le lancement de tous les threads avant le premier `join`.
:::

### Compteurs : `Mutex` ou atomique ?

```rust
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::thread;

static COMPTEUR: AtomicUsize = AtomicUsize::new(0);

fn main() {
    let journal = Mutex::new(Vec::new());
    thread::scope(|s| {
        for id in 0..4 {
            let journal = &journal;                          // on emprunte le Mutex (pas besoin d'Arc)
            s.spawn(move || {
                for _ in 0..1000 {
                    COMPTEUR.fetch_add(1, Ordering::Relaxed); // incrément atomique, sans verrou
                }
                journal.lock().unwrap().push(id);             // verrou pris et relâché sur cette ligne
            });
        }
    });
    let mut j = journal.into_inner().unwrap();               // plus aucun thread : on récupère le Vec
    j.sort();
    println!("{} {:?}", COMPTEUR.load(Ordering::Relaxed), j); // 4000 [0, 1, 2, 3]
}
```

Pour un simple entier, un **atomique** (`AtomicUsize`, `AtomicBool`…) est plus léger qu'un `Mutex`. Le paramètre `Ordering` règle les garanties de visibilité entre threads : `Relaxed` suffit pour un compteur isolé ; `SeqCst` est le choix sûr par défaut quand l'atomique sert à synchroniser d'autres données. Pour toute structure plus complexe : `Mutex` (ou `RwLock` si les lectures dominent).

### Channels : producteurs multiples et fin de flux

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    for id in 0..3 {
        let tx = tx.clone();                       // un émetteur par producteur
        thread::spawn(move || {
            for j in 0..2 {
                tx.send((id, j)).unwrap();
            }
        });                                        // ce clone de tx est droppé à la fin du thread
    }
    drop(tx);                                      // INDISPENSABLE : sinon rx attend toujours l'original
    let mut recus: Vec<(i32, i32)> = rx.iter().collect();   // se termine quand TOUS les tx sont droppés
    recus.sort();                                  // l'ordre d'arrivée n'est pas déterministe
    println!("{recus:?}");                         // [(0, 0), (0, 1), (1, 0), (1, 1), (2, 0), (2, 1)]
}
```

::: tip Garanties d'un channel
Les messages **d'un même émetteur** arrivent dans l'ordre d'envoi ; l'entrelacement **entre** émetteurs est arbitraire. `mpsc::channel()` est non borné (un producteur rapide peut faire exploser la mémoire) ; `mpsc::sync_channel(n)` est **borné** : `send` bloque quand `n` messages attendent (*backpressure*). Côté réception : `recv()` bloque, `try_recv()` non, `recv_timeout(d)` attend au plus `d`.
:::

### Interblocage et empoisonnement

```rust
use std::sync::Mutex;

// Deux fonctions qui prennent les MÊMES verrous dans un ordre DIFFÉRENT
fn virement_a_vers_b(a: &Mutex<i64>, b: &Mutex<i64>, montant: i64) {
    let mut ga = a.lock().unwrap();
    let mut gb = b.lock().unwrap();     // thread 1 tient A et attend B…
    *ga -= montant;
    *gb += montant;
}

fn virement_b_vers_a(a: &Mutex<i64>, b: &Mutex<i64>, montant: i64) {
    let mut gb = b.lock().unwrap();
    let mut ga = a.lock().unwrap();     // … thread 2 tient B et attend A : INTERBLOCAGE
    *gb -= montant;
    *ga += montant;
}
```

::: warn Ce que Rust ne garantit pas
Le compilateur empêche les **data races** (accès concurrents non synchronisés), mais pas les **interblocages** (*deadlocks*) ni les **race conditions** logiques (vérifier un solde, relâcher le verrou, puis débiter). Règles d'hygiène : toujours prendre plusieurs verrous dans un **ordre global fixe** ; garder un `MutexGuard` le moins longtemps possible ; ne jamais appeler de code inconnu en tenant un verrou.
:::

::: def Empoisonnement (*poisoning*)
Si un thread **panique** en tenant un `MutexGuard`, le `Mutex` est marqué **empoisonné** : les `lock()` suivants renvoient `Err(PoisonError)`, car la donnée protégée a peut-être été laissée à moitié modifiée. C'est pour cela que `lock()` renvoie un `Result`, et que `.lock().unwrap()` est l'idiome : propager la panique est généralement la bonne réaction. On peut tout de même récupérer la donnée avec `into_inner()` sur l'erreur.
:::

### Au-delà de `std` : rayon et async

- **`rayon`** : parallélisme de données. Remplacer `.iter()` par `.par_iter()` répartit le travail sur tous les cœurs avec un *work stealing* efficace — et le compilateur vérifie toujours `Send`/`Sync`. C'est le premier réflexe pour du calcul (traitement d'images, simulations, data).
- **async/await + `tokio`** : pour des milliers de tâches **en attente d'E/S** (serveurs web, clients réseau). Une tâche `async` n'occupe pas un thread pendant qu'elle attend. Règle simple : **threads/rayon pour le calcul (CPU-bound), async pour les entrées-sorties (I/O-bound)**.

::: py Comparaison Python / Java / Go
- **Python** : le GIL empêche deux threads d'exécuter du bytecode en même temps ; on parallélise le calcul avec `multiprocessing` (copie des données entre processus). Python 3.13 a introduit une version expérimentale sans GIL (PEP 703), qui n'est pas celle par défaut. Et rien ne protège des data races dans les extensions natives.
- **Java** : vrais threads, mais une data race compile et s'exécute ; `synchronized`, `volatile` et la discipline du développeur font le reste.
- **Go** : goroutines et channels faciles, mais le *race detector* ne trouve les data races qu'**à l'exécution**, sur les chemins testés. Rust les rejette **toutes** à la compilation.
:::

::: exo Exercice A — Comptage de mots parallèle
Écris `fn frequences_paralleles(lignes: &[&str], n: usize) -> HashMap<String, usize>` qui découpe les lignes en `n` paquets, compte les mots de chaque paquet dans un thread (scopé), puis fusionne les résultats.

?? Voir la correction
```rust
use std::collections::HashMap;
use std::thread;

fn compter(lignes: &[&str]) -> HashMap<String, usize> {
    let mut m = HashMap::new();
    for ligne in lignes {
        for mot in ligne.split_whitespace() {
            *m.entry(mot.to_lowercase()).or_insert(0) += 1;
        }
    }
    m
}

fn frequences_paralleles(lignes: &[&str], n: usize) -> HashMap<String, usize> {
    let taille = lignes.len().div_ceil(n.max(1)).max(1);   // évite chunks(0), qui panique
    thread::scope(|s| {
        let handles: Vec<_> = lignes.chunks(taille).map(|p| s.spawn(move || compter(p))).collect();
        let mut total = HashMap::new();
        for h in handles {
            for (mot, c) in h.join().unwrap() {            // fusion (« reduce ») dans le thread principal
                *total.entry(mot).or_insert(0) += c;
            }
        }
        total
    })
}

fn main() {
    let texte = ["Le chat dort", "le chien dort", "Le rat court", "le chat court"];
    let f = frequences_paralleles(&texte, 2);
    let mut v: Vec<_> = f.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    println!("{v:?}");
    // [("le", 4), ("chat", 2), ("court", 2), ("dort", 2), ("chien", 1), ("rat", 1)]
}
```

C'est le schéma **MapReduce** en miniature : chaque thread produit un résultat **local** (aucun verrou pendant le calcul), puis une fusion séquentielle. Alternative possible : un `Mutex<HashMap>` partagé, mais chaque mot provoquerait une prise de verrou — beaucoup plus lent à cause de la contention. Partager le moins possible, c'est la règle d'or du parallélisme.
:::

::: exo Exercice B — Diagnostiquer
Pour chaque programme, dis s'il compile, et s'il peut mal se comporter à l'exécution :
1. Un `thread::spawn(|| v.push(1))` où `v` est un `Vec` local, sans `move`.
2. `let c = Arc::new(Mutex::new(0));` puis 10 threads qui font `*c.lock().unwrap() += 1;`.
3. `let (tx, rx) = mpsc::channel();` un thread fait `tx.send(1)`, puis `main` fait `for x in rx { … }` sans jamais dropper son `tx`.
4. Deux threads exécutent `virement_a_vers_b` et `virement_b_vers_a` (ci-dessus) en boucle.

?? Voir la correction
1. ❌ Ne compile pas : **E0373** (la closure emprunte `v` mais pourrait vivre plus longtemps que la fonction). Avec `move`, `v` est déplacé dans le thread ; ou utiliser `thread::scope` pour emprunter légitimement.
2. ✅ Compile et donne toujours 10 (après les `join`) : `Arc` partage, `Mutex` sérialise les incréments.
3. ✅ Compile, mais **ne termine jamais** : la boucle `for x in rx` ne s'arrête que lorsque **tous** les émetteurs sont droppés ; `main` tient encore `tx`. Correction : `drop(tx)` avant la boucle (ou donner `tx` lui-même au thread, par `move`).
4. ✅ Compile, mais peut **s'interbloquer** : chaque thread tient un verrou et attend l'autre. Correction : prendre les verrous toujours dans le même ordre (par exemple par adresse ou par identifiant de compte).

Les cas 3 et 4 rappellent la limite de la garantie : Rust élimine les data races, pas les erreurs de **logique** de synchronisation.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Pourquoi faut-il souvent `move` dans `thread::spawn(move || ...)` ?
- [ ] Pour la performance
- [x] Parce que le thread peut survivre à la fonction : il doit **posséder** les données capturées
- [ ] Parce que `spawn` l’exige toujours
- [ ] Pour rendre la closure immuable
> Le thread a une durée de vie indépendante. Emprunter des locales serait dangereux si elles disparaissent avant. `move` transfère la propriété dans la closure.
:::

::: quiz Quiz 2
Après `tx.send(x)`, que devient `x` (type non-Copy) chez l’émetteur ?
- [ ] Il reste utilisable
- [x] Il est **déplacé** dans le canal ; l’émetteur ne peut plus l’utiliser
- [ ] Il est copié
- [ ] Il devient `None`
> `send` transfère la propriété du message. C’est ce transfert qui garantit l’absence d’accès concurrent à la même donnée. « Partager en communiquant. »
:::

::: quiz Quiz 3
Pour partager un compteur mutable entre 10 threads, on utilise :
- [ ] `Rc<RefCell<i32>>`
- [x] `Arc<Mutex<i32>>`
- [ ] un `i32` global
- [ ] `Box<i32>`
> `Arc` pour le partage thread-safe, `Mutex` pour l’accès exclusif en écriture. `Rc`/`RefCell` ne sont pas thread-safe et seraient refusés par le compilateur.
:::

::: quiz Quiz 4
Le trait `Send` signifie qu’un type :
- [ ] peut être envoyé sur le réseau
- [x] peut être **transféré** vers un autre thread en toute sûreté
- [ ] est immuable
- [ ] implémente `Clone`
> `Send` = transférable entre threads ; `Sync` = partageable par référence (&T) entre threads. Le compilateur s’appuie dessus pour interdire les usages dangereux (ex. `Rc` non-`Send`).
:::

::: exo Quiz 5
Explique comment l’ownership rend une **data race** impossible à compiler.
*Indice : Une data race = accès concurrent + au moins une écriture + pas de synchro.*
?? Voir la correction
Une data race exige que deux threads accèdent à la même donnée simultanément avec au moins une écriture. En Rust : soit la donnée est **déplacée** (un seul propriétaire, un seul thread y accède), soit elle est partagée mais alors la règle « un seul `&mut` » et les traits `Send`/`Sync` imposent un verrou (`Mutex`) pour toute mutation. Les deux conditions ne peuvent coexister → la data race est inexprimable.

C’est la « fearless concurrency » : les mêmes règles d’emprunt qui protègent le mono-thread (aliasing xor mutation) plus les marqueurs `Send`/`Sync` couvrent le multi-thread. Le compilateur refuse le code potentiellement racé au lieu de le laisser planter aléatoirement à l’exécution.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]]
- **Suivant** : [[Cours/rust/md/18-m16-modules-crates-packages-et-organisation|Module 16 — Modules, crates, packages & organisation]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Concurrence & parallélisme** : [[Cours/big-data/md/2-spark|Apache Spark et PySpark]] · [[Cours/linux/md/1-pipes-processus-ssh|Pipes, processus, scripts bash et SSH]]
