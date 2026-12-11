---
title: Embarqué — protocoles (I²C, SPI, UART, MQTT) et IA embarquée
subtitle: Comment une carte dialogue avec ses capteurs, comment des milliers d'objets publient leurs mesures via MQTT, et comment faire tourner un modèle d'IA directement sur l'objet.
domains: DATA, IA, BIG DATA
tags: embarqué, IoT, protocole, bus, I2C, SDA, SCL, adresse, SPI, MOSI, MISO, SCK, CS, UART, série, baud, 8N1, MQTT, broker, publication, abonnement, sujet, joker, QoS, message retenu, testament, TLS, Mosquitto, paho-mqtt, passerelle, edge computing, TinyML, LiteRT for Microcontrollers, Edge Impulse, quantification, Jetson, détection d'anomalies
niveau: Intermédiaire
duree: 70 min
objectifs: Comparer I²C, SPI et UART (câblage, vitesse, adressage) et calculer des temps de transmission ; comprendre le modèle publication/abonnement de MQTT (broker, sujets et jokers, QoS, messages retenus, testament) et sécuriser un déploiement ; concevoir une chaîne IoT de bout en bout jusqu'à l'analyse ; décider quoi calculer sur l'objet (edge) et faire tourner un petit modèle quantifié sur microcontrôleur.
---

::: goal Prérequis
- [[Cours/embarque/md/0-electricite-microcontroleurs-gpio|Module 1]] ; [[Cours/reseaux/Index Réseaux|Réseaux]] (TCP/IP, TLS) ; [[Cours/big-data/Index Big Data|Big Data]] (streaming, Kafka).
:::

## 1. Dialoguer avec les capteurs : I²C, SPI, UART

| | **I²C** | **SPI** | **UART** (liaison série) |
| --- | --- | --- | --- |
| Fils | **2** : SDA (données), SCL (horloge), + masse | **4** : MOSI, MISO, SCK, + une ligne **CS** par périphérique | **2** : TX et RX (croisés), + masse |
| Topologie | **bus** : jusqu'à des dizaines de périphériques, chacun avec une **adresse** (7 bits) | un maître, plusieurs esclaves sélectionnés par leur CS | **point à point** |
| Horloge | partagée (synchrone) | partagée (synchrone) | **aucune** : les deux côtés conviennent d'une vitesse (asynchrone) |
| Vitesse typique | 100 kHz, 400 kHz, 1 MHz | 1 à plusieurs dizaines de MHz | 9 600 à 1 000 000 bauds |
| Usage | capteurs (température, pression, accéléromètre), petits écrans OLED, horloges | écrans, cartes SD, convertisseurs rapides, mémoire flash | console de débogage, modules GPS, communication entre cartes, USB-série |
| À savoir | résistances de **pull-up** sur SDA et SCL ; deux capteurs identiques ont souvent la même adresse (fixer l'autre via une broche d'adresse) | plus rapide, mais plus de fils | même vitesse, même format (souvent **8N1** : 8 bits, pas de parité, 1 bit d'arrêt) des deux côtés, sinon des caractères incompréhensibles |

```python
def temps_uart_ms(octets, bauds=115_200, bits_par_trame=10):
    """8N1 : 1 bit de départ + 8 bits de données + 1 bit d'arrêt = 10 bits par octet."""
    return octets * bits_par_trame / bauds * 1000

def temps_i2c_ms(octets, frequence_hz=400_000):
    """Approximation : 9 bits par octet (8 + acquittement), plus l'adresse et le bit de direction."""
    return (octets + 1) * 9 / frequence_hz * 1000

trame_gps = 80                                         # une phrase NMEA typique d'un module GPS
print(f"UART : {trame_gps} octets à 9 600 bauds = {temps_uart_ms(trame_gps, 9_600):.1f} ms ; à 115 200 = {temps_uart_ms(trame_gps):.2f} ms")
print(f"I²C 400 kHz : lire 6 octets d'un accéléromètre = {temps_i2c_ms(6):.3f} ms → max ≈ {1000 / temps_i2c_ms(6):.0f} lectures/s")

def scan_i2c(bus):
    """Simule un balayage du bus : un périphérique présent acquitte son adresse."""
    return [hex(adresse) for adresse in range(0x08, 0x78) if adresse in bus]

print("périphériques I²C trouvés :", scan_i2c({0x3C: "écran OLED", 0x76: "BME280", 0x68: "MPU-6050"}))
```

En MicroPython, `machine.I2C(0, sda=Pin(4), scl=Pin(5)).scan()` liste réellement les adresses présentes : c'est le premier test quand un capteur « ne répond pas » (câblage inversé, absence de pull-up, mauvaise adresse).

## 2. MQTT : publier et s'abonner

Des milliers d'objets doivent envoyer leurs mesures, souvent sur des réseaux instables et avec peu d'énergie. **MQTT** (*Message Queuing Telemetry Transport*) est le protocole de messagerie le plus répandu en IoT : léger (en-tête de 2 octets minimum), au-dessus de TCP, selon le modèle **publication/abonnement**.

```text
 Capteur ruche-12 ──publie──► « rucher/nord/ruche-12/temperature » : 34.6
                                         │
                                   ┌─────▼──────┐
                                   │   BROKER   │  (Mosquitto, EMQX, HiveMQ, services cloud)
                                   └─┬──────┬───┘
     abonné à « rucher/+/+/temperature »│      │ abonné à « rucher/# »
              tableau de bord ◄─────────┘      └────► stockage (base de séries temporelles, Kafka)
```

Les objets ne se connaissent pas : ils parlent seulement au **broker**, qui distribue chaque message à tous les **abonnés** des sujets correspondants (même découplage que les événements et Kafka, voir le cours Architecture logicielle).

| Notion | Rôle |
| --- | --- |
| **sujet** (*topic*) | chaîne hiérarchique séparée par `/` : `site/batiment/capteur/mesure` |
| **jokers** (abonnement seulement) | `+` remplace **un** niveau ; `#` remplace **tous** les niveaux restants (en dernier) |
| **QoS 0** | « au plus une fois » : envoyé sans accusé de réception (mesures fréquentes, perte tolérable) |
| **QoS 1** | « au moins une fois » : accusé de réception, **doublons possibles** (le consommateur doit être idempotent) |
| **QoS 2** | « exactement une fois » : échange en quatre temps, plus coûteux |
| **message retenu** (*retained*) | le broker garde le dernier message d'un sujet et l'envoie à tout nouvel abonné (dernier état connu) |
| **testament** (*Last Will*) | message publié par le broker si l'objet se déconnecte brutalement (`…/etat` : `hors ligne`) |
| **session persistante** | le broker garde les messages QoS 1/2 d'un abonné déconnecté |

La correspondance entre un filtre d'abonnement et un sujet est simple à implémenter, et à tester :

```python
def correspond(filtre: str, sujet: str) -> bool:
    f, s = filtre.split("/"), sujet.split("/")
    for i, niveau in enumerate(f):
        if niveau == "#":
            return True                           # tout le reste correspond (y compris le niveau parent)
        if i >= len(s) or (niveau != "+" and niveau != s[i]):
            return False
    return len(f) == len(s)

tests = [
    ("rucher/+/+/temperature", "rucher/nord/ruche-12/temperature", True),
    ("rucher/+/+/temperature", "rucher/nord/ruche-12/humidite", False),
    ("rucher/#", "rucher/nord/ruche-12/temperature", True),
    ("rucher/#", "rucher", True),
    ("rucher/+", "rucher/nord/ruche-12", False),
    ("rucher/nord/+/etat", "rucher/nord/ruche-7/etat", True),
]
for filtre, sujet, attendu in tests:
    assert correspond(filtre, sujet) == attendu, (filtre, sujet)
print(f"{len(tests)} cas vérifiés")
```

Avec la bibliothèque `paho-mqtt` (version 2), un abonné Python tient en quelques lignes :

```text
import json
import paho.mqtt.client as mqtt

def a_la_reception(client, userdata, message):
    mesure = json.loads(message.payload)
    print(message.topic, mesure)                                  # en vrai : écrire en base ou dans Kafka

client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="collecteur-1")
client.username_pw_set("collecteur", "mot-de-passe-issu-d-un-coffre")
client.tls_set()                                                 # chiffrement TLS (port 8883)
client.on_message = a_la_reception
client.connect("broker.exemple.fr", 8883)
client.subscribe("rucher/+/+/temperature", qos=1)
client.loop_forever()
```

::: warn Sécuriser l'IoT
Des centaines de milliers de brokers MQTT et d'objets sont exposés sur Internet **sans** authentification ni chiffrement. Le botnet **Mirai** (2016) a pris le contrôle de centaines de milliers de caméras et routeurs qui gardaient leur **mot de passe par défaut**, puis a paralysé de grands sites par déni de service. Règles : **TLS** (port 8883), un **identifiant par objet** (certificats clients de préférence), des **droits par sujet** (un capteur ne publie que sur ses propres sujets), pas de mot de passe par défaut, **mises à jour du firmware** à distance et signées, et le broker jamais exposé sans nécessité (voir les cours Cybersécurité et Firmware). Le règlement européen sur la cyberrésilience (CRA, applicable progressivement jusqu'en 2027) impose ces exigences aux produits connectés vendus dans l'Union.
:::

## 3. La chaîne IoT de bout en bout

```text
 Objets (MCU + capteurs) ─► passerelle (Raspberry Pi, LoRaWAN) ─► broker MQTT ─► pont ─► Kafka / flux
      │ mesure, filtre, compresse        │ agrège, traduit                         │
      │                                  ▼                                         ▼
      └── calcul en périphérie (edge)   base de séries temporelles (InfluxDB, TimescaleDB)  ─► tableaux de bord (Grafana)
                                         lac de données (Parquet) ─► entraînement de modèles ─► déploiement sur les objets
```

C'est un pipeline **Big Data** typique : volume (des milliers d'objets × une mesure par seconde), vélocité (flux continu), et des problèmes de qualité propres aux capteurs (valeurs aberrantes, trous, dérive d'étalonnage, horloges décalées). L'horodatage doit venir de l'objet (synchronisé par NTP ou GNSS) **et** de la réception, et les données doivent être nettoyées avant l'analyse (voir les cours Big Data et Airflow).

## 4. L'IA embarquée (edge AI, TinyML)

Faire tourner un modèle **sur l'objet** plutôt que dans le cloud présente les avantages déjà vus pour les téléphones (voir le cours Android & iOS) : latence, fonctionnement hors ligne, confidentialité, et surtout **économie de transmission**, qui est le poste de consommation principal d'un capteur sur pile (module 1). On n'envoie plus toutes les mesures, mais seulement les **événements** utiles.

```python
import numpy as np

rng = np.random.default_rng(7)
vibrations = rng.normal(1.0, 0.05, 3_600)                 # une heure de mesures d'un moteur, 1 par seconde
vibrations[2_400:2_460] += np.linspace(0, 0.6, 60)        # début d'une anomalie (roulement qui s'use)

def detecter_en_ligne(flux, fenetre=300, seuil=4.0):
    """Moyenne et écart-type glissants calculables sur un microcontrôleur (mémoire bornée)."""
    alertes = []
    for i in range(fenetre, len(flux)):
        historique = flux[i - fenetre:i]
        z = (flux[i] - historique.mean()) / historique.std()
        if abs(z) > seuil:
            alertes.append(i)
    return alertes

alertes = detecter_en_ligne(vibrations)
print(f"mesures : {len(vibrations)} → alertes envoyées : {len(alertes)} (première à t = {alertes[0]} s)")
print(f"volume transmis divisé par ≈ {len(vibrations) / max(len(alertes), 1):.0f}")
```

Pour aller au-delà d'un seuil statistique, on entraîne un petit modèle (dans le cloud ou sur un PC) puis on le **déploie** sur l'objet :

| Cible | Ressources | Outils |
| --- | --- | --- |
| **microcontrôleur** (Cortex-M, ESP32-S3, RP2350) | quelques centaines de Kio de RAM, quelques Mio de flash, pas de système | **LiteRT for Microcontrollers** (ex-TensorFlow Lite Micro), **Edge Impulse**, ExecuTorch ; modèles **quantifiés** en INT8 de quelques dizaines de Kio : détection de mot-clé, reconnaissance de geste, maintenance prédictive, petite classification d'images |
| **ordinateur monocarte + accélérateur** | Go de RAM, NPU ou GPU | Raspberry Pi avec module d'IA (Hailo), NVIDIA **Jetson** (CUDA), Google Coral (Edge TPU) : vision par ordinateur en temps réel, détection d'objets |

La démarche reprend celle du MLOps (voir le cours MLOps) avec des contraintes fortes : **budget mémoire** (le modèle, les activations et le programme doivent tenir), **latence** et **énergie** par inférence, quantification et éventuellement **élagage** (*pruning*), et mise à jour **à distance** des modèles (comme le firmware, signée). Sur microcontrôleur, on mesure la précision **après** quantification sur un jeu de test représentatif, car la perte peut être plus forte que sur un gros modèle.

::: quiz Quiz 2.1 — Bus
Deux capteurs BME280 identiques sur le même bus I²C ne fonctionnent pas ensemble. Pourquoi, et que faire ?

- [ ] I²C ne supporte qu'un seul périphérique
- [x] Ils ont la même adresse par défaut : il faut changer l'adresse de l'un (broche d'adresse SDO reliée à l'autre niveau, ce qui donne 0x76 et 0x77), ou utiliser deux bus ou un multiplexeur I²C
- [ ] Il faut passer en UART
- [ ] Les capteurs sont défectueux
  > Le bus I²C distingue les périphériques par leur adresse de 7 bits. Beaucoup de capteurs proposent une ou deux adresses alternatives configurables par une broche ; au-delà, un multiplexeur (TCA9548A) crée des sous-bus.
:::

::: quiz Quiz 2.2 — Jokers MQTT
Quel filtre d'abonnement reçoit les températures de toutes les ruches de tous les ruchers (`rucher/<site>/<ruche>/temperature`), et uniquement elles ?

- [ ] `rucher/#`
- [x] `rucher/+/+/temperature`
- [ ] `rucher/+/temperature`
- [ ] `#/temperature`
  > `+` remplace exactement un niveau. `rucher/#` recevrait aussi les humidités et les états ; `rucher/+/temperature` n'a qu'un niveau intermédiaire ; `#` ne peut être placé qu'en dernière position.
:::

::: quiz Quiz 2.3 — QoS
Un capteur publie sa température toutes les secondes ; une alarme incendie publie un événement rare et critique. Quels niveaux de QoS choisir ?

- [ ] QoS 2 pour tout, par sécurité
- [x] QoS 0 pour la température (une mesure perdue est remplacée la seconde suivante) et QoS 1 (avec un consommateur idempotent) ou 2 pour l'alarme
- [ ] QoS 0 pour tout
- [ ] Les QoS ne servent à rien sur TCP
  > La QoS se choisit selon le coût d'une perte et le coût du protocole (accusés de réception, énergie, latence). QoS 1 peut dupliquer un message : on ajoute un identifiant d'événement pour dédupliquer (voir le cours Architecture logicielle).
:::

::: exo Exercice 2 — Concevoir la surveillance de ruches connectées
Un apiculteur possède 3 ruchers de 20 ruches. Chaque ruche mesure toutes les 10 minutes la température et l'humidité intérieures et le poids (balance), et doit alerter en cas de baisse brutale du poids (essaimage, vol) ou de température anormale. Les ruchers sont en zone rurale, sans Wi-Fi, avec une couverture mobile faible. Propose l'architecture matérielle, réseau, logicielle et de données, en justifiant.
?? Voir la solution
**Matériel par ruche** : microcontrôleur basse consommation (STM32 ou ESP32 en veille profonde, ou module LoRa intégré), capteur température/humidité I²C (BME280 ou SHT4x), balance à jauges de contrainte avec amplificateur HX711 ; alimentation par pile ou petite batterie avec panneau solaire.

**Réseau** : **LoRaWAN** (longue portée, quelques kilomètres, très faible consommation, faible débit, idéal pour quelques octets toutes les 10 minutes) vers **une passerelle par rucher** ; la passerelle (Raspberry Pi + concentrateur LoRa) remonte les données par le **réseau mobile** (4G, ou LTE-M/NB-IoT), avec un **tampon local** pour les coupures.

**Messages** : charge utile binaire compacte (quelques octets : température en dixièmes de degré sur 2 octets, etc.), décodée côté serveur ; publication MQTT par la passerelle sur `rucher/<site>/<ruche>/mesures` (QoS 1, avec un horodatage et un numéro de séquence pour dédupliquer), testament sur `rucher/<site>/passerelle/etat`.

**Edge** : la ruche ou la passerelle calcule la variation de poids : une **baisse de plus de 1 kg en moins de 30 minutes** (essaimage) ou une chute brutale (vol, ruche renversée) déclenche une **alerte immédiate** (message prioritaire, notification), sans attendre le cycle de 10 minutes.

**Données** : broker MQTT (TLS, un identifiant par passerelle, droits par sujet) → base de séries temporelles (InfluxDB ou TimescaleDB) → tableaux de bord Grafana (poids, température par ruche) ; export quotidien en Parquet pour l'analyse saisonnière (miellées, santé des colonies) et, à terme, un modèle de détection d'anomalies entraîné sur l'historique, déployé sur les passerelles.

**Qualité** : capteurs étalonnés (tare des balances), détection des valeurs aberrantes et des trous, surveillance de la tension des batteries, et mises à jour du firmware signées.
:::

::: culture Repères
- **1982** : Philips crée le bus **I²C** ; **années 1980** : Motorola popularise **SPI** ; l'UART remonte aux téléscripteurs et à la norme RS-232 (1960).
- **1999** : Andy Stanford-Clark (IBM) et Arlen Nipper conçoivent **MQTT** pour surveiller des oléoducs par satellite ; norme OASIS en 2014 (version 3.1.1), puis MQTT 5 en 2019.
- **2016** : le botnet **Mirai** ; **2019** : Pete Warden et Daniel Situnayake publient *TinyML*, qui popularise l'apprentissage automatique sur microcontrôleur.

Ressources : [MQTT.org](https://mqtt.org/), [Eclipse Mosquitto](https://mosquitto.org/), [paho-mqtt (Python)](https://eclipse.dev/paho/files/paho.mqtt.python/html/), [LiteRT for Microcontrollers](https://ai.google.dev/edge/litert/microcontrollers/overview), [Edge Impulse](https://edgeimpulse.com/), [LoRa Alliance](https://lora-alliance.org/), [Cyber Resilience Act](https://digital-strategy.ec.europa.eu/fr/policies/cyber-resilience-act).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Bus | I²C (2 fils, adresses, pull-up), SPI (4 fils + CS, rapide), UART (TX/RX, baud, 8N1, point à point) ; balayage I²C pour diagnostiquer |
| MQTT | broker, publication/abonnement, sujets hiérarchiques, jokers `+` et `#`, QoS 0/1/2, messages retenus, testament ; paho-mqtt v2 |
| Sécurité IoT | TLS, identifiant par objet, droits par sujet, pas de mot de passe par défaut, firmware signé ; Mirai ; CRA |
| Chaîne de bout en bout | objets → passerelle → broker → flux → séries temporelles, lac de données, tableaux de bord ; qualité des données de capteurs |
| Edge AI | transmettre des événements plutôt que des mesures ; TinyML sur microcontrôleur (INT8, Kio), accélérateurs sur monocarte ; budget mémoire, énergie, mises à jour |

## 🔗 Voir aussi

- **Matière** : [[Cours/embarque/Index Embarqué & IoT|Index Électronique, embarqué & IoT]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/embarque/md/0-electricite-microcontroleurs-gpio|Électricité, microcontrôleurs, Arduino et Raspberry Pi]]
- **Liens** : [[Cours/big-data/Index Big Data|Big Data]] · [[Cours/architecture-logicielle/Index Architecture logicielle|Architecture logicielle]] · [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/cybersecurite/Index Cybersécurité|Cybersécurité]]
