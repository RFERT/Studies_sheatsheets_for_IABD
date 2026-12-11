---
title: Carte mère — anatomie, alimentation du processeur et formats
subtitle: Le circuit imprimé qui relie tout, les VRM qui transforment le 12 V en un courant énorme sous 1 V, et les formats du PC de bureau au téléphone.
domains: DATA, IA
tags: carte mère, PCB, circuit imprimé, couches, socket, LGA, PGA, BGA, emplacements, connecteurs, VRM, régulateur de tension, phases, MOSFET, bobines, condensateurs, convertisseur abaisseur, buck, ATX, micro-ATX, Mini-ITX, carte mère de portable, carte mère de téléphone
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Identifier les éléments d'une carte mère (socket, emplacements, connecteurs, VRM, chipset, puce de firmware) ; expliquer pourquoi le processeur a besoin d'un régulateur multiphase et calculer les courants en jeu ; comparer les sockets LGA, PGA et BGA ; choisir un format (ATX, micro-ATX, Mini-ITX) et comprendre les cartes de portables et de téléphones.
---

::: goal Prérequis
- [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Architecture des ordinateurs]] (bus) ; loi d'Ohm élémentaire (\(P = U \times I\)), rappelée dans le cours Électronique & IoT.
:::

## 1. Anatomie d'une carte mère

La **carte mère** est un **circuit imprimé** (PCB) qui porte et relie tous les composants : elle distribue l'**énergie**, les **signaux** (bus PCIe, mémoire, USB) et l'**horloge**.

```text
 ┌──────────────────────────────── Carte mère ATX (305 × 244 mm) ────────────────────────────────┐
 │ [ports arrière : USB, réseau, audio, vidéo]   [VRM ▓▓▓▓▓▓▓▓]  [connecteur 8 broches CPU 12 V]  │
 │                                               ┌──────────┐   ║║║║ emplacements mémoire DDR5    │
 │                                    [VRM ▓▓]   │  SOCKET  │   ║║║║ (2 canaux × 2 barrettes)     │
 │                                               │   CPU    │                                    │
 │                                               └──────────┘   [connecteur 24 broches ATX]      │
 │ [═══════ PCIe x16 (carte graphique, lignes du CPU) ═══════]  [M.2 n°1 : SSD NVMe (CPU)]       │
 │                                                                                                │
 │ [═══ PCIe x4 (lignes du chipset) ═══]    [CHIPSET + radiateur]   [M.2 n°2 et 3]  [SATA ×4]    │
 │ [puce audio]  [puce réseau]  [puce firmware SPI]  [pile CMOS]   [connecteurs façade, ventilos]│
 └────────────────────────────────────────────────────────────────────────────────────────────────┘
```

| Élément | Rôle |
| --- | --- |
| **socket** | support du processeur ; fixe la **compatibilité** (génération de processeurs) |
| **VRM** | régulateurs qui alimentent le processeur (section 2) |
| **emplacements mémoire** | DIMM (bureau) ou SO-DIMM ; reliés directement au contrôleur du processeur |
| **emplacements PCIe** | cartes graphiques, cartes d'extension ; certains reliés au processeur, d'autres au chipset |
| **M.2** | SSD NVMe (et parfois cartes Wi-Fi) |
| **chipset** | concentrateur d'entrées/sorties supplémentaires (voir le module 2) |
| **puce de firmware** | flash SPI qui contient l'UEFI (voir le cours Firmware) |
| **pile CMOS** | pile bouton CR2032 qui alimente l'horloge temps réel quand le PC est débranché |
| **connecteurs d'alimentation** | 24 broches (carte), 8 broches EPS 12 V (processeur), parfois un second 4 ou 8 broches |

Le PCB d'une carte mère compte typiquement de **6 à 12 couches** de cuivre séparées par des isolants : les couches internes servent de plans de masse et d'alimentation, et de pistes de signal. Les signaux à très haut débit (PCIe 5.0, DDR5) exigent des pistes de longueur et d'impédance **contrôlées** au dixième de millimètre près : c'est l'une des raisons du coût des cartes récentes.

### Les sockets

| Type | Principe | Exemples |
| --- | --- | --- |
| **LGA** (*Land Grid Array*) | les broches sont **sur le socket**, le processeur a des pastilles plates | Intel (LGA 1700, 1851), AMD AM5, serveurs |
| **PGA** (*Pin Grid Array*) | les broches sont **sous le processeur** | ancien AMD AM4 |
| **BGA** (*Ball Grid Array*) | le processeur est **soudé** sur la carte par des billes | portables, téléphones, mini-PC : non remplaçable |

Une broche tordue sur un socket LGA rend la carte mère inutilisable : on manipule le capot de protection avec soin et on pose le processeur **sans le faire glisser** (voir le cours Monter un PC).

## 2. Les VRM : alimenter le processeur

L'alimentation fournit du **12 V** ; un cœur de processeur fonctionne sous environ **0,8 à 1,4 V**, avec une tension qui varie des milliers de fois par seconde selon la charge (états P, turbo). Il faut donc un **régulateur de tension** (VRM, *Voltage Regulator Module*) placé tout près du socket.

\[ P = U \times I \quad \Rightarrow \quad I = \frac{P}{U} \]

```python
def courant(puissance_w, tension_v):
    return puissance_w / tension_v

for nom, p, u in [("portable 28 W", 28, 1.0), ("bureau 125 W", 125, 1.25), ("haut de gamme 250 W", 250, 1.3)]:
    i = courant(p, u)
    print(f"{nom:20} : {i:6.1f} A sous {u} V  ({courant(p, 12):5.1f} A côté 12 V)")

# Pertes dans les pistes et connecteurs : P_pertes = R × I²
r = 0.0005                                     # 0,5 milliohm de résistance de chemin
print(f"pertes à 192 A : {r * 192**2:.1f} W   ; à 16 A : {r * 16**2:.2f} W")
```

Un processeur de bureau qui consomme 250 W sous 1,3 V tire **près de 200 ampères**, plus que le courant de démarrage d'une voiture. Transporter un tel courant sur de longues distances serait impossible : les pertes \(R \times I^2\) explosent. On achemine donc la puissance en **12 V** (une vingtaine d'ampères seulement), puis on la convertit **au plus près** du processeur.

Le VRM est un **convertisseur abaisseur** (*buck converter*) : des **MOSFET** commutent très vite (de l'ordre de 500 kHz à 1 MHz), une **bobine** lisse le courant et des **condensateurs** stabilisent la tension. Un seul étage ne peut pas fournir 200 A proprement : on met plusieurs **phases** en parallèle, décalées dans le temps, chacune fournissant une partie du courant.

| Paramètre | Effet |
| --- | --- |
| **nombre de phases** (8, 12, 16, 20…) | chaque phase fournit moins de courant : moins de chaleur, tension plus stable |
| **courant nominal** des étages (50, 70, 90 A) | marge de puissance |
| **refroidissement** (radiateurs sur les VRM) | un VRM trop chaud fait baisser la fréquence du processeur (throttling des VRM) |
| **contrôleur numérique** | ajuste la tension à la demande du processeur (protocoles SVID chez Intel, SVI3 chez AMD) |

Sur un portable, le VRM est plus petit et dimensionné pour une enveloppe de 15 à 60 W ; sur un téléphone, une puce de gestion d'énergie (**PMIC**) fournit des dizaines de tensions différentes à la puce principale et aux composants.

## 3. Les formats

| Format | Dimensions | Emplacements typiques | Usage |
| --- | --- | --- | --- |
| **E-ATX** | jusqu'à 305 × 330 mm | 4+ PCIe x16, 8 DIMM | stations de travail |
| **ATX** | 305 × 244 mm | 3-4 PCIe, 4 DIMM, 3-5 M.2 | PC de bureau standard |
| **micro-ATX** | 244 × 244 mm | 2-3 PCIe, 2-4 DIMM | PC compact, bon rapport prix/extensibilité |
| **Mini-ITX** | 170 × 170 mm | **1** PCIe, 2 DIMM, 1-2 M.2 | PC très compacts ; peu d'extensions, VRM et refroidissement plus contraints |

Le format fixe aussi les **trous de fixation** et l'emplacement de la plaque arrière : un boîtier ATX accepte en général les cartes ATX, micro-ATX et Mini-ITX.

### Portables et téléphones

Dans un **portable**, la carte mère est **sur mesure** pour chaque modèle : processeur soudé (BGA), mémoire souvent soudée, découpes autour de la batterie et des ventilateurs. Dans un **téléphone**, elle est miniaturisée à l'extrême : composants sur les **deux faces**, souvent en **sandwich** (deux cartes empilées et reliées par un intercalaire), et le processeur porte la mémoire LPDDR **empilée au-dessus** de lui (*package-on-package*). Résultat : très compact, mais quasiment irréparable au niveau des composants ; on remplace la carte entière (voir les cours Smartphone et Diagnostic).

::: quiz Quiz 1.1 — VRM
Pourquoi la puissance du processeur est-elle transportée en 12 V et convertie au plus près du socket ?

- [ ] Parce que le processeur fonctionne en 12 V
- [x] Parce qu'à puissance égale, le courant est 10 fois plus faible en 12 V qu'en 1,2 V, et les pertes \(R I^2\) dans les câbles et pistes sont donc 100 fois plus faibles
- [ ] Parce que les bobines ne fonctionnent qu'en 12 V
- [ ] Pour des raisons esthétiques
  > \(I = P / U\) ; les pertes varient en \(I^2\). Le même principe explique les lignes à très haute tension du réseau électrique.
:::

::: quiz Quiz 1.2 — Sockets
Sur quel type de support les broches sont-elles sur la carte mère et non sur le processeur ?

- [x] LGA
- [ ] PGA
- [ ] BGA
- [ ] M.2
  > LGA : le socket porte des centaines de contacts à ressort ; le processeur n'a que des pastilles. Le BGA est soudé ; le M.2 est un connecteur de carte d'extension (SSD).
:::

::: quiz Quiz 1.3 — Format
Tu montes un PC compact pour l'IA locale avec **deux** cartes graphiques. Quel format exclure d'emblée ?

- [ ] ATX
- [ ] E-ATX
- [x] Mini-ITX, qui n'a qu'un seul emplacement PCIe
- [ ] micro-ATX
  > Le Mini-ITX n'a qu'un emplacement d'extension. Pour deux cartes graphiques, il faut aussi vérifier l'espacement des emplacements (cartes épaisses de 3 emplacements), le nombre de lignes PCIe disponibles et la capacité de l'alimentation.
:::

::: exo Exercice 1 — Évaluer un VRM
Un processeur de 170 W de TDP peut consommer jusqu'à 230 W en turbo, sous 1,3 V. Une carte mère A annonce 12 phases de 60 A, une carte B 16 phases de 90 A.

1. Quel courant le processeur demande-t-il au maximum ? Combien d'ampères par phase sur chaque carte ?
2. En supposant un rendement de 90 % pour le VRM, quelle puissance est dissipée en chaleur par le VRM ? Qu'en conclure ?
?? Voir la solution
```python
p_max, u = 230, 1.3
i = p_max / u
print(f"courant max : {i:.0f} A")
for carte, phases, nominal in [("A", 12, 60), ("B", 16, 90)]:
    par_phase = i / phases
    print(f"carte {carte} : {par_phase:.1f} A par phase ({par_phase / nominal:.0%} de la capacité nominale)")

rendement = 0.90
pertes = p_max / rendement - p_max
print(f"chaleur dans le VRM : {pertes:.0f} W")
```

1. Environ 177 A. Carte A : ≈ 14,7 A par phase (25 % du nominal) ; carte B : ≈ 11 A par phase (12 %). Les deux suffisent largement sur le papier ; B aura des étages plus froids et plus de marge.
2. À 90 % de rendement, le VRM dissipe environ **26 W** sous forme de chaleur, concentrés sur une petite surface : sans radiateur ni flux d'air (boîtier mal ventilé, refroidissement liquide qui ne souffle pas sur la carte), les VRM chauffent et peuvent brider le processeur. Conclusion : le nombre de phases est un argument marketing ; la qualité des étages, le refroidissement et les tests indépendants de température des VRM comptent davantage.
:::

::: culture Repères
- **1981** : l'IBM PC popularise l'architecture ouverte et la carte mère à emplacements d'extension. **1995** : Intel publie le format **ATX**, toujours en usage ; **2001** : VIA crée le Mini-ITX.
- **1995** : avec le Pentium Pro apparaissent les modules régulateurs de tension (VRM) séparés ; depuis, le nombre de phases n'a cessé de croître avec les courants.
- **2015-2017** : les cartes mères « gaming » font des VRM un argument de vente, et les testeurs indépendants commencent à mesurer leurs températures.

Ressources : [Format ATX (Wikipédia)](https://fr.wikipedia.org/wiki/Format_ATX), [Convertisseur Buck (Wikipédia)](https://fr.wikipedia.org/wiki/Convertisseur_Buck), [iFixit : guides de démontage](https://fr.ifixit.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Anatomie | socket, VRM, DIMM, PCIe, M.2, chipset, puce de firmware, pile CMOS, connecteurs 24 broches et EPS 12 V ; PCB de 6 à 12 couches |
| Sockets | LGA (broches sur la carte), PGA (sur le processeur), BGA (soudé) |
| VRM | 12 V → ≈ 1 V ; \(I = P/U\) : jusqu'à 200 A ; pertes \(RI^2\) ; convertisseur abaisseur multiphase ; refroidissement |
| Formats | E-ATX, ATX, micro-ATX, Mini-ITX (un seul PCIe) ; cartes sur mesure des portables ; sandwich et package-on-package des téléphones |

## 🔗 Voir aussi

- **Matière** : [[Cours/carte-mere/Index Carte mère|Index Carte mère, chipset & bus]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/carte-mere/md/1-chipset-pcie-controleurs|Chipset, PCIe et contrôleurs intégrés]]
- **Liens** : [[Cours/processeur/Index Processeur|Processeur]] · [[Cours/energie/Index Énergie|Énergie]] · [[Cours/monter-pc/Index Monter un PC|Monter un PC]]
