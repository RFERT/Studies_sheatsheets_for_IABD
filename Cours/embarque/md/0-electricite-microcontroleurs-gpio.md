---
title: Embarqué — électricité de base, microcontrôleurs, Arduino et Raspberry Pi
subtitle: Tension, courant, résistance et loi d'Ohm pour ne rien griller ; la différence entre un microcontrôleur et un ordinateur monocarte ; et les premiers montages avec GPIO, capteurs et actionneurs.
domains: DATA, IA, BIG DATA
tags: électronique, embarqué, IoT, tension, courant, résistance, loi d'Ohm, puissance, LED, résistance de limitation, pont diviseur, numérique, analogique, CAN, PWM, microcontrôleur, MCU, Arduino, ESP32, Raspberry Pi Pico, ordinateur monocarte, Raspberry Pi, GPIO, 3,3 V, 5 V, pull-up, capteurs, actionneurs, MicroPython, gpiozero
niveau: Débutant à intermédiaire
duree: 65 min
objectifs: Utiliser tension, courant, résistance et loi d'Ohm pour dimensionner un montage simple (résistance de LED, pont diviseur) ; distinguer signaux numériques et analogiques, CAN et PWM ; comparer microcontrôleurs (Arduino, ESP32, Pico) et ordinateurs monocartes (Raspberry Pi) ; lire un capteur et commander un actionneur par GPIO en respectant les niveaux de tension.
---

::: goal Prérequis
- [[Cours/architecture-ordinateurs/Index Architecture des ordinateurs|Architecture des ordinateurs]] (binaire, registres) ; Python ; un peu de C aide (voir [[Cours/langage-c/Index Langage C|Langage C]]).
:::

## 1. L'électricité en trois grandeurs

| Grandeur | Symbole, unité | Analogie hydraulique |
| --- | --- | --- |
| **tension** | \(U\), volts (V) | différence de pression entre deux points |
| **courant** | \(I\), ampères (A) | débit d'eau dans le tuyau |
| **résistance** | \(R\), ohms (Ω) | étroitesse du tuyau |

Elles sont liées par la **loi d'Ohm** et la puissance par une relation déjà rencontrée (voir les cours Carte mère et Énergie) :

\[ U = R \times I \qquad P = U \times I = R \times I^2 \]

### Allumer une LED sans la griller

Une LED a une **tension de seuil** (environ 2 V pour une LED rouge, 3 V pour une bleue ou blanche) et supporte un courant limité (souvent 10 à 20 mA). Branchée directement sur 5 V, elle laisserait passer un courant énorme et grillerait. On ajoute une **résistance de limitation** en série :

\[ R = \frac{U_{alim} - U_{LED}}{I_{LED}} \]

```python
SERIE_E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]           # valeurs normalisées de résistances

def valeur_normalisee_superieure(r):
    decade = 1
    while True:
        for v in SERIE_E12:
            if v * decade >= r:
                return v * decade
        decade *= 10

def resistance_led(u_alim, u_led, i_ma):
    r = (u_alim - u_led) / (i_ma / 1000)
    r_reelle = valeur_normalisee_superieure(r)
    i_reel = (u_alim - u_led) / r_reelle * 1000
    puissance_mw = r_reelle * (i_reel / 1000) ** 2 * 1000
    return r, r_reelle, i_reel, puissance_mw

for alim, led, i in [(5.0, 2.0, 15), (3.3, 2.0, 10), (3.3, 3.0, 10)]:
    r, rn, ir, p = resistance_led(alim, led, i)
    print(f"{alim} V, LED {led} V, {i} mA → {r:5.0f} Ω calculés → {rn} Ω normalisés : {ir:4.1f} mA, {p:4.1f} mW")

# Pont diviseur : abaisser 5 V vers 3,3 V pour l'entrée d'un Raspberry Pi
r1, r2 = 1_000, 2_000
print(f"pont diviseur 1 kΩ / 2 kΩ : 5 V → {5 * r2 / (r1 + r2):.2f} V")
```

On choisit la valeur **normalisée** immédiatement supérieure (le courant est alors un peu plus faible : sans danger). Le **pont diviseur** (\(U_{sortie} = U_{entrée} \times \frac{R_2}{R_1 + R_2}\)) abaisse une tension, par exemple pour lire un signal 5 V sur une entrée 3,3 V (pour des signaux rapides, on préfère un adaptateur de niveau logique).

::: warn Les règles qui évitent la casse
- Ne jamais relier directement l'alimentation à la masse (**court-circuit**).
- Respecter la **tension** des broches : la plupart des cartes récentes (Raspberry Pi, ESP32, Pico) fonctionnent en **3,3 V** et ne tolèrent **pas** 5 V sur leurs entrées.
- Respecter le **courant** maximal d'une broche (souvent quelques mA à 20 mA) : un moteur, un relais ou un ruban de LED se commandent par un **transistor** ou un module pilote, avec une alimentation séparée, jamais directement par une broche.
- Toujours relier les **masses** (GND) des différentes alimentations d'un même montage.
- Câbler **hors tension**, vérifier, puis alimenter.
:::

## 2. Numérique et analogique

| Signal | Principe | Côté carte |
| --- | --- | --- |
| **numérique** | deux niveaux : 0 V (bas, 0) et 3,3 V ou 5 V (haut, 1) | broche en **entrée** (lire un bouton) ou en **sortie** (allumer une LED) |
| **analogique** | une tension continue entre 0 et la tension de référence | **CAN** (convertisseur analogique-numérique, *ADC*) : une valeur entière de 0 à \(2^n - 1\) (10 bits sur l'Arduino Uno : 0 à 1023 ; 12 bits sur l'ESP32 et le Pico) |
| **PWM** (modulation de largeur d'impulsion) | un signal numérique qui alterne très vite ; le **rapport cyclique** (temps à l'état haut / période) simule une tension moyenne | faire varier la luminosité d'une LED, la vitesse d'un moteur, commander un servomoteur (voir aussi le scintillement PWM du cours Écrans) |

```python
def lecture_can(tension, v_ref=3.3, bits=12):
    return round(tension / v_ref * (2**bits - 1))

def tension_depuis_can(valeur, v_ref=3.3, bits=12):
    return valeur * v_ref / (2**bits - 1)

def temperature_tmp36(tension):
    """Capteur TMP36 : 0,5 V à 0 °C, +10 mV par degré."""
    return (tension - 0.5) * 100

valeur = lecture_can(0.75)
print(f"0,75 V → CAN 12 bits = {valeur} → {tension_depuis_can(valeur):.4f} V → {temperature_tmp36(tension_depuis_can(valeur)):.1f} °C")
print(f"résolution : {3.3 / 4095 * 1000:.2f} mV par pas (12 bits) contre {5 / 1023 * 1000:.2f} mV (10 bits sur 5 V)")
print(f"PWM à 25 % de rapport cyclique sur 3,3 V → tension moyenne ≈ {0.25 * 3.3:.2f} V")
```

Une entrée numérique **non connectée** « flotte » et lit des valeurs aléatoires : on la tire vers un niveau connu par une résistance de **rappel** (*pull-up* vers 3,3 V ou *pull-down* vers la masse), souvent intégrée et activable par logiciel.

## 3. Microcontrôleur ou ordinateur monocarte ?

| | **Microcontrôleur** (MCU) | **Ordinateur monocarte** (SBC) |
| --- | --- | --- |
| Exemples | Arduino Uno (ATmega328P), **ESP32** (Wi-Fi, Bluetooth), **Raspberry Pi Pico** (RP2040, RP2350), STM32 | **Raspberry Pi** 4 et 5, Jetson (NVIDIA), autres cartes ARM |
| Processeur, mémoire | quelques dizaines à centaines de MHz ; de 2 Kio à quelques Mio de RAM ; programme en flash | processeur multicœur à plusieurs GHz, Go de RAM, carte microSD ou SSD |
| Système | **aucun** (*bare metal*) ou système temps réel (FreeRTOS) : un seul programme, qui démarre instantanément | **Linux** complet : réseau, Python, Docker, bases de données |
| Temps réel | **déterministe** : réagit en microsecondes, toujours au même rythme | non déterministe (l'ordonnanceur de Linux peut retarder le programme) |
| Consommation | de quelques µA (veille) à quelques dizaines de mA | plusieurs watts |
| Langages | C/C++ (Arduino), **MicroPython**, Rust embarqué | tout (Python, Java, Go…) |
| Usage typique | capteur sur pile pendant des mois, commande de moteurs, objets connectés | passerelle IoT, petit serveur, vision par ordinateur, IA embarquée |

On les **combine** souvent : des microcontrôleurs sur le terrain mesurent et envoient leurs données (module 2), un ordinateur monocarte ou un serveur les collecte et les analyse.

## 4. Premiers montages

### Un bouton et une LED, en MicroPython (Raspberry Pi Pico)

```text
# main.py, exécuté au démarrage de la carte (MicroPython)
from machine import Pin, PWM, ADC
import time

led = PWM(Pin(15))                         # LED sur GP15, via une résistance de 150 Ω vers la masse
led.freq(1000)
bouton = Pin(14, Pin.IN, Pin.PULL_UP)      # bouton entre GP14 et la masse : appuyé = 0 grâce au pull-up
potentiometre = ADC(26)                    # potentiomètre sur GP26 (entrée analogique)

while True:
    niveau = potentiometre.read_u16()      # 0 à 65535
    led.duty_u16(niveau if bouton.value() == 0 else 0)   # luminosité suivant le potentiomètre, si le bouton est appuyé
    time.sleep_ms(20)
```

### La même idée sur Raspberry Pi, avec gpiozero

```text
from gpiozero import PWMLED, Button
from signal import pause

led = PWMLED(17)                           # GPIO17 (broche physique 11)
bouton = Button(27)                        # pull-up interne activé par défaut
bouton.when_pressed = led.pulse            # la LED « respire » quand on appuie
bouton.when_released = led.off
pause()                                    # attendre les événements
```

| Composant | Rôle | Exemples |
| --- | --- | --- |
| **capteurs** | mesurer | température et humidité (DHT22, BME280), lumière, distance (ultrasons, temps de vol), mouvement (PIR, accéléromètre MEMS), gaz, courant |
| **actionneurs** | agir | LED, buzzer, relais, servomoteur, moteur pas à pas (avec pilote), écran OLED |
| **modules de communication** | transmettre | Wi-Fi et Bluetooth (ESP32), LoRa (longue portée, faible débit), cellulaire basse consommation (LTE-M, NB-IoT) |

Pour prototyper : une **plaque d'essai** (*breadboard*), des fils de liaison, un multimètre (mesurer tension, courant, continuité), et un simulateur en ligne comme **Wokwi** pour tester sans matériel.

::: quiz Quiz 1.1 — Loi d'Ohm
Quelle résistance faut-il pour alimenter une LED blanche (3 V, 15 mA) depuis 5 V ?

- [ ] 15 Ω
- [x] Environ 133 Ω, donc 150 Ω en valeur normalisée
- [ ] 333 Ω
- [ ] 5 kΩ
  > \(R = (5 - 3) / 0{,}015 \approx 133\) Ω ; on prend la valeur normalisée supérieure (150 Ω), qui donne environ 13 mA. Avec 5 kΩ, la LED serait à peine visible (0,4 mA).
:::

::: quiz Quiz 1.2 — Niveaux
Un capteur à ultrasons alimenté en 5 V renvoie un signal d'écho de 5 V. Peut-on le brancher directement sur une entrée d'un Raspberry Pi ?

- [ ] Oui, le Raspberry Pi accepte tout
- [x] Non : les GPIO du Raspberry Pi sont en 3,3 V et ne tolèrent pas 5 V ; il faut un pont diviseur ou un adaptateur de niveau
- [ ] Oui, si on ajoute une LED
- [ ] Non, il faut un câble HDMI
  > 5 V sur une broche 3,3 V peut détruire le processeur du Raspberry Pi. Un pont diviseur 1 kΩ / 2 kΩ ramène le signal à 3,3 V.
:::

::: quiz Quiz 1.3 — MCU ou SBC
Une station de mesure doit relever la température d'une ruche toutes les 10 minutes pendant un an, sur piles. Quel choix est le plus adapté ?

- [ ] Un Raspberry Pi 5 sous Linux
- [x] Un microcontrôleur basse consommation (par exemple un ESP32 en veille profonde, ou une carte LoRa) qui se réveille, mesure, transmet, puis se rendort
- [ ] Un PC portable
- [ ] Un serveur dans le cloud
  > Un ordinateur monocarte consomme plusieurs watts en permanence : des piles ne tiendraient que quelques heures ou jours. Un microcontrôleur en veille profonde consomme des microampères ; la consommation moyenne est dominée par les brèves phases de mesure et de transmission.
:::

::: exo Exercice 1 — Autonomie d'un capteur sur pile
Un ESP32 consomme 10 µA en veille profonde, 40 mA pendant la mesure (0,5 s) et 160 mA pendant l'envoi Wi-Fi (2 s). Il se réveille toutes les 10 minutes. Avec deux piles AA de 2 500 mAh (en série, via un régulateur, que l'on modélise par une capacité utile de 2 000 mAh), quelle autonomie attendre ? Que changer pour l'augmenter ?
?? Voir la solution
```python
cycle_s = 600
phases = [("veille", 0.010, cycle_s - 2.5), ("mesure", 40, 0.5), ("envoi Wi-Fi", 160, 2.0)]   # (nom, mA, durée en s)
charge_mas = sum(i * d for _, i, d in phases)                       # mA·s par cycle
courant_moyen = charge_mas / cycle_s
capacite_mah = 2000
print(f"courant moyen : {courant_moyen:.3f} mA → autonomie ≈ {capacite_mah / courant_moyen / 24:.0f} jours")
for nom, i, d in phases:
    print(f"  {nom:12}: {i * d / charge_mas:.0%} de la charge consommée")

# Variante : envoyer les mesures par lots de 6 (une fois par heure)
phases_lot = [("veille", 0.010, cycle_s * 6 - 6 * 0.5 - 2.0), ("mesures", 40, 6 * 0.5), ("envoi", 160, 2.0)]
moyen_lot = sum(i * d for _, i, d in phases_lot) / (cycle_s * 6)
print(f"envoi groupé toutes les heures : ≈ {capacite_mah / moyen_lot / 24:.0f} jours")
```

Le **Wi-Fi** consomme l'essentiel de l'énergie. Leviers : regrouper les envois (une fois par heure), réduire le temps de connexion (adresse IP fixe, pas de recherche de réseau), utiliser une radio plus sobre (BLE vers une passerelle, LoRa), et vérifier la consommation réelle de la carte (certaines cartes de développement ont des LED et des régulateurs qui consomment des milliampères en permanence, ce qui ruine la veille profonde).
:::

::: culture Repères
- **1827** : Georg Ohm publie sa loi. **1971** : le TMS1000 de Texas Instruments, l'un des premiers microcontrôleurs ; **1976** : l'Intel 8048.
- **2005** : naissance d'**Arduino** à l'Interaction Design Institute d'Ivrea (Italie), pour rendre l'électronique accessible aux étudiants et aux artistes ; **2012** : premier **Raspberry Pi** à 35 dollars ; **2016** : ESP32 (Espressif) ; **2021** : Raspberry Pi Pico (RP2040).
- **2013** : Damien George crée **MicroPython**.

Ressources : [Arduino : documentation](https://docs.arduino.cc/), [Raspberry Pi : documentation](https://www.raspberrypi.com/documentation/), [MicroPython](https://micropython.org/), [gpiozero](https://gpiozero.readthedocs.io/), [Wokwi (simulateur en ligne)](https://wokwi.com/), [Pinout.xyz (brochage du Raspberry Pi)](https://pinout.xyz/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Électricité | \(U = RI\), \(P = UI = RI^2\) ; résistance de LED \((U_{alim} - U_{LED})/I\), valeur normalisée supérieure ; pont diviseur |
| Sécurité du montage | pas de court-circuit, 3,3 V sur les GPIO récents, courant limité par broche (transistor, pilote), masses communes, câbler hors tension |
| Signaux | numérique (0/1, pull-up), analogique (CAN 10 ou 12 bits), PWM (rapport cyclique) |
| Cartes | microcontrôleur (Arduino, ESP32, Pico : temps réel, µA en veille, MicroPython/C) contre monocarte (Raspberry Pi : Linux, plus puissant, plus gourmand) |
| Prototypage | capteurs, actionneurs, modules radio ; plaque d'essai, multimètre, simulateur Wokwi |

## 🔗 Voir aussi

- **Matière** : [[Cours/embarque/Index Embarqué & IoT|Index Électronique, embarqué & IoT]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/embarque/md/1-protocoles-mqtt-edge-ai|Protocoles (I²C, SPI, UART, MQTT) et IA embarquée]]
- **Liens** : [[Cours/energie/Index Énergie|Énergie]] · [[Cours/smartphone/md/1-capteurs-cameras-biometrie|Capteurs MEMS]] · [[Cours/langage-c/Index Langage C|Langage C]]
