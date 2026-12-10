---
title: Module 11 — Défis : katas et problèmes façon Advent of Code
subtitle: Dix katas courts pour automatiser les réflexes, puis quatre problèmes en deux parties à résoudre en style fonctionnel, avec données, réponses et solutions commentées.
domains: DATA, BIG DATA, IA
tags: exercices, katas, défis, Advent of Code, problèmes, entraînement, itérateurs, fold, try_fold, successors, HashSet, HashMap, simulation, machine à états, parsing
niveau: Intermédiaire
duree: 120 min
objectifs: Automatiser les **réflexes** du style fonctionnel (choisir le bon adaptateur, le bon consommateur, le bon accumulateur) sur des **katas** de quelques lignes ; résoudre des **problèmes en deux parties** comme dans Advent of Code : parser l'entrée, écrire des fonctions pures, réutiliser la partie 1 pour la partie 2.
---

## Mode d'emploi

- Les **katas** se résolvent en 1 à 5 lignes. Vise d'abord une solution qui marche, puis une solution **sans `mut`**.
- Les **problèmes** ont deux parties : la seconde modifie la règle et oblige souvent à **réorganiser** la première.
  C'est là que des fonctions petites et pures paient.
- Chaque problème donne l'entrée et la réponse attendue : écris ta solution, compare, puis ouvre la correction.

::: tip La méthode « Advent of Code »
1. **Parser** l'entrée dans un type adapté (module 3 et 7) : on ne raisonne plus sur du texte.
2. Écrire une fonction **pure** par règle de l'énoncé.
3. Assembler avec des itérateurs ; tester sur l'exemple avant les vraies données.
:::

## 1. Dix katas

::: exo Kata 1 — Somme des chiffres
`somme_chiffres(9045) == 18`. Une seule expression, sans boucle.
?? Voir la solution
```rust
fn somme_chiffres(n: u64) -> u32 {
    n.to_string().chars().filter_map(|c| c.to_digit(10)).sum()
}

fn main() { println!("{}", somme_chiffres(9045)); }   // 18
```
Variante purement arithmétique : `iter::successors(Some(n), |&x| (x >= 10).then(|| x / 10)).map(|x| x % 10).sum()`.
:::

::: exo Kata 2 — Inverser l'ordre des mots
`"le chat dort"` → `"dort chat le"`.
?? Voir la solution
```rust
fn inverser(s: &str) -> String {
    s.split_whitespace().rev().collect::<Vec<_>>().join(" ")
}

fn main() { println!("{}", inverser("le chat dort")); }   // dort chat le
```
:::

::: exo Kata 3 — Compression par plages
`"aaabccdddd"` → `"a3b1c2d4"` (le RLE du module 8, en chaîne).
?? Voir la solution
```rust
fn compresser(s: &str) -> String {
    s.chars()
        .fold(Vec::<(char, usize)>::new(), |mut acc, c| {
            match acc.last_mut() {
                Some((d, n)) if *d == c => *n += 1,
                _ => acc.push((c, 1)),
            }
            acc
        })
        .iter()
        .map(|(c, n)| format!("{c}{n}"))
        .collect()
}

fn main() { println!("{}", compresser("aaabccdddd")); }   // a3b1c2d4
```
:::

::: exo Kata 4 — Anagrammes
`sont_anagrammes("Chien", "niche") == true` (sans tenir compte de la casse).
?? Voir la solution
```rust
fn signature(s: &str) -> Vec<char> {
    let mut v: Vec<char> = s.to_lowercase().chars().filter(|c| c.is_alphabetic()).collect();
    v.sort_unstable();
    v
}

fn sont_anagrammes(a: &str, b: &str) -> bool { signature(a) == signature(b) }

fn main() { println!("{} {}", sont_anagrammes("Chien", "niche"), sont_anagrammes("rust", "trust")); }   // true false
```
La « signature » triée sert aussi de **clé** pour regrouper tous les anagrammes d'une liste dans un `HashMap`.
:::

::: exo Kata 5 — Transposer une matrice
`[[1, 2, 3], [4, 5, 6]]` → `[[1, 4], [2, 5], [3, 6]]`.
?? Voir la solution
```rust
fn transposer(m: &[Vec<i32>]) -> Vec<Vec<i32>> {
    let colonnes = m.first().map_or(0, Vec::len);
    (0..colonnes).map(|j| m.iter().map(|ligne| ligne[j]).collect()).collect()
}

fn main() { println!("{:?}", transposer(&[vec![1, 2, 3], vec![4, 5, 6]])); }   // [[1, 4], [2, 5], [3, 6]]
```
:::

::: exo Kata 6 — Premier caractère non répété
`"programmation"` → `Some('p')` ; `"aabb"` → `None`.
?? Voir la solution
```rust
use std::collections::HashMap;

fn premier_unique(s: &str) -> Option<char> {
    let freq = s.chars().fold(HashMap::new(), |mut m, c| { *m.entry(c).or_insert(0) += 1; m });
    s.chars().find(|c| freq[c] == 1)
}

fn main() { println!("{:?} {:?}", premier_unique("programmation"), premier_unique("aabb")); }   // Some('p') None
```
Deux passes : compter, puis chercher **dans l'ordre d'origine** (l'ordre d'un `HashMap` n'est pas garanti).
:::

::: exo Kata 7 — Parenthèses équilibrées
`"(a[b]{c})"` → `true`, `"(]"` → `false`, `"(("` → `false`. Indice : `try_fold` avec une pile, qui s'arrête au
premier caractère fautif.
?? Voir la solution
```rust
fn equilibre(s: &str) -> bool {
    s.chars()
        .try_fold(Vec::new(), |mut pile, c| {
            match c {
                '(' | '[' | '{' => pile.push(c),
                ')' | ']' | '}' => {
                    let attendu = match c { ')' => '(', ']' => '[', _ => '{' };
                    if pile.pop() != Some(attendu) { return None; }   // court-circuit
                }
                _ => {}
            }
            Some(pile)
        })
        .is_some_and(|pile| pile.is_empty())                          // tout a été refermé
}

fn main() { println!("{} {} {}", equilibre("(a[b]{c})"), equilibre("(]"), equilibre("((")); }   // true false false
```
`try_fold` est un `fold` qui **s'arrête** dès que la closure renvoie `None` (ou `Err`) : le « rail des erreurs »
du module 3 appliqué à un repli.
:::

::: exo Kata 8 — Mots distincts
Nombre de mots distincts d'un texte, sans tenir compte de la casse ni de la ponctuation :
`"Le chat. le CHIEN, le chat !"` → 3.
?? Voir la solution
```rust
use std::collections::HashSet;

fn distincts(s: &str) -> usize {
    s.split(|c: char| !c.is_alphabetic())
        .filter(|m| !m.is_empty())
        .map(str::to_lowercase)
        .collect::<HashSet<_>>()
        .len()
}

fn main() { println!("{}", distincts("Le chat. le CHIEN, le chat !")); }   // 3
```
:::

::: exo Kata 9 — FizzBuzz fonctionnel
De 1 à 15 : « Fizz » pour les multiples de 3, « Buzz » de 5, « FizzBuzz » des deux, sinon le nombre. Avec un `match`
sur un tuple.
?? Voir la solution
```rust
fn main() {
    let lignes: Vec<String> = (1..=15)
        .map(|n| match (n % 3, n % 5) {
            (0, 0) => "FizzBuzz".to_string(),
            (0, _) => "Fizz".to_string(),
            (_, 0) => "Buzz".to_string(),
            _ => n.to_string(),
        })
        .collect();
    println!("{}", lignes.join(" "));   // 1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz
}
```
:::

::: exo Kata 10 — Deuxième plus grande valeur
Sans trier : `[4, 9, 2, 9, 7]` → `Some(7)` (valeurs distinctes) ; `[5, 5]` → `None`.
?? Voir la solution
```rust
fn deuxieme(v: &[i32]) -> Option<i32> {
    v.iter()
        .fold((None, None), |(premier, second): (Option<i32>, Option<i32>), &x| match premier {
            None => (Some(x), second),
            Some(p) if x > p => (Some(x), Some(p)),
            Some(p) if x < p && second.map_or(true, |s| x > s) => (premier, Some(x)),
            _ => (premier, second),
        })
        .1
}

fn main() { println!("{:?} {:?}", deuxieme(&[4, 9, 2, 9, 7]), deuxieme(&[5, 5])); }   // Some(7) None
```
Une seule passe, \( O(n) \), et l'état complet tient dans l'accumulateur `(premier, second)`.
:::

## 2. Problème A — Les sacs de randonnée

Un groupe prépare une randonnée. L'entrée liste le poids (en grammes) des objets de chaque sac ; les sacs sont
séparés par une ligne vide.

```text
4200
1300
2500

8000

1200
3400
2100
900

5600
3100

7000
```

- **Partie 1** : quel est le poids du sac le plus lourd ? (réponse : **8700**)
- **Partie 2** : pour équilibrer, on répartit le matériel commun entre les **trois** sacs les plus lourds. Quel est
  leur poids total ? (réponse : **24700**)

::: exo Solution du problème A
Écris `poids_des_sacs(entree: &str) -> Vec<u32>`, puis les deux parties en une ligne chacune.
?? Voir la solution
```rust
fn poids_des_sacs(entree: &str) -> Vec<u32> {
    entree
        .split("\n\n")                                                    // un bloc par sac
        .map(|sac| sac.lines().filter_map(|l| l.trim().parse::<u32>().ok()).sum())
        .collect()
}

fn main() {
    let entree = "4200\n1300\n2500\n\n8000\n\n1200\n3400\n2100\n900\n\n5600\n3100\n\n7000";
    let mut sacs = poids_des_sacs(entree);
    println!("partie 1 : {:?}", sacs.iter().max());            // partie 1 : Some(8700)
    sacs.sort_unstable_by(|a, b| b.cmp(a));                     // décroissant
    println!("partie 2 : {}", sacs.iter().take(3).sum::<u32>()); // partie 2 : 24700
}
```
La partie 2 réutilise le même parsing : seul le consommateur change (`max` → tri + `take(3)` + `sum`). Sur un
fichier Windows, les fins de ligne sont `\r\n` : normalise d'abord avec `entree.replace("\r\n", "\n")`.
:::

## 3. Problème B — Les relevés de capteurs

Chaque ligne est une série de mesures d'un capteur. Une série est **fiable** si elle est strictement croissante ou
strictement décroissante, et si deux mesures voisines diffèrent de **1 à 3** (inclus).

```text
10 12 13 15 18
20 19 17 16 12
5 6 6 7 8
3 4 2 1 5
40 41 42 44 47
9 8 9 10 11
1 5 6 7 8
```

- **Partie 1** : combien de séries sont fiables ? (réponse : **2**)
- **Partie 2** : un filtre peut supprimer **une** mesure aberrante par série. Une série est fiable si elle l'est
  telle quelle ou après suppression d'une seule mesure. Combien de séries sont alors fiables ? (réponse : **6**)

::: exo Solution du problème B
Écris `fn fiable(s: &[i32]) -> bool`, puis `fn fiable_avec_filtre(s: &[i32]) -> bool` en réutilisant la première.
?? Voir la solution
```rust
fn fiable(s: &[i32]) -> bool {
    let ecarts: Vec<i32> = s.windows(2).map(|w| w[1] - w[0]).collect();
    ecarts.iter().all(|d| (1..=3).contains(d)) || ecarts.iter().all(|d| (-3..=-1).contains(d))
}

fn fiable_avec_filtre(s: &[i32]) -> bool {
    fiable(s) || (0..s.len()).any(|i| {
        let sans_i: Vec<i32> = s.iter().enumerate().filter(|&(j, _)| j != i).map(|(_, &x)| x).collect();
        fiable(&sans_i)
    })
}

fn main() {
    let entree = "10 12 13 15 18\n20 19 17 16 12\n5 6 6 7 8\n3 4 2 1 5\n40 41 42 44 47\n9 8 9 10 11\n1 5 6 7 8";
    let series: Vec<Vec<i32>> = entree
        .lines()
        .map(|l| l.split_whitespace().map(|x| x.parse().unwrap()).collect())
        .collect();
    println!("partie 1 : {}", series.iter().filter(|s| fiable(s)).count());              // partie 1 : 2
    println!("partie 2 : {}", series.iter().filter(|s| fiable_avec_filtre(s)).count());  // partie 2 : 6
}
```
La partie 2 essaie toutes les suppressions possibles : \( O(n^2) \) par série, largement suffisant ici. `any`
s'arrête à la première suppression qui marche. Seule `3 4 2 1 5` reste non fiable : aucune suppression unique ne la
rend monotone.
:::

## 4. Problème C — Le robot sur la grille

Un robot part de la case `(0, 0)` et suit des instructions : une direction (`R` droite, `L` gauche, `U` haut,
`D` bas) et un nombre de pas, case par case.

```text
R4 U3 L6 D5 R2 U2 R5
```

- **Partie 1** : où le robot s'arrête-t-il ? Répondre par la **distance de Manhattan** \( |x| + |y| \) entre ce point et l'origine.
  (réponse : **5**)
- **Partie 2** : quelle est la **première case visitée deux fois** ? (réponse : **(0, 0)**, l'origine elle-même)
  Et combien de cases **distinctes** le robot a-t-il visitées, départ compris ? (réponse : **23**)

::: exo Solution du problème C
Transforme les instructions en un itérateur de **pas unitaires** (`flat_map`), puis en positions successives (`scan`).
?? Voir la solution
```rust
use std::collections::HashSet;

fn pas(instructions: &str) -> impl Iterator<Item = (i32, i32)> + '_ {
    instructions.split_whitespace().flat_map(|ins| {
        let (dir, n) = ins.split_at(1);
        let delta = match dir { "R" => (1, 0), "L" => (-1, 0), "U" => (0, 1), _ => (0, -1) };
        std::iter::repeat_n(delta, n.parse().unwrap())          // R4 → 4 pas (1, 0)
    })
}

fn positions(instructions: &str) -> impl Iterator<Item = (i32, i32)> + '_ {
    std::iter::once((0, 0)).chain(pas(instructions).scan((0, 0), |p, (dx, dy)| {
        *p = (p.0 + dx, p.1 + dy);
        Some(*p)
    }))
}

fn main() {
    let ins = "R4 U3 L6 D5 R2 U2 R5";
    let fin = positions(ins).last().unwrap();
    println!("partie 1 : {}", fin.0.abs() + fin.1.abs());                       // partie 1 : 5

    let mut vues = HashSet::new();
    let premier_doublon = positions(ins).find(|p| !vues.insert(*p));             // insert renvoie false si déjà vu
    let distinctes = positions(ins).collect::<HashSet<_>>().len();
    println!("partie 2 : {premier_doublon:?}, {distinctes} cases distinctes");   // partie 2 : Some((0, 0)), 23 cases distinctes
}
```
`positions` est un itérateur **paresseux** qu'on recrée à volonté (une fonction qui le renvoie) ; chaque partie
choisit son consommateur (`last`, `find`, `collect`). `find` avec un `HashSet` capturé est le motif classique de la
détection de répétition.
:::

## 5. Problème D — Le mini-processeur

Un processeur jouet a un accumulateur (initialement 0) et trois instructions :
`ajoute n` (ajoute n à l'accumulateur, puis passe à la suivante), `saute n` (saute de n instructions, négatif
possible), `rien n` (ne fait rien et passe à la suivante). Le programme se **termine** quand on tente d'exécuter
l'instruction située juste après la dernière.

```text
rien +0
ajoute +4
saute +3
ajoute -2
saute -4
ajoute +10
saute -3
ajoute +100
ajoute +1
```

- **Partie 1** : ce programme boucle à l'infini. Quelle est la valeur de l'accumulateur **juste avant** qu'une
  instruction soit exécutée pour la deuxième fois ? (réponse : **12**)
- **Partie 2** : exactement **une** instruction est corrompue : un `saute` qui devrait être un `rien`, ou
  l'inverse. Trouve-la, corrige-la, et donne l'accumulateur à la fin du programme réparé. (réponse : **115**)

::: exo Solution du problème D
Modélise l'état `(pc, acc)`, une fonction **pure** `etape`, et laisse `iter::successors` dérouler l'exécution.
?? Voir la solution
```rust
use std::collections::HashSet;
use std::iter;

#[derive(Debug, Clone, Copy, PartialEq)]
enum Instr { Ajoute(i64), Saute(i64), Rien(i64) }

fn parser(entree: &str) -> Vec<Instr> {
    entree.lines().map(|l| {
        let (op, n) = l.split_once(' ').unwrap();
        let n: i64 = n.parse().unwrap();                // "+4" et "-3" se parsent directement
        match op { "ajoute" => Instr::Ajoute(n), "saute" => Instr::Saute(n), _ => Instr::Rien(n) }
    }).collect()
}

// Une étape d'exécution : fonction pure (état → état)
fn etape(prog: &[Instr], (pc, acc): (usize, i64)) -> (usize, i64) {
    match prog[pc] {
        Instr::Ajoute(n) => (pc + 1, acc + n),
        Instr::Saute(n) => ((pc as i64 + n) as usize, acc),
        Instr::Rien(_) => (pc + 1, acc),
    }
}

// Ok(acc) si le programme se termine, Err(acc) s'il boucle
fn executer(prog: &[Instr]) -> Result<i64, i64> {
    let mut vus = HashSet::new();
    iter::successors(Some((0usize, 0i64)), |&e| (e.0 < prog.len()).then(|| etape(prog, e)))
        .find_map(|(pc, acc)| {
            if pc >= prog.len() { Some(Ok(acc)) }          // fin normale
            else if !vus.insert(pc) { Some(Err(acc)) }     // déjà exécutée : boucle
            else { None }
        })
        .unwrap()
}

fn reparer(prog: &[Instr]) -> Option<i64> {
    (0..prog.len()).find_map(|i| {
        let corrigee = match prog[i] {
            Instr::Saute(n) => Instr::Rien(n),
            Instr::Rien(n) => Instr::Saute(n),
            Instr::Ajoute(_) => return None,                 // rien à essayer ici
        };
        let mut p = prog.to_vec();
        p[i] = corrigee;
        executer(&p).ok()
    })
}

fn main() {
    let prog = parser("rien +0\najoute +4\nsaute +3\najoute -2\nsaute -4\najoute +10\nsaute -3\najoute +100\najoute +1");
    println!("partie 1 : {:?}", executer(&prog));   // partie 1 : Err(12)
    println!("partie 2 : {:?}", reparer(&prog));    // partie 2 : Some(115)
}
```
L'exécution complète est un **itérateur d'états** : on peut la tronquer, l'inspecter, la rejouer. La partie 2 ne
modifie pas le programme d'origine : elle essaie des **copies** corrigées (immutabilité) et `find_map` s'arrête à la
première qui se termine. On reconnaît la machine à états de l'exercice B de l'examen.
:::

::: tip Pour continuer
[Advent of Code](https://adventofcode.com/) publie chaque année, du 1er au 25 décembre, un problème par jour dans ce
format, et les archives de toutes les années restent accessibles. [Exercism](https://exercism.org/tracks/rust)
propose plus de 100 exercices Rust avec relecture par des mentors. Astuce : résous chaque problème deux fois, une
fois « comme ça vient », une fois en style fonctionnel, et compare.
:::

## 6. Synthèse

::: goal À retenir absolument
- Parser l'entrée en **types** d'abord ; une fonction **pure** par règle ; les parties 1 et 2 ne diffèrent souvent
  que par le **consommateur** final.
- Réflexes : `windows` pour les voisins, `flat_map` pour déplier, `scan` pour les positions, `try_fold` pour un
  repli qui peut échouer, `find` + `HashSet` capturé pour détecter une répétition, `successors` pour une simulation.
- Une simulation = un **itérateur d'états** produit par une fonction `état → état`.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/prog-fonctionnelle/Index Programmation fonctionnelle|Index Programmation fonctionnelle]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/prog-fonctionnelle/md/10-pf-python|Module 10 — Compagnon : la programmation fonctionnelle en Python]]
- **Suivant** : [[Cours/prog-fonctionnelle/md/12-foncteurs-monades|Module 12 — Foncteurs, applicatifs et monades : le motif commun]]
- **Antisèche** : [[Cours/prog-fonctionnelle/md/aide|Antisèche Programmation fonctionnelle]]
- **Algorithmique** : [[Cours/algo/md/0-complexite-structures-tris|Complexité, structures de données, tris et recherche]] · [[Cours/algo/md/1-arbres-graphes-dp|Arbres, tas, graphes, récursivité et programmation dynamique]]
