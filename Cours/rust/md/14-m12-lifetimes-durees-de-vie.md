---
title: Module 12 — Lifetimes (durées de vie) ★
subtitle: Comment Rust garantit qu’une référence ne survit jamais à la donnée qu’elle désigne.
domains: DEV
tags: annotations, erreurs, lifetimes, structs, élision
---

Une **lifetime** (durée de vie) est la portée pendant laquelle une référence est valide. Le borrow checker les utilise pour interdire les **références pendouillantes**. La plupart du temps, elles sont **inférées** ; parfois il faut les **annoter**.

### Le problème que ça résout

```rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x;        // r emprunte x
    }                  // x est droppé ici
    // println!("{r}"); // ERREUR : x ne vit plus assez longtemps
}
```

::: warn Erreur de compilation typique
`error[E0597]: `x` does not live long enough` — la référence `r` vivrait plus longtemps que `x`. En C, ce serait un pointeur pendouillant silencieux ; Rust le **refuse à la compilation**.
:::

### Annoter une fonction

Quand une fonction renvoie une référence, Rust doit savoir à quelle entrée elle est liée. On l’exprime avec un paramètre de durée de vie `'a` (un nom, souvent `'a`).

```rust
// "La référence renvoyée vit aussi longtemps que la PLUS COURTE de x et y."
fn plus_long<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}
```

::: why Le « pourquoi » de Rust
`'a` ne **change pas** la durée de vie réelle des données : c’est une **annotation** qui **relie** les durées de vie des entrées et de la sortie, pour que le compilateur puisse vérifier la cohérence. Ici, on promet que le résultat ne survivra pas aux deux entrées. Sans ça, le compilateur ne pourrait pas savoir si la référence renvoyée reste valide.
:::

::: warn Erreur de compilation typique
`error[E0106]: missing lifetime specifier` — tu renvoies une référence sans dire à quelle entrée elle est liée. Ajoute les annotations `'a` comme ci-dessus.
:::

### Élision : pourquoi on n’en écrit presque jamais

Rust applique des **règles d’élision** qui déduisent les lifetimes dans les cas courants. Ex. `fn f(s: &str) -> &str` : la sortie est liée à l’entrée unique, pas besoin d’annoter.

### Lifetimes dans les structs

Une struct qui **stocke une référence** doit annoter sa durée de vie : elle ne peut pas survivre à la donnée référencée.

```rust
struct Extrait<'a> {
    partie: &'a str,     // emprunte une chaîne qui doit vivre au moins autant
}

let phrase = String::from("Rust est sûr. Et rapide.");
let premiere = phrase.split('.').next().unwrap();
let e = Extrait { partie: premiere };  // e ne peut pas survivre à phrase
println!("{}", e.partie);
```

::: warn Piège fréquent
Erreur fréquente : vouloir renvoyer une référence vers une variable **locale** à la fonction. Impossible : la locale meurt à la fin de la fonction. Solution : renvoyer une valeur **possédée** (`String` plutôt que `&str`).
:::

::: py Comparaison Python
Python n’a rien de tel : le GC garde en vie tout objet encore référencé. Les lifetimes sont le **coût conceptuel** qui permet à Rust de se passer de GC tout en restant sûr. Bonne nouvelle : l’élision fait qu’on les écrit rarement au niveau débutant/intermédiaire — mais il faut les **comprendre** pour lire les messages d’erreur.
:::

### La lifetime spéciale `'static`

```rust
let s: &'static str = "je vis toute la durée du programme"; // littéraux = 'static
```

## Approfondissement — raisonner avec les lifetimes

### Ce qu'est (et n'est pas) une lifetime

Une lifetime n'est **pas** une durée mesurée à l'exécution, et l'annotation `'a` ne **prolonge** jamais la vie d'une valeur. C'est un **nom donné à une région du code** pendant laquelle un emprunt doit rester valide. Les annotations posent des **contraintes** entre régions (« le résultat ne vit pas plus longtemps que `x` »), et le borrow checker cherche une solution qui les satisfait toutes. S'il n'en existe pas, il refuse le programme.

::: viz ownership Pourquoi on ne peut pas renvoyer une référence vers une locale
exemple: dangle
Suis la vie de `s` : elle naît dans le cadre de `pendouille`, et ce cadre disparaît au retour. La référence renvoyée pointerait vers un bloc déjà libéré. Aucune annotation de lifetime ne peut « sauver » ce code : la seule solution est de renvoyer une valeur **possédée**.
:::

### Les trois règles d'élision (exactes)

Le compilateur complète les signatures avec trois règles, appliquées dans l'ordre :

1. Chaque référence en **entrée** reçoit sa **propre** lifetime : `fn f(a: &str, b: &str)` devient `fn f<'a, 'b>(a: &'a str, b: &'b str)`.
2. S'il y a **exactement une** lifetime en entrée, elle est donnée à **toutes** les références de sortie : `fn f(a: &str) -> &str` devient `fn f<'a>(a: &'a str) -> &'a str`.
3. S'il y a plusieurs entrées mais que l'une est `&self` ou `&mut self`, la lifetime de **`self`** est donnée aux sorties.

Si, après ces règles, une référence de sortie n'a toujours pas de lifetime → **E0106**, il faut annoter.

| Signature écrite | Après élision | Annoter ? |
| --- | --- | --- |
| `fn premier_mot(s: &str) -> &str` | sortie liée à `s` (règle 2) | non |
| `fn plus_long(x: &str, y: &str) -> &str` | deux entrées, pas de `self` | **oui** (E0106) |
| `fn nom(&self) -> &str` | sortie liée à `self` (règle 3) | non |
| `fn cherche(&self, cle: &str) -> &str` | liée à `self`… même si tu renvoies `cle` ! | oui, si le résultat vient de `cle` |

### Le côté appelant : pourquoi le compilateur refuse

```rust
fn plus_long<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() >= y.len() { x } else { y }
}

fn main() {
    let a = String::from("une longue chaîne");
    let res;
    {
        let b = String::from("court");
        res = plus_long(&a, &b);   // 'a = intersection des vies de &a et &b = la vie de b
        println!("{res}");         // OK : b est encore vivante
    }
    // println!("{res}");          // E0597 : `b` does not live long enough
}
```

Le compilateur ne regarde **pas** la valeur des chaînes : il ignore que `a` est la plus longue. Il raisonne uniquement sur la signature, qui dit « le résultat peut venir de `x` **ou** de `y` ». Il doit donc supposer le pire : le résultat ne vit pas plus que la plus courte des deux.

::: tip Annoter précisément
Si le résultat ne dépend que d'**un** paramètre, dis-le : `fn premier<'a>(x: &'a str, _y: &str) -> &'a str` n'impose aucune contrainte sur `_y`, et l'appelant gagne en liberté. Des annotations plus fines = moins de refus injustifiés.
:::

### Structs avec lifetime : découpler l'emprunt de `self`

```rust
struct Decoupeur<'a> {
    reste: &'a str,          // une vue sur un texte qui appartient à quelqu'un d'autre
}

impl<'a> Decoupeur<'a> {
    fn new(texte: &'a str) -> Self {
        Self { reste: texte }
    }

    // Renvoie &'a str : le mot emprunte le TEXTE d'origine, pas le Decoupeur
    fn mot_suivant(&mut self) -> Option<&'a str> {
        let t = self.reste.trim_start();
        if t.is_empty() {
            return None;
        }
        let fin = t.find(' ').unwrap_or(t.len());
        let (mot, reste) = t.split_at(fin);
        self.reste = reste;
        Some(mot)
    }
}

fn main() {
    let texte = String::from("les lifetimes relient des emprunts");
    let mut d = Decoupeur::new(&texte);
    let premier = d.mot_suivant().unwrap();
    let second = d.mot_suivant().unwrap();   // premier reste valide pendant ce second &mut d
    let mut tous = vec![premier, second];
    while let Some(m) = d.mot_suivant() {
        tous.push(m);
    }
    println!("{tous:?}");   // ["les", "lifetimes", "relient", "des", "emprunts"]
}
```

::: warn Erreur de compilation typique — la lifetime de `self` par défaut
Si on écrit `fn mot_suivant(&mut self) -> Option<&str>` (sans `'a`), la règle 3 lie le résultat à **l'emprunt `&mut self`** : tant que `premier` est vivant, `d` reste emprunté en exclusif, et le second appel échoue.

```rust
struct Decoupeur<'a> { reste: &'a str }

impl<'a> Decoupeur<'a> {
    fn mot_suivant(&mut self) -> Option<&str> {   // élision : lié à &mut self
        let t = self.reste.trim_start();
        let fin = t.find(' ').unwrap_or(t.len());
        let (mot, reste) = t.split_at(fin);
        self.reste = reste;
        if mot.is_empty() { None } else { Some(mot) }
    }
}

fn main() {
    let texte = String::from("a b");
    let mut d = Decoupeur { reste: &texte };
    let premier = d.mot_suivant();
    let second = d.mot_suivant();   // ❌ ne compile pas : E0499, d encore emprunté par premier
    println!("{premier:?} {second:?}");
}
```

Écrire `-> Option<&'a str>` dit la vérité : le mot provient du texte (qui vit `'a`), pas du découpeur. C'est la situation la plus fréquente où une annotation explicite est **nécessaire** alors que le code compile déjà sans elle… mais est inutilisable.
:::

### `'static` : deux sens à ne pas confondre

| Écriture | Signification | Exemples |
| --- | --- | --- |
| `&'static T` | une **référence** valide pendant **tout** le programme | littéraux `"abc"`, `static`, `Box::leak` |
| `T: 'static` (borne) | le type ne contient **aucune référence non-`'static`** | `String`, `Vec<i32>`, `i32`… mais pas `&'a str` |

```rust
use std::fmt::Debug;

fn garder_pour_toujours<T: Debug + 'static>(x: T) -> Box<dyn Debug> {
    Box::new(x)
}

fn main() {
    let s = String::from("possédée");
    let b1 = garder_pour_toujours(s);          // OK : String est 'static (elle possède ses données)
    let b2 = garder_pour_toujours("littéral"); // OK : &'static str
    println!("{b1:?} {b2:?}");
    let locale = String::from("x");
    // garder_pour_toujours(&locale);          // E0597 : &locale n'est pas 'static
    println!("{locale}");
}
```

::: warn Piège fréquent
« `T: 'static` » ne veut **pas** dire « vit éternellement » : une `String` satisfait `'static` et sera pourtant libérée normalement. Cela signifie « peut être conservée aussi longtemps qu'on veut, car elle n'emprunte rien ». C'est exactement ce qu'exige `thread::spawn` (Module 15) : le thread peut survivre à la fonction qui l'a lancé, donc il ne doit rien emprunter de local. Et ajouter `'static` à une référence pour « faire taire » le compilateur ne marche presque jamais : la solution est souvent de **posséder** la donnée.
:::

::: py Comparaison C / C++ / Java
En C et en C++, renvoyer un pointeur vers une variable locale compile (au mieux avec un avertissement) et produit un comportement indéfini. Java et Python n'ont pas le problème car le GC garde l'objet en vie tant qu'il est référencé — au prix d'un ramasse-miettes. Rust est le seul de ces langages à **prouver** à la compilation que toutes les références sont valides, sans GC : les lifetimes sont le langage de cette preuve.
:::

::: exo Exercice A — Annoter ou pas ?
Pour chaque signature, dis si elle compile telle quelle ; sinon, propose l'annotation la plus **permissive** possible pour l'appelant.

1. `fn extension(nom: &str) -> &str`
2. `fn choisir(a: &str, b: &str, prendre_a: bool) -> &str`
3. `fn prefixe(texte: &str, n: &usize) -> &str` (renvoie une partie de `texte`)
4. `fn get(&self, cle: &str) -> Option<&String>` dans `impl Annuaire` (renvoie une valeur stockée dans `self`)
5. `fn creer() -> &str`

?? Voir la correction
1. ✅ Une seule entrée → règle 2 : sortie liée à `nom`.
2. ❌ E0106. Le résultat peut venir de `a` ou de `b` : `fn choisir<'a>(a: &'a str, b: &'a str, prendre_a: bool) -> &'a str`.
3. ❌ E0106 : il y a **deux** références en entrée (`&usize` en est une !). Le résultat ne vient que de `texte` : `fn prefixe<'a>(texte: &'a str, n: &usize) -> &'a str` — plus permissif que de lier aussi `n`. (Mieux encore : prendre `n: usize` par valeur, et la règle 2 s'applique.)
4. ✅ Règle 3 : la sortie est liée à `&self`, ce qui est exact puisque la valeur est stockée dans `self`.
5. ❌ E0106 : aucune entrée d'où emprunter. Soit le résultat est un littéral → `fn creer() -> &'static str`, soit il est construit → renvoyer une `String` possédée.
:::

::: exo Exercice B — Le plus long mot
Écris `fn plus_long_mot(texte: &str) -> Option<&str>` qui renvoie le mot le plus long (le premier en cas d'égalité) **sans allouer**. Puis explique pourquoi ce `main` ne compile pas et corrige-le de deux façons.

```rust
fn main() {
    let resultat;
    {
        let phrase = String::from("le borrow checker veille");
        resultat = plus_long_mot(&phrase);
    }
    println!("{resultat:?}");   // ❌ ne compile pas
}
```

?? Voir la correction
```rust
fn plus_long_mot(texte: &str) -> Option<&str> {       // élision : la sortie emprunte texte
    let mut meilleur: Option<&str> = None;
    for mot in texte.split_whitespace() {
        match meilleur {
            Some(m) if m.chars().count() >= mot.chars().count() => {}   // >= : garde le premier
            _ => meilleur = Some(mot),
        }
    }
    meilleur
}

fn main() {
    // Correction 1 : faire vivre la phrase aussi longtemps que le résultat
    let phrase = String::from("le borrow checker veille");
    let resultat = plus_long_mot(&phrase);
    println!("{resultat:?}");                          // Some("checker")

    // Correction 2 : convertir en donnée possédée avant la fin du bloc
    let possede: Option<String>;
    {
        let p = String::from("une phrase temporaire");
        possede = plus_long_mot(&p).map(|m| m.to_string());   // copie du mot : ne dépend plus de p
    }
    println!("{possede:?}");                           // Some("temporaire")
}
```

Le `main` d'origine échoue avec **E0597** (*`phrase` does not live long enough*) : `resultat` est une vue **dans** `phrase`, qui est libérée à la fin du bloc, alors que `resultat` est utilisé après. Les deux corrections illustrent les deux options universelles : **allonger la vie du propriétaire** ou **posséder une copie**. (« borrow » et « checker » ont 6 et 7 lettres : « checker » gagne.)
:::

## Quiz d'entraînement

::: exo Quiz 1
Compile-t-il ?
```rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}
```
*Indice : x vit-il assez longtemps pour r ?*
?? Voir la correction
**Sortie attendue :** `erreur de compilation`

Erreur E0597 : x does not live long enough.

`r` emprunte `x`, mais `x` est droppé à la fin du bloc interne. Utiliser `r` ensuite lirait de la mémoire libérée → refusé. C’est exactement le bug de « dangling pointer » évité à la compilation.
:::

::: quiz Quiz 2
Que signifie `&'a` dans `fn f<'a>(x: &'a str) -> &'a str` ?
- [ ] Que `x` vit plus longtemps grâce à l’annotation
- [x] Que la référence renvoyée est liée à la même durée de vie que `x`
- [ ] Que `x` devient `'static`
- [ ] Que `x` est copié
> `'a` **relie** les durées de vie sans les modifier : la sortie ne pourra pas vivre plus longtemps que `x`. C’est une contrainte de vérification, pas une allocation.
:::

::: quiz Quiz 3
Pourquoi n’écrit-on pas d’annotation dans `fn premier(s: &str) -> &str` ?
- [ ] Parce que les lifetimes sont interdites ici
- [x] Grâce aux **règles d’élision** : la sortie est liée à l’unique entrée
- [ ] Parce que `&str` est `'static`
- [ ] Parce que la fonction ne compile pas
> Avec une seule référence en entrée, l’élision lie automatiquement la sortie à cette entrée. Le compilateur écrit `'a` pour toi.
:::

::: quiz Quiz 4
Renvoyer `&String` vers une variable locale créée dans la fonction :
- [ ] Fonctionne toujours
- [x] Est refusé : la locale meurt en fin de fonction ; renvoyer une valeur possédée (`String`)
- [ ] Nécessite `unsafe`
- [ ] Nécessite `Box`
> La référence pendouillerait. Solution idiomatique : renvoyer la **valeur possédée** (`String`), transférant l’ownership à l’appelant.
:::

::: exo Quiz 5
Pourquoi une struct qui contient un champ `&str` doit-elle porter une durée de vie, ex. `struct S<'a> { x: &'a str }` ?
*Indice : La struct peut-elle vivre plus longtemps que ce qu’elle référence ?*
?? Voir la correction
Parce que la struct **emprunte** une donnée qu’elle ne possède pas. La lifetime `'a` exprime que l’instance de la struct ne peut pas **survivre** à la chaîne référencée par `x` ; sinon `x` pointerait vers de la mémoire libérée.

Le paramètre `'a` lie la durée de vie de l’instance à celle de la donnée empruntée. Le compilateur refusera toute utilisation de la struct après la disparition de la donnée. C’est la même garantie « pas de dangling » appliquée aux champs.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/rust/Index Rust|Index Rust]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/rust/md/13-m11-generiques-traits-et-trait-bounds|Module 11 — Génériques, traits & trait bounds ★]]
- **Suivant** : [[Cours/rust/md/15-m13-closures-et-iterators|Module 13 — Closures & iterators ★]]
- **Antisèche** : [[Cours/rust/md/aide|Antisèche Rust]]
- **Mémoire : Rust et C** : [[Cours/rust/md/04-m05-ownership-la-possession|Module 5 — Ownership (la possession) ★]] · [[Cours/rust/md/06-m06-borrowing-references-et-le-borrow-checke|Module 6 — Borrowing, références & le borrow checker ★]] · [[Cours/rust/md/16-m14-smart-pointers-box-rc-refcell|Module 14 — Smart pointers : Box, Rc, RefCell]] · [[Cours/langage-c/md/1-premiers-programmes|Module 1 — Premiers programmes, types et opérateurs]] · [[Cours/langage-c/md/2-entrees-sorties|Module 2 — Entrées/sorties console : printf, scanf, fgets]]
