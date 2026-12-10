---
title: Architecture des ordinateurs — du transistor aux nombres
subtitle: Comment des interrupteurs microscopiques deviennent des portes logiques, des additionneurs, des registres, et comment la machine représente entiers, réels et texte.
domains: DATA, IA
tags: architecture des ordinateurs, binaire, transistor, MOSFET, porte logique, NON, ET, OU, XOR, NAND, algèbre de Boole, additionneur, demi-additionneur, multiplexeur, bascule, registre, horloge, complément à deux, débordement, IEEE 754, flottant, float32, bfloat16, ASCII, Unicode, UTF-8
niveau: Débutant à intermédiaire
duree: 75 min
objectifs: Expliquer comment un transistor MOSFET réalise un interrupteur commandé et comment on en fait des portes logiques ; construire un additionneur à partir de portes ; comprendre le rôle d'une bascule, d'un registre et de l'horloge ; coder des entiers en complément à deux et détecter un débordement ; décoder un flottant IEEE 754 et comprendre ses erreurs d'arrondi ; encoder du texte en UTF-8.
---

::: goal Prérequis
- Savoir compter en binaire et en hexadécimal (rappelé au besoin) ; notions de Python.
- Lien avec les mathématiques : [[Cours/mathematiques/Index Mathématiques|logique et algèbre de Boole]].
:::

## 1. Du transistor à la porte logique

Un ordinateur ne manipule que deux états électriques : **tension haute** (1) ou **basse** (0). Pourquoi le binaire ? Parce qu'il est **robuste** : distinguer deux niveaux malgré le bruit électrique est facile ; en distinguer dix serait fragile.

Le composant de base est le **transistor MOSFET** : un **interrupteur commandé par une tension**. Une tension sur la **grille** crée (ou supprime) un canal conducteur entre la **source** et le **drain**. Les circuits **CMOS** associent deux types complémentaires (nMOS, qui conduit quand la grille vaut 1, et pMOS, qui conduit quand elle vaut 0) : au repos, l'un des deux bloque toujours, ce qui limite la consommation. Une puce moderne en contient des **dizaines de milliards**.

```text
 Inverseur CMOS (porte NON)
        +V
         │
     ┌───┴───┐  pMOS : conduit si A = 0 → sortie reliée à +V → 1
 A ──┤       │
     └───┬───┘
         ├──────── S = NON A
     ┌───┴───┐  nMOS : conduit si A = 1 → sortie reliée à la masse → 0
 A ──┤       │
     └───┬───┘
        masse
```

En combinant des transistors, on obtient les **portes logiques** :

| Porte | Symbole booléen | Sortie à 1 si… |
| --- | --- | --- |
| NON (NOT) | \(\lnot A\) | A vaut 0 |
| ET (AND) | \(A \land B\) | A **et** B valent 1 |
| OU (OR) | \(A \lor B\) | au moins l'une vaut 1 |
| OU exclusif (XOR) | \(A \oplus B\) | exactement l'une vaut 1 |
| NON-ET (NAND) | \(\lnot(A \land B)\) | pas les deux à 1 |

La porte **NAND** est **universelle** : toutes les autres peuvent être construites uniquement avec des NAND (c'est aussi la porte la plus simple à fabriquer en CMOS).

```python
def NAND(a, b): return 1 - (a & b)
def NON(a):     return NAND(a, a)
def ET(a, b):   return NON(NAND(a, b))
def OU(a, b):   return NAND(NON(a), NON(b))          # loi de De Morgan : a ∨ b = ¬(¬a ∧ ¬b)
def XOR(a, b):  return ET(OU(a, b), NAND(a, b))

print("a b | ET OU XOR")
for a in (0, 1):
    for b in (0, 1):
        print(f"{a} {b} |  {ET(a, b)}  {OU(a, b)}   {XOR(a, b)}")
```

## 2. Des portes aux circuits

### Additionner

Additionner deux bits donne un bit de **somme** et une **retenue** : la somme est un XOR, la retenue un ET (c'est le **demi-additionneur**). L'**additionneur complet** prend aussi la retenue entrante ; en chaînant \(n\) additionneurs complets, on additionne des nombres de \(n\) bits.

```python
def additionneur_complet(a, b, r):
    s1 = XOR(a, b)
    return XOR(s1, r), OU(ET(a, b), ET(s1, r))         # (somme, retenue sortante)

def additionner(x, y, n=8):
    """Additionneur à propagation de retenue sur n bits, construit uniquement avec des NAND."""
    resultat, retenue = 0, 0
    for i in range(n):                                  # du bit de poids faible au bit de poids fort
        s, retenue = additionneur_complet((x >> i) & 1, (y >> i) & 1, retenue)
        resultat |= s << i
    return resultat, retenue

print(additionner(100, 27))       # (127, 0)
print(additionner(200, 100))      # (44, 1) : 300 ne tient pas sur 8 bits → 300 - 256 = 44, retenue 1
```

La retenue doit **traverser** les \(n\) étages : sur 64 bits, c'est lent. Les processeurs utilisent des additionneurs à **anticipation de retenue** (*carry-lookahead*) qui calculent les retenues en parallèle. Le même circuit sert aussi à **soustraire**, grâce au complément à deux (section 3).

Autres briques **combinatoires** (la sortie ne dépend que des entrées) : le **multiplexeur** (choisit une entrée parmi plusieurs selon un signal de sélection, c'est un « if » matériel), le **décodeur** (active une ligne parmi \(2^n\) selon une adresse), l'**UAL** (unité arithmétique et logique), qui regroupe addition, soustraction, ET, OU, comparaisons.

### Mémoriser : bascules, registres et horloge

Un circuit combinatoire n'a pas de mémoire. En **rebouclant** deux portes NAND, on obtient une **bascule** (*latch*, *flip-flop*) qui **retient** un bit. Une **bascule D** recopie son entrée D au moment d'un **front d'horloge**, puis la conserve. Un **registre** de 64 bits est un rang de 64 bascules.

L'**horloge** est un signal carré qui rythme tout le processeur : à chaque front, les registres capturent les résultats des circuits combinatoires. Sa période doit être plus longue que le **chemin critique** (le temps de traversée du circuit combinatoire le plus lent). Une horloge à 4 GHz a une période de \(1 / (4 \times 10^9) = 0{,}25\) ns : la lumière ne parcourt que 7,5 cm pendant ce temps.

```text
 Registre → [ circuit combinatoire (UAL…) ] → Registre       (circuits « synchrones »)
     ▲                                             ▲
 horloge ─┴──── front : capture ────────────────────┘
```

## 3. Représenter des entiers

### Non signés

Sur \(n\) bits, on représente les entiers de \(0\) à \(2^n - 1\) : de 0 à 255 sur 8 bits, de 0 à environ 4,29 milliards sur 32 bits.

### Signés : le complément à deux

Pour représenter des négatifs, tous les processeurs actuels utilisent le **complément à deux** : sur \(n\) bits, le bit de poids fort vaut \(-2^{n-1}\) au lieu de \(+2^{n-1}\).

\[ \text{valeur} = -b_{n-1} 2^{n-1} + \sum_{i=0}^{n-2} b_i 2^i \]

Pour obtenir \(-x\) : **inverser tous les bits, puis ajouter 1**. Sur 8 bits : \(5 = 00000101\), donc \(-5 = 11111010 + 1 = 11111011\).

```python
def vers_complement_a_deux(x, n=8):
    return format(x & (2**n - 1), f"0{n}b")            # le masque garde les n bits de poids faible

def depuis_complement_a_deux(bits):
    n, v = len(bits), int(bits, 2)
    return v - 2**n if bits[0] == "1" else v

for x in (5, -5, -1, 127, -128):
    b = vers_complement_a_deux(x)
    print(f"{x:5} → {b} → {depuis_complement_a_deux(b)}")

# L'avantage décisif : le MÊME additionneur sert pour les signés et les non signés
somme, _ = additionner(int(vers_complement_a_deux(-5), 2), int(vers_complement_a_deux(12), 2))
print(depuis_complement_a_deux(format(somme, "08b")))   # 7
```

Intervalle sur \(n\) bits : de \(-2^{n-1}\) à \(2^{n-1} - 1\) (de -128 à 127 sur 8 bits). Un résultat hors de cet intervalle provoque un **débordement** (*overflow*) : \(127 + 1\) donne \(-128\). Python a des entiers de taille arbitraire et n'y est pas sujet, mais NumPy, pandas, C, Rust et les bases de données oui :

```python
import numpy as np
print(np.array([127], dtype=np.int8) + np.int8(1))          # [-128] : débordement silencieux
print(np.array([3_000_000_000], dtype=np.int64).astype(np.int32))   # [-1294967296]
```

En Rust, un débordement fait paniquer le programme en mode débogage et boucle silencieusement en mode *release*, sauf si l'on utilise `checked_add` ou `wrapping_add` explicitement. Le vol 501 d'Ariane 5 (1996) a été perdu à cause de la conversion d'un flottant 64 bits en entier signé 16 bits qui débordait.

## 4. Représenter des réels : IEEE 754

Les nombres à virgule sont codés en **virgule flottante** selon la norme **IEEE 754**, comme une écriture scientifique en base 2 :

\[ x = (-1)^{s} \times 1{,}m \times 2^{e - \text{biais}} \]

| Format | Bits | Signe | Exposant | Mantisse | Chiffres décimaux significatifs | Usage |
| --- | --- | --- | --- | --- | --- | --- |
| **float64** (double) | 64 | 1 | 11 (biais 1023) | 52 | ≈ 15-16 | Python `float`, NumPy par défaut |
| **float32** | 32 | 1 | 8 (biais 127) | 23 | ≈ 7 | entraînement de réseaux, GPU |
| **float16** | 16 | 1 | 5 | 10 | ≈ 3 | inférence, précision mixte |
| **bfloat16** | 16 | 1 | 8 | 7 | ≈ 2-3 | entraînement en IA : même plage que float32, moins de précision |

```python
import struct

def decoder_float32(x):
    bits = format(struct.unpack(">I", struct.pack(">f", x))[0], "032b")
    s, e, m = bits[0], bits[1:9], bits[9:]
    return s, e, m, int(e, 2) - 127

print(decoder_float32(-6.25))      # -6,25 = -1,5625 × 2² → signe 1, exposant 129 (2 + 127)
print(decoder_float32(0.1))        # mantisse infinie en binaire : 0,1 n'est PAS représentable exactement

print(0.1 + 0.2 == 0.3, 0.1 + 0.2)               # False 0.30000000000000004
print(abs((0.1 + 0.2) - 0.3) < 1e-9)            # comparer avec une tolérance (math.isclose)
print(1e16 + 1 == 1e16)                          # True : au-delà de 2**53, les entiers impairs ne sont plus représentables
```

Valeurs spéciales : `+inf`, `-inf` (division par zéro en NumPy), **`NaN`** (*Not a Number*, résultat de \(0/0\)), qui n'est égal à **rien**, pas même à lui-même (`nan != nan`), d'où les fonctions `isna` de pandas. Il existe aussi un zéro négatif `-0.0`.

::: tip Conséquences pour la data
- Ne **jamais** comparer des flottants avec `==` : utiliser `math.isclose`, `np.isclose`, `pytest.approx`.
- Les montants financiers se calculent en entiers (centimes) ou en `decimal.Decimal`.
- Une somme de millions de flottants dépend de **l'ordre** des additions (arrondis) : deux calculs parallèles peuvent différer au dernier chiffre. `math.fsum` est exacte.
- Entraîner en **bfloat16** ou en précision mixte divise par deux la mémoire et accélère le calcul (voir le cours GPU), au prix d'une précision réduite, que les réseaux de neurones tolèrent bien.
:::

## 5. Représenter du texte

Un caractère est stocké comme un **numéro** (point de code), puis comme une suite d'octets selon un **encodage**.

- **ASCII** (1963) : 128 caractères sur 7 bits (lettres anglaises, chiffres, ponctuation). Pas d'accents.
- **Unicode** : un répertoire universel de plus de 150 000 caractères (toutes les écritures, emojis), numérotés `U+0000` à `U+10FFFF`.
- **UTF-8** : l'encodage dominant (plus de 98 % du Web) ; de **1 à 4 octets** par caractère, et **compatible ASCII** (un texte ASCII est déjà de l'UTF-8 valide).

```python
for c in ["A", "é", "€", "🦀"]:
    octets = c.encode("utf-8")
    print(f"{c!r:6} U+{ord(c):04X}  {len(octets)} octet(s) : {octets.hex(' ')}")

texte = "Ingénieur IABD 🦀"
print(len(texte), "caractères,", len(texte.encode("utf-8")), "octets en UTF-8")
print("é".encode("utf-8").decode("latin-1"))     # Ã© : le célèbre « mojibake » (mauvais décodage)
```

Le « mojibake » (`Ã©` au lieu de `é`) apparaît quand on **décode** des octets UTF-8 avec le mauvais encodage (Latin-1 ou Windows-1252) : voir le piège des encodages dans le cours PowerShell. En Python, `len` compte les **points de code** ; en Rust, `String::len()` compte les **octets**.

::: quiz Quiz 1.1 — Complément à deux
Que représente l'octet `11111110` interprété comme un entier signé en complément à deux ?

- [ ] 254
- [x] -2
- [ ] -126
- [ ] -1
  > Le bit de poids fort vaut \(-128\) : \(-128 + 64 + 32 + 16 + 8 + 4 + 2 = -2\). Vérification : inverser les bits donne `00000001`, plus 1 donne `00000010` = 2, donc la valeur est -2. Interprété comme **non signé**, le même octet vaut 254 : les bits ne disent rien sans le type.
:::

::: quiz Quiz 1.2 — Flottants
Pourquoi `0.1 + 0.2 == 0.3` vaut-il `False` en Python ?

- [ ] À cause d'un bug de Python
- [x] Parce que 0,1, 0,2 et 0,3 n'ont pas de représentation binaire finie : chacun est arrondi au float64 le plus proche, et les erreurs d'arrondi ne se compensent pas exactement
- [ ] Parce que Python utilise des float32
- [ ] Parce que l'addition flottante n'est pas commutative
  > 0,1 vaut \(0{,}000110011001100\ldots_2\), un développement infini, comme 1/3 en décimal. L'addition flottante est commutative, mais **pas associative** : \((a + b) + c\) peut différer de \(a + (b + c)\).
:::

::: quiz Quiz 1.3 — UTF-8
Combien d'octets occupe la chaîne `"café"` encodée en UTF-8 ?

- [ ] 4
- [x] 5
- [ ] 8
- [ ] 16
  > `c`, `a`, `f` sont ASCII (1 octet chacun) et `é` (U+00E9) occupe 2 octets en UTF-8 : 5 octets pour 4 caractères. En UTF-16, ce serait 8 octets.
:::

::: exo Exercice 1 — Un soustracteur avec l'additionneur
Sans écrire de nouvelle porte, implémente `soustraire(x, y, n=8)` en réutilisant `additionner`, et détecte le **débordement signé** (résultat hors de \([-128, 127]\)). Teste sur \(20 - 50\), \(-100 - 100\) et \(127 - (-1)\).
?? Voir la solution
Soustraire \(y\), c'est ajouter son opposé en complément à deux : inverser les bits de \(y\), et utiliser la **retenue entrante** à 1 pour le « +1 ». Le débordement signé survient quand les deux opérandes ajoutés ont le même signe et que le résultat a un signe différent.

```python
def NAND(a, b): return 1 - (a & b)
def NON(a):     return NAND(a, a)
def ET(a, b):   return NON(NAND(a, b))
def OU(a, b):   return NAND(NON(a), NON(b))
def XOR(a, b):  return ET(OU(a, b), NAND(a, b))

def additionneur_complet(a, b, r):
    s1 = XOR(a, b)
    return XOR(s1, r), OU(ET(a, b), ET(s1, r))

def additionner(x, y, n=8, retenue=0):
    resultat = 0
    for i in range(n):
        s, retenue = additionneur_complet((x >> i) & 1, (y >> i) & 1, retenue)
        resultat |= s << i
    return resultat, retenue

def signe(v, n=8):
    return v - 2**n if v >> (n - 1) else v

def soustraire(x, y, n=8):
    masque = 2**n - 1
    a, b_inverse = x & masque, ~y & masque                 # NON bit à bit de y
    brut, _ = additionner(a, b_inverse, n, retenue=1)       # x + (~y) + 1 = x - y
    sa, sb, sr = a >> (n - 1), b_inverse >> (n - 1), brut >> (n - 1)
    debordement = sa == sb and sr != sa                     # même signe en entrée, signe différent en sortie
    return signe(brut, n), debordement

for x, y in [(20, 50), (-100, 100), (127, -1)]:
    print(f"{x} - {y} = {soustraire(x, y)}")
# 20 - 50 = (-30, False) ; -100 - 100 = (56, True) ; 127 - -1 = (-128, True)
```

C'est exactement ce que fait l'UAL d'un processeur : un seul additionneur, des inverseurs commandés et la retenue entrante. Le processeur positionne ensuite des **indicateurs** (*flags*) : retenue (débordement non signé) et *overflow* (débordement signé), que les instructions de saut conditionnel consultent.
:::

::: culture Repères
- **1847-1854** : George Boole fonde l'algèbre qui porte son nom. **1937** : Claude Shannon montre, dans son mémoire de master au MIT, que les circuits à relais réalisent l'algèbre de Boole.
- **1947** : invention du transistor aux Bell Labs (Bardeen, Brattain, Shockley). **1959-1960** : premier MOSFET (Atalla et Kahng). **1963** : la logique CMOS (Wanlass et Sah).
- **1985** : norme **IEEE 754** (William Kahan, prix Turing 1989). **1992** : Ken Thompson et Rob Pike conçoivent **UTF-8** sur un set de table d'un restaurant du New Jersey.

Ressources : [Nand2Tetris (construire un ordinateur depuis la porte NAND)](https://www.nand2tetris.org/), [Float Exposed (visualiser les flottants)](https://float.exposed/), [What Every Computer Scientist Should Know About Floating-Point Arithmetic](https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html), [The Unicode Standard](https://home.unicode.org/), [Logisim-evolution (simulateur de circuits)](https://github.com/logisim-evolution/logisim-evolution).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Transistor | interrupteur commandé ; CMOS (nMOS + pMOS) ; des dizaines de milliards par puce |
| Portes | NON, ET, OU, XOR ; NAND universelle ; De Morgan |
| Circuits | additionneur complet, propagation de retenue ; multiplexeur, UAL ; bascule D, registre, horloge et chemin critique |
| Entiers | non signés \([0, 2^n - 1]\) ; complément à deux \([-2^{n-1}, 2^{n-1} - 1]\) ; inverser + 1 ; débordement silencieux en NumPy |
| Flottants | IEEE 754 : signe, exposant biaisé, mantisse ; float64, float32, float16, bfloat16 ; jamais `==` ; NaN ≠ NaN |
| Texte | Unicode (points de code) et UTF-8 (1 à 4 octets, compatible ASCII) ; mojibake = mauvais décodage |

## 🔗 Voir aussi

- **Matière** : [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Index Architecture des ordinateurs]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/architecture-ordinateurs/md/1-von-neumann-isa-assembleur|Von Neumann, jeux d'instructions et assembleur]]
- **Liens** : [[Cours/mathematiques/Index Mathématiques|Mathématiques]] · [[Cours/langage-c/Index Langage C|Langage C]] · [[Cours/rust/Index Rust|Rust]]
