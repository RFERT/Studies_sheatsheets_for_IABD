---
title: Antisèche Architecture des ordinateurs
subtitle: Transistors, portes logiques, circuits, entiers et complément à deux, flottants IEEE 754, Unicode, von Neumann, ISA, assembleur et pile d'appels — l'essentiel sur une page.
domains: DATA, IA
tags: architecture des ordinateurs, transistor, CMOS, porte logique, NAND, De Morgan, additionneur, UAL, bascule, horloge, binaire, hexadécimal, complément à deux, débordement, IEEE 754, float32, bfloat16, NaN, Unicode, UTF-8, von Neumann, Harvard, bus, ISA, CISC, RISC, x86-64, ARM, RISC-V, assembleur, pile, ABI
niveau: Révision express
---

Fiche de révision des deux modules : du transistor aux nombres, puis de la mémoire aux instructions.

## Transistors et portes

Un transistor est un **interrupteur commandé** ; CMOS associe nMOS et pMOS. Portes NON, ET, OU, **XOR** ; **NAND** est universelle. **De Morgan** : \(\overline{A \cdot B} = \bar A + \bar B\) et \(\overline{A + B} = \bar A \cdot \bar B\).

Additionneur complet : \(S = A \oplus B \oplus C_{in}\), \(C_{out} = AB + C_{in}(A \oplus B)\). UAL, multiplexeur ; **bascule D** + horloge = registre ; la fréquence est limitée par le **chemin critique**.

## Entiers

| Codage sur \(n\) bits | Intervalle |
| --- | --- |
| non signé | \([0,\ 2^n - 1]\) |
| **complément à deux** | \([-2^{n-1},\ 2^{n-1} - 1]\) |

Opposé = **inverser les bits + 1**. Le débordement est **silencieux** en C et dans NumPy (pas en Python, entiers illimités).

```python
import numpy as np
print(format(-5 & 0xFF, "08b"))                      # -5 en complément à deux sur 8 bits : 11111011
print(np.array([127], dtype=np.int8) + np.int8(1))  # débordement silencieux : [-128]
print(hex(255), bin(10), int("ff", 16), 2**70)      # Python : entiers de taille illimitée
```

## Flottants IEEE 754

Signe + **exposant biaisé** + mantisse : \((-1)^s \times 1{,}m \times 2^{e - \text{biais}}\).

| Format | Bits (signe / exposant / mantisse) | Usage |
| --- | --- | --- |
| float64 | 1 / 11 / 52 | calcul scientifique, Python |
| float32 | 1 / 8 / 23 | ML classique, GPU |
| float16 | 1 / 5 / 10 | inférence |
| **bfloat16** | 1 / 8 / 7 | entraînement (même plage que float32) |

```python
import math
print(0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3), float("nan") == float("nan"))
```

Jamais `==` entre flottants ; **NaN ≠ NaN** ; `inf`, zéros signés.

## Texte

**Unicode** attribue un point de code (`U+00E9` = é) ; **UTF-8** l'encode sur 1 à 4 octets, compatible ASCII. **Mojibake** (« Ã© ») = octets UTF-8 décodés en Latin-1/CP1252.

```python
print("é".encode("utf-8"), "é".encode("utf-8").decode("cp1252"), len("€".encode("utf-8")))
```

## Von Neumann et Harvard

**Programme enregistré** : instructions et données dans la même mémoire ; cycle **chercher → décoder → exécuter** ; **goulot de von Neumann** (la mémoire ne suit pas le processeur). **Harvard** : mémoires séparées (microcontrôleurs, DSP) ; processeurs modernes = Harvard **modifié** (caches L1 instructions et données séparés). Bus d'**adresses** (espace adressable), de **données** (largeur), de **contrôle**.

## ISA et assembleur

L'ISA est le **contrat** entre matériel et logiciel. **CISC** (x86-64 : instructions variables, décodées en micro-opérations) contre **RISC** (ARM, RISC-V : instructions simples, chargement/rangement). Traduction binaire : Rosetta 2.

```text
; x86-64 (Intel) : somme de 1 à n, n dans rdi        # RISC-V équivalent
    xor  eax, eax            ; acc = 0               #     li   a1, 0
boucle:                                               # boucle:
    add  eax, edi            ; acc += n              #     add  a1, a1, a0
    dec  edi                 ; n -= 1                #     addi a0, a0, -1
    jnz  boucle              ; recommencer si n ≠ 0  #     bnez a0, boucle
    ret                      ; résultat dans eax     #     mv   a0, a1 ; ret
```

**Pile** : `call` empile l'adresse de retour, `ret` la dépile ; un cadre par appel ; la **convention d'appel** (ABI) fixe les registres d'arguments. Récursion infinie → dépassement de pile ; écriture hors tampon → dépassement de tampon (faille).

::: quiz Auto-test — complément à deux
Sur 8 bits signés, que vaut `11111110` ?
- [ ] 254
- [x] −2
- [ ] −126
> Bit de poids fort à 1 → négatif ; inverser (00000001) + 1 = 00000010 = 2, donc −2.
:::

::: culture Ressources
- [Nand2Tetris](https://www.nand2tetris.org/) · [Float Toy](https://evanw.github.io/float-toy/) · [Compiler Explorer](https://godbolt.org/) · [Spécifications RISC-V](https://riscv.org/specifications/)
:::
