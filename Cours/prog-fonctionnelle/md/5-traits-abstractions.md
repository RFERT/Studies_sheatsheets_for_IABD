---
title: Module 5 — Traits et abstractions fonctionnelles
subtitle: Les traits comme type classes, le monoïde (la brique des agrégations parallèles), étendre tous les itérateurs, collecter dans ses propres types, et encoder des garanties dans les types.
domains: DATA, BIG DATA, IA
tags: trait, générique, type class, polymorphisme, monoïde, associativité, élément neutre, Sum, FromIterator, trait d'extension, blanket impl, foncteur, types d'ordre supérieur, HKT, GAT, newtype, TryFrom, parse don't validate, typestate, PhantomData
niveau: Avancé
duree: 85 min
objectifs: Voir les **traits** comme des *type classes* ; définir et utiliser un **monoïde** et comprendre pourquoi l'**associativité** permet le calcul parallèle ; écrire un **trait d'extension** qui ajoute des méthodes à tous les itérateurs ; implémenter **`FromIterator`** pour collecter dans ses propres types ; expliquer pourquoi Rust n'a pas de trait `Functor` (types d'ordre supérieur) ; encoder des invariants avec **newtype**, **`TryFrom`** et le **typestate**.
---

## 1. Les traits sont des *type classes*

En Haskell, une *type class* décrit un comportement (« ce type sait s'additionner, s'afficher, se comparer »)
indépendamment de toute hiérarchie de classes. Les **traits** de Rust sont exactement cela : on peut implémenter un
trait pour un type **après coup**, y compris pour des types de la bibliothèque standard.

| Haskell | Rust | Rôle |
|---|---|---|
| `class Show a` | `trait Display` | savoir s'afficher |
| `class Eq a`, `class Ord a` | `PartialEq`, `Eq`, `PartialOrd`, `Ord` | égalité, ordre |
| `class Monoid a` | (pas dans la std) `Default` + une opération ; `Sum`, `Product` | combiner avec un neutre |
| `class Functor f` | **impossible à exprimer** en général | `map` sur un conteneur |
| `f :: (Show a) => a -> String` | `fn f<T: Display>(x: T) -> String` | contrainte de type |

## 2. Le monoïde, abstraction reine des agrégations

::: def Monoïde
Un type \( M \) muni d'une opération \( \oplus : M \times M \to M \) et d'un **élément neutre** \( e \) tels que :
- **associativité** : \( (a \oplus b) \oplus c = a \oplus (b \oplus c) \) ;
- **neutre** : \( e \oplus a = a \oplus e = a \).

Exemples : (entiers, +, 0), (entiers, ×, 1), (chaînes, concaténation, ""), (listes, concaténation, []),
(nombres, max, −∞), (ensembles, union, ∅).
:::

```rust
trait Monoide {
    fn neutre() -> Self;
    fn combiner(self, autre: Self) -> Self;
}

impl Monoide for i64 {
    fn neutre() -> Self { 0 }
    fn combiner(self, autre: Self) -> Self { self + autre }
}

impl Monoide for String {
    fn neutre() -> Self { String::new() }
    fn combiner(mut self, autre: Self) -> Self { self.push_str(&autre); self }
}

// Statistiques en un passage : effectif, somme, min, max (combinables !)
#[derive(Debug, Clone, Copy)]
struct Stats { n: u64, somme: f64, min: f64, max: f64 }

impl Stats {
    fn de(x: f64) -> Self { Stats { n: 1, somme: x, min: x, max: x } }
    fn moyenne(&self) -> Option<f64> { (self.n > 0).then(|| self.somme / self.n as f64) }
}

impl Monoide for Stats {
    fn neutre() -> Self { Stats { n: 0, somme: 0.0, min: f64::INFINITY, max: f64::NEG_INFINITY } }
    fn combiner(self, o: Self) -> Self {
        Stats { n: self.n + o.n, somme: self.somme + o.somme, min: self.min.min(o.min), max: self.max.max(o.max) }
    }
}

// Écrit UNE fois, valable pour TOUS les monoïdes
fn tout_combiner<M: Monoide>(elements: impl IntoIterator<Item = M>) -> M {
    elements.into_iter().fold(M::neutre(), M::combiner)
}

fn main() {
    println!("{}", tout_combiner([1i64, 2, 3, 4]));                             // 10
    println!("{}", tout_combiner(["map", "reduce"].map(String::from)));        // mapreduce

    let mesures = [12.0, 15.5, 9.0, 18.0, 11.5, 14.0];
    // Découpage en morceaux (comme sur plusieurs machines), agrégats partiels, puis fusion
    let partiels: Vec<Stats> = mesures.chunks(2)
        .map(|morceau| tout_combiner(morceau.iter().map(|&x| Stats::de(x))))
        .collect();
    let total = tout_combiner(partiels);
    println!("{total:?}");                  // Stats { n: 6, somme: 80.0, min: 9.0, max: 18.0 }
    println!("{:?}", total.moyenne());      // Some(13.333333333333334)
}
```

::: theorem Pourquoi l'associativité vaut de l'or
Si \( \oplus \) est associative, on peut découper les données en morceaux **n'importe comment**, agréger chaque
morceau **indépendamment** (sur plusieurs cœurs ou plusieurs machines), puis combiner les résultats partiels : le
résultat est le même. L'élément neutre gère les morceaux vides. C'est exactement ce qu'exigent le `reduce` de
MapReduce et de Spark, le *combiner* de Hadoop et le `reduce` parallèle de `rayon` (module 6).
:::

::: warn La moyenne n'est pas un monoïde… mais (somme, effectif) l'est
La moyenne de moyennes est fausse si les morceaux n'ont pas la même taille : `moyenne([1, 2, 3]) = 2` mais
`moyenne(moyenne([1]), moyenne([2, 3])) = 1,75`. L'astuce, utilisée par tous les moteurs Big Data : agréger un
couple **(somme, effectif)**, qui lui est un monoïde, et ne diviser qu'à la fin. C'est ce que fait `Stats`.
:::

::: quiz Quiz 5.1
Laquelle de ces opérations **n'est pas** associative (et ne peut donc pas servir de `reduce` parallèle sûr) ?
- [ ] l'addition d'entiers
- [ ] le maximum
- [x] la soustraction
- [ ] la concaténation de chaînes
> \( (10 - 4) - 3 = 3 \) mais \( 10 - (4 - 3) = 9 \). Un `reduce` parallèle sur la soustraction donnerait des résultats différents selon le découpage. Attention aussi aux flottants : l'addition de `f64` n'est associative qu'**approximativement** (arrondis), d'où d'infimes différences entre une somme séquentielle et une somme parallèle.
:::

### La bibliothèque standard en est pleine

`Iterator::sum` et `product` reposent sur les traits `Sum` et `Product` ; `collect` repose sur `FromIterator` ;
`Default` fournit les éléments neutres. Exemple :

```rust
use std::collections::HashSet;

fn main() {
    let total: i32 = vec![1, 2, 3].into_iter().sum();                     // Sum
    let tout: Option<i32> = vec![Some(1), Some(2)].into_iter().sum();      // Sum sur Option : Some(3)
    let rate: Option<i32> = vec![Some(1), None].into_iter().sum();         // None dès qu'un élément manque
    let union: HashSet<char> = ["rust", "data"].iter().flat_map(|m| m.chars()).collect();
    let mut lettres: Vec<char> = union.into_iter().collect();
    lettres.sort();
    println!("{total} {tout:?} {rate:?} {lettres:?}");   // 6 Some(3) None ['a', 'd', 'r', 's', 't', 'u']
}
```

## 3. Étendre tous les itérateurs : les traits d'extension

On ne peut pas ajouter de méthode au trait `Iterator` de la std. Mais on peut définir **son** trait et
l'implémenter pour **tous** les itérateurs d'un coup (*blanket implementation*). C'est ainsi que fonctionne la
crate `itertools`.

```rust
use std::collections::HashMap;
use std::hash::Hash;

trait IterStats: Iterator<Item = f64> + Sized {
    fn moyenne(self) -> Option<f64> {
        let (s, n) = self.fold((0.0, 0u32), |(s, n), x| (s + x, n + 1));
        (n > 0).then(|| s / n as f64)
    }
    fn ecart_type(self) -> Option<f64> {
        let v: Vec<f64> = self.collect();
        let m = v.iter().copied().moyenne()?;
        v.iter().map(|x| (x - m).powi(2)).moyenne().map(f64::sqrt)
    }
}
impl<I: Iterator<Item = f64>> IterStats for I {}       // blanket impl : tous les itérateurs de f64

trait CompterPar: Iterator + Sized {
    fn compter_par<K: Eq + Hash>(self, cle: impl Fn(&Self::Item) -> K) -> HashMap<K, usize> {
        self.fold(HashMap::new(), |mut acc, x| { *acc.entry(cle(&x)).or_insert(0) += 1; acc })
    }
}
impl<I: Iterator> CompterPar for I {}

fn main() {
    let notes = [12.0, 15.0, 9.0, 14.0];
    println!("{:?}", notes.iter().copied().moyenne());              // Some(12.5)
    println!("{:.3}", notes.iter().copied().ecart_type().unwrap()); // 2.291

    let mots = ["chat", "chien", "cheval", "loup", "lion"];
    let mut par_initiale: Vec<(char, usize)> = mots.iter()
        .compter_par(|m| m.chars().next().unwrap())
        .into_iter().collect();
    par_initiale.sort();
    println!("{par_initiale:?}");                                   // [('c', 3), ('l', 2)]
}
```

::: tip La règle de cohérence (*orphan rule*)
On peut implémenter **son** trait pour un type étranger (`IterStats` pour les itérateurs de la std), ou un trait
étranger pour **son** type (`Display` pour `Stats`), mais pas un trait étranger pour un type étranger
(`Display` pour `Vec<i32>` → **E0117**). Cette règle garantit qu'il n'existe jamais deux implémentations
concurrentes. Le contournement classique : un **newtype** (section 5).
:::

## 4. Collecter dans ses propres types : `FromIterator`

```rust
use std::collections::BTreeMap;
use std::iter::FromIterator;

#[derive(Debug, Default)]
struct Histogramme { classes: BTreeMap<u32, usize>, largeur: u32 }

impl FromIterator<f64> for Histogramme {
    fn from_iter<I: IntoIterator<Item = f64>>(it: I) -> Self {
        let largeur = 5;
        let classes = it.into_iter().fold(BTreeMap::new(), |mut acc, x| {
            *acc.entry((x as u32 / largeur) * largeur).or_insert(0) += 1;
            acc
        });
        Histogramme { classes, largeur }
    }
}

impl Histogramme {
    fn afficher(&self) {
        for (debut, n) in &self.classes {
            println!("[{debut:>2}, {:>2}[ {}", debut + self.largeur, "█".repeat(*n));
        }
    }
}

fn main() {
    let notes = [3.5, 8.0, 11.0, 12.5, 13.0, 14.5, 16.0, 9.5, 12.0];
    let h: Histogramme = notes.iter().copied().filter(|n| *n >= 0.0).collect();   // collect sait faire !
    h.afficher();
    // [ 0,  5[ █
    // [ 5, 10[ ██
    // [10, 15[ █████
    // [15, 20[ █
}
```

## 5. Pourquoi il n'y a pas de trait `Functor`

On aimerait écrire **un** trait qui dise « ce conteneur sait faire `map` », pour `Option`, `Result`, `Vec`… :

```rust
// ✗ ne compile pas : on ne peut pas écrire `Self<B>` en Rust
trait Functor<A> {
    fn fmap<B>(self, f: impl Fn(A) -> B) -> Self<B>;
}
fn main() {}
```

Le problème : `Self` désigne un type **complet** (`Option<i32>`), alors qu'il faudrait parler du **constructeur de
type** `Option` (« Option de quelque chose »), et pouvoir l'appliquer à un autre type `B`. C'est ce qu'on appelle
des **types d'ordre supérieur** (*higher-kinded types*, HKT), présents en Haskell et Scala mais pas en Rust.

::: info Ce que Rust propose à la place
- Chaque type fournit ses propres `map`, `and_then`, `flat_map`, avec les **mêmes noms** par convention.
- Les **GAT** (*generic associated types*, Rust 1.65, 2022) permettent d'émuler une partie des HKT pour des cas
  avancés (itérateurs qui prêtent leurs éléments, par exemple).
- En pratique, le Rust idiomatique s'en passe très bien : les abstractions concrètes (`Iterator`, `Option`,
  `Result`, `Future`) couvrent l'essentiel des besoins.
:::

## 6. Encoder des garanties dans les types

### Newtype et « parser plutôt que valider »

```rust
use std::fmt;

// Un newtype : même représentation qu'un u8, mais un type DISTINCT avec son invariant
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
struct Pourcentage(u8);

impl TryFrom<i64> for Pourcentage {
    type Error = String;
    fn try_from(x: i64) -> Result<Self, Self::Error> {
        u8::try_from(x).ok().filter(|&p| p <= 100).map(Pourcentage)
            .ok_or_else(|| format!("{x} n'est pas un pourcentage"))
    }
}

impl fmt::Display for Pourcentage {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "{} %", self.0) }
}

#[derive(Debug)]
struct Euros(u64);       // en centimes : impossible de mélanger avec des dollars ou des quantités

// Cette fonction n'a PAS besoin de revérifier : un Pourcentage est valide par construction
fn appliquer_remise(prix: Euros, remise: Pourcentage) -> Euros {
    Euros(prix.0 * (100 - remise.0 as u64) / 100)
}

fn main() {
    let r: Result<Pourcentage, _> = 20.try_into();
    println!("{:?} {:?}", r, Pourcentage::try_from(140));   // Ok(Pourcentage(20)) Err("140 n'est pas un pourcentage")
    let r = r.unwrap();
    println!("{r} → {:?}", appliquer_remise(Euros(2500), r)); // 20 % → Euros(2000)
    // appliquer_remise(Euros(2500), 20);                     // ✗ E0308 : un entier n'est pas un Pourcentage
}
```

::: theorem *Parse, don't validate*
**Valider** (`fn est_valide(x: i64) -> bool`) laisse la donnée dans un type trop large : chaque fonction doit se
demander si on a bien vérifié. **Parser** (`TryFrom<i64> for Pourcentage`) transforme la donnée en un type plus
précis **une seule fois**, à la frontière du programme (saisie, fichier, API). Ensuite, le type **prouve** la
validité : impossible de passer un `i64` brut là où un `Pourcentage` est attendu.
:::

### Typestate : l'état dans le type

```rust
use std::marker::PhantomData;

struct Ferme;
struct Ouvert;

// Le paramètre `Etat` n'occupe aucun octet (PhantomData) : il n'existe que pour le compilateur
struct Fichier<Etat> { nom: String, lignes: Vec<String>, _etat: PhantomData<Etat> }

impl Fichier<Ferme> {
    fn nouveau(nom: &str) -> Self { Fichier { nom: nom.into(), lignes: vec![], _etat: PhantomData } }
    fn ouvrir(self) -> Fichier<Ouvert> { Fichier { nom: self.nom, lignes: self.lignes, _etat: PhantomData } }
}

impl Fichier<Ouvert> {
    fn ecrire(mut self, l: &str) -> Self { self.lignes.push(l.into()); self }
    fn fermer(self) -> Fichier<Ferme> { Fichier { nom: self.nom, lignes: self.lignes, _etat: PhantomData } }
}

fn main() {
    let f = Fichier::nouveau("log.txt").ouvrir().ecrire("début").ecrire("fin").fermer();
    println!("{} : {} lignes", f.nom, f.lignes.len());   // log.txt : 2 lignes
    // Fichier::nouveau("x").ecrire("oups");             // ✗ E0599 : pas de méthode `ecrire` sur Fichier<Ferme>
}
```

::: tip Quand utiliser le typestate
Pour des protocoles où l'ordre des opérations compte (connexion → authentification → requête, constructeur à
étapes obligatoires, machine à états d'un paiement). L'erreur « écrire dans un fichier fermé » devient une
**erreur de compilation**, sans aucun coût à l'exécution. Pour des états qui changent selon des données lues à
l'exécution, l'`enum` du module 3 reste plus adapté.
:::

::: quiz Quiz 5.2
Tu veux implémenter `Display` pour `Vec<Stats>`. Que se passe-t-il ?
- [ ] Ça compile si `Stats` implémente `Display`
- [x] Erreur E0117 (règle des orphelins) : trait et type sont tous deux étrangers ; solution : un newtype `struct Rapport(Vec<Stats>)`
- [ ] Ça compile, mais seulement dans `main.rs`
- [ ] Il faut dériver `Display`
> `Display` vient de la std et `Vec` aussi : peu importe ce qu'il contient, c'est une implémentation « orpheline », interdite pour éviter que deux crates fournissent des implémentations concurrentes. Envelopper le `Vec` dans un type à toi règle le problème. Par ailleurs, `Display` ne se dérive pas (seul `Debug` le peut).
:::

::: quiz Quiz 5.3
Quel est l'avantage principal de `fn envoyer(e: Email)` par rapport à `fn envoyer(e: &str)` si `Email` ne peut être construit que par `Email::try_from(&str)` ?
- [ ] L'envoi est plus rapide
- [x] La fonction n'a plus à vérifier le format : un `Email` est valide par construction, et on ne peut pas lui passer une chaîne quelconque
- [ ] On économise de la mémoire
- [ ] Le compilateur vérifie que l'adresse existe
> La validation est faite une seule fois, au moment du parsing, et le type la « mémorise ». Toutes les fonctions qui reçoivent un `Email` en profitent sans revérifier, et une chaîne non validée ne peut pas s'y glisser par erreur. Le compilateur ne sait évidemment pas si la boîte mail existe.
:::

::: quiz Quiz 5.4
Pourquoi `trait Functor { fn fmap<B>(self, f: impl Fn(..) -> B) -> Self<B>; }` est-il impossible en Rust ?
- [ ] Parce que les closures ne peuvent pas être génériques
- [x] Parce que Rust n'a pas de types d'ordre supérieur : `Self` est un type complet, on ne peut pas l'appliquer à `B`
- [ ] Parce que `map` est un mot réservé
- [ ] Parce que les traits ne peuvent pas avoir de méthodes génériques
> Les méthodes génériques sont autorisées dans les traits, et `map` n'est pas réservé. Le blocage vient de `Self<B>` : il faudrait abstraire sur un **constructeur** de type (`Option`, `Vec`), ce que Rust ne sait pas exprimer directement. D'où les `map` séparés sur chaque type.
:::

## 7. Exercices

::: exo Exercice 5.1 — Un monoïde pour le comptage de mots
Implémente `Monoide` pour `HashMap<String, usize>` via un newtype `struct Compteur(HashMap<String, usize>)` :
le neutre est la table vide, `combiner` additionne les comptes clé par clé. Compte les mots de trois « fichiers »
séparément puis fusionne les résultats (le principe du *word count* MapReduce).
?? Voir la solution
```rust
use std::collections::HashMap;

trait Monoide { fn neutre() -> Self; fn combiner(self, autre: Self) -> Self; }

#[derive(Debug, Default)]
struct Compteur(HashMap<String, usize>);

impl Monoide for Compteur {
    fn neutre() -> Self { Compteur::default() }
    fn combiner(mut self, autre: Self) -> Self {
        for (mot, n) in autre.0 { *self.0.entry(mot).or_insert(0) += n; }
        self
    }
}

fn compter(texte: &str) -> Compteur {                 // la phase « map »
    Compteur(texte.split_whitespace().fold(HashMap::new(), |mut acc, m| {
        *acc.entry(m.to_lowercase()).or_insert(0) += 1;
        acc
    }))
}

fn main() {
    let fichiers = ["le chat dort", "le chien dort", "Le chat mange"];
    let total = fichiers.iter().map(|t| compter(t)).fold(Compteur::neutre(), Compteur::combiner);   // « reduce »
    let mut v: Vec<(String, usize)> = total.0.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    println!("{v:?}");
    // [("le", 3), ("chat", 2), ("dort", 2), ("chien", 1), ("mange", 1)]
}
```

Comme la fusion est associative et a un neutre, on peut compter les fichiers dans n'importe quel ordre, en
parallèle, et fusionner par paires : c'est exactement la phase *reduce* de Hadoop, et le *combiner* qui pré-agrège
sur chaque machine. Le newtype était obligatoire : `Monoide` est à nous, mais on aurait aussi pu l'implémenter
directement pour `HashMap` (trait local, type étranger : autorisé). Le newtype garde l'API plus claire.
:::

::: exo Exercice 5.2 — Un trait d'extension `top_k`
Écris un trait d'extension `TopK` qui ajoute à tout itérateur la méthode
`top_k(self, k: usize, cle: impl Fn(&Self::Item) -> f64) -> Vec<Self::Item>` (les k éléments de plus grande clé,
par ordre décroissant). Utilise-le sur des villes `(nom, population)`.
?? Voir la solution
```rust
trait TopK: Iterator + Sized {
    fn top_k(self, k: usize, cle: impl Fn(&Self::Item) -> f64) -> Vec<Self::Item> {
        let mut v: Vec<Self::Item> = self.collect();
        v.sort_by(|a, b| cle(b).total_cmp(&cle(a)));   // décroissant, total_cmp pour les f64
        v.truncate(k);
        v
    }
}
impl<I: Iterator> TopK for I {}

fn main() {
    let villes = [("Lyon", 0.52), ("Paris", 2.10), ("Lille", 0.24), ("Marseille", 0.87), ("Nice", 0.35)];
    let top = villes.iter().top_k(3, |(_, pop)| *pop);
    println!("{top:?}");   // [("Paris", 2.1), ("Marseille", 0.87), ("Lyon", 0.52)]
}
```

Cette version trie tout : \( O(n \log n) \). Pour un très gros flux, on garderait un tas (`BinaryHeap`) de taille k,
en \( O(n \log k) \) et mémoire \( O(k) \). L'interface reste identique : c'est l'avantage d'une abstraction.
:::

::: info λ Côté Haskell
Haskell nomme ce que Rust ne peut pas exprimer : la *type class* `Monoid` (`mconcat`, `foldMap`) et `Functor` (`fmap`), valable pour **toutes** les « boîtes » grâce aux types d'ordre supérieur. `Sum` et `Max` sont des *newtypes* qui choisissent le monoïde.

```haskell
import Data.Semigroup (Max (..), Sum (..))

main :: IO ()
main = do
  print (mconcat ["map", "reduce"])               -- "mapreduce" : le monoïde des chaînes
  print (getSum (foldMap Sum [1 .. 10]))          -- 55
  print (getMax (foldMap Max [3, 9, 2 :: Int]))   -- 9
  print (fmap (+ 1) (Just 2), fmap (+ 1) [1, 2, 3])   -- (Just 3,[2,3,4]) : UN fmap pour toutes les boîtes
```
:::

::: culture Culture & histoire — classes de types, monades et monoïdes
- **1989** : **Philip Wadler** et **Stephen Blott** inventent les **type classes** (*How to make ad-hoc
  polymorphism less ad hoc*), adoptées par Haskell. Les traits de Rust en sont les héritiers directs.
- **1991-1992** : **Eugenio Moggi** puis **Philip Wadler** importent les **monades** de la théorie des catégories
  vers la programmation, pour structurer les effets (exceptions, état, entrées/sorties).
- **2013** : **Jimmy Lin** publie *Monoidify! Monoids as a Design Principle for Efficient MapReduce Algorithms* ;
  la bibliothèque **Algebird** de Twitter (Scala) bâtit ses agrégations Big Data sur les monoïdes.
- **2019** : **Alexis King** publie l'article *Parse, don't validate*, devenu une référence de la conception par
  les types.

- [The Rust Book : traits](https://doc.rust-lang.org/book/ch10-02-traits.html)
- [Documentation : FromIterator](https://doc.rust-lang.org/std/iter/trait.FromIterator.html)
- [Alexis King : Parse, don't validate](https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/)
- [Wadler & Blott (1989) : type classes](https://dl.acm.org/doi/10.1145/75277.75283)
:::

## 8. Synthèse

::: goal À retenir absolument
- Les **traits** sont des *type classes* : un comportement implémentable pour n'importe quel type, contraint par
  `T: Trait`.
- **Monoïde** = opération **associative** + **neutre** : permet de découper, agréger en parallèle et fusionner.
  La moyenne n'en est pas un, (somme, effectif) si.
- Un **trait d'extension** + une *blanket impl* (`impl<I: Iterator> MonTrait for I {}`) ajoute des méthodes à tous
  les itérateurs ; règle des orphelins : pas de trait étranger sur type étranger (E0117).
- `FromIterator` permet de `collect` dans ses propres types ; `Sum`, `Product`, `Default` sont des briques de monoïde.
- Pas de `Functor` / `Monad` généraux en Rust (pas de types d'ordre supérieur) : chaque type fournit `map` / `and_then`.
- **Newtype** + `TryFrom` : parser une fois, puis le type garantit la validité. **Typestate** : l'ordre des
  opérations vérifié à la compilation (E0599 sinon).
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/4-recursion-immutabilite|Module 4 — Récursion et structures de données immuables]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/6-fp-data|Module 6 — La programmation fonctionnelle au service de la data]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Traits et agrégations** : [[Cours/rust/md/13-m11-generiques-traits-et-trait-bounds|Module 11 — Génériques, traits & trait bounds ★]] · [[Cours/big-data/md/1-hadoop-mapreduce|Hadoop — HDFS, MapReduce et YARN]]
