---
title: Le processeur — cycle d'instruction, fréquence, IPC et pipeline
subtitle: Ce que fait une puce à chaque cycle d'horloge, pourquoi les gigahertz ne suffisent pas, et comment le pipeline, l'exécution superscalaire et la prédiction de branchement multiplient les performances.
domains: DATA, IA
tags: processeur, CPU, cycle d'instruction, fetch, decode, execute, write-back, unité de contrôle, UAL, FPU, registres, horloge, fréquence, IPC, performance, pipeline, aléas, superscalaire, exécution dans le désordre, renommage de registres, prédiction de branchement, spéculation, microarchitecture
niveau: Intermédiaire
duree: 75 min
objectifs: Décrire le cycle chercher-décoder-exécuter-écrire et les unités du cœur (contrôle, UAL, FPU, registres) ; calculer un temps d'exécution à partir du nombre d'instructions, de l'IPC et de la fréquence ; expliquer le pipeline et ses aléas ; comprendre l'exécution superscalaire et dans le désordre ; simuler un prédicteur de branchement et mesurer l'effet des branchements imprévisibles.
---

::: goal Prérequis
- [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Architecture des ordinateurs]] : registres, horloge, jeu d'instructions, assembleur.
:::

## 1. Le cycle d'instruction

Un **cœur** de processeur exécute un flot d'instructions. Chacune traverse quatre grandes étapes :

| Étape | Rôle | Unité |
| --- | --- | --- |
| **Fetch** (chercher) | lire l'instruction à l'adresse du compteur ordinal (PC), depuis le cache d'instructions | unité de chargement |
| **Decode** (décoder) | identifier l'opération et les opérandes ; en x86, traduire en **micro-opérations** | décodeur, **unité de contrôle** |
| **Execute** (exécuter) | effectuer le calcul ou l'accès mémoire | **UAL** (entiers), **FPU** et unités vectorielles (flottants), unité de chargement/rangement |
| **Write-back** (écrire) | ranger le résultat dans un registre ; mettre à jour le PC | banc de **registres** |

L'**unité de contrôle** orchestre : elle génère, à partir de l'instruction décodée, les signaux qui ouvrent les bons chemins de données. Les **registres** sont la mémoire la plus rapide (accès en un cycle) mais la plus petite : quelques dizaines de registres architecturaux, et quelques centaines de registres physiques en interne (voir le renommage, section 4).

## 2. Fréquence, IPC et performance

La **fréquence** d'horloge (en GHz) donne le nombre de cycles par seconde. Mais une instruction ne prend pas toujours un cycle, et un cœur moderne en termine **plusieurs par cycle**. La métrique clé est l'**IPC** (*instructions par cycle*).

\[ \text{temps d'exécution} = \frac{\text{nombre d'instructions}}{\text{IPC} \times \text{fréquence}} \]

```python
def temps_execution(instructions, ipc, freq_ghz):
    return instructions / (ipc * freq_ghz * 1e9)

charge = 50e9                                     # 50 milliards d'instructions
cpu_ancien = temps_execution(charge, ipc=1.2, freq_ghz=4.5)     # haute fréquence, IPC modeste
cpu_recent = temps_execution(charge, ipc=4.0, freq_ghz=3.5)     # fréquence plus basse, IPC élevé
print(f"ancien : {cpu_ancien:.2f} s   récent : {cpu_recent:.2f} s   (×{cpu_ancien / cpu_recent:.1f})")
```

À 4,5 GHz avec un IPC de 1,2, on fait **moins bien** qu'à 3,5 GHz avec un IPC de 4. C'est pourquoi comparer deux processeurs à leur seule fréquence n'a pas de sens, surtout entre architectures ou générations différentes. L'IPC dépend du processeur **et** du programme : un code qui attend constamment la mémoire peut tomber sous un IPC de 0,5 sur la meilleure puce.

Pourquoi ne pas simplement augmenter la fréquence ? La puissance dynamique d'un circuit suit approximativement \(P \approx C \cdot V^2 \cdot f\) : monter la fréquence exige souvent d'augmenter la tension, et la puissance (donc la **chaleur**) explose. Vers 2005, les fréquences ont plafonné autour de 3 à 5 GHz (fin de la « mise à l'échelle de Dennard ») : on a alors misé sur l'IPC et le **multicœur**.

## 3. Le pipeline

Sans pipeline, une instruction traverse les quatre étapes avant que la suivante ne commence : les unités restent inactives les trois quarts du temps. Le **pipeline** fonctionne comme une chaîne de montage : pendant qu'une instruction s'exécute, la suivante est décodée et la troisième est chargée.

```text
 Cycle :         1      2      3      4      5      6      7
 Instr. 1 :    [F]    [D]    [E]    [W]
 Instr. 2 :           [F]    [D]    [E]    [W]
 Instr. 3 :                  [F]    [D]    [E]    [W]
 Instr. 4 :                         [F]    [D]    [E]    [W]
 → en régime établi, UNE instruction se termine à chaque cycle (au lieu d'une tous les 4)
```

Les processeurs actuels ont des pipelines de **14 à 20 étages** environ. Le pipeline ne raccourcit pas le temps d'**une** instruction (sa **latence**), il augmente le **débit**. Trois sortes d'**aléas** (*hazards*) le perturbent :

| Aléa | Cause | Exemple | Remède |
| --- | --- | --- | --- |
| **de données** | une instruction a besoin du résultat d'une précédente pas encore terminée | `add r1, r2, r3` puis `sub r4, r1, r5` | **transfert** direct du résultat (*forwarding*), sinon bulles d'attente |
| **de contrôle** | après un **branchement**, on ne sait pas quelle instruction charger | `if`, boucle | **prédiction** de branchement |
| **structurel** | deux instructions veulent la même unité au même moment | deux accès mémoire simultanés | dupliquer les unités |

## 4. Superscalaire et exécution dans le désordre

Un processeur **superscalaire** possède **plusieurs** unités d'exécution et lance **plusieurs** instructions par cycle (4 à 8 décodées par cycle sur les cœurs haut de gamme récents). L'**exécution dans le désordre** (*out-of-order*) va plus loin : le processeur regarde une **fenêtre** de plusieurs centaines d'instructions à venir et exécute celles dont les opérandes sont prêts, **sans attendre** celles qui sont bloquées (par exemple sur un accès mémoire lent). Les résultats sont ensuite **validés dans l'ordre** du programme (*retirement*), pour que tout se passe, vu du logiciel, comme si l'exécution avait été séquentielle.

Le **renommage de registres** supprime les fausses dépendances : si deux calculs indépendants réutilisent le même registre architectural `rax`, le processeur leur attribue deux registres physiques différents, et ils peuvent s'exécuter en parallèle.

```text
 Instructions du programme          Ce que fait le cœur
 1. charger x depuis la mémoire     (lent : manque dans le cache, 100+ cycles)
 2. y = x * 2                        attend 1
 3. a = b + c                        exécutée TOUT DE SUITE (indépendante)
 4. d = a * 3                        exécutée juste après 3
 → 3 et 4 sont terminées pendant que 1 attend la mémoire : le temps d'attente est « caché »
```

## 5. La prédiction de branchement

Une boucle ou un `if` est un **branchement conditionnel**. Avec un pipeline profond, attendre de connaître le résultat de la condition coûterait une quinzaine de cycles à chaque fois. Le processeur **parie** donc sur la direction du branchement et exécute **spéculativement** la suite. S'il a raison, rien n'est perdu ; s'il s'est trompé, il **annule** le travail spéculatif et recommence : c'est une **mauvaise prédiction**, qui coûte de l'ordre de 15 à 20 cycles.

Le prédicteur classique à **compteur saturant de 2 bits** mémorise, pour chaque branchement, un état parmi quatre : il faut **deux erreurs consécutives** pour changer d'avis, ce qui gère bien les boucles (une seule erreur à la sortie).

```python
import random

def taux_erreur(sequence):
    """Prédicteur à compteur saturant de 2 bits (0-1 : « non pris », 2-3 : « pris »)."""
    compteur, erreurs = 2, 0
    for pris in sequence:
        prediction = compteur >= 2
        if prediction != pris:
            erreurs += 1
        compteur = min(3, compteur + 1) if pris else max(0, compteur - 1)
    return erreurs / len(sequence)

random.seed(0)
donnees = [random.randint(0, 255) for _ in range(100_000)]
non_triees = [x >= 128 for x in donnees]               # condition « if x >= 128 » sur des données aléatoires
triees = [x >= 128 for x in sorted(donnees)]           # la même condition sur les données TRIÉES
boucle = ([True] * 99 + [False]) * 1_000               # boucle de 100 itérations, répétée

print(f"boucle      : {taux_erreur(boucle):.1%} d'erreurs")
print(f"triées      : {taux_erreur(triees):.3%} d'erreurs")
print(f"aléatoires  : {taux_erreur(non_triees):.1%} d'erreurs")
```

Sur des données aléatoires, le branchement `if x >= 128` est **imprévisible** : le prédicteur se trompe environ une fois sur deux, et chaque erreur coûte une vingtaine de cycles. Sur les mêmes données **triées**, il ne se trompe presque jamais. C'est la célèbre question Stack Overflow (2012) « Pourquoi traiter un tableau trié est-il plus rapide ? », où une boucle C++ s'exécutait environ 6 fois plus vite après un tri. Les prédicteurs réels (TAGE, perceptrons) utilisent l'historique des branchements récents et atteignent souvent plus de 95 % de bonnes prédictions sur du code ordinaire.

::: tip Conséquences pour le code data
- Le code **vectorisé** (NumPy, pandas) remplace souvent les branchements par des opérations sans saut (masques, `np.where`), ce qui évite les mauvaises prédictions en plus de supprimer l'interpréteur Python.
- Les compilateurs transforment parfois un `if` simple en **instruction conditionnelle** (`cmov` en x86) sans branchement.
- La spéculation a un revers : elle a rendu possibles les failles **Spectre** et **Meltdown** (module 2).
:::

::: quiz Quiz 1.1 — Performance
Le processeur A tourne à 5 GHz avec un IPC moyen de 1,5 sur un programme ; le B à 3 GHz avec un IPC de 3. Lequel exécute ce programme le plus vite ?

- [ ] A, car sa fréquence est plus élevée
- [x] B, car il exécute 9 milliards d'instructions par seconde contre 7,5 pour A
- [ ] Ils sont équivalents
- [ ] Impossible à dire sans connaître le nombre de cœurs
  > Débit d'un cœur = IPC × fréquence : A : \(1{,}5 \times 5 = 7{,}5\) ; B : \(3 \times 3 = 9\) milliards d'instructions par seconde. Pour un programme multithread, il faudrait aussi tenir compte du nombre de cœurs, mais à programme et cœur égaux, B l'emporte.
:::

::: quiz Quiz 1.2 — Pipeline
Qu'améliore un pipeline à 5 étages par rapport à une exécution non pipelinée ?

- [ ] La latence de chaque instruction, divisée par 5
- [x] Le débit : jusqu'à une instruction terminée par cycle, chaque instruction gardant à peu près la même latence
- [ ] La taille de la mémoire cache
- [ ] Le nombre de cœurs
  > Comme une chaîne de montage : une voiture met toujours le même temps à être assemblée, mais il en sort une à chaque poste. Les aléas (données, contrôle) introduisent des bulles qui réduisent ce débit idéal.
:::

::: quiz Quiz 1.3 — Prédiction
Pourquoi un `if (x >= 128)` dans une boucle est-il plus rapide quand le tableau est trié ?

- [ ] Parce que le tableau trié prend moins de mémoire
- [ ] Parce que le compilateur supprime la boucle
- [x] Parce que la condition devient prévisible (une longue suite de « faux » puis de « vrai ») : le prédicteur de branchement ne se trompe presque plus et le pipeline n'est plus vidé
- [ ] Parce que les nombres triés sont plus petits
  > Sur des données aléatoires, le prédicteur se trompe environ une fois sur deux, et chaque erreur vide le pipeline (15 à 20 cycles perdus). Le tri coûte \(O(n \log n)\) : il n'est rentable que si l'on parcourt les données de nombreuses fois, et une version sans branchement est souvent meilleure.
:::

::: exo Exercice 1 — Pipeline idéal et réel
Un programme de \(10^9\) instructions s'exécute sur un cœur à pipeline de 5 étages, à 3 GHz.

1. Sans pipeline (une instruction toutes les 5 étapes, un cycle par étape), combien de temps prend-il ? Avec un pipeline idéal ?
2. En réalité, 20 % des instructions sont des branchements, mal prédits dans 10 % des cas, avec une pénalité de 15 cycles. Quel est l'IPC effectif et le temps d'exécution ?
?? Voir la solution
```python
N, f = 1e9, 3e9

sans_pipeline = N * 5 / f
ideal = (N + 4) / f                               # 4 cycles pour remplir le pipeline, puis 1 instruction par cycle
print(f"sans pipeline : {sans_pipeline:.3f} s ; pipeline idéal : {ideal:.3f} s")

cycles_perdus_par_instr = 0.20 * 0.10 * 15        # fraction de branchements × taux d'erreur × pénalité
cpi = 1 + cycles_perdus_par_instr                 # cycles par instruction
print(f"CPI = {cpi:.2f} ; IPC = {1 / cpi:.3f} ; temps = {N * cpi / f:.3f} s")
```

1. Sans pipeline : \(5 \times 10^9\) cycles, soit environ 1,67 s. Pipeline idéal : environ \(10^9\) cycles, soit 0,333 s (5 fois plus rapide).
2. Chaque instruction coûte en moyenne \(1 + 0{,}2 \times 0{,}1 \times 15 = 1{,}3\) cycle (CPI, l'inverse de l'IPC). IPC ≈ 0,77 et temps ≈ 0,433 s : les mauvaises prédictions font perdre 30 % du gain théorique. Avec un pipeline de 20 étages, la pénalité serait encore plus forte, d'où l'importance des prédicteurs modernes.
:::

::: culture Repères
- **1961** : l'IBM Stretch introduit un pipeline d'instructions ; **1964** : le CDC 6600 (Seymour Cray) exécute plusieurs instructions en parallèle grâce à son « tableau de bord » (*scoreboard*). **1967** : l'algorithme de Tomasulo (IBM 360/91), base de l'exécution dans le désordre.
- **1993** : le Pentium est le premier x86 superscalaire ; **1995** : le Pentium Pro exécute dans le désordre. **2000-2004** : le Pentium 4 pousse le pipeline à plus de 30 étages pour viser de hautes fréquences, puis Intel revient à des pipelines plus courts et à l'IPC.
- **2005** : la course aux gigahertz s'arrête ; les processeurs grand public passent au double cœur.

Ressources : [Stack Overflow : Why is processing a sorted array faster?](https://stackoverflow.com/questions/11227809/why-is-processing-a-sorted-array-faster-than-processing-an-unsorted-array), [WikiChip (microarchitectures)](https://en.wikichip.org/), [Agner Fog : microarchitecture des processeurs x86](https://www.agner.org/optimize/microarchitecture.pdf), [Patterson & Hennessy, *Computer Architecture: A Quantitative Approach*](https://www.elsevier.com/books/computer-architecture/hennessy/978-0-443-15406-5).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Cycle | chercher, décoder (micro-opérations en x86), exécuter (UAL, FPU, vectoriel), écrire ; unité de contrôle |
| Performance | temps = instructions / (IPC × fréquence) ; les GHz seuls ne disent rien ; mur de la puissance (\(P \approx CV^2f\)) |
| Pipeline | débit d'une instruction par cycle ; aléas de données (transfert), de contrôle (prédiction), structurels |
| Superscalaire, désordre | plusieurs instructions par cycle ; fenêtre de centaines d'instructions ; renommage ; validation dans l'ordre |
| Prédiction | spéculation ; compteur 2 bits, prédicteurs modernes à historique ; mauvaise prédiction ≈ 15-20 cycles ; données triées ou code sans branchement |

## 🔗 Voir aussi

- **Matière** : [[Cours/processeur/Index Processeur|Index Le processeur]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/processeur/md/1-caches-multicoeur-simd-fabrication|Caches, multicœur, SIMD, fabrication et failles]]
- **Liens** : [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Architecture des ordinateurs]] · [[Cours/performance/Index Performance|Performance & profilage]]
