---
title: Stockage — disque dur, mémoire flash et contrôleur de SSD
subtitle: La mécanique d'un disque dur, la physique d'une cellule flash, et tout ce que le contrôleur d'un SSD fait en coulisse pour le rendre rapide et durable.
domains: DATA, BIG DATA
tags: stockage, disque dur, HDD, plateaux, têtes, pistes, secteurs, temps d'accès, latence rotationnelle, CMR, SMR, mémoire flash, NAND, cellule, SLC, MLC, TLC, QLC, 3D NAND, usure, cycles d'écriture, SSD, contrôleur, FTL, wear leveling, garbage collection, TRIM, cache SLC, DRAM-less, HMB, amplification d'écriture
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Expliquer le fonctionnement mécanique d'un disque dur et calculer son temps d'accès ; décrire une cellule flash NAND et l'effet du nombre de bits par cellule sur densité, vitesse et endurance ; comprendre le rôle du contrôleur de SSD (FTL, répartition de l'usure, ramasse-miettes, TRIM, cache SLC) et l'amplification d'écriture.
---

::: goal Prérequis
- [[Cours/memoire-vive/Index Mémoire vive|La mémoire vive]] (volatile) : ici, des mémoires **non volatiles**.
:::

## 1. Le disque dur (HDD)

Un **disque dur** stocke les données sous forme d'**aimantation** sur des **plateaux** qui tournent en permanence (5 400, 7 200 ou 10 000 tours par minute). Des **têtes** de lecture/écriture, portées par un bras, flottent à quelques **nanomètres** au-dessus de la surface.

```text
        plateau (vue de dessus)                 organisation
     ╭──────────────────────╮
     │   ╭──────────────╮   │        piste : un cercle concentrique
     │   │   ╭──────╮   │   │        secteur : une portion de piste (4 096 octets aujourd'hui)
     │   │   │  ●   │   │   │ ◄──┐   cylindre : la même piste sur tous les plateaux
     │   │   ╰──────╯   │   │    │
     │   ╰──────────────╯   │    bras + tête
     ╰──────────────────────╯
```

Lire un secteur demande :

1. un **temps de positionnement** (*seek*) : déplacer le bras sur la bonne piste, en moyenne 4 à 10 ms ;
2. une **latence rotationnelle** : attendre que le secteur passe sous la tête, en moyenne **une demi-rotation** ;
3. le **transfert** lui-même, rapide une fois sur place.

```python
def temps_acces_ms(seek_ms, tours_par_minute):
    demi_tour_ms = 0.5 * 60_000 / tours_par_minute
    return seek_ms + demi_tour_ms

for rpm, seek in [(5400, 12), (7200, 8.5), (10000, 4.5)]:
    t = temps_acces_ms(seek, rpm)
    print(f"{rpm:>5} tr/min : {t:5.1f} ms par accès aléatoire → ≈ {1000 / t:.0f} IOPS")
print("SSD NVMe : ≈ 0,05 à 0,1 ms par lecture aléatoire → des centaines de milliers d'IOPS")
```

Un disque dur ne fait donc qu'une **centaine d'opérations aléatoires par seconde** (IOPS), alors qu'en lecture **séquentielle** (sans déplacer le bras) il atteint 150 à 280 Mo/s. Il reste imbattable en **coût par téraoctet** (disques de 20 à 30 To pour les datacenters) : c'est le support des archives, des sauvegardes et des lacs de données froids.

| Technique d'enregistrement | Principe | Conséquence |
| --- | --- | --- |
| **CMR** (conventionnel) | pistes côte à côte | écritures aléatoires normales |
| **SMR** (*shingled*) | pistes qui se chevauchent comme des tuiles, pour plus de densité | réécrire une piste oblige à réécrire les voisines : écritures aléatoires soutenues **très lentes** ; à éviter pour un NAS en RAID |

Un disque dur craint les **chocs** pendant qu'il tourne (la tête peut toucher le plateau) : c'est l'une des raisons pour lesquelles les portables sont passés au SSD.

## 2. La mémoire flash NAND

Un SSD stocke les bits dans des **cellules** de mémoire flash : des transistors dotés d'une couche capable de **piéger des électrons** (grille flottante ou piège de charge). La quantité de charge piégée modifie la tension de seuil du transistor, et elle **reste** sans alimentation : la mémoire est **non volatile**.

En distinguant plusieurs **niveaux** de charge, une cellule stocke plusieurs bits :

| Type | Bits par cellule | Niveaux de tension | Endurance typique (cycles d'effacement) | Usage |
| --- | --- | --- | --- | --- |
| **SLC** | 1 | 2 | ≈ 50 000 à 100 000 | industriel, caches |
| **MLC** | 2 | 4 | ≈ 3 000 à 10 000 | anciens SSD haut de gamme |
| **TLC** | 3 | 8 | ≈ 1 000 à 3 000 | **la majorité des SSD actuels** |
| **QLC** | 4 | 16 | ≈ 500 à 1 000 | grandes capacités bon marché, lecture surtout |

Plus il y a de niveaux, plus ils sont **rapprochés** : la lecture et l'écriture sont plus lentes (il faut programmer précisément la charge) et la cellule tolère moins de cycles avant que l'usure de l'isolant ne brouille les niveaux.

Les puces modernes sont en **3D NAND** : au lieu de réduire encore la taille des cellules (ce qui les rendait fragiles), on **empile** des couches de cellules verticalement, de quelques dizaines en 2013 à plus de 300 couches aujourd'hui.

Contraintes fondamentales de la flash :

- on **lit** et on **écrit** par **pages** (4 à 16 Kio) ;
- on ne peut **pas réécrire** une page en place : il faut d'abord l'**effacer**, et l'effacement se fait par **blocs** entiers (plusieurs mégaoctets, des centaines de pages) ;
- chaque effacement **use** les cellules.

## 3. Le contrôleur de SSD

Le **contrôleur** est un véritable petit ordinateur (processeur multicœur, firmware) qui masque ces contraintes et présente au système un disque ordinaire, dont on peut réécrire n'importe quel bloc logique.

| Fonction | Rôle |
| --- | --- |
| **FTL** (*Flash Translation Layer*) | table de correspondance entre adresses **logiques** (vues par l'OS) et pages **physiques** ; une réécriture va dans une **nouvelle** page, l'ancienne est marquée invalide |
| **répartition de l'usure** (*wear leveling*) | répartit les écritures sur toutes les cellules, pour qu'aucune ne s'use avant les autres |
| **ramasse-miettes** (*garbage collection*) | regroupe les pages encore valides d'un bloc partiellement invalide dans un autre bloc, puis efface le bloc libéré |
| **TRIM** | commande par laquelle l'OS signale les blocs **supprimés** : le SSD sait qu'il n'a plus à les conserver, ce qui allège le ramasse-miettes |
| **surprovisionnement** | une partie de la capacité (7 à 28 %) est réservée et invisible, pour avoir toujours des blocs libres |
| **cache SLC** | une partie de la flash TLC ou QLC est utilisée en mode **1 bit par cellule** pour absorber les écritures rapidement, puis les données sont recopiées en TLC/QLC au repos |
| **ECC** | codes correcteurs puissants (LDPC), indispensables avec la flash dense |
| **cache DRAM** | stocke la table de la FTL pour des accès rapides ; les SSD **sans DRAM** (*DRAM-less*) utilisent un peu de la RAM de l'hôte (**HMB**, *Host Memory Buffer*) ou sont plus lents en accès aléatoire |

### L'amplification d'écriture

À cause du ramasse-miettes, écrire 1 Go côté système peut provoquer **plus** d'écritures physiques dans la flash (on recopie des pages valides). Le rapport est l'**amplification d'écriture** :

\[ WAF = \frac{\text{octets écrits dans la flash}}{\text{octets écrits par l'hôte}} \]

```python
def amplification(pages_valides_par_bloc, pages_par_bloc=256):
    """Pour libérer un bloc, on recopie ses pages encore valides : coût par page réellement libérée."""
    libres = pages_par_bloc - pages_valides_par_bloc
    return (libres + pages_valides_par_bloc) / libres      # pages écrites / pages utiles libérées

for valides in (0, 64, 128, 192, 240):
    print(f"bloc à recycler avec {valides:3} pages valides sur 256 → WAF ≈ {amplification(valides):.1f}")
```

Plus le disque est **plein** (moins de blocs presque vides à recycler), plus l'amplification grimpe, et avec elle l'usure et la baisse de performance. D'où les conseils : garder 10 à 20 % d'espace libre, laisser TRIM activé (c'est le cas par défaut sur les systèmes récents), et ne pas défragmenter un SSD (inutile, l'accès aléatoire y est rapide, et cela l'use).

Le cache SLC explique un comportement déroutant : un SSD affiche 5 Go/s en écriture… pendant quelques dizaines de gigaoctets, puis tombe à quelques centaines de Mo/s (voire moins qu'un disque dur pour certains QLC) quand le cache est plein. Pour écrire de gros jeux de données, c'est le débit **après** le cache qui compte.

::: quiz Quiz 1.1 — Disque dur
Pourquoi un disque dur à 7 200 tr/min ne fait-il qu'une centaine d'accès aléatoires par seconde ?

- [ ] Parce que son interface SATA est limitée à 100 opérations par seconde
- [x] Parce que chaque accès aléatoire demande de déplacer le bras (quelques ms) et d'attendre en moyenne une demi-rotation (≈ 4,2 ms)
- [ ] Parce que les plateaux sont en verre
- [ ] Parce que le cache est trop petit
  > \(0{,}5 \times 60\,000 / 7\,200 \approx 4{,}17\) ms de latence rotationnelle, plus ≈ 8,5 ms de positionnement : environ 12,7 ms par accès, soit à peu près 80 accès par seconde. Les lectures séquentielles évitent ces délais.
:::

::: quiz Quiz 1.2 — Flash
Pourquoi un SSD QLC s'use-t-il plus vite qu'un SSD TLC ?

- [ ] Parce qu'il a moins de cellules
- [x] Parce qu'il distingue 16 niveaux de charge au lieu de 8 : les niveaux sont plus serrés, et l'usure de l'isolant les rend indistincts après moins de cycles
- [ ] Parce qu'il n'a pas de contrôleur
- [ ] Parce qu'il utilise des plateaux magnétiques
  > Chaque bit supplémentaire par cellule double le nombre de niveaux. La densité augmente, mais la marge entre niveaux diminue, ce qui réduit l'endurance et ralentit l'écriture.
:::

::: quiz Quiz 1.3 — TRIM
À quoi sert la commande TRIM ?

- [ ] À compresser les fichiers
- [ ] À défragmenter le SSD
- [x] À indiquer au SSD quels blocs logiques ne contiennent plus de données utiles (fichiers supprimés), pour qu'il n'ait plus à les recopier lors du ramasse-miettes
- [ ] À effacer le SSD de façon sécurisée
  > Sans TRIM, le SSD ignore qu'un fichier a été supprimé (le système de fichiers ne fait que le marquer libre) et continue de déplacer ces pages « mortes ». TRIM réduit l'amplification d'écriture et maintient les performances.
:::

::: exo Exercice 1 — Choisir le support d'un lac de données
Une équipe doit stocker 400 To de journaux bruts (lus surtout par gros fichiers séquentiels par des jobs Spark nocturnes), 5 To de tables Parquet consultées toute la journée de façon aléatoire par un moteur SQL, et 200 Go de base PostgreSQL transactionnelle.

Propose le support de chaque partie (HDD CMR, HDD SMR, SSD QLC, SSD TLC avec DRAM) en justifiant, avec les ordres de grandeur d'IOPS et de coût.
?? Voir la solution
| Données | Support | Pourquoi |
| --- | --- | --- |
| 400 To de journaux bruts, lus séquentiellement une fois par jour | **disques durs CMR** de grande capacité (ou stockage objet dans le cloud, lui-même sur disques durs) | coût par To le plus bas ; les lectures séquentielles atteignent 200 Mo/s ou plus par disque, multipliés par le nombre de disques ; le SMR est possible pour de l'archive écrite une fois, mais déconseillé si l'on réécrit ou si l'on reconstruit un RAID |
| 5 To de Parquet consultés aléatoirement | **SSD** (QLC acceptable, car **lecture** majoritaire) | des centaines de milliers d'IOPS contre une centaine par disque dur ; le QLC baisse le coût par To, son endurance suffit pour des données surtout lues |
| 200 Go PostgreSQL transactionnel | **SSD NVMe TLC avec DRAM**, de qualité « datacenter » (protection contre les coupures de courant), en miroir | écritures aléatoires nombreuses et petites (journal WAL) : il faut de l'endurance, une latence stable et de la sécurité des données |

Ordres de grandeur : un disque dur fait ≈ 100 à 200 IOPS et coûte de l'ordre d'une quinzaine d'euros par To ; un SSD QLC plusieurs dizaines de milliers à des centaines de milliers d'IOPS, pour plusieurs fois ce prix par To. On parle d'**étagement** (*tiering*) : données chaudes sur SSD, froides sur disque dur ou stockage objet, archives sur bandes magnétiques ou classes d'archivage du cloud.
:::

::: culture Repères
- **1956** : l'IBM 350 RAMAC, premier disque dur, stocke 3,75 Mo sur 50 plateaux de 61 cm. **1980** : le premier disque 5,25 pouces (Seagate ST-506, 5 Mo).
- **1980-1987** : Fujio Masuoka (Toshiba) invente la mémoire flash NOR, puis NAND. **2013** : Samsung commercialise la première 3D NAND (V-NAND, 24 couches).
- **2011** : la norme **NVMe** remplace l'AHCI (conçu pour les disques durs) par un protocole pensé pour la flash, avec des milliers de files d'attente parallèles.

Ressources : [Backblaze : statistiques de fiabilité des disques durs](https://www.backblaze.com/cloud-storage/resources/hard-drive-test-data), [NVM Express](https://nvmexpress.org/), [SSD (Wikipédia)](https://fr.wikipedia.org/wiki/Solid-state_drive), [Mémoire flash (Wikipédia)](https://fr.wikipedia.org/wiki/M%C3%A9moire_flash).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Disque dur | plateaux magnétiques, têtes, pistes, secteurs ; temps d'accès = positionnement + demi-rotation ≈ 10 ms ; ~100 IOPS ; séquentiel rapide ; coût par To imbattable ; CMR contre SMR |
| Flash NAND | charge piégée, non volatile ; SLC à QLC : densité contre vitesse et endurance ; 3D NAND empilée ; lecture/écriture par pages, effacement par blocs |
| Contrôleur | FTL, répartition de l'usure, ramasse-miettes, TRIM, surprovisionnement, cache SLC, ECC, DRAM ou HMB |
| Amplification d'écriture | augmente quand le disque est plein ; garder de l'espace libre ; ne pas défragmenter un SSD ; débit après saturation du cache SLC |

## 🔗 Voir aussi

- **Matière** : [[Cours/stockage/Index Stockage|Index Stockage]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/stockage/md/1-interfaces-performances-raid|Interfaces, performances, santé, RAID et systèmes de fichiers]]
- **Liens** : [[Cours/memoire-vive/Index Mémoire vive|Mémoire vive]] · [[Cours/carte-mere/Index Carte mère|Carte mère]] · [[Cours/big-data/Index Big Data|Big Data]]
