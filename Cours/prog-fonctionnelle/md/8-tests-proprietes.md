---
title: Module 8 — Tester par propriétés (proptest)
subtitle: Au lieu d'écrire quelques exemples à la main, énoncer des lois que le code doit toujours respecter et laisser la machine chercher un contre-exemple, puis le réduire au plus simple.
domains: DATA, BIG DATA, IA
tags: test, test par propriétés, property-based testing, proptest, QuickCheck, Hypothesis, stratégie, générateur, shrinking, contre-exemple, aller-retour, round-trip, invariant, idempotence, oracle, lois algébriques, monoïde, associativité, f64
niveau: Avancé
duree: 75 min
objectifs: Distinguer **tests par exemples** et **tests par propriétés** ; reconnaître les grandes familles de propriétés (**aller-retour**, **invariant**, **idempotence**, **oracle**, **lois algébriques**) ; écrire des tests **proptest** avec des **stratégies** (intervalles, collections, regex, `prop_map`, `prop_oneof`) ; lire un **contre-exemple réduit** (*shrinking*) ; vérifier les **lois d'un monoïde** du module 5 et découvrir pourquoi l'addition des `f64` n'est pas associative.
---

## 1. Pourquoi tester par propriétés ?

Un test classique vérifie **un exemple** : `assert_eq!(trier(vec![3, 1, 2]), vec![1, 2, 3])`. Il ne protège que
contre les bugs qu'on a pensé à essayer. Or les bugs se cachent justement dans les cas auxquels on n'a pas pensé :
liste vide, doublons, nombres négatifs, valeurs extrêmes, caractères accentués…

::: def Test par propriétés (*property-based testing*)
On énonce une **propriété** vraie pour **toutes** les entrées valides (« le résultat du tri est croissant et contient
les mêmes éléments »), puis un outil **génère aléatoirement** des centaines d'entrées pour tenter de la contredire.
S'il trouve un contre-exemple, il le **réduit** (*shrinking*) au plus petit cas qui échoue encore.
:::

::: why Le lien avec la programmation fonctionnelle
Une propriété est facile à écrire pour une fonction **pure** : même entrée, même sortie, aucun état à préparer.
L'idée est née en Haskell (QuickCheck, 2000), et les « lois » de la PF (associativité d'un monoïde, `map` qui
préserve la longueur…) sont exactement des propriétés testables.
:::

## 2. Premier test avec proptest

```toml
[dev-dependencies]
proptest = "1"
```

```rust
use proptest::prelude::*;

fn trier(mut v: Vec<i32>) -> Vec<i32> {
    v.sort();
    v
}

proptest! {
    #[test]
    fn le_tri_est_croissant(v in prop::collection::vec(any::<i32>(), 0..100)) {
        let t = trier(v.clone());
        prop_assert!(t.windows(2).all(|w| w[0] <= w[1]));   // invariant : croissant
        prop_assert_eq!(t.len(), v.len());                    // même nombre d'éléments
    }

    #[test]
    fn le_tri_est_idempotent(v in prop::collection::vec(any::<i32>(), 0..100)) {
        prop_assert_eq!(trier(trier(v.clone())), trier(v));   // trier deux fois = trier une fois
    }
}
```

`cargo test` exécute chaque propriété sur **256 entrées générées** par défaut. `v in stratégie` décrit **comment**
générer les données : ici, des vecteurs de 0 à 99 entiers quelconques.

| Élément | Rôle |
|---|---|
| `proptest! { … }` | macro qui transforme chaque fonction en test répété |
| `v in stratégie` | paramètre généré automatiquement |
| `prop_assert!`, `prop_assert_eq!` | comme `assert!`, mais compatibles avec la réduction des contre-exemples |
| `any::<T>()` | toutes les valeurs possibles d'un type (`i32`, `bool`, `String`…) |

## 3. Les familles de propriétés

| Famille | Énoncé | Exemple |
|---|---|---|
| **Aller-retour** (*round-trip*) | `decoder(encoder(x)) == x` | parser(formater(date)) == date, JSON, compression |
| **Invariant** | une caractéristique du résultat est toujours vraie | trié, sans doublon, somme conservée |
| **Idempotence** | `f(f(x)) == f(x)` | trier, normaliser, dédoublonner |
| **Oracle** | comparer à une implémentation simple et sûre | version optimisée vs version naïve |
| **Lois algébriques** | associativité, neutre, commutativité | monoïdes (module 5), `map` (foncteur) |
| **Métamorphique** | relation entre deux exécutions | `filtre(v1 ++ v2) == filtre(v1) ++ filtre(v2)` |

### Un aller-retour : formater puis parser une date

```rust
use proptest::prelude::*;

#[derive(Debug, Clone, PartialEq)]
struct Date { annee: u32, mois: u32, jour: u32 }

fn formater(d: &Date) -> String {
    format!("{:04}-{:02}-{:02}", d.annee, d.mois, d.jour)
}

fn parser(s: &str) -> Option<Date> {
    let mut morceaux = s.split('-').map(|p| p.parse::<u32>().ok());
    let (annee, mois, jour) = (morceaux.next()??, morceaux.next()??, morceaux.next()??);
    if morceaux.next().is_some() || !(1..=12).contains(&mois) || !(1..=31).contains(&jour) {
        return None;
    }
    Some(Date { annee, mois, jour })
}

// Une STRATÉGIE pour un type à nous : combiner des stratégies simples avec prop_map
fn une_date() -> impl Strategy<Value = Date> {
    (1900u32..2100, 1u32..=12, 1u32..=28).prop_map(|(annee, mois, jour)| Date { annee, mois, jour })
}

proptest! {
    #[test]
    fn aller_retour(d in une_date()) {
        prop_assert_eq!(parser(&formater(&d)), Some(d));
    }

    #[test]
    fn ne_plante_jamais(s in "\\PC{0,20}") {     // regex : jusqu'à 20 caractères Unicode quelconques
        let _ = parser(&s);                        // propriété minimale : aucune panique
    }
}
```

::: tip Les stratégies à connaître
| Stratégie | Génère |
|---|---|
| `0..100`, `1u32..=12`, `-1.0f64..1.0` | une valeur dans un intervalle |
| `any::<T>()` | n'importe quelle valeur du type |
| `"[a-z]{1,10}"` (une chaîne) | des chaînes qui correspondent à la regex |
| `prop::collection::vec(s, 0..50)` | des `Vec` dont les éléments suivent `s` |
| `(s1, s2, s3)` | des tuples |
| `s.prop_map(f)` | transformer les valeurs (construire une `struct`) |
| `s.prop_filter("raison", p)` | rejeter certaines valeurs (avec modération) |
| `prop_oneof![s1, s2]` | l'une ou l'autre stratégie (pour un `enum`) |
| `Just(v)` | toujours la même valeur |
:::

## 4. Quand ça échoue : le *shrinking*

Voici une fonction de dédoublonnage **buggée** : `dedup` ne retire que les doublons **consécutifs**.

```rust
use proptest::prelude::*;
use std::collections::HashSet;

fn dedoublonner(mut v: Vec<u8>) -> Vec<u8> {
    v.dedup();          // bug : [1, 2, 1] reste [1, 2, 1]
    v
}

proptest! {
    #[test]
    fn aucun_doublon(v in prop::collection::vec(0u8..10, 0..20)) {
        let d = dedoublonner(v);
        let uniques: HashSet<u8> = d.iter().copied().collect();
        prop_assert_eq!(uniques.len(), d.len());
    }
}
```

Sortie de `cargo test` (extrait réel, les valeurs exactes varient d'une exécution à l'autre) :

```text
proptest: Saving this and future failures in proptest-regressions\main.txt
thread 'aucun_doublon' panicked at src\main.rs:10:1:
Test failed: assertion failed: `(left == right)`
  left: `2`,
 right: `3` at src\main.rs:15.
minimal failing input: v = [
    4,
    0,
    4,
]
	successes: 0
```

::: theorem Ce que fait le *shrinking*
proptest a d'abord trouvé un contre-exemple aléatoire, souvent long et illisible (`[7, 3, 3, 9, 1, 7, …]`). Puis il
l'a **simplifié** pas à pas (raccourcir la liste, rapprocher chaque nombre de 0) tant que le test échouait encore.
Résultat : `[4, 0, 4]`, un cas de trois éléments qui explique tout seul le bug : deux valeurs égales **non
consécutives**. La correction : trier avant `dedup`, ou passer par un `HashSet` en gardant l'ordre.
:::

::: info Minimal… localement
Pourquoi pas `[0, 1, 0]`, encore plus simple ? La réduction modifie **une valeur à la fois** : faire passer un seul
des deux `4` à `0` rendrait les valeurs différentes et le test passerait, donc proptest s'arrête. Le résultat est
minimal au sens « aucune simplification élémentaire ne marche », pas forcément le plus petit possible (une autre
exécution a donné `[1, 2, 1]`). En pratique, c'est largement suffisant pour comprendre un bug.
:::

::: info Le fichier `proptest-regressions`
proptest **enregistre** chaque contre-exemple trouvé dans `proptest-regressions/`. Il le rejoue en premier aux
exécutions suivantes : un bug corrigé ne peut pas revenir silencieusement. Ce dossier se **versionne** avec Git.
:::

## 5. Tester des lois : le monoïde du module 5

Le module 5 affirmait qu'on pouvait agréger des `Stats` par morceaux **parce que** `combiner` est associatif et a un
neutre. Vérifions-le au lieu de le croire.

```rust
use proptest::prelude::*;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Stats { n: u64, somme: i64, min: i64, max: i64 }

impl Stats {
    const NEUTRE: Stats = Stats { n: 0, somme: 0, min: i64::MAX, max: i64::MIN };
    fn de(x: i64) -> Self { Stats { n: 1, somme: x, min: x, max: x } }
    fn combiner(self, o: Self) -> Self {
        Stats { n: self.n + o.n, somme: self.somme + o.somme, min: self.min.min(o.min), max: self.max.max(o.max) }
    }
}

fn des_stats() -> impl Strategy<Value = Stats> {
    prop::collection::vec(-1_000_000i64..1_000_000, 0..10)
        .prop_map(|v| v.into_iter().map(Stats::de).fold(Stats::NEUTRE, Stats::combiner))
}

proptest! {
    #[test]
    fn associativite(a in des_stats(), b in des_stats(), c in des_stats()) {
        prop_assert_eq!(a.combiner(b).combiner(c), a.combiner(b.combiner(c)));
    }

    #[test]
    fn element_neutre(a in des_stats()) {
        prop_assert_eq!(Stats::NEUTRE.combiner(a), a);
        prop_assert_eq!(a.combiner(Stats::NEUTRE), a);
    }

    #[test]
    fn decoupage_quelconque(v in prop::collection::vec(-1000i64..1000, 0..50), coupe in 0usize..50) {
        // Agréger d'un coup ou en deux morceaux donne le même résultat : c'est ce qu'exploite rayon
        let coupe = coupe.min(v.len());
        let tout = v.iter().copied().map(Stats::de).fold(Stats::NEUTRE, Stats::combiner);
        let (g, d) = v.split_at(coupe);
        let gauche = g.iter().copied().map(Stats::de).fold(Stats::NEUTRE, Stats::combiner);
        let droite = d.iter().copied().map(Stats::de).fold(Stats::NEUTRE, Stats::combiner);
        prop_assert_eq!(gauche.combiner(droite), tout);
    }
}
```

Ces trois propriétés passent. Remplaçons maintenant les entiers par des **flottants** :

```rust
use proptest::prelude::*;

proptest! {
    #[test]
    fn addition_f64_associative(a in -1e6f64..1e6, b in -1e6f64..1e6, c in -1e6f64..1e6) {
        prop_assert_eq!((a + b) + c, a + (b + c));
    }
}
```

Ce test **échoue** dès le premier essai. Extrait réel de la sortie :

```text
Test failed: assertion failed: `(left == right)`
  left: `1461431.2753020264`,
 right: `1461431.2753020262`
minimal failing input: a = 780234.8136252394, b = 886501.4398378825, c = -205304.97816109576
```

Des valeurs tout à fait ordinaires, et un écart sur le **dernier chiffre** : c'est l'arrondi des `f64` (norme
IEEE 754, vue dans le module 1 du cours de C). \( (a + b) + c \) et \( a + (b + c) \) arrondissent à des moments
différents. On remarque aussi que proptest réduit mal les flottants : il n'existe pas de « plus petit » contre-exemple
évident, donc il garde les valeurs trouvées.

::: warn Conséquence très concrète
Une somme de `f64` calculée en parallèle (rayon, Spark, GPU) peut différer **légèrement** de la somme séquentielle,
et d'une exécution à l'autre si le découpage change. Pour tester, on compare avec une **tolérance** :
`prop_assert!((x - y).abs() <= 1e-9 * x.abs().max(1.0))`. Pour des montants financiers, on calcule en **entiers**
(centimes), comme les `Euros` du module 5.
:::

::: quiz Quiz 8.1
Laquelle est une propriété d'**aller-retour** ?
- [ ] `trier(trier(v)) == trier(v)`
- [x] `decompresser(compresser(donnees)) == donnees`
- [ ] `trier(v).len() == v.len()`
- [ ] `max(v) >= min(v)`
> Un aller-retour applique une transformation puis son inverse et vérifie qu'on retrouve l'entrée. La 1re est une idempotence, la 3e et la 4e des invariants. Les allers-retours sont parmi les propriétés les plus rentables : encodage, sérialisation, parsing.
:::

::: quiz Quiz 8.2
proptest affiche `minimal failing input: v = [4, 0, 4]`. Que signifie « minimal » ?
- [ ] C'est le premier cas généré aléatoirement
- [x] C'est le contre-exemple obtenu après simplification : aucune simplification élémentaire ne le fait plus échouer
- [ ] C'est le cas le plus probable en production
- [ ] C'est une liste de longueur minimale autorisée par la stratégie
> Le premier contre-exemple trouvé est en général long et bruité. Le *shrinking* le simplifie tant que l'échec persiste. `[4, 0, 4]` est minimal : retirer un élément ou réduire **une** valeur ferait passer le test. C'est ce qui rend les échecs faciles à comprendre (même si la réduction, élément par élément, ne trouve pas toujours le plus petit cas absolu, ici `[0, 1, 0]`).
:::

::: quiz Quiz 8.3
Pourquoi le test d'associativité passe-t-il avec `i64` mais échoue avec `f64` ?
- [ ] Parce que proptest génère mal les flottants
- [x] Parce que l'addition des flottants arrondit à chaque opération : l'ordre des additions change le dernier bit du résultat
- [ ] Parce que `f64` n'implémente pas `PartialEq`
- [ ] Parce que les intervalles de flottants sont trop grands
> Avec des entiers (sans débordement, garanti ici par les intervalles), l'addition est exacte donc associative. Chaque addition de `f64` est arrondie au flottant représentable le plus proche, et l'ordre des arrondis compte. C'est une limite mathématique, pas un défaut de l'outil.
:::

## 6. Bonnes pratiques

::: tip Écrire de bonnes propriétés
- Commencer par « **ne panique jamais** » sur des entrées quelconques : c'est gratuit et étonnamment efficace.
- Préférer les **allers-retours** et les **oracles** : faciles à écrire, ils attrapent beaucoup de bugs.
- **Ne pas recopier l'implémentation** dans la propriété (on testerait le code avec lui-même).
- Garder des **tests par exemples** pour documenter les cas importants ; les deux approches se complètent.
- Limiter `prop_filter` : rejeter trop de valeurs ralentit la génération. Mieux vaut une stratégie qui ne produit
  que des valeurs valides (comme `une_date()`).
- Plus d'essais pour un test critique : `#![proptest_config(ProptestConfig::with_cases(10_000))]` en tête du bloc.
:::

::: py Côté Python : Hypothesis
```python
from hypothesis import given, strategies as st

@given(st.lists(st.integers()))
def test_tri_croissant(v):
    t = sorted(v)
    assert all(a <= b for a, b in zip(t, t[1:]))
    assert len(t) == len(v)
```
Même principe, même *shrinking*. Hypothesis s'intègre à pytest (cours Tests logiciels) et propose des stratégies
pour les DataFrames Pandas (`hypothesis.extra.pandas`), très utiles pour tester des fonctions de nettoyage de données.
:::

::: info λ Côté Haskell
QuickCheck, l'outil d'origine, tient en une ligne par propriété :

```haskell
import Test.QuickCheck

prop_inverse :: [Int] -> Bool
prop_inverse xs = reverse (reverse xs) == xs

main :: IO ()
main = quickCheck prop_inverse     -- +++ OK, passed 100 tests.
```
Le type de la propriété (`[Int] -> Bool`) suffit à QuickCheck pour savoir quoi générer.
:::

## 7. Exercices

::: exo Exercice 8.1 — Trouver le bug d'un encodeur RLE
Le codage par plages (*run-length encoding*) transforme `"aaabcc"` en `[('a', 3), ('b', 1), ('c', 2)]`. Voici un
encodeur et un décodeur. Écris une propriété d'aller-retour sur des chaînes de `a`, `b`, `c`, lance-la et corrige
le bug révélé.

```rust
fn encoder(s: &str) -> Vec<(char, usize)> {
    let mut res: Vec<(char, usize)> = Vec::new();
    for c in s.chars() {
        match res.last_mut() {
            Some((d, n)) if *d == c && *n < 9 => *n += 1,
            _ => res.push((c, 1)),
        }
    }
    res
}

fn decoder(v: &[(char, usize)]) -> String {
    v.iter().map(|&(c, n)| c.to_string().repeat(n)).collect()
}

fn main() {
    println!("{:?}", encoder("aaabcc"));                 // [('a', 3), ('b', 1), ('c', 2)]
    println!("{}", decoder(&encoder("aaabcc")));         // aaabcc
}
```
?? Voir la solution
```rust
use proptest::prelude::*;

fn encoder(s: &str) -> Vec<(char, usize)> {
    let mut res: Vec<(char, usize)> = Vec::new();
    for c in s.chars() {
        match res.last_mut() {
            Some((d, n)) if *d == c && *n < 9 => *n += 1,
            _ => res.push((c, 1)),
        }
    }
    res
}

fn decoder(v: &[(char, usize)]) -> String {
    v.iter().map(|&(c, n)| c.to_string().repeat(n)).collect()
}

proptest! {
    #[test]
    fn aller_retour_naif(s in "[abc]{0,30}") {
        prop_assert_eq!(decoder(&encoder(&s)), s);
    }
}

// Stratégie qui fabrique des PLAGES : une lettre répétée de 1 à 20 fois, plusieurs fois de suite
fn des_textes() -> impl Strategy<Value = String> {
    prop::collection::vec((prop_oneof![Just('a'), Just('b'), Just('c')], 1usize..20), 0..6)
        .prop_map(|plages| plages.into_iter().map(|(c, n)| c.to_string().repeat(n)).collect())
}

proptest! {
    #[test]
    fn aller_retour(s in des_textes()) {
        prop_assert_eq!(decoder(&encoder(&s)), s);
    }

    #[test]
    fn plages_maximales(s in des_textes()) {
        // propriété plus stricte : deux plages voisines n'ont jamais le même caractère
        let e = encoder(&s);
        prop_assert!(e.windows(2).all(|w| w[0].0 != w[1].0), "plages non fusionnées : {:?}", e);
    }
}
```

Deux surprises, toutes deux instructives :

1. **L'aller-retour passe toujours.** La limite `*n < 9` coupe les longues plages (`"aaaaaaaaaa"` donne
   `[('a', 9), ('a', 1)]`) mais le décodage reste correct. Une propriété peut être **vraie mais trop faible**.
2. **Avec `"[abc]{0,30}"`, même la propriété stricte passerait** : des lettres tirées au hasard ne forment presque
   jamais dix fois la même lettre d'affilée. La stratégie `des_textes()` construit volontairement des plages, et
   la propriété stricte échoue alors aussitôt, avec un contre-exemple réduit à **dix `a`** :
   `minimal failing input: s = "aaaaaaaaaa"`.

Leçon : un test par propriétés ne vaut que par son **générateur** ; il faut qu'il puisse produire les cas
intéressants. Selon le besoin (un format qui limite les comptes à un chiffre, ou non), on corrige le code
(supprimer `&& *n < 9`) ou la spécification.
:::

::: exo Exercice 8.2 — Un oracle pour une fonction optimisée
On veut tester `fn somme_carres_pairs(v: &[i64]) -> i64` (module 0, version itérateurs) contre une version naïve
avec une boucle et des indices. Écris la propriété en limitant les valeurs pour éviter les débordements.
?? Voir la solution
```rust
use proptest::prelude::*;

fn somme_carres_pairs(v: &[i64]) -> i64 {
    v.iter().filter(|&&x| x % 2 == 0).map(|&x| x * x).sum()
}

fn oracle(v: &[i64]) -> i64 {          // simple, évident, lent : on lui fait confiance
    let mut total = 0;
    for i in 0..v.len() {
        if v[i] % 2 == 0 { total += v[i] * v[i]; }
    }
    total
}

proptest! {
    #[test]
    fn meme_resultat_que_l_oracle(v in prop::collection::vec(-10_000i64..10_000, 0..200)) {
        prop_assert_eq!(somme_carres_pairs(&v), oracle(&v));
    }
}
```

L'intervalle `-10_000..10_000` garantit que \( 200 \times 10\,000^2 = 2 \times 10^{10} \) tient dans un `i64` : la
propriété porte sur la logique, pas sur les débordements (qu'on testerait à part). Les oracles sont parfaits pour
vérifier une **optimisation** (version parallèle, version vectorisée) contre la version de référence.
:::

::: culture Culture & histoire — de QuickCheck à Hypothesis
- **2000** : **Koen Claessen** et **John Hughes** (Chalmers, Suède) publient *QuickCheck: A Lightweight Tool for
  Random Testing of Haskell Programs*. L'article reçoit plus tard le prix de l'article le plus influent de l'ICFP.
- **2006** : John Hughes fonde **Quviq** et applique QuickCheck à l'industrie (Erlang), notamment pour trouver des
  bugs dans le logiciel embarqué automobile (norme AUTOSAR) et dans des bases de données distribuées.
- **2013-2015** : **David MacIver** crée **Hypothesis** pour Python, avec un *shrinking* très efficace.
- **2017** : **Jason Lingle** publie **proptest** pour Rust, inspiré d'Hypothesis.

- [Livre de proptest](https://proptest-rs.github.io/proptest/intro.html)
- [Documentation d'Hypothesis](https://hypothesis.readthedocs.io/)
- [Claessen & Hughes (2000) : QuickCheck](https://dl.acm.org/doi/10.1145/351240.351266)
:::

## 8. Synthèse

::: goal À retenir absolument
- Un test par propriétés énonce une loi **pour toutes les entrées** ; l'outil génère des cas et **réduit** le
  contre-exemple trouvé.
- Familles utiles : **aller-retour**, **invariant**, **idempotence**, **oracle**, **lois algébriques**, « ne panique jamais ».
- proptest : `proptest! { #[test] fn f(x in stratégie) { prop_assert!(…) } }` ; stratégies par intervalles, regex,
  collections, `prop_map`, `prop_oneof`.
- Les contre-exemples sont enregistrés dans `proptest-regressions/` (à versionner).
- Une propriété peut être vraie mais **trop faible** : combiner plusieurs propriétés.
- L'addition des `f64` n'est **pas associative** : tolérance dans les tests, entiers pour l'argent.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/7-parseurs-nom|Module 7 — Parseurs par combinateurs (avec nom)]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/9-async-fonctionnel|Module 9 — L'asynchrone vu sous l'angle fonctionnel]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Tester** : [[Cours/tests/md/0-pytest|Tester avec pytest]] · [[Cours/tests/md/1-mocks-couverture-tdd|Mocks, couverture et TDD]] · [[Cours/prog-fonctionnelle/md/5-traits-abstractions|Module 5 — Traits et abstractions fonctionnelles]]
