---
title: Architecture des ordinateurs — von Neumann, jeux d'instructions et assembleur
subtitle: Le modèle qui organise tous les ordinateurs depuis 1945, la frontière matériel/logiciel qu'est le jeu d'instructions, et les premiers pas en assembleur.
domains: DATA, IA
tags: architecture des ordinateurs, von Neumann, Harvard, programme enregistré, goulot de von Neumann, bus d'adresses, bus de données, bus de contrôle, jeu d'instructions, ISA, CISC, RISC, x86-64, ARM, AArch64, RISC-V, assembleur, registres, mov, add, cmp, jmp, pile, call, ret, convention d'appel, compilateur, godbolt
niveau: Intermédiaire
duree: 75 min
objectifs: Décrire l'architecture de von Neumann (programme enregistré) et la comparer à l'architecture Harvard ; expliquer le rôle des bus d'adresses, de données et de contrôle ; définir un jeu d'instructions et comparer CISC (x86-64) et RISC (ARM, RISC-V) ; lire et écrire un petit programme en assembleur (registres, mov, add, cmp, sauts, pile, appels de fonction) ; relier code de haut niveau et code machine.
---

::: goal Prérequis
- [[Cours/architecture-ordinateurs/md/0-transistors-portes-nombres|Module 1]] : portes, registres, horloge, représentation des nombres.
- Lire un peu de C ou de Rust aide (voir [[Cours/langage-c/Index Langage C|Langage C]]).
:::

## 1. L'architecture de von Neumann

En 1945, le *First Draft of a Report on the EDVAC* (John von Neumann, à partir des travaux d'Eckert et Mauchly) décrit l'idée qui fonde tous les ordinateurs actuels : le **programme enregistré**. Les **instructions** sont des nombres rangés dans la **même mémoire** que les **données**. On change de programme en changeant le contenu de la mémoire, sans recâbler la machine (ce qu'il fallait faire sur l'ENIAC).

```text
              ┌──────────────── Processeur (CPU) ────────────────┐
              │  Unité de contrôle        UAL (calculs)          │
              │  (compteur ordinal PC,    Registres (R0…Rn,      │
              │   registre d'instruction)  indicateurs)           │
              └───────────────┬─────────────────┬────────────────┘
                    bus d'adresses  bus de données  bus de contrôle
              ┌───────────────┴─────────────────┴────────────────┐
              │ Mémoire : instructions ET données (mêmes adresses)│
              └───────────────┬──────────────────────────────────┘
                              │
                  Entrées / sorties (disques, réseau, écran)
```

| Bus | Transporte | Sens |
| --- | --- | --- |
| **adresses** | l'adresse de la case mémoire ou du périphérique visé | processeur → mémoire ; sa **largeur** fixe l'espace adressable (32 bits → 4 Gio) |
| **données** | la valeur lue ou écrite | bidirectionnel ; sa largeur fixe la quantité transférée par cycle |
| **contrôle** | lecture ou écriture, horloge, interruptions, prêt/occupé | signaux de synchronisation |

Le processeur répète indéfiniment le cycle **chercher → décoder → exécuter** : lire l'instruction à l'adresse du **compteur ordinal** (PC), la décoder, l'exécuter, passer à la suivante (ou sauter ailleurs). Le cours Processeur détaille ce cycle et ses accélérations.

### Le goulot de von Neumann

Instructions et données passent par le **même** chemin vers une mémoire **bien plus lente** que le processeur : c'est le **goulot de von Neumann** (expression de John Backus, 1977). Toute l'architecture moderne cherche à le contourner : **caches**, préchargement, bus plus larges, calcul vectoriel, et même le calcul **en mémoire**.

### Harvard

L'architecture **Harvard** sépare physiquement la mémoire des instructions et celle des données : on peut lire une instruction et une donnée **en même temps**. On la trouve dans les microcontrôleurs (AVR d'Arduino : programme en flash, données en SRAM) et les processeurs de signal (DSP). Les processeurs généralistes sont **Harvard modifiés** : une seule mémoire principale (von Neumann), mais des caches L1 **séparés** pour les instructions et les données.

### Un processeur jouet

Pour rendre concret le programme enregistré, voici un mini-processeur : instructions et données vivent dans la même liste `memoire`, et la boucle principale est le cycle chercher-décoder-exécuter.

```python
def executer(memoire, max_cycles=1_000):
    """Mini-processeur à 2 registres (A, B). Instructions et données partagent la même mémoire."""
    reg = {"A": 0, "B": 0}
    pc, cycles = 0, 0
    while cycles < max_cycles:
        op, *args = memoire[pc]                       # CHERCHER puis DÉCODER
        pc += 1
        cycles += 1
        if op == "LOAD":   reg[args[0]] = memoire[args[1]]          # registre ← mémoire[adresse]
        elif op == "STORE": memoire[args[1]] = reg[args[0]]         # mémoire[adresse] ← registre
        elif op == "ADD":  reg[args[0]] += reg[args[1]]
        elif op == "ADDI": reg[args[0]] += args[1]
        elif op == "JLE":                                           # saut si A <= mémoire[adresse]
            if reg["A"] <= memoire[args[0]]:
                pc = args[1]
        elif op == "JMP":  pc = args[0]
        elif op == "HALT": return reg, cycles
    raise RuntimeError("trop de cycles")

# Somme de 1 à N. Adresses 0 à 8 : le programme ; adresses 9 à 11 : les données
memoire = [
    ("LOAD", "A", 10),       # 0 : A ← i
    ("JLE", 9, 3),           # 1 : si i <= N, aller à l'adresse 3
    ("HALT",),               # 2 : sinon, fin
    ("LOAD", "B", 11),       # 3 : B ← s
    ("ADD", "B", "A"),       # 4 : B ← s + i
    ("STORE", "B", 11),      # 5 : s ← B
    ("ADDI", "A", 1),        # 6 : A ← i + 1
    ("STORE", "A", 10),      # 7 : i ← A
    ("JMP", 0),              # 8 : recommencer
    10, 1, 0,                # 9 : N = 10 ; 10 : i = 1 ; 11 : s = 0
]
reg, cycles = executer(memoire)
print("somme =", memoire[11], "en", cycles, "cycles")      # 55
```

Écrire ce programme oblige à calculer chaque adresse à la main : ajouter une instruction au milieu décale tout (les sauts vers 3 et 0, les données en 9, 10, 11). C'est exactement ce que faisaient les premiers programmeurs… et ce que l'**assembleur** automatise grâce aux **étiquettes**. Remarque aussi qu'une instruction `STORE` mal adressée pourrait écraser le **programme** lui-même : c'est la contrepartie du programme enregistré, exploitée par certaines attaques (d'où les protections modernes qui interdisent d'exécuter des données, bit NX).

## 2. Le jeu d'instructions (ISA)

Le **jeu d'instructions** (*Instruction Set Architecture*) est le **contrat** entre le matériel et le logiciel : la liste des instructions, des registres, des modes d'adressage et du format binaire. Deux processeurs très différents (un Intel et un AMD) qui respectent la même ISA (x86-64) exécutent les mêmes programmes. Un binaire compilé pour x86-64 ne tourne **pas** directement sur un processeur ARM : il faut le recompiler, ou le **traduire** (Rosetta 2 sur les Mac Apple Silicon, Prism sur Windows ARM).

| | **CISC** (*Complex Instruction Set*) | **RISC** (*Reduced Instruction Set*) |
| --- | --- | --- |
| Philosophie | instructions riches, certaines font beaucoup de travail | instructions simples, rapides, régulières |
| Taille des instructions | variable (1 à 15 octets en x86-64) | fixe (4 octets en ARM64 et RV64, hors extension compressée) |
| Accès mémoire | une opération arithmétique peut lire la mémoire | seules `load` et `store` accèdent à la mémoire (architecture *load/store*) |
| Registres généraux | 16 en x86-64 | 31 en AArch64, 32 en RISC-V |
| Exemples | **x86-64** (Intel, AMD : PC, serveurs) | **ARM** (smartphones, Apple Silicon, serveurs Graviton), **RISC-V** (ouvert et libre de droits), MIPS |

La distinction s'est estompée : depuis le Pentium Pro (1995), les processeurs x86 **traduisent** en interne les instructions CISC en micro-opérations de type RISC. La vraie différence actuelle tient surtout à l'**efficacité énergétique**, aux licences (ARM est sous licence, RISC-V est une norme ouverte que chacun peut implémenter) et à l'**écosystème** logiciel.

## 3. Premiers pas en assembleur

L'**assembleur** est la forme lisible du code machine : une instruction par ligne, des noms mnémotechniques, des **étiquettes** à la place des adresses. Prenons une fonction C simple :

```c
int somme(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s += i;
    return s;
}
```

### En x86-64 (syntaxe Intel)

```text
; Convention System V (Linux, macOS) : 1er argument dans edi, valeur de retour dans eax
somme:
    xor   eax, eax          ; s = 0          (xor d'un registre avec lui-même : idiome pour mettre à zéro)
    mov   ecx, 1            ; i = 1
.boucle:
    cmp   ecx, edi          ; compare i et n : positionne les indicateurs
    jg    .fin              ; si i > n (comparaison signée), sauter à .fin
    add   eax, ecx          ; s += i
    inc   ecx               ; i++
    jmp   .boucle           ; recommencer
.fin:
    ret                     ; revenir à l'appelant (résultat dans eax)
```

### En RISC-V

```text
# Convention RISC-V : arguments dans a0, a1…, valeur de retour dans a0
somme:
    li    t0, 0             # s = 0           (t0, t1 : registres temporaires)
    li    t1, 1             # i = 1
boucle:
    bgt   t1, a0, fin       # si i > n, sauter à fin  (pseudo-instruction pour : blt a0, t1, fin)
    add   t0, t0, t1        # s = s + i       (trois opérandes : destination, source 1, source 2)
    addi  t1, t1, 1         # i = i + 1
    j     boucle
fin:
    mv    a0, t0            # valeur de retour
    ret
```

| Notion | x86-64 | RISC-V |
| --- | --- | --- |
| copier | `mov rax, rbx` | `mv a0, a1` (alias de `addi a0, a1, 0`) |
| additionner | `add rax, rbx` (2 opérandes : `rax += rbx`) | `add a0, a1, a2` (3 opérandes) |
| lire la mémoire | `mov rax, [rbx + 8]` | `ld a0, 8(a1)` |
| comparer et sauter | `cmp` puis `jg`, `je`, `jl` (indicateurs) | `beq`, `bne`, `blt` (comparaison intégrée au saut) |
| appeler / revenir | `call f` / `ret` | `jal ra, f` (ou `call f`) / `ret` |

### La pile et les appels de fonction

La **pile** (*stack*) est une zone mémoire gérée en LIFO, dont le sommet est pointé par un registre (`rsp` en x86-64, `sp` en RISC-V). Elle sert à :

- conserver l'**adresse de retour** : `call f` empile l'adresse de l'instruction suivante puis saute à `f` ; `ret` dépile cette adresse et y saute ;
- sauvegarder les **registres** que la fonction doit préserver ;
- stocker les **variables locales** et les arguments supplémentaires.

```text
Adresses hautes
 ┌──────────────────────┐
 │ cadre de main()      │
 ├──────────────────────┤
 │ adresse de retour    │ ← empilée par « call somme »
 │ ancien rbp (sauvé)   │
 │ variables locales    │ ← cadre (frame) de somme()
 └──────────────────────┘ ← rsp : sommet de pile (la pile grandit vers les adresses BASSES)
```

Une **convention d'appel** (ABI) fixe qui range quoi où : registres d'arguments, registre de retour, registres à préserver. Grâce à elle, du code C, Rust ou Fortran compilé séparément peut s'appeler mutuellement : c'est ainsi que NumPy appelle des bibliothèques BLAS écrites en Fortran ou en assembleur.

Les bugs mémoire classiques s'expliquent ici : une récursion infinie épuise la pile (**stack overflow**) ; écrire au-delà d'un tableau local peut écraser l'**adresse de retour** et détourner l'exécution (**dépassement de tampon**), d'où les protections (canaris, ASLR, pile non exécutable) et l'intérêt des langages sûrs comme Rust.

::: tip Voir ce que produit le compilateur
Le site **Compiler Explorer** (godbolt.org) affiche en direct l'assembleur généré pour du C, du C++ ou du Rust, pour x86-64, ARM ou RISC-V, avec différents niveaux d'optimisation. Avec `-O2`, la boucle `somme` ci-dessus est souvent remplacée par la formule \(n(n+1)/2\) : le compilateur a reconnu la série arithmétique. En Python, le module `dis` montre le **bytecode** de la machine virtuelle CPython, une autre ISA, logicielle celle-là.
:::

```python
import dis

def somme(n):
    s = 0
    for i in range(1, n + 1):
        s += i
    return s

instructions = [ins.opname for ins in dis.get_instructions(somme)]
print(len(instructions), "instructions de bytecode, dont :", sorted(set(instructions))[:6], "…")
```

::: quiz Quiz 2.1 — Von Neumann
Quelle est l'idée centrale de l'architecture de von Neumann ?

- [ ] Séparer physiquement la mémoire des programmes et celle des données
- [x] Ranger le programme sous forme de nombres dans la même mémoire que les données, pour qu'on puisse le charger et le modifier comme une donnée
- [ ] Utiliser des transistors plutôt que des relais
- [ ] Calculer en base 10
  > C'est le **programme enregistré**. La séparation physique est la caractéristique de l'architecture **Harvard**. Le goulot de von Neumann découle de ce partage : instructions et données empruntent le même chemin vers la mémoire.
:::

::: quiz Quiz 2.2 — ISA
Pourquoi un binaire compilé pour un PC x86-64 ne s'exécute-t-il pas tel quel sur un Mac à puce Apple M ?

- [ ] Parce que macOS l'interdit
- [x] Parce que la puce Apple implémente le jeu d'instructions ARM64 : les octets du binaire x86-64 n'y ont pas le même sens ; il faut recompiler ou traduire (Rosetta 2)
- [ ] Parce que la puce Apple n'a pas de registres
- [ ] Parce que les Mac utilisent des flottants différents
  > L'ISA est le contrat entre logiciel et matériel. Rosetta 2 traduit le code x86-64 en code ARM64, principalement à l'installation ; les applications recompilées nativement (« universelles ») sont plus rapides et plus efficaces.
:::

::: quiz Quiz 2.3 — Pile
Que fait l'instruction `ret` en x86-64 ?

- [ ] Elle remet tous les registres à zéro
- [ ] Elle termine le programme
- [x] Elle dépile l'adresse de retour (empilée par `call`) et poursuit l'exécution à cette adresse
- [ ] Elle renvoie la valeur du registre `rbx`
  > `call` = empiler l'adresse suivante + sauter ; `ret` = dépiler + sauter. La valeur de retour, elle, est placée par convention dans `rax`/`eax` **avant** le `ret`. Si la pile a été corrompue (dépassement de tampon), `ret` saute à une adresse choisie par l'attaquant.
:::

::: exo Exercice 2 — Lire et traduire de l'assembleur
Que calcule cette fonction x86-64 (convention System V : arguments dans `edi` et `esi`, retour dans `eax`) ? Traduis-la en Python, puis en RISC-V.

```text
mystere:
    mov   eax, edi
.boucle:
    test  esi, esi          ; esi == 0 ?
    je    .fin
    mov   edx, esi
    ; (on suppose eax et esi positifs)
    xor   edx, edx
    div   esi               ; divise edx:eax par esi → quotient dans eax, reste dans edx
    mov   eax, esi
    mov   esi, edx
    jmp   .boucle
.fin:
    ret
```
?? Voir la solution
À chaque tour, la paire \((a, b)\) devient \((b, a \bmod b)\), jusqu'à ce que \(b = 0\) : c'est l'**algorithme d'Euclide**, qui calcule le **PGCD** de ses deux arguments. (La ligne `mov edx, esi` est inutile, puisqu'`edx` est aussitôt remis à zéro par `xor edx, edx` : le genre de code mort qu'un compilateur supprime.)

```python
def mystere(a, b):
    while b != 0:
        a, b = b, a % b
    return a

print(mystere(84, 36), mystere(17, 5), mystere(10, 0))   # 12 1 10
```

```text
# RISC-V : a0 = a, a1 = b ; résultat dans a0 (extension M pour remu)
mystere:
boucle:
    beqz  a1, fin           # si b == 0 : fin
    remu  t0, a0, a1        # t0 = a mod b (division non signée)
    mv    a0, a1            # a = b
    mv    a1, t0            # b = reste
    j     boucle
fin:
    ret
```

Remarques : l'instruction `div` de x86-64 divise le nombre de 64 bits `edx:eax` par l'opérande ; il faut donc mettre `edx` à zéro avant, sinon le résultat est faux (ou le processeur lève une exception de dépassement). RISC-V fournit directement le reste avec `remu`, et n'utilise pas d'indicateurs : le test est intégré au saut (`beqz`).
:::

::: culture Repères
- **1936** : Alan Turing décrit la machine universelle. **1945** : le rapport EDVAC (von Neumann) ; **1948** : la *Manchester Baby* exécute le premier programme enregistré. **1944** : le Harvard Mark I (Howard Aiken) lisait ses instructions sur un ruban perforé séparé des données.
- **1978** : Intel 8086, ancêtre de l'ISA x86 ; **2003** : AMD l'étend à 64 bits (AMD64, ou x86-64). **1980** : David Patterson (Berkeley) et John Hennessy (Stanford) lancent RISC ; prix Turing 2017. **1985** : premier processeur ARM (Acorn RISC Machine).
- **2010** : RISC-V naît à Berkeley ; **2015** : création de la RISC-V Foundation (aujourd'hui RISC-V International, en Suisse).

Ressources : [Compiler Explorer](https://godbolt.org/), [Patterson & Hennessy, *Computer Organization and Design*](https://www.elsevier.com/books/computer-organization-and-design-risc-v-edition/patterson/978-0-12-820331-6), [Spécifications RISC-V](https://riscv.org/specifications/), [Simulateur RISC-V en ligne (Venus)](https://venus.cs61c.org/), [Module dis (Python)](https://docs.python.org/fr/3/library/dis.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Von Neumann | programme enregistré : instructions et données dans la même mémoire ; cycle chercher-décoder-exécuter ; goulot mémoire |
| Harvard | mémoires séparées (microcontrôleurs, DSP) ; processeurs modernes = Harvard modifié (caches L1 séparés) |
| Bus | adresses (espace adressable), données (largeur), contrôle (lecture/écriture, horloge, interruptions) |
| ISA | contrat matériel/logiciel ; CISC (x86-64) vs RISC (ARM, RISC-V) ; traduction (Rosetta 2) |
| Assembleur | registres, `mov`/`add`, comparaison + saut conditionnel, étiquettes ; deux ou trois opérandes |
| Pile et appels | `call`/`ret`, adresse de retour, cadres, convention d'appel (ABI) ; dépassement de pile et de tampon |

## 🔗 Voir aussi

- **Matière** : [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Index Architecture des ordinateurs]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/architecture-ordinateurs/md/0-transistors-portes-nombres|Du transistor aux nombres]]
- **Liens** : [[Cours/processeur/Index Processeur|Le processeur de l'intérieur]] · [[Cours/langage-c/Index Langage C|Langage C]] · [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]]
