---
title: Antisèche Embarqué & IoT
subtitle: Loi d'Ohm, LED et pont diviseur, sécurité des montages, numérique, analogique et PWM, microcontrôleurs et monocartes, I²C, SPI, UART, MQTT, sécurité IoT, chaîne de bout en bout et IA embarquée — l'essentiel sur une page.
domains: DATA, IA
tags: embarqué, IoT, loi d'Ohm, puissance, résistance, LED, pont diviseur, GPIO, 3,3 V, pull-up, CAN, PWM, rapport cyclique, microcontrôleur, Arduino, ESP32, Raspberry Pi Pico, MicroPython, Raspberry Pi, gpiozero, I²C, SPI, UART, MQTT, broker, QoS, retained, testament, paho-mqtt, Mirai, CRA, séries temporelles, TinyML, edge AI
niveau: Révision express
---

Fiche de révision des deux modules : électricité, cartes et premiers montages, puis protocoles, MQTT et IA embarquée.

## Électricité en trois grandeurs

\[ U = R I \qquad P = U I = R I^2 \]

Résistance d'une LED : \(R = (U_{\text{alim}} - U_{\text{LED}}) / I\), puis **valeur normalisée supérieure**. Pont diviseur : \(U_s = U_e \cdot R_2 / (R_1 + R_2)\) (ex. ramener un signal 5 V à 3,3 V).

```python
E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
def normalisee_sup(r):
    decade = 1
    while r > 8.2 * decade: decade *= 10
    return next(v * decade for v in E12 if v * decade >= r)
r = (3.3 - 2.0) / 0.010                                   # LED rouge 2,0 V à 10 mA sur une broche 3,3 V
print(f"R calculée {r:.0f} Ω → {normalisee_sup(r):.0f} Ω ; pont 10k/20k : {5 * 20 / (10 + 20):.2f} V")
```

## Sécurité des montages

Câbler **hors tension** · jamais de **court-circuit** · GPIO récents en **3,3 V** (pas de 5 V direct) · courant **limité par broche** (quelques mA à ~12 mA) → moteur, relais ou ruban LED via **transistor** ou pilote · **masses communes**.

## Les signaux

- **Numérique** : 0/1 ; une entrée flottante est aléatoire → résistance de **pull-up** (ou pull-down).
- **Analogique** : CAN de 10 ou 12 bits (0-1023 ou 0-4095).
- **PWM** : signal carré dont le **rapport cyclique** règle la puissance moyenne (luminosité, vitesse).

## Microcontrôleur ou monocarte ?

| | Microcontrôleur (Arduino, ESP32, Pico) | Monocarte (Raspberry Pi) |
| --- | --- | --- |
| système | aucun ou RTOS | **Linux** |
| démarrage | instantané, **temps réel** | dizaines de secondes |
| veille | **µA** | watts |
| langage | C/C++, **MicroPython** | Python, tout |

```python
# MicroPython sur Raspberry Pi Pico (ne s'exécute pas sur un PC)
from machine import Pin, PWM
bouton = Pin(14, Pin.IN, Pin.PULL_UP)            # appuyé = 0
led = PWM(Pin(15)); led.freq(1000)
while True:
    led.duty_u16(65535 if bouton.value() == 0 else 6000)
```

Prototyper : plaque d'essai, **multimètre**, simulateur **Wokwi**.

## Les bus

| Bus | Fils | Particularités |
| --- | --- | --- |
| **I²C** | 2 (SDA, SCL) + pull-up | **adresses** (plusieurs capteurs), balayage pour diagnostiquer |
| **SPI** | 4 (MOSI, MISO, SCK) + **CS** par périphérique | rapide (écrans, cartes SD) |
| **UART** | TX/RX croisés | point à point, **baud** identique des deux côtés, trame 8N1 |

## MQTT

**Broker** central ; clients qui **publient** et **s'abonnent** à des **sujets** hiérarchiques (`maison/salon/temperature`). Jokers : `+` (un niveau), `#` (tous les niveaux suivants).

| QoS | Garantie |
| --- | --- |
| 0 | au plus une fois |
| 1 | au moins une fois (doublons possibles) |
| 2 | exactement une fois |

Message **retenu** (dernier état pour les nouveaux abonnés), **testament** (*last will* : publié si le client disparaît). Python : paho-mqtt v2 (`mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)`).

```python
def correspond(filtre, sujet):
    f, s = filtre.split("/"), sujet.split("/")
    for i, niveau in enumerate(f):
        if niveau == "#": return True
        if i >= len(s) or (niveau != "+" and niveau != s[i]): return False
    return len(f) == len(s)
print(correspond("maison/+/temperature", "maison/salon/temperature"), correspond("maison/#", "maison/cave/humidite/brut"),
      correspond("maison/+", "maison/salon/temperature"))
```

## Sécurité IoT

**TLS**, identifiant et secret **par objet**, droits **par sujet**, **jamais de mot de passe par défaut** (botnet **Mirai**, 2016), firmware **signé** et mis à jour. UE : **Cyber Resilience Act** (CRA).

## Chaîne de bout en bout et edge AI

Objets → passerelle → **broker** → traitement de flux → base de **séries temporelles** / lac de données → tableaux de bord. Données de capteurs : horodatage, valeurs aberrantes, trous, dérive d'étalonnage.

**Edge AI** : transmettre des **événements** plutôt que toutes les mesures ; **TinyML** sur microcontrôleur (modèle INT8 de quelques **Kio**) ; accélérateurs sur monocarte ; contraintes de mémoire, d'énergie et de mise à jour.

::: quiz Auto-test — QoS
Un capteur publie une mesure toutes les secondes ; perdre une mesure de temps en temps est acceptable. Quelle QoS ?
- [x] QoS 0
- [ ] QoS 1
- [ ] QoS 2
> Les mesures suivantes remplacent une perte ; QoS 1 ou 2 ajouterait accusés de réception et trafic inutiles.
:::

::: culture Ressources
- [MQTT.org](https://mqtt.org/) · [MicroPython](https://docs.micropython.org/) · [Wokwi](https://wokwi.com/) · [TensorFlow Lite Micro / LiteRT for Microcontrollers](https://ai.google.dev/edge/litert/microcontrollers/overview)
:::
