---
title: Énergie — alimentation de PC, batteries lithium-ion et charge
subtitle: Du courant alternatif de la prise au courant continu des composants, et de la cellule lithium-ion à la charge rapide USB Power Delivery.
domains: DATA, IA
tags: énergie, alimentation, bloc d'alimentation, PSU, AC, DC, redresseur, rails, 12 V, rendement, 80 PLUS, protections, ATX 3.1, 12V-2x6, batterie, lithium-ion, lithium-polymère, cellule, tension, capacité, mAh, Wh, cycles, vieillissement, BMS, USB Power Delivery, PPS, charge rapide, Qi, Qi2, recharge optimisée
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Expliquer la conversion du courant alternatif en continu dans une alimentation de PC et lire ses caractéristiques (rails, rendement 80 PLUS, protections) ; dimensionner une alimentation ; comprendre la chimie et les grandeurs d'une batterie lithium-ion (tension, mAh, Wh, cycles) et ce qui la fait vieillir ; décrire le rôle du BMS, de l'USB Power Delivery et de la charge sans fil.
---

::: goal Prérequis
- Notions d'électricité : tension (V), courant (A), puissance \(P = U \times I\) (voir le cours Électronique & IoT).
- [[Cours/carte-mere/md/0-anatomie-vrm-formats|VRM de la carte mère]].
:::

## 1. L'alimentation d'un PC

La prise murale fournit du courant **alternatif** (230 V, 50 Hz en Europe). Les composants veulent du courant **continu**, à basse tension et parfaitement stable. Le **bloc d'alimentation** (PSU, *Power Supply Unit*) fait cette conversion.

```text
 230 V alternatif → [filtre anti-parasites] → [redresseur + PFC] → ≈ 400 V continu
     → [découpage à haute fréquence + transformateur] → [redressement + filtrage]
     → 12 V (l'essentiel de la puissance), 5 V et 3,3 V (souvent produits à partir du 12 V)
```

Les alimentations modernes sont **à découpage** : elles hachent le courant à des dizaines ou centaines de kilohertz, ce qui permet d'utiliser un **petit** transformateur (une alimentation de 1 000 W tient dans une boîte de 15 cm). Le circuit **PFC** (correction du facteur de puissance) fait absorber au bloc un courant propre et sinusoïdal, et le rend compatible de 100 à 240 V.

| Sortie (rail) | Alimente |
| --- | --- |
| **+12 V** | presque tout : processeur (via les VRM), carte graphique, disques durs ; c'est **le** rail qui compte |
| +5 V | USB, certains SSD et ventilateurs, logique de veille (+5 V SB, qui reste alimenté quand le PC est éteint) |
| +3,3 V | M.2, certaines puces de la carte mère |

Les normes récentes (**ATX 3.0/3.1**) imposent de supporter des **pics** brefs de consommation (une carte graphique peut demander le double de sa puissance nominale pendant quelques millisecondes) et introduisent le connecteur **12V-2x6** (successeur du 12VHPWR), qui fournit jusqu'à 600 W à une carte graphique par un seul câble, à condition d'être **parfaitement enfoncé** (des connecteurs mal insérés ont fondu).

### Le rendement et la certification 80 PLUS

Une alimentation n'est pas parfaite : une partie de l'énergie part en **chaleur**. Le **rendement** est \(\eta = P_{\text{sortie}} / P_{\text{entrée}}\).

| Certification 80 PLUS (230 V, Europe) | à 20 % de charge | à 50 % | à 100 % |
| --- | --- | --- | --- |
| Bronze | 85 % | 88 % | 85 % |
| Gold | 90 % | 92 % | 89 % |
| Platinum | 92 % | 94 % | 90 % |
| Titanium | 94 % | 96 % | 91 % |

(Valeurs de la grille « 230 V EU interne » ; les seuils sont un peu plus bas en 115 V. Une autre certification, Cybenetics, mesure plus finement, y compris le bruit.) Le rendement est généralement **maximal vers 40 à 60 %** de la charge nominale.

```python
def puissance_murale(charge_w, rendement):
    return charge_w / rendement

charge = 450                                         # W consommés par les composants en charge
for nom, eta in [("Bronze", 0.88), ("Gold", 0.92), ("Titanium", 0.96)]:
    prise = puissance_murale(charge, eta)
    pertes = prise - charge
    kwh_an = prise * 8 * 365 / 1000                  # 8 h de calcul par jour
    print(f"{nom:8}: {prise:5.0f} W à la prise, {pertes:3.0f} W de chaleur, {kwh_an:5.0f} kWh/an")
```

### Les protections

Une bonne alimentation coupe le courant en cas de problème : **OCP** (surintensité), **OVP**/**UVP** (surtension, sous-tension), **OPP** (surpuissance), **SCP** (court-circuit), **OTP** (surchauffe). Une alimentation bas de gamme sans protections sérieuses peut, en mourant, emporter la carte mère et les disques : c'est le dernier composant sur lequel économiser.

### Dimensionner

On additionne les consommations **maximales** (processeur en turbo, carte graphique), on ajoute une marge de **30 à 50 %** pour les pics et le vieillissement, et pour rester dans la zone de meilleur rendement. Un PC avec un processeur de 150 W et une carte graphique de 320 W (environ 520 W au total avec le reste) appelle une alimentation de **750 à 850 W** de bonne qualité.

## 2. Les batteries lithium-ion

Téléphones, portables, montres, voitures : presque tout fonctionne sur batterie **lithium-ion**.

### Le principe

Une **cellule** contient deux électrodes, séparées par une membrane et baignées dans un électrolyte :

- l'**anode** (souvent en graphite, parfois avec du silicium) ;
- la **cathode** (oxyde métallique : NMC nickel-manganèse-cobalt, LCO dans les téléphones, LFP lithium-fer-phosphate, plus durable et sûr, dans beaucoup de voitures et de batteries domestiques).

À la **charge**, les ions lithium migrent de la cathode vers l'anode, où ils s'insèrent entre les couches de graphite ; à la **décharge**, ils reviennent vers la cathode, tandis que les électrons parcourent le circuit extérieur : c'est le courant qui alimente l'appareil. Le **lithium-polymère** est une variante à électrolyte gélifié, en poche souple : il épouse la forme des appareils fins.

### Les grandeurs

| Grandeur | Définition | Exemple |
| --- | --- | --- |
| **tension** nominale d'une cellule | ≈ 3,6 à 3,85 V (de ≈ 3,0 V vide à 4,2-4,45 V pleine) | téléphone : 1 cellule ; portable : 3 ou 4 en série (11,4 V, 15,4 V) |
| **capacité** (mAh) | charge électrique stockée, à **une tension donnée** | 5 000 mAh |
| **énergie** (Wh) | ce qui compte vraiment : \(E = U \times Q\) | 5 000 mAh × 3,87 V ≈ 19,4 Wh |
| **cycles** | nombre de charges complètes avant de tomber à environ 80 % de la capacité | 500 à 1 000 (NMC, LCO), 3 000 et plus (LFP) |

```python
def energie_wh(mah, tension_v):
    return mah / 1000 * tension_v

telephone = energie_wh(5000, 3.87)
batterie_externe = energie_wh(20000, 3.7)                   # la capacité est donnée À LA TENSION DES CELLULES
portable = 72                                                # Wh, indiqué sur la batterie
print(f"téléphone : {telephone:.1f} Wh ; batterie externe : {batterie_externe:.0f} Wh ; portable : {portable} Wh")

# Une batterie externe « 20 000 mAh » ne recharge pas 4 fois un téléphone de 5 000 mAh :
rendement_conversion = 0.85                                   # 3,7 V → 5/9 V (USB) → 3,87 V, plus la chaleur
print(f"recharges complètes réelles : {batterie_externe * rendement_conversion / telephone:.1f}")

# Autonomie d'un portable
for usage, watts in [("bureautique", 6), ("visioconférence", 12), ("entraînement GPU", 90)]:
    print(f"{usage:17}: {portable / watts:4.1f} h")
```

Les **mAh** n'ont de sens qu'à tension égale : pour comparer des batteries de tensions différentes, ou savoir si on peut prendre l'avion avec (limite usuelle de **100 Wh** par batterie en cabine sans autorisation), il faut les **Wh**.

### Le vieillissement

Une batterie perd de la capacité avec le **temps** (vieillissement calendaire) et l'**usage** (cycles), d'autant plus vite que :

- elle reste longtemps à **100 %** (tension élevée) ou vide à **0 %** ;
- elle est **chaude** (au-delà de 35-40 °C : en plein soleil, en charge rapide en jouant) ;
- on la charge ou décharge très rapidement.

D'où les fonctions de **recharge optimisée** des téléphones et portables (s'arrêter à 80 % et finir juste avant l'heure habituelle de débranchement, ou plafonner à 80 % pour un portable toujours branché). Une batterie **gonflée** (production de gaz par dégradation) est **dangereuse** : ne pas la percer ni la charger, la faire remplacer et la déposer dans un point de collecte (voir le cours Diagnostic).

## 3. Gérer et charger la batterie

Le **BMS** (*Battery Management System*) est l'électronique intégrée au bloc batterie. Il :

- surveille la **tension** de chaque cellule, le **courant** et la **température** ;
- **coupe** en cas de surcharge, de décharge profonde, de court-circuit ou de surchauffe ;
- **équilibre** les cellules en série pour qu'elles restent au même niveau ;
- estime l'**état de charge** (le pourcentage affiché) et l'**état de santé** (capacité restante par rapport à l'origine).

La charge suit un profil **CC/CV** : courant constant (rapide) jusqu'à environ 4,2 V par cellule, puis tension constante avec un courant qui décroît. C'est pourquoi les derniers 20 % sont toujours plus lents.

### USB Power Delivery

Le **USB Power Delivery** (USB PD) est le protocole de **négociation** de puissance sur USB-C : le chargeur annonce ce qu'il sait fournir, l'appareil choisit.

| Mode | Tensions | Puissance maximale |
| --- | --- | --- |
| USB par défaut | 5 V | 2,5 à 15 W |
| **USB PD** (*Standard Power Range*) | 5, 9, 15, 20 V | **100 W** (20 V × 5 A, câble « 5 A » à puce e-marker) |
| **USB PD EPR** (*Extended Power Range*, depuis 2021) | jusqu'à 28, 36, 48 V | **240 W** (48 V × 5 A) |
| **PPS** (*Programmable Power Supply*) | tension réglable par pas de 20 mV | utilisé par la « charge ultra-rapide » de nombreux téléphones (moins de pertes dans le téléphone) |

Monter la **tension** plutôt que le courant permet de transporter plus de puissance dans un câble fin (pertes en \(RI^2\), comme pour les VRM). Les protocoles propriétaires de charge rapide existent encore, mais l'Union européenne impose l'**USB-C** et l'interopérabilité USB PD pour la charge filaire des téléphones (depuis fin 2024) et des portables (depuis avril 2026).

### Charge sans fil

La norme **Qi** (Wireless Power Consortium) transmet l'énergie par **induction** entre deux bobines. **Qi2** (2023) ajoute un alignement **magnétique** (inspiré du MagSafe d'Apple) qui améliore le rendement, à 15 W puis 25 W. La charge sans fil reste moins efficace que le câble (de l'ordre de 70 à 80 % au mieux) et chauffe davantage le téléphone, ce qui accélère son vieillissement si la chaleur n'est pas maîtrisée.

::: quiz Quiz 1.1 — Rendement
Un PC consomme 400 W côté composants avec une alimentation de 92 % de rendement. Quelle puissance tire-t-il à la prise ?

- [ ] 368 W
- [ ] 400 W
- [x] Environ 435 W
- [ ] 492 W
  > \(400 / 0{,}92 \approx 435\) W ; les 35 W de différence deviennent de la chaleur dans l'alimentation. L'erreur fréquente est de multiplier par le rendement au lieu de diviser.
:::

::: quiz Quiz 1.2 — Batterie
Peut-on emporter en cabine une batterie externe de 26 800 mAh dont les cellules sont à 3,7 V, sous la limite courante de 100 Wh ?

- [x] Oui : \(26{,}8 \times 3{,}7 \approx 99\) Wh
- [ ] Non, 26 800 mAh est au-dessus de la limite
- [ ] Oui, car les mAh ne comptent pas
- [ ] Impossible à savoir
  > La limite porte sur l'**énergie** (Wh). 26 800 mAh × 3,7 V ≈ 99,2 Wh : c'est précisément pourquoi on trouve tant de batteries externes de « 26 800 mAh ». Vérifier toujours les règles de la compagnie aérienne.
:::

::: quiz Quiz 1.3 — USB PD
Pourquoi USB PD monte-t-il la tension à 20 V (voire 48 V) pour charger un portable, au lieu de rester à 5 V avec plus de courant ?

- [ ] Parce que les portables fonctionnent en 48 V
- [x] Parce qu'à puissance égale, une tension plus élevée réduit le courant, donc les pertes en \(RI^2\) et l'échauffement du câble et des connecteurs
- [ ] Parce que le 5 V est interdit en Europe
- [ ] Pour charger plus lentement
  > 100 W en 5 V demanderait 20 A, impossible dans un câble USB-C (5 A maximum). En 20 V, 5 A suffisent. Le même raisonnement justifie le 12 V des alimentations de PC et la très haute tension du réseau électrique.
:::

::: exo Exercice 1 — Dimensionner l'énergie d'une station d'entraînement
Une station comprend un processeur de 125 W (jusqu'à 180 W en turbo), une carte graphique de 350 W, 4 SSD et disques (30 W), carte mère, mémoire et ventilateurs (60 W). Elle entraîne des modèles 10 h par jour.

1. Quelle alimentation choisir ?
2. Avec une alimentation Gold (91 % à cette charge) puis Titanium (95 %), quel est le coût électrique annuel à 0,25 €/kWh ?
?? Voir la solution
```python
charge_max = 180 + 350 + 30 + 60
print(f"charge maximale ≈ {charge_max} W → alimentation recommandée ≈ {charge_max * 1.4:.0f} W (marge de 30-50 %) : 850 à 1000 W")

charge_typique = 0.8 * charge_max                     # en entraînement soutenu
heures = 10 * 365
for nom, eta in [("Gold", 0.91), ("Titanium", 0.95)]:
    kwh = charge_typique / eta * heures / 1000
    print(f"{nom:8}: {kwh:5.0f} kWh/an → {kwh * 0.25:4.0f} €/an")
```

1. Charge maximale ≈ 620 W ; avec une marge de 30 à 50 % : une alimentation de **850 W** à **1 000 W** de bonne qualité (ATX 3.x pour encaisser les pics de la carte graphique, connecteur 12V-2x6 correctement enfoncé).
2. Environ 1 990 kWh/an (≈ 500 €) en Gold, contre ≈ 1 910 kWh/an (≈ 480 €) en Titanium : environ 20 € d'écart par an. La Titanium, plus chère à l'achat, se rentabilise lentement ; le gain principal est un peu moins de chaleur et de bruit. Le vrai levier énergétique reste l'**efficacité du calcul** lui-même (précision mixte, arrêt des jobs inutiles, GPU récents plus efficaces par opération).
:::

::: culture Repères
- **1991** : Sony commercialise la première batterie lithium-ion ; **2019** : prix Nobel de chimie pour John Goodenough, Stanley Whittingham et Akira Yoshino, ses inventeurs.
- **2004** : naissance de la certification **80 PLUS** ; **2012** : première version d'USB Power Delivery ; **2021** : USB PD 3.1 et ses 240 W.
- **2008** : création du Wireless Power Consortium ; **2010** : première version de la norme **Qi** ; **2023** : **Qi2**. **2022** : directive européenne 2022/2380 imposant l'USB-C comme port de charge commun.

Ressources : [CLEAResult : 80 PLUS](https://www.clearesult.com/80plus/), [USB-IF : USB Power Delivery](https://www.usb.org/usb-charger-pd), [Battery University](https://batteryuniversity.com/), [Directive (UE) 2022/2380 (EUR-Lex)](https://eur-lex.europa.eu/eli/dir/2022/2380/oj).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Alimentation | alternatif → continu par découpage ; PFC ; le 12 V fait l'essentiel ; ATX 3.x et 12V-2x6 pour les pics des GPU |
| Rendement | 80 PLUS (Bronze à Titanium), optimal vers 50 % de charge ; protections OCP, OVP, OPP, SCP, OTP ; marge de 30 à 50 % |
| Batterie | ions lithium entre anode et cathode ; Wh = mAh × V ; cycles ; NMC, LCO, LFP |
| Vieillissement | chaleur, 100 % prolongé, 0 %, charges violentes ; recharge optimisée ; batterie gonflée = danger |
| Charge | BMS (sécurité, équilibrage, état de charge) ; CC/CV ; USB PD (100 W, 240 W en EPR), PPS ; Qi et Qi2 ; USB-C imposé dans l'UE |

## 🔗 Voir aussi

- **Matière** : [[Cours/energie/Index Énergie|Index Énergie]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/energie/md/1-gestion-energie-refroidissement|Gestion d'énergie et refroidissement]]
- **Liens** : [[Cours/carte-mere/Index Carte mère|Carte mère]] · [[Cours/smartphone/Index Smartphone|Smartphone]] · [[Cours/connectique/Index Connectique|Connectique]]
