---
title: Antisèche Mémoire vive
subtitle: SRAM et DRAM, rafraîchissement, organisation en banques, formats, générations DDR/LPDDR/GDDR/HBM, timings et latence, bande passante, canaux, mémoire unifiée, ECC et swap — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: mémoire vive, RAM, SRAM, DRAM, condensateur, rafraîchissement, cold boot, banque, rangée, Rowhammer, DIMM, SO-DIMM, CAMM2, DDR4, DDR5, LPDDR5X, GDDR7, HBM, MT/s, CAS latency, timings, bande passante, canaux, XMP, EXPO, mémoire unifiée, ECC, Hamming, SECDED, swap
niveau: Révision express
---

Fiche de révision des deux modules : de la cellule à la barrette, puis latence, débit et fiabilité.

## SRAM ou DRAM ?

| | SRAM | DRAM |
| --- | --- | --- |
| cellule | 6 transistors | 1 transistor + 1 condensateur |
| vitesse | très rapide | plus lente |
| densité, coût par bit | faible, cher | élevée, bon marché |
| usage | caches, registres | mémoire principale |

La charge du condensateur **fuit** → **rafraîchissement** périodique (64 ms en DDR4, 32 ms en DDR5) ; lecture **destructive** (réécrite aussitôt). Les données persistent quelques instants à froid (attaque *cold boot*).

## Organisation

Puces → **rangs** → groupes de banques → **banques** → rangées × colonnes. Commandes ACTIVATE (ouvrir une rangée), READ/WRITE, PRECHARGE (fermer). **Row hit** (rangée déjà ouverte) bien plus rapide qu'un **row miss**. **Rowhammer** : activer très souvent une rangée peut faire basculer des bits voisins.

## Formats et générations

Formats : DIMM (bureau), SO-DIMM (portable), **CAMM2** (portable, compact), soudée (LPDDR).

| Génération | Usage | Particularité |
| --- | --- | --- |
| DDR4 | PC, serveurs | jusqu'à ~3200 MT/s standard |
| **DDR5** | PC, serveurs | 2 sous-canaux de 32 bits par barrette, **PMIC** sur la barrette |
| LPDDR5X | mobiles, portables | basse consommation, soudée |
| GDDR6 / GDDR7 | cartes graphiques | très haut débit par broche |
| **HBM** | accélérateurs IA | empilée à côté de la puce, To/s |

Vitesse en **MT/s** (transferts par seconde) : « DDR5-6000 » = 6000 MT/s pour une horloge de 3000 MHz.

## Latence

\[ \text{latence (ns)} = \frac{\text{CL} \times 2000}{\text{MT/s}} \]

```python
def latence_ns(cl, mts): return cl * 2000 / mts
def debit_go_s(mts, canaux=2, octets=8): return mts * 1e6 * octets * canaux / 1e9
for nom, cl, mts in [("DDR4-3200 CL16", 16, 3200), ("DDR5-4800 CL40", 40, 4800), ("DDR5-6000 CL30", 30, 6000)]:
    print(f"{nom:15} : {latence_ns(cl, mts):5.2f} ns, {debit_go_s(mts):5.1f} Go/s en double canal")
```

Timings CL, tRCD, tRP, tRAS en **cycles** ; la latence absolue **stagne** depuis des années, le débit augmente.

## Bande passante

MT/s × 8 octets × **nombre de canaux**. Une barrette **par canal** (deux barrettes dans les bons slots = double canal) ; serveurs à 8-12 canaux. Contrôleur intégré au processeur ; activer **XMP** (Intel) ou **EXPO** (AMD) pour atteindre la vitesse annoncée.

## Mémoire unifiée

CPU, GPU et NPU partagent la **même RAM** rapide (Apple Silicon, certaines puces x86) : pas de copie, mais **non extensible**.

## ECC

Codes de **Hamming** : le **syndrome** donne la position du bit erroné ; **SECDED** corrige 1 bit, détecte 2. L'ECC **sur puce** de la DDR5 protège l'intérieur de la puce, **pas** le transfert : ce n'est pas l'ECC serveur (barrettes ECC dédiées).

## Quand la RAM manque

Swap (sur un SSD ≈ **1 000 fois** plus lent que la RAM), **thrashing**, puis **OOM killer**. Autres mémoires : boot ROM, flash NOR (firmware), NAND (stockage), NVRAM/CMOS (réglages).

::: quiz Auto-test — latence
DDR4-3200 CL16 ou DDR5-6000 CL30 : laquelle a la plus faible latence absolue ?
- [ ] DDR4 (CL plus petit)
- [ ] DDR5 (fréquence plus haute)
- [x] Égalité, 10 ns chacune ; mais la DDR5 offre près de deux fois plus de débit
> 16 × 2000 / 3200 = 10 ns et 30 × 2000 / 6000 = 10 ns : le CL se compte en cycles, qui raccourcissent quand la fréquence monte.
:::

::: culture Ressources
- [JEDEC : standards mémoire](https://www.jedec.org/) · [What Every Programmer Should Know About Memory](https://people.freebsd.org/~lstewart/articles/cpumemory.pdf) · [Google Project Zero : Rowhammer (2015)](https://googleprojectzero.blogspot.com/2015/03/exploiting-dram-rowhammer-bug-to-gain.html)
:::
