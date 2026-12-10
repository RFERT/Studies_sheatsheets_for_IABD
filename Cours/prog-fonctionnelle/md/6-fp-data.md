---
title: Module 6 — La programmation fonctionnelle au service de la data
subtitle: Paralléliser sans peur avec rayon, construire un pipeline de données de bout en bout, comprendre Polars et Spark comme des moteurs fonctionnels, et réaliser un mini-projet d'analyse de logs.
domains: DATA, BIG DATA, IA
tags: rayon, par_iter, parallélisme, data race, Send, Sync, reduce parallèle, fold, pipeline de données, CSV, ETL, Polars, LazyFrame, plan de requête, predicate pushdown, Spark, MapReduce, logs, functional core imperative shell
niveau: Avancé
duree: 100 min
objectifs: Paralléliser une chaîne d'itérateurs avec **rayon** et expliquer pourquoi Rust **interdit les courses aux données** à la compilation ; utiliser `reduce` et `fold` parallèles avec un **monoïde** ; écrire un **pipeline ETL** (lire, parser, valider, agréger, restituer) en séparant noyau pur et effets ; relier ces idées à **Polars** (API paresseuse, optimiseur) et **Spark** ; mener un **mini-projet** d'analyse de logs.
---

## 1. Pourquoi la data aime la programmation fonctionnelle

| Idée fonctionnelle | Conséquence en data | Où on la retrouve |
|---|---|---|
| Fonction **pure** | on peut la rejouer, la tester, l'exécuter n'importe où | tâches Spark relancées en cas de panne |
| **Immutabilité** | pas de verrou pour lire, partage sans risque | RDD et DataFrames Spark immuables, Arrow |
| `map` / `filter` | traitements **élément par élément**, indépendants | chaque partition traitée sur une machine |
| **Monoïde** (`reduce`) | agréger par morceaux puis fusionner | `reduceByKey`, *combiner* Hadoop |
| **Paresse** | construire un plan, l'optimiser, l'exécuter à la fin | `LazyFrame` Polars, transformations Spark |
| Arbre d'**expressions** | réécriture automatique de la requête | optimiseurs Catalyst (Spark), Polars |

::: info Le mot « MapReduce » vient de la PF
L'article fondateur de Google (2004) l'écrit lui-même : le modèle est *inspiré des primitives map et reduce présentes
en Lisp et dans de nombreux autres langages fonctionnels*. Tout ce que tu as appris dans les modules 2 et 5 en est
la version « une machine ».
:::

## 2. Paralléliser sans peur avec `rayon`

La crate **rayon** transforme une chaîne d'itérateurs en chaîne **parallèle** en remplaçant `iter()` par
`par_iter()`. Elle découpe les données et répartit le travail sur tous les cœurs (*work stealing*).

```toml
# Cargo.toml
[dependencies]
rayon = "1"
```

```rust
use rayon::prelude::*;
use std::time::Instant;

// Une fonction PURE et coûteuse : simuler le calcul d'un score par client
fn score(id: u64) -> u64 {
    (0..20_000u64).fold(id, |acc, k| acc.wrapping_mul(6364136223846793005).wrapping_add(k)) % 1000
}

fn main() {
    let clients: Vec<u64> = (0..20_000).collect();

    let t = Instant::now();
    let total_seq: u64 = clients.iter().map(|&id| score(id)).sum();
    let d_seq = t.elapsed();

    let t = Instant::now();
    let total_par: u64 = clients.par_iter().map(|&id| score(id)).sum();   // une seule modification
    let d_par = t.elapsed();

    assert_eq!(total_seq, total_par);   // même résultat : l'addition d'entiers est associative
    println!("séquentiel {d_seq:?}, parallèle {d_par:?}, {} threads", rayon::current_num_threads());
}
```

::: tip Mesurer, toujours
Compile en `--release` avant de comparer. Le gain dépend du **nombre de cœurs** et du **coût par élément** : sur
une tâche minuscule (additionner des entiers), le découpage coûte plus cher que le calcul et la version parallèle
peut être **plus lente**. Rayon brille quand chaque élément demande un vrai travail (parsing, calcul numérique,
compression, inférence d'un petit modèle).
:::

### Le compilateur interdit les courses aux données

```rust
use rayon::prelude::*;

fn main() {
    let v: Vec<u64> = (1..=100).collect();
    let mut total = 0;
    // v.par_iter().for_each(|x| total += x);   // ✗ E0596 : cannot borrow `total` as mutable,
    //                                           //   as it is a captured variable in a `Fn` closure
    total += v.par_iter().sum::<u64>();          // ✔ la bonne façon : un reduce, pas une variable partagée
    println!("{total}");                         // 5050
}
```

::: theorem Pourquoi ça ne compile pas
Les closures données à rayon doivent être **`Fn + Sync + Send`** : appelables en parallèle depuis plusieurs threads
**sans rien modifier**. Une closure qui fait `total += x` est seulement `FnMut` (module 1) : refusée. En Python ou en
Java, le même code compilerait et produirait un total **faux et différent à chaque exécution**. En Rust, la course
aux données est une **erreur de compilation**. Les traits de closures du module 1 trouvent ici leur vraie raison
d'être.
:::

### `reduce` et `fold` parallèles : le monoïde en action

```rust
use rayon::prelude::*;

#[derive(Debug, Clone, Copy)]
struct Stats { n: u64, somme: f64, min: f64, max: f64 }

impl Stats {
    const NEUTRE: Stats = Stats { n: 0, somme: 0.0, min: f64::INFINITY, max: f64::NEG_INFINITY };
    fn ajouter(self, x: f64) -> Stats {
        Stats { n: self.n + 1, somme: self.somme + x, min: self.min.min(x), max: self.max.max(x) }
    }
    fn fusionner(self, o: Stats) -> Stats {
        Stats { n: self.n + o.n, somme: self.somme + o.somme, min: self.min.min(o.min), max: self.max.max(o.max) }
    }
}

fn main() {
    let mesures: Vec<f64> = (0..1_000_000).map(|i| ((i * 37) % 1000) as f64 / 10.0).collect();

    // fold : chaque thread accumule ses éléments à partir du NEUTRE (un état partiel par morceau)
    // reduce : on fusionne les états partiels deux à deux
    let s = mesures.par_iter()
        .fold(|| Stats::NEUTRE, |acc, &x| acc.ajouter(x))
        .reduce(|| Stats::NEUTRE, Stats::fusionner);

    println!("n = {}, moyenne = {:.2}, min = {}, max = {}", s.n, s.somme / s.n as f64, s.min, s.max);
    // n = 1000000, moyenne = 49.95, min = 0, max = 99.9
}
```

| Rayon | Rôle | Équivalent Spark |
|---|---|---|
| `par_iter().map(f)` | transformer en parallèle | `rdd.map(f)` |
| `.filter(p)` | filtrer | `rdd.filter(p)` |
| `.fold(neutre, f)` | agréger **localement** chaque morceau | agrégation par partition (*combiner*) |
| `.reduce(neutre, op)` | fusionner les résultats partiels | `reduce`, `reduceByKey` |
| `.collect::<Vec<_>>()` | rassembler (dans l'ordre d'origine) | `collect()` |
| `par_sort_unstable()` | trier en parallèle | `sortBy` |

::: quiz Quiz 6.1
Pourquoi `v.par_iter().for_each(|x| total += x)` est-il refusé alors que `v.iter().for_each(|x| total += x)` compile ?
- [ ] Parce que `for_each` n'existe pas en parallèle
- [x] Parce que rayon exige une closure `Fn` (appelable en même temps depuis plusieurs threads), alors que modifier `total` la rend `FnMut`
- [ ] Parce que `total` n'est pas déclaré `static`
- [ ] Parce que rayon ne gère que les `f64`
> `Iterator::for_each` accepte un `FnMut` : un seul thread l'appelle, les modifications sont sûres. `ParallelIterator::for_each` exige `Fn + Sync + Send`, car plusieurs threads l'appellent simultanément : modifier une variable capturée serait une course aux données. Solution : `sum`, `reduce`, ou un type atomique / `Mutex` si on tient vraiment à un état partagé.
:::

## 3. Un pipeline de données de bout en bout

Un ETL (*Extract, Transform, Load*) idiomatique : les **effets** (lire, écrire) aux extrémités, un **noyau pur** au
milieu, testable sans fichier.

```rust
use std::collections::BTreeMap;
use std::fs::File;
use std::io::{self, BufRead, BufReader};

#[derive(Debug, Clone)]
struct Vente { region: String, produit: String, quantite: u32, prix: f64 }

#[derive(Debug, Default, Clone, Copy)]
struct Bilan { lignes: u32, quantite: u32, ca: f64 }

// ---------- Noyau PUR ----------
fn parser(ligne: &str) -> Result<Vente, String> {
    let c: Vec<&str> = ligne.split(',').map(str::trim).collect();
    let [region, produit, q, p] = c[..] else { return Err(format!("{} colonnes : « {ligne} »", c.len())) };
    let quantite = q.parse().map_err(|_| format!("quantité invalide « {q} »"))?;
    let prix: f64 = p.parse().map_err(|_| format!("prix invalide « {p} »"))?;
    if prix < 0.0 { return Err(format!("prix négatif « {p} »")); }
    Ok(Vente { region: region.into(), produit: produit.into(), quantite, prix })
}

fn agreger<'a>(ventes: impl Iterator<Item = &'a Vente>) -> BTreeMap<String, Bilan> {
    ventes.fold(BTreeMap::new(), |mut acc, v| {
        let b = acc.entry(v.region.clone()).or_insert_with(Bilan::default);
        b.lignes += 1;
        b.quantite += v.quantite;
        b.ca += v.quantite as f64 * v.prix;
        acc
    })
}

fn traiter<'a>(lignes: impl Iterator<Item = &'a str>) -> (BTreeMap<String, Bilan>, Vec<String>) {
    let (ok, ko): (Vec<_>, Vec<_>) = lignes
        .skip(1)                                   // en-tête
        .filter(|l| !l.trim().is_empty())
        .map(parser)
        .partition(Result::is_ok);
    let ventes: Vec<Vente> = ok.into_iter().map(Result::unwrap).collect();
    (agreger(ventes.iter()), ko.into_iter().map(Result::unwrap_err).collect())
}

// ---------- Coquille IMPÉRATIVE (effets) ----------
fn lire_fichier(chemin: &str) -> io::Result<Vec<String>> {
    BufReader::new(File::open(chemin)?).lines().collect()   // collect dans un io::Result : tout ou rien
}

fn main() {
    let csv = "region,produit,quantite,prix\n\
               Nord,clavier,3,49.90\n\
               Sud,souris,10,19.50\n\
               Nord,écran,1,229.00\n\
               Sud,clavier,x,49.90\n\
               Est,souris,4,-1\n\
               Est,écran,2,229.00\n";

    let contenu: Vec<String> = match lire_fichier("ventes.csv") {
        Ok(l) => l,
        Err(e) => { eprintln!("ventes.csv illisible ({e}) : données d'exemple"); csv.lines().map(String::from).collect() }
    };
    let (bilans, rejets) = traiter(contenu.iter().map(String::as_str));

    println!("{:<6} {:>6} {:>5} {:>10}", "région", "lignes", "qté", "CA (€)");
    for (region, b) in &bilans {
        println!("{region:<6} {:>6} {:>5} {:>10.2}", b.lignes, b.quantite, b.ca);
    }
    let ca_total: f64 = bilans.values().map(|b| b.ca).sum();
    println!("CA total : {ca_total:.2} €, {} ligne(s) rejetée(s)", rejets.len());
    rejets.iter().for_each(|r| println!("  rejet : {r}"));
}
```

Sortie (sans fichier `ventes.csv`, avec les données d'exemple) :

```text
région lignes   qté     CA (€)
Est         1     2     458.00
Nord        2     4     378.70
Sud         1    10     195.00
CA total : 1031.70 €, 2 ligne(s) rejetée(s)
  rejet : quantité invalide « x »
  rejet : prix négatif « -1 »
```

::: tip Ce que cette architecture permet
- **Tester** `parser`, `agreger` et `traiter` avec des chaînes, sans aucun fichier.
- **Paralléliser** : `traiter` ne dépend que de ses entrées ; avec rayon, `par_lines()` et un `fold`/`reduce` de
  `BTreeMap`, le changement est local.
- **Changer de source** (fichier, réseau, base) en ne touchant que la coquille.
:::

## 4. Polars et Spark : des moteurs fonctionnels

**Polars** est une bibliothèque de DataFrames écrite en **Rust**, utilisable depuis Rust et surtout depuis Python.
Son API est **fonctionnelle et paresseuse** : on décrit une chaîne d'expressions, Polars construit un **plan de
requête** (un arbre d'expressions, comme au module 4), l'**optimise**, puis l'exécute en parallèle.

```python
import polars as pl

requete = (
    pl.scan_csv("ventes.csv")                                  # LazyFrame : rien n'est lu
      .filter(pl.col("prix") >= 0)                             # filter
      .with_columns((pl.col("quantite") * pl.col("prix")).alias("ca"))   # map
      .group_by("region")                                      # regroupement
      .agg(pl.col("ca").sum().alias("ca"), pl.len().alias("lignes"))     # reduce par groupe
      .sort("ca", descending=True)
)
print(requete.explain())    # le plan OPTIMISÉ : le filtre est appliqué dès la lecture
print(requete.collect())    # exécution (multi-cœurs) seulement maintenant
```

Extrait réel du plan affiché par `explain()` (Polars 2.2) : on voit l'optimiseur au travail.

```text
SORT BY [descending: [true]] [col("ca")]
  AGGREGATE[maintain_order: false]
    [col("ca").sum(), len().alias("lignes")] BY [col("region")]
    FROM
       WITH_COLUMNS:
       [(col("quantite").cast(Float64) * col("prix")).alias("ca")]
        Csv SCAN [ventes.csv]
        PROJECT 3/4 COLUMNS               ← seules les colonnes utiles sont lues (projection pushdown)
        SELECTION: col("prix") >= 0.0     ← le filtre est appliqué PENDANT la lecture (predicate pushdown)
```

Le plan se lit de bas en haut : c'est l'arbre d'expressions du module 4, réécrit avant toute exécution.

| Concept de ce cours | Polars | Spark (PySpark) |
|---|---|---|
| itérateur paresseux | `LazyFrame` (`scan_csv`, `.lazy()`) | transformations (`df.filter`, `df.select`) |
| consommateur | `.collect()` | actions (`collect`, `count`, `write`) |
| `map` | `with_columns(expr)` | `withColumn` |
| `filter` | `filter(expr)` | `filter` / `where` |
| `fold` par clé | `group_by(..).agg(..)` | `groupBy(..).agg(..)`, `reduceByKey` |
| `flat_map` | `explode` | `explode`, `flatMap` |
| arbre d'expressions + `simplifier` | optimiseur de requêtes | optimiseur Catalyst |
| closure pure | expression `pl.col(..)` (pas de lambda Python !) | fonctions `F.col`, UDF à éviter |

::: data Pourquoi éviter les fonctions Python arbitraires
`df.map_elements(lambda x: …)` (Polars) ou une UDF Python (Spark) est une **boîte noire** : l'optimiseur ne peut ni
la réécrire, ni la paralléliser efficacement, et chaque appel repasse par l'interpréteur Python. Les **expressions**
(`pl.col("prix") * 1.2`) sont des arbres que le moteur comprend et exécute en Rust (ou sur la JVM). C'est la
différence entre une closure opaque et un arbre d'expressions analysable.
:::

::: info Polars en Rust
La crate `polars` offre la même API depuis Rust, mais elle évolue vite (changements entre versions) et se compile
avec de nombreuses options (*features*). Pour apprendre, la version Python est plus confortable ; la
[documentation officielle](https://docs.pola.rs/) présente les deux côte à côte.
:::

::: quiz Quiz 6.2
Dans Polars, que se passe-t-il quand on exécute `pl.scan_csv("gros.csv").filter(pl.col("annee") == 2026)` ?
- [ ] Le fichier est lu en entier, puis filtré
- [x] Rien n'est lu : on obtient un `LazyFrame` qui décrit la requête ; la lecture n'aura lieu qu'au `.collect()`
- [ ] Le fichier est lu ligne par ligne et affiché
- [ ] Une erreur : il faut d'abord appeler `read_csv`
> Comme un itérateur Rust, un `LazyFrame` est paresseux : il ne fait qu'empiler des opérations. Au `collect()`, l'optimiseur pousse le filtre au plus près de la lecture (*predicate pushdown*) et ne charge que les colonnes nécessaires (*projection pushdown*).
:::

::: quiz Quiz 6.3
Pourquoi Spark peut-il **recalculer** une partition perdue lors d'une panne de machine ?
- [ ] Parce qu'il garde une copie de toutes les données intermédiaires sur disque
- [x] Parce que les transformations sont des fonctions déterministes sur des données immuables : rejouer la même chaîne sur la même partition donne le même résultat
- [ ] Parce que les données sont stockées en Rust
- [ ] Il ne le peut pas, il faut relancer tout le job
> Un RDD mémorise sa **lignée** (la suite de transformations depuis la source). Grâce à l'immutabilité et à la pureté des transformations, rejouer cette lignée reconstruit exactement la partition perdue. Une transformation impure (lecture de l'heure, compteur global) casserait cette garantie.
:::

## 5. Mini-projet : analyser des logs web

::: exo Projet — Tableau de bord de logs
Chaque ligne d'un journal suit le format `IP MÉTHODE CHEMIN STATUT OCTETS`, par exemple
`10.0.0.1 GET /index.html 200 5120`. Écris un programme qui calcule :

1. le nombre de requêtes valides et de lignes mal formées ;
2. la répartition par **famille de statut** (2xx, 3xx, 4xx, 5xx) ;
3. le **taux d'erreur** (statuts ≥ 400) ;
4. le **top 3 des chemins** les plus demandés ;
5. le volume total transféré, en Mo.

Contraintes : un type `Requete`, un parser qui renvoie un `Result`, aucune variable `mut` en dehors des
accumulateurs de `fold`, et un `main` qui ne fait qu'afficher.
**Bonus** : une version parallèle avec rayon (`par_lines` et `fold`/`reduce`).
?? Voir une solution complète
```rust
use std::collections::HashMap;

#[derive(Debug)]
struct Requete<'a> { ip: &'a str, methode: &'a str, chemin: &'a str, statut: u16, octets: u64 }

fn parser(ligne: &str) -> Result<Requete<'_>, String> {
    let champs: Vec<&str> = ligne.split_whitespace().collect();
    let [ip, methode, chemin, statut, octets] = champs[..] else {
        return Err(format!("{} champ(s)", champs.len()));
    };
    Ok(Requete {
        ip, methode, chemin,
        statut: statut.parse().map_err(|_| format!("statut « {statut} »"))?,
        octets: octets.parse().map_err(|_| format!("octets « {octets} »"))?,
    })
}

#[derive(Debug, Default)]
struct Rapport<'a> {
    valides: usize,
    rejets: usize,
    par_famille: HashMap<u16, usize>,
    par_chemin: HashMap<&'a str, usize>,
    erreurs: usize,
    octets: u64,
}

fn analyser(journal: &str) -> Rapport<'_> {
    journal.lines().filter(|l| !l.trim().is_empty()).map(parser).fold(Rapport::default(), |mut r, res| {
        match res {
            Ok(q) => {
                r.valides += 1;
                *r.par_famille.entry(q.statut / 100 * 100).or_insert(0) += 1;
                *r.par_chemin.entry(q.chemin).or_insert(0) += 1;
                if q.statut >= 400 { r.erreurs += 1; }
                r.octets += q.octets;
            }
            Err(_) => r.rejets += 1,
        }
        r
    })
}

fn top<'a>(m: &HashMap<&'a str, usize>, k: usize) -> Vec<(&'a str, usize)> {
    let mut v: Vec<(&str, usize)> = m.iter().map(|(c, n)| (*c, *n)).collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    v.into_iter().take(k).collect()
}

fn main() {
    let journal = "\
10.0.0.1 GET /index.html 200 5120
10.0.0.2 GET /produits 200 20480
10.0.0.1 GET /panier 302 512
10.0.0.3 POST /panier 500 128
10.0.0.4 GET /index.html 200 5120
ligne corrompue
10.0.0.2 GET /produits 404 256
10.0.0.5 GET /index.html 200 5120
10.0.0.6 GET /produits 200 abc";

    let r = analyser(journal);
    let mut familles: Vec<(u16, usize)> = r.par_famille.iter().map(|(f, n)| (*f, *n)).collect();
    familles.sort();
    println!("{} requêtes valides, {} rejet(s)", r.valides, r.rejets);
    println!("statuts : {}", familles.iter().map(|(f, n)| format!("{}xx={n}", f / 100)).collect::<Vec<_>>().join(", "));
    println!("taux d'erreur : {:.1} %", 100.0 * r.erreurs as f64 / r.valides as f64);
    println!("top 3 : {:?}", top(&r.par_chemin, 3));
    println!("volume : {:.3} Mo", r.octets as f64 / 1_048_576.0);
}
```

Sortie :

```text
7 requêtes valides, 2 rejet(s)
statuts : 2xx=4, 3xx=1, 4xx=1, 5xx=1
taux d'erreur : 28.6 %
top 3 : [("/index.html", 3), ("/panier", 2), ("/produits", 2)]
volume : 0.035 Mo
```

Points clés : `Requete<'a>` **emprunte** des morceaux du journal (zéro copie de chaîne) ; tout le calcul est un
seul `fold` dont l'accumulateur est le rapport ; le tri `then(a.0.cmp(b.0))` rend le top déterministe malgré le
`HashMap`. Pour le bonus, l'accumulateur devient un monoïde : écrire `fusionner(Rapport, Rapport) -> Rapport`
(additionner les compteurs et fusionner les tables), puis
`journal.par_lines().map(parser).fold(Rapport::default, ajouter).reduce(Rapport::default, fusionner)`.
:::

::: jobs Où ces compétences servent
| Métier | Usage concret |
|---|---|
| Data Engineer | pipelines Spark / Polars / DataFusion, ingestion avec validation typée, jobs rejouables |
| ML Engineer | prétraitement parallèle, tokenizers et moteurs d'inférence écrits en Rust (Hugging Face `tokenizers`, `candle`) |
| Développeur backend | services Rust (axum, tokio) : `Result` partout, transformations de données sans copie |
| Ingénieur performance / outils data | outils comme Polars, `ruff`, `uv` (écrits en Rust) : itérateurs et parallélisme sans peur |
:::

::: info λ Côté Haskell
Le *word count* de MapReduce tient en une ligne : `fromListWith (+)` est un `reduceByKey`. Spark lui-même est écrit en **Scala**, un langage fonctionnel ; `rdd.map(f).reduceByKey(_ + _)` se lit comme ce code.

```haskell
import qualified Data.Map.Strict as M

main :: IO ()
main = print (M.toList (M.fromListWith (+) [(m, 1 :: Int) | m <- words "le chat le chien le chat"]))
-- [("chat",2),("chien",1),("le",3)]
```
:::

::: culture Culture & histoire — de Lisp aux clusters
- **2004** : **Jeffrey Dean** et **Sanjay Ghemawat** (Google) publient *MapReduce: Simplified Data Processing on
  Large Clusters*, explicitement inspiré de `map` et `reduce` des langages fonctionnels. **Hadoop** en est la
  version libre (2006).
- **2010-2012** : **Matei Zaharia** (UC Berkeley) crée **Spark** et publie l'article sur les **RDD**, collections
  immuables et paresseuses reconstruites par lignée. Spark est écrit en **Scala**, langage fonctionnel sur la JVM.
- **2015** : **Niko Matsakis** et **Josh Stone** publient **rayon**, qui montre que le système de types de Rust
  rend le parallélisme de données sûr par construction.
- **2020** : **Ritchie Vink** lance **Polars**, DataFrames en Rust sur le format colonnaire **Apache Arrow**,
  devenu l'une des alternatives majeures à Pandas.

- [Documentation de rayon](https://docs.rs/rayon/latest/rayon/)
- [Documentation de Polars](https://docs.pola.rs/)
- [Dean & Ghemawat (2004) : MapReduce](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/)
- [Zaharia et al. (2012) : Resilient Distributed Datasets](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/zaharia)
:::

## 6. Synthèse

::: goal À retenir absolument
- Pureté + immutabilité + monoïdes = **parallélisme facile** et **tolérance aux pannes** (rejouer une tâche).
- `rayon` : `par_iter()` à la place de `iter()` ; les closures doivent être `Fn + Sync + Send` : une course aux
  données ne **compile pas** (E0596). Mesurer en `--release`.
- `fold(neutre, ajouter)` puis `reduce(neutre, fusionner)` : agrégation par morceaux d'un **monoïde**.
- Pipeline : **coquille impérative** (lire, écrire) autour d'un **noyau pur** (parser → valider → agréger).
- Polars et Spark sont des moteurs **fonctionnels et paresseux** : des expressions analysables, un plan optimisé,
  une exécution à la fin. Préférer les expressions aux lambdas opaques.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/5-traits-abstractions|Module 5 — Traits et abstractions fonctionnelles]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/7-parseurs-nom|Module 7 — Parseurs par combinateurs (avec nom)]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Big Data et concurrence** : [[Cours/big-data/md/1-hadoop-mapreduce|Hadoop — HDFS, MapReduce et YARN]] · [[Cours/big-data/md/2-spark|Apache Spark et PySpark]] · [[Cours/rust/md/17-m15-concurrence-threads-et-channels|Module 15 — Concurrence : threads & channels]]
