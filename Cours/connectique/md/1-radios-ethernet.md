---
title: Connectique — radios (Wi-Fi, Bluetooth, NFC, UWB) et Ethernet
subtitle: Pourquoi le Wi-Fi annonce des débits qu'on n'atteint jamais, ce que changent Wi-Fi 6E et 7, ce que font Bluetooth, NFC et UWB, et comment un paquet voyage sur un câble Ethernet.
domains: DATA, IA
tags: connectique, radio, ondes, fréquence, bande, canal, largeur de canal, modulation, QAM, OFDM, MIMO, flux spatiaux, Shannon, rapport signal sur bruit, Wi-Fi 6, Wi-Fi 6E, Wi-Fi 7, MLO, Bluetooth, Bluetooth Low Energy, NFC, UWB, antennes, Ethernet, PHY, MAC, adresse MAC, trame, MTU, câble catégorie 6, 2,5 Gbit/s, 10 Gbit/s
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer bandes, canaux, modulation (QAM, OFDM) et MIMO ; calculer un débit physique Wi-Fi et le comparer à la limite de Shannon ; comprendre l'écart entre débit annoncé et débit réel ; comparer Wi-Fi 6, 6E et 7 ; situer Bluetooth (classique et LE), NFC et UWB ; décrire la couche physique et liaison d'Ethernet et choisir câbles et débits.
---

::: goal Prérequis
- [[Cours/connectique/md/0-usb-thunderbolt-video-audio|Module 1]] ; [[Cours/reseaux/Index Réseaux|Réseaux]] (modèle en couches, IP, TCP).
:::

## 1. Les bases de la radio

Une liaison radio transmet l'information en modulant une **onde** électromagnétique de fréquence donnée. Plus la fréquence est **élevée**, plus on dispose de **largeur de bande** (donc de débit), mais plus l'onde est **atténuée** par la distance et les obstacles (murs, corps humain).

| Bande | Portée et pénétration | Encombrement | Usage |
| --- | --- | --- | --- |
| **2,4 GHz** | bonne portée, traverse les murs | très encombrée (voisins, Bluetooth, micro-ondes), seulement 3 canaux de 20 MHz sans chevauchement | objets connectés, couverture |
| **5 GHz** | portée moyenne | nombreux canaux, larges (80, 160 MHz) | Wi-Fi rapide |
| **6 GHz** (Wi-Fi 6E/7) | portée plus courte | bande **neuve**, réservée aux appareils récents, canaux de 160 ou 320 MHz | très haut débit, faible latence, dans la même pièce |

### Moduler beaucoup de bits

- **QAM** (*Quadrature Amplitude Modulation*) : chaque symbole prend l'un de \(M\) états (amplitude et phase) et porte \(\log_2 M\) bits : 64-QAM → 6 bits, 1024-QAM (Wi-Fi 6) → 10 bits, 4096-QAM (Wi-Fi 7) → 12 bits. Plus il y a d'états, plus ils sont proches, et plus il faut un **signal propre** (fort rapport signal sur bruit, donc être près du point d'accès).
- **OFDM** : la largeur du canal est découpée en des centaines ou milliers de **sous-porteuses** étroites, transmises en parallèle (plus robustes aux échos). **OFDMA** (Wi-Fi 6) attribue des groupes de sous-porteuses à différents appareils en même temps.
- **MIMO** : plusieurs antennes émettent et reçoivent des **flux spatiaux** distincts en parallèle ; le débit est multiplié par le nombre de flux (2 sur un téléphone ou un portable typique).

### Le débit physique… et ses limites

\[ \text{débit PHY} = \text{flux} \times \frac{\text{sous-porteuses de données} \times \text{bits par symbole} \times \text{taux de codage}}{\text{durée d'un symbole}} \]

Et la **limite de Shannon** borne ce qu'aucune modulation ne peut dépasser sur un canal de largeur \(B\) avec un rapport signal sur bruit \(S/N\) :

\[ C = B \log_2\left(1 + \frac{S}{N}\right) \]

```python
from math import log2

def debit_phy_mbit_s(flux, sous_porteuses, bits_symbole, codage, symbole_us=13.6):
    return flux * sous_porteuses * bits_symbole * codage / symbole_us      # bits par µs = Mbit/s

def shannon_mbit_s(largeur_mhz, snr_db):
    return largeur_mhz * log2(1 + 10 ** (snr_db / 10))

wifi6 = debit_phy_mbit_s(2, 1960, 10, 5 / 6)          # 160 MHz, 1024-QAM, 2 flux
wifi7 = debit_phy_mbit_s(2, 3920, 12, 5 / 6)          # 320 MHz, 4096-QAM, 2 flux
print(f"Wi-Fi 6, 160 MHz, 2 flux : {wifi6:5.0f} Mbit/s ; Wi-Fi 7, 320 MHz, 2 flux : {wifi7:5.0f} Mbit/s")

for snr in (10, 20, 30, 40):
    print(f"limite de Shannon, 160 MHz, S/N = {snr} dB : {shannon_mbit_s(160, snr):5.0f} Mbit/s par flux")
```

Les débits annoncés sur les boîtes (« AX5400 », « BE19000 ») **additionnent** toutes les bandes et supposent le nombre maximal de flux, les canaux les plus larges et un signal parfait. En pratique, on obtient souvent **30 à 60 %** du débit PHY d'un seul lien, car :

- le **signal** baisse avec la distance et les murs : la modulation redescend (256-QAM, 64-QAM…) ;
- le Wi-Fi est un média **partagé** : les appareils parlent chacun leur tour (accès au canal, accusés de réception), avec les **voisins** sur le même canal ;
- les en-têtes et la retransmission des trames perdues consomment du débit.

## 2. Les générations de Wi-Fi

| Génération | Norme | Année | Nouveautés principales | Débit PHY max théorique |
| --- | --- | --- | --- | --- |
| Wi-Fi 4 | 802.11n | 2009 | MIMO, 2,4 et 5 GHz | 600 Mbit/s |
| Wi-Fi 5 | 802.11ac | 2013 | 5 GHz, 256-QAM, canaux 160 MHz, MU-MIMO descendant | ≈ 3,5-6,9 Gbit/s |
| **Wi-Fi 6** | 802.11ax | 2019 | **OFDMA**, 1024-QAM, MU-MIMO montant, *Target Wake Time* (économie d'énergie des objets) | 9,6 Gbit/s |
| **Wi-Fi 6E** | 802.11ax | 2020-2021 | même norme, étendue à la bande **6 GHz** | — |
| **Wi-Fi 7** | 802.11be | 2024 | canaux de **320 MHz**, **4096-QAM**, **MLO** (*Multi-Link Operation* : utiliser plusieurs bandes simultanément, pour le débit et surtout la **latence** et la fiabilité) | ≈ 46 Gbit/s |

En Europe, seule la partie basse de la bande 6 GHz (5 945 à 6 425 MHz) est ouverte au Wi-Fi, ce qui limite le nombre de canaux larges. Pour une maison ou un bureau, la **position** des points d'accès, leur nombre (réseau **maillé**, ou mieux, points d'accès reliés par câble) et le choix des canaux comptent souvent plus que la génération.

## 3. Bluetooth, NFC et UWB

| Technologie | Fréquence | Portée | Débit | Usages |
| --- | --- | --- | --- | --- |
| **Bluetooth Classic** (BR/EDR) | 2,4 GHz | ≈ 10 m | jusqu'à 3 Mbit/s | audio (A2DP), anciens périphériques |
| **Bluetooth Low Energy** (BLE) | 2,4 GHz | 10 à plus de 100 m | ≈ 1-2 Mbit/s | objets connectés, montres, capteurs, balises (des mois sur une pile bouton), **LE Audio** (Bluetooth 5.2+), localisation par mesure de phase (*Channel Sounding*, Bluetooth 6.0) |
| **NFC** | 13,56 MHz | **quelques centimètres** | ≈ 424 kbit/s | paiement sans contact, cartes de transport, badges, appairage ; la portée minuscule est une **sécurité** (il faut un geste volontaire) |
| **UWB** (ultra-large bande) | ≈ 6 à 9 GHz, impulsions très brèves sur 500 MHz et plus | ≈ 10 à 50 m | — | **localisation précise** (≈ 10 cm) par mesure du temps de vol : trackers (AirTag, SmartTag), clés de voiture « mains libres » résistantes aux attaques par relais, transfert dirigé |

Le Bluetooth fonctionne par **sauts de fréquence** (adaptatifs, sur 40 canaux en BLE) pour éviter les interférences avec le Wi-Fi à 2,4 GHz. L'appairage établit une clé partagée ; les appareils en attente diffusent des **annonces**, et les adresses changent régulièrement (adresses aléatoires) pour limiter le **pistage**.

Dans un téléphone ou un portable, ces radios sont souvent regroupées dans **une** puce combinée (Wi-Fi + Bluetooth), reliée à plusieurs **antennes** placées au bord du châssis (le métal bloque les ondes : d'où les fines lignes de plastique sur les coques métalliques des téléphones). Le modem cellulaire (4G/5G) et le GNSS sont traités dans le cours Smartphone.

## 4. Ethernet : du câble au paquet

L'**Ethernet** filaire reste le lien le plus **fiable** : débit garanti, latence basse et stable, pas d'interférences ni de partage avec les voisins.

```text
 Application (HTTP…) ─ TCP/UDP ─ IP ─────────────────────── voir le cours Réseaux
 Couche liaison (MAC) : trame Ethernet
   [préambule][MAC destination][MAC source][type][données : 46 à 1 500 octets (MTU)][CRC 32 bits]
 Couche physique (PHY) : codage des bits en signaux électriques sur 4 paires torsadées (ou en lumière sur fibre)
```

| Élément | Rôle |
| --- | --- |
| **carte réseau** (NIC) | contrôleur MAC + **PHY** (émetteur-récepteur) ; intégrée à la carte mère ou en carte PCIe |
| **adresse MAC** | identifiant de 48 bits de l'interface (`3c:7c:3f:1a:2b:4c`), utilisé dans le réseau local |
| **MTU** | taille maximale des données d'une trame : 1 500 octets ; les **trames jumbo** (9 000 octets) réduisent le surcoût dans les datacenters et les réseaux de stockage |
| **CRC** | somme de contrôle : une trame corrompue est rejetée |
| **commutateur** (*switch*) | aiguille les trames selon l'adresse MAC de destination ; chaque port est un lien **full duplex** dédié (pas de collisions) |

| Débit | Norme | Câble | Longueur maximale |
| --- | --- | --- | --- |
| 1 Gbit/s | 1000BASE-T | catégorie 5e | 100 m |
| 2,5 / 5 Gbit/s | 2.5G/5GBASE-T | catégorie 5e / 6 | 100 m (souvent sur câblage existant) |
| 10 Gbit/s | 10GBASE-T | catégorie 6A (catégorie 6 : ≈ 55 m) | 100 m |
| 25 à 400 Gbit/s | fibre ou câbles cuivre directs (DAC) | fibre multimode ou monomode | datacenters, réseaux de stockage, clusters de GPU |

Le débit utile d'Ethernet est proche du débit nominal (≈ 940 Mbit/s en TCP sur un lien gigabit, soit ≈ 117 Mo/s). Pour déplacer de gros jeux de données entre un poste et un NAS, passer de 1 à 2,5 ou 10 Gbit/s change radicalement les temps de copie (voir l'exercice du module 1), à condition que les disques suivent. Dans les clusters d'IA, les GPU de différents serveurs communiquent par **InfiniBand** ou Ethernet à 400-800 Gbit/s (RDMA), car l'entraînement distribué échange en permanence des gradients.

::: quiz Quiz 2.1 — Débit annoncé
Un routeur « AX5400 » est relié à un portable Wi-Fi 6 (2 flux) à trois pièces de distance. Pourquoi le transfert plafonne-t-il à environ 400 Mbit/s ?

- [ ] Le routeur est défectueux
- [x] Le chiffre « 5400 » additionne les débits PHY maximaux de toutes les bandes ; à distance, le signal baisse et la modulation diminue ; le canal est partagé et une partie du débit sert aux en-têtes et aux accusés de réception
- [ ] Le Wi-Fi 6 est limité à 400 Mbit/s
- [ ] Le portable est en USB 2.0
  > Le débit utile d'un lien Wi-Fi est typiquement 30 à 60 % du débit PHY du lien réellement négocié, lui-même bien inférieur au maximum marketing. Un point d'accès plus proche ou un câble change davantage la donne qu'un routeur plus cher.
:::

::: quiz Quiz 2.2 — Modulation
Pourquoi la 4096-QAM du Wi-Fi 7 n'est-elle utilisable qu'à courte distance ?

- [ ] Parce qu'elle consomme trop
- [x] Parce que ses 4 096 états sont très rapprochés : il faut un rapport signal sur bruit très élevé pour les distinguer, ce qu'on n'obtient que près du point d'accès
- [ ] Parce qu'elle n'existe qu'en 2,4 GHz
- [ ] Parce qu'elle est interdite en Europe
  > Plus de bits par symbole exigent un signal plus propre, comme le formalise la limite de Shannon \(C = B \log_2(1 + S/N)\). Loin du point d'accès, la liaison redescend automatiquement vers des modulations plus robustes.
:::

::: quiz Quiz 2.3 — Technologie radio
Quelle technologie permet de localiser un objet à une dizaine de centimètres près, par mesure du temps de vol d'impulsions radio ?

- [ ] NFC
- [ ] Wi-Fi 4
- [x] UWB
- [ ] Bluetooth Classic
  > L'UWB émet des impulsions très brèves sur une très large bande, ce qui permet de mesurer précisément le temps de trajet, donc la distance. Le NFC ne fonctionne qu'à quelques centimètres ; le Bluetooth Classic n'est pas conçu pour la localisation précise.
:::

::: exo Exercice 2 — Réseau d'un petit laboratoire data
Un laboratoire de 6 personnes partage un NAS (jeux de données de 50 à 500 Go) et un serveur de calcul. Aujourd'hui, tout passe en Wi-Fi 5 et en Ethernet gigabit, et les copies sont jugées trop lentes. Propose une architecture réseau et estime les gains.
?? Voir la solution
```python
volume_go = 200
debits_utiles = {"Wi-Fi 5 (réaliste)": 0.05, "Ethernet 1 Gbit/s": 0.117,
                 "Ethernet 2,5 Gbit/s": 0.29, "Ethernet 10 Gbit/s": 1.15}
for lien, go_s in debits_utiles.items():
    print(f"{lien:22}: {volume_go / go_s / 60:5.1f} min pour {volume_go} Go")
```

Proposition :

- **NAS et serveur de calcul en 10 Gbit/s** (cartes 10GBASE-T ou SFP+), reliés par un commutateur avec quelques ports 10 Gbit/s ; câbles catégorie 6A (ou DAC/fibre pour de courtes distances). Les copies de 200 Go passent d'environ une heure (Wi-Fi) et 28 minutes (gigabit) à environ **3 minutes**, si les disques du NAS suivent (SSD, ou RAID de plusieurs disques).
- **Postes de travail en 2,5 Gbit/s** filaire (souvent déjà sur les cartes mères récentes ; le câblage catégorie 5e ou 6 existant suffit) : ≈ 11 minutes pour 200 Go.
- **Wi-Fi 6E ou 7** pour la mobilité, avec un point d'accès par grande pièce relié en filaire, mais pas pour les gros transferts.
- Surtout, **réduire les transferts** : travailler directement sur le serveur de calcul à côté des données (Remote SSH, JupyterHub), plutôt que de rapatrier les jeux de données sur chaque poste. C'est le principe de la **localité des données** du Big Data : déplacer le calcul vers les données, pas l'inverse.
:::

::: culture Repères
- **1948** : Claude Shannon publie *A Mathematical Theory of Communication*. **1973** : Robert Metcalfe et David Boggs (Xerox PARC) inventent Ethernet ; normalisé en 1983 (IEEE 802.3).
- **1997** : première norme Wi-Fi 802.11 (2 Mbit/s) ; l'OFDM s'impose ensuite (802.11a/g). Le radioastronome australien John O'Sullivan et son équipe du CSIRO ont breveté dans les années 1990 des techniques clés du Wi-Fi, issues de leurs recherches sur les trous noirs.
- **2010** : Bluetooth 4.0 introduit le Low Energy ; **2018** : la Wi-Fi Alliance adopte la numérotation « Wi-Fi 4, 5, 6 » ; **2024** : certification Wi-Fi 7.

Ressources : [Wi-Fi Alliance](https://www.wi-fi.org/), [Bluetooth SIG](https://www.bluetooth.com/), [Ethernet Alliance : feuille de route](https://ethernetalliance.org/technology/ethernet-roadmap/), [Shannon (1948, PDF)](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Radio | 2,4 GHz (portée, encombrée), 5 GHz, 6 GHz (neuve, courte portée) ; QAM, OFDM/OFDMA, MIMO |
| Débits | PHY = flux × sous-porteuses × bits × codage / durée de symbole ; limite de Shannon ; débit utile ≈ 30-60 % ; chiffres marketing additionnés |
| Wi-Fi | 4 (n), 5 (ac), 6 (ax, OFDMA), 6E (6 GHz), 7 (be : 320 MHz, 4096-QAM, MLO) ; placement et câblage des points d'accès |
| Autres radios | Bluetooth Classic et LE (LE Audio, Channel Sounding), NFC (cm, paiement), UWB (localisation à 10 cm) ; antennes et châssis |
| Ethernet | PHY, MAC, trame, MTU 1 500, CRC, commutateur full duplex ; 1, 2,5, 10 Gbit/s ; catégories 5e, 6, 6A ; fibre et RDMA en datacenter |

## 🔗 Voir aussi

- **Matière** : [[Cours/connectique/Index Connectique|Index Ports, connectique & radios]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/connectique/md/0-usb-thunderbolt-video-audio|USB, Thunderbolt, vidéo et audio]]
- **Liens** : [[Cours/reseaux/Index Réseaux|Réseaux]] · [[Cours/smartphone/Index Smartphone|Smartphone]] · [[Cours/embarque/Index Embarqué & IoT|Embarqué & IoT]] · [[Cours/big-data/Index Big Data|Big Data]]
