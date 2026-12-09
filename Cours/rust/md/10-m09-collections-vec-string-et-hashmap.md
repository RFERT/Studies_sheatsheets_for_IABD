---
title: Module 9 — Collections : Vec, String & HashMap
subtitle: Les structures dynamiques du quotidien, stockées sur le tas.
domains: DEV
tags: &str, HashMap, String, Vec, entry, indexation
---

### `Vec<T>` — le tableau dynamique

```rust
let mut v: Vec<i32> = Vec::new();
v.push(1);
v.push(2);

let mut v2 = vec![10, 20, 30];   // macro vec!
v2.pop();                         // Some(30)
let x = v2[0];                    // panique si hors borne
let y = v2.get(5);                // Option: None si hors borne (sûr)

for e in &v2 { println!("{e}"); }         // itère par référence
for e in &mut v2 { *e += 1; }             // itère en mutable
```

::: warn Piège fréquent
`v[i]` panique hors borne ; `v.get(i)` renvoie une `Option` — préfère `get` quand l’index peut être invalide. Et rappel du Module 6 : tu ne peux pas garder `&v[0]` pendant que tu fais `v.push(...)`.
:::

### `String` vs `&str`

Deux types de chaînes, souvent source de confusion :

| Type | Nature | Analogie |
| --- | --- | --- |
| `String` | Chaîne **possédée**, extensible, sur le tas | owned / mutable |
| `&str` | Slice de chaîne **empruntée** (vue UTF-8) | vue en lecture |

```rust
let s: String = String::from("hello");
let vue: &str = &s;              // emprunt -> &str
let f = format!("{vue} !");      // format! emprunte : s reste utilisable
let litt: &str = "monde";        // les littéraux sont des &str
let concat = s + " " + litt;     // + consomme s (move) et emprunte le reste
// println!("{vue}");            // ERREUR E0505 : s a été déplacée, vue ne peut plus servir
```

::: why Le « pourquoi » de Rust
Deux types de chaînes = deux besoins : **posséder/modifier** (`String`) vs **lire sans copier** (`&str`). Idiome clé : une fonction qui **lit** une chaîne prend `&str` (accepte `String` ET littéraux) ; une fonction qui **stocke** prend `String`. Attention : indexer une chaîne par entier (`s[0]`) est **interdit**, car un caractère UTF-8 peut faire plusieurs octets — utilise `.chars()` ou `.bytes()`.
:::

::: warn Erreur de compilation typique
`error[E0277]: the type `String` cannot be indexed by `{integer}`` — Rust interdit `s[0]`. Utilise `s.chars().nth(0)` (renvoie `Option<char>`) ou une slice d’octets `&s[0..1]` (à tes risques sur l’UTF-8).
:::

### `HashMap<K, V>` — le dictionnaire

```rust
use std::collections::HashMap;

let mut scores = HashMap::new();
scores.insert(String::from("Ada"), 10);
scores.insert(String::from("Lin"), 7);

// accès sûr : get renvoie Option<&V>
if let Some(s) = scores.get("Ada") { println!("{s}"); }

// valeur par défaut
let s = scores.get("X").copied().unwrap_or(0);

// insérer si absent, puis modifier
*scores.entry(String::from("Ada")).or_insert(0) += 5;

for (nom, score) in &scores { println!("{nom}: {score}"); }
```

::: py Comparaison Python
`Vec` ≈ `list`, `HashMap` ≈ `dict`. Mais l’accès est **sûr par défaut** : `scores.get(k)` renvoie `Option<&V>` (jamais de `KeyError` inattendu). Le patron `entry(k).or_insert(d)` remplace `dict.setdefault`. L’ownership s’applique : insérer une `String` la **déplace** dans la map.
:::

::: warn Piège fréquent
`entry().or_insert(v)` renvoie une **référence mutable** `&mut V` ; d’où le `*` pour incrémenter : `*map.entry(k).or_insert(0) += 1;`. Oublier le `*` = erreur de type.
:::

## Approfondissement — choisir et maîtriser ses collections

### Comment grandit un `Vec`

Un `Vec<T>` est un triplet (pointeur, **longueur**, **capacité**) sur la pile, plus un tampon contigu sur le tas. Quand la longueur atteint la capacité, `push` **réalloue** un tampon plus grand, copie les éléments et libère l'ancien.

```rust
fn main() {
    let mut v: Vec<u64> = Vec::new();
    println!("{} {}", v.len(), v.capacity());      // 0 0 : aucune allocation tant qu'on n'insère rien
    let mut cap = 0;
    for i in 0..20 {
        v.push(i);
        if v.capacity() != cap {
            cap = v.capacity();
            print!("{cap} ");                      // les capacités successives
        }
    }
    println!();
    let mut w: Vec<u64> = Vec::with_capacity(1000); // une seule allocation, connue d'avance
    w.extend(0..1000);
    println!("{} {}", w.len(), w.capacity());       // 1000 1000
}
```

Avec la bibliothèque standard actuelle, la capacité **double** (`4 8 16 32` ici) — c'est un détail d'implémentation, non garanti, mais il explique pourquoi `push` est en **O(1) amorti** : sur \(n\) insertions, le total des copies reste inférieur à \(2n\). Si tu connais la taille finale, `Vec::with_capacity(n)` évite toutes les réallocations.

| Opération sur `Vec` | Coût | Remarque |
| --- | --- | --- |
| `push`, `pop` | O(1) amorti | en fin de vecteur |
| `v[i]`, `get(i)` | O(1) | accès direct |
| `insert(0, x)`, `remove(0)` | **O(n)** | décale tous les éléments → `VecDeque` |
| `swap_remove(i)` | O(1) | ne conserve pas l'ordre |
| `contains(&x)` | O(n) | recherche linéaire → `HashSet` |
| `sort()` / `sort_unstable()` | O(n log n) | `sort` est stable |
| `dedup()` | O(n) | retire les doublons **consécutifs** (trier d'abord) |

### Le bon conteneur pour le bon usage

| Besoin | Rust (`std::collections`) | Python |
| --- | --- | --- |
| liste dynamique | `Vec<T>` | `list` |
| file à double extrémité | `VecDeque<T>` | `collections.deque` |
| dictionnaire | `HashMap<K, V>` | `dict` |
| dictionnaire **trié** par clé | `BTreeMap<K, V>` | — (`sortedcontainers`) |
| ensemble | `HashSet<T>` / `BTreeSet<T>` | `set` |
| file de priorité (tas **max**) | `BinaryHeap<T>` | `heapq` (tas **min**) |

```rust
use std::collections::{BTreeMap, BinaryHeap, HashSet, VecDeque};
use std::cmp::Reverse;

fn main() {
    let mut file: VecDeque<i32> = VecDeque::new();
    file.push_back(1); file.push_back(2); file.push_front(0);
    println!("{:?} {:?}", file.pop_front(), file);          // Some(0) [1, 2]

    let a: HashSet<i32> = [1, 2, 3, 4].into_iter().collect();
    let b: HashSet<i32> = [3, 4, 5].into_iter().collect();
    let mut inter: Vec<_> = a.intersection(&b).copied().collect();
    inter.sort();                                            // l'ordre d'un HashSet est arbitraire
    println!("{inter:?}");                                   // [3, 4]

    let mut notes = BTreeMap::new();
    notes.insert("Zoé", 14); notes.insert("Ali", 17); notes.insert("Max", 9);
    println!("{notes:?}");                                   // {"Ali": 17, "Max": 9, "Zoé": 14} : trié par clé

    let mut tas = BinaryHeap::new();
    for x in [5, 1, 8, 3] { tas.push(Reverse(x)); }          // Reverse : transforme le tas max en tas min
    println!("{:?}", tas.pop().map(|Reverse(x)| x));         // Some(1)
}
```

::: warn Piège fréquent — l'ordre d'itération d'un `HashMap`
L'ordre d'itération d'un `HashMap`/`HashSet` est **arbitraire et change d'une exécution à l'autre** : le hacheur par défaut (SipHash) est initialisé avec une graine aléatoire pour résister aux attaques par collisions (*HashDoS*). Un test qui compare l'affichage d'un `HashMap` à une chaîne fixe est donc fragile. Pour un ordre déterministe : `BTreeMap`, ou collecter puis trier.
:::

### `String` : un `Vec<u8>` qui garantit l'UTF-8

```rust
fn main() {
    let mut s = String::with_capacity(16);
    s.push_str("Ça");           // ajoute une &str
    s.push(' ');                // ajoute un char
    s += "va";                  // += emprunte la &str de droite
    println!("{s} : {} octets, {} chars", s.len(), s.chars().count());   // Ça va : 6 octets, 5 chars
    println!("{}", s.to_uppercase());                                     // ÇA VA

    let csv = "  12; 7 ;abc; 30 ";
    let nombres: Vec<i32> = csv.split(';')
        .map(|t| t.trim())
        .filter_map(|t| t.parse().ok())    // ignore ce qui ne se parse pas
        .collect();
    println!("{nombres:?}");                                              // [12, 7, 30]

    // Quatre façons équivalentes d'obtenir une String à partir d'un littéral :
    let a = String::from("x");
    let b = "x".to_string();
    let c = "x".to_owned();
    let d: String = "x".into();
    println!("{}", a == b && b == c && c == d);                          // true
}
```

::: def `chars()`, `bytes()`… et graphèmes
`bytes()` parcourt les octets UTF-8, `chars()` les **scalaires Unicode**. Mais un caractère *perçu* (graphème) peut regrouper plusieurs scalaires : « é » peut s'écrire `é` (1 scalaire) ou `e` + accent combinant (2 scalaires), et un drapeau 🇫🇷 en compte 2. La bibliothèque standard ne découpe pas en graphèmes : on utilise la crate `unicode-segmentation`. Python a exactement le même problème avec `len()`.
:::

### `HashMap` : l'API `entry` et la propriété des clés

```rust
use std::collections::HashMap;

fn main() {
    let texte = "le chat et le chien et le rat";
    let mut freq: HashMap<&str, usize> = HashMap::new();
    for mot in texte.split_whitespace() {
        *freq.entry(mot).or_insert(0) += 1;   // une seule recherche de hachage par mot
    }
    let mut classement: Vec<(&str, usize)> = freq.into_iter().collect();
    classement.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));   // fréquence décroissante, puis alphabétique
    println!("{classement:?}");   // [("le", 3), ("et", 2), ("chat", 1), ("chien", 1), ("rat", 1)]

    let mut groupes: HashMap<usize, Vec<String>> = HashMap::new();
    for mot in ["un", "deux", "six", "trois", "dix"] {
        groupes.entry(mot.len()).or_default().push(mot.to_string());   // or_default : Vec::new() si absent
    }
    let mut cles: Vec<_> = groupes.keys().copied().collect();
    cles.sort();
    for k in cles { println!("{k} -> {:?}", groupes[&k]); }

    let mut stock: HashMap<String, u32> = HashMap::new();
    let cle = String::from("pomme");
    stock.insert(cle, 3);                       // la String clé est DÉPLACÉE dans la map
    // println!("{cle}");                       // E0382
    stock.entry("pomme".to_string()).and_modify(|q| *q += 1).or_insert(1);
    println!("{:?}", stock.get("pomme"));       // Some(4) : get accepte une &str pour une clé String
}
```

::: why Le « pourquoi » de Rust
Pourquoi `entry` plutôt que `if !m.contains_key(k) { m.insert(k, 0) } ; *m.get_mut(k).unwrap() += 1` ? Parce que cette version fait **trois** recherches et ne passe pas toujours le borrow checker. `entry` renvoie une **vue** sur la case (occupée ou vacante) obtenue en une seule recherche, et permet d'agir dessus. Et `get("pomme")` sur une `HashMap<String, _>` fonctionne grâce au trait `Borrow` : une `String` peut être comparée et hachée **comme** une `&str`, donc pas besoin d'allouer une `String` juste pour chercher.
:::

::: exo Exercice A — Dédoublonner en gardant l'ordre
Écris `fn sans_doublons(v: &[i32]) -> Vec<i32>` qui retire les doublons en conservant l'ordre de **première apparition** (`[3, 1, 3, 2, 1]` → `[3, 1, 2]`), en O(n). Pourquoi `v.to_vec()` + `sort()` + `dedup()` ne convient-il pas ?

?? Voir la correction
```rust
use std::collections::HashSet;

fn sans_doublons(v: &[i32]) -> Vec<i32> {
    let mut vus = HashSet::with_capacity(v.len());
    let mut res = Vec::new();
    for &x in v {
        if vus.insert(x) {      // insert renvoie true si la valeur était ABSENTE
            res.push(x);
        }
    }
    res
}

fn main() {
    println!("{:?}", sans_doublons(&[3, 1, 3, 2, 1]));   // [3, 1, 2]
}
```

`sort` + `dedup` donne `[1, 2, 3]` : les doublons disparaissent, mais l'**ordre d'origine** est perdu (et c'est O(n log n)). L'astuce clé est la valeur de retour de `HashSet::insert` : un seul accès pour « tester et ajouter ». Version itérateur (Module 13) : `v.iter().copied().filter(|x| vus.insert(*x)).collect()`.
:::

::: exo Exercice B — Grouper les anagrammes
Écris `fn anagrammes(mots: &[&str]) -> Vec<Vec<String>>` qui regroupe les mots qui sont anagrammes les uns des autres (`["chien", "niche", "rat", "art", "chine", "tar"]` → `[["chien", "niche", "chine"], ["rat", "art", "tar"]]`). Trie les groupes par premier mot pour avoir un résultat déterministe.

?? Voir la correction
```rust
use std::collections::HashMap;

fn anagrammes(mots: &[&str]) -> Vec<Vec<String>> {
    let mut groupes: HashMap<String, Vec<String>> = HashMap::new();
    for &mot in mots {
        let mut lettres: Vec<char> = mot.chars().collect();
        lettres.sort_unstable();                       // signature : les lettres triées
        let cle: String = lettres.into_iter().collect();
        groupes.entry(cle).or_default().push(mot.to_string());
    }
    let mut res: Vec<Vec<String>> = groupes.into_values().collect();
    res.sort_by(|a, b| a[0].cmp(&b[0]));               // ordre déterministe
    res
}

fn main() {
    let m = ["chien", "niche", "rat", "art", "chine", "tar"];
    println!("{:?}", anagrammes(&m));
    // [["chien", "niche", "chine"], ["rat", "art", "tar"]]
}
```

Deux mots sont anagrammes ssi leurs lettres **triées** sont identiques : c'est une clé canonique, idéale pour un `HashMap`. Complexité : O(n · k log k) pour n mots de longueur k. On trie des `char` et non des octets pour rester correct avec les accents. `into_values()` consomme la map et récupère les `Vec` **sans les copier**.
:::

## Quiz d'entraînement

::: quiz Quiz 1
Pour un accès qui ne panique pas si l’index est hors borne, on utilise :
- [ ] `v[i]`
- [x] `v.get(i)` (renvoie `Option`)
- [ ] `v.at(i)`
- [ ] `v.index(i)`
> `v.get(i)` renvoie `Some(&T)` ou `None`. `v[i]` panique hors borne. Choisis selon que l’index peut être invalide.
:::

::: quiz Quiz 2
Quelle signature est la plus flexible pour une fonction qui **lit** une chaîne ?
- [ ] `fn f(s: String)`
- [ ] `fn f(s: &String)`
- [x] `fn f(s: &str)`
- [ ] `fn f(s: char)`
> `&str` accepte à la fois `String` (via déréférencement automatique) et les littéraux, sans consommer ni copier. C’est l’idiome pour les paramètres « lecture de texte ».
:::

::: exo Quiz 3
Compile-t-il ?
```rust
fn main() {
    let s = String::from("café");
    let c = s[0];
    println!("{c}");
}
```
*Indice : Peut-on indexer une String par entier ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0277 : String cannot be indexed by {integer}.

L’indexation par entier d’une `String` est interdite (UTF-8 = octets de taille variable). Utilise `s.chars().next()` → `Option<char>`, ou `s.as_bytes()[0]` pour un octet.
:::

::: exo Quiz 4
Que vaut `scores["a"]` à la fin (valeur affichée) ?
```rust
use std::collections::HashMap;
fn main() {
    let mut scores: HashMap<&str, i32> = HashMap::new();
    *scores.entry("a").or_insert(0) += 1;
    *scores.entry("a").or_insert(0) += 1;
    println!("{}", scores["a"]);
}
```
?? Voir la correction
**Sortie attendue :** `2`

2

1er `entry("a").or_insert(0)` insère 0 puis `+=1` → 1. 2e appel : la clé existe, `or_insert` ne réinsère pas, `+=1` → 2. `*` déréférence le `&mut i32` renvoyé.
:::

::: exo Quiz 5
Écris `fn compter(mots: &[&str]) -> HashMap<&str, i32>` qui compte les occurrences de chaque mot.
Code de départ :
```rust
use std::collections::HashMap;

fn compter(mots: &[&str]) -> HashMap<&str, i32> {
    
}
```
*Indice : Boucle + entry().or_insert(0).*
?? Voir la correction
```rust
use std::collections::HashMap;

fn compter<'a>(mots: &[&'a str]) -> HashMap<&'a str, i32> {
    let mut map = HashMap::new();
    for &m in mots {
        *map.entry(m).or_insert(0) += 1;   // API Entry : insère 0 si absent, puis incrémente
    }
    map
}
```

Le patron `entry(clé).or_insert(0)` renvoie `&mut i32` ; `*... += 1` incrémente. La map est renvoyée par valeur (move) à l’appelant. Note : une annotation de durée de vie `'a` lie les clés empruntées à l’entrée (Module 12).
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/09-cp-niveau-debutant-avance|Checkpoint — Niveau Débutant avancé]]
- **Suivant** : [[Cours/rust/md/11-m10-gestion-des-erreurs-option-result-et-pro|Module 10 — Gestion des erreurs : Option, Result & propagation ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
