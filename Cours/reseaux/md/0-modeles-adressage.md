---
title: Réseaux — modèles en couches, adressage IP et sous-réseaux
subtitle: Comment un paquet trouve son chemin : encapsulation, adresses MAC et IP, masques, routage.
domains: DATA, BIG DATA
tags: réseau, modèle OSI, TCP/IP, encapsulation, Ethernet, adresse MAC, ARP, IPv4, IPv6, CIDR, masque, sous-réseau, adresses privées, routage, passerelle
niveau: Débutant à intermédiaire
duree: 75 min
objectifs: Décrire les modèles OSI et TCP/IP et l'encapsulation ; distinguer adresses MAC et IP et le rôle d'ARP ; calculer réseau, diffusion, nombre d'hôtes et masque à partir d'une notation CIDR ; découper un réseau en sous-réseaux ; reconnaître les plages privées ; expliquer le routage par plus long préfixe ; lire une adresse IPv6.
---

::: goal Prérequis
- Numération **binaire** : convertir 192 en 11000000, puissances de 2 (**Mathématiques — Module 0** ou cours d'architecture).
- **Linux** : ouvrir un terminal (les commandes sont aussi données pour Windows).
:::

## 1. Pourquoi des couches ?

Envoyer une requête HTTP depuis un portable en Wi-Fi vers un serveur dans un centre de données met en jeu des dizaines d'équipements et de technologies (Wi-Fi, fibre, routeurs d'opérateurs…). Les **couches** séparent les problèmes : chaque couche rend un service à la couche du dessus sans connaître les détails de celle du dessous. On peut changer le Wi-Fi pour de la 5G sans réécrire le navigateur.

| OSI | TCP/IP | Rôle | Unité | Exemples |
| --- | --- | --- | --- | --- |
| 7 Application | Application | services pour les programmes | message | HTTP, DNS, SMTP, SSH |
| 6 Présentation | (dans l'application) | format, chiffrement | | TLS, encodages |
| 5 Session | (dans l'application) | dialogue | | |
| 4 Transport | Transport | communication **de processus à processus** (ports), fiabilité | segment / datagramme | TCP, UDP, QUIC |
| 3 Réseau | Internet | acheminement **de machine à machine** à travers plusieurs réseaux | paquet | IPv4, IPv6, ICMP |
| 2 Liaison | Accès réseau | transmission sur **un** lien local | trame | Ethernet, Wi-Fi |
| 1 Physique | Accès réseau | bits sur le support | bit | câble, fibre, ondes radio |

Le modèle **OSI** (ISO, 1984) est un modèle de référence pédagogique ; Internet fonctionne selon le modèle **TCP/IP** à 4 couches. On parle pourtant couramment de « couche 7 » (répartiteur de charge HTTP) ou de « couche 4 » (répartiteur TCP) en référence à OSI.

### L'encapsulation

```text
Application :                                   [ données HTTP : GET /predict … ]
Transport   :                       [ en-tête TCP : ports 51234 → 443 | données ]
Réseau      :          [ en-tête IP : 192.168.1.20 → 203.0.113.7 | segment TCP ]
Liaison     : [ en-tête Ethernet : MAC src → MAC passerelle | paquet IP | CRC ]
```

Chaque couche ajoute son **en-tête** en descendant (émission) et le retire en remontant (réception). Un routeur ne regarde que jusqu'à la couche 3 ; un commutateur (switch) jusqu'à la couche 2.

## 2. Couche liaison : adresses MAC et ARP

Une **adresse MAC** (48 bits, notée `3c:22:fb:9a:10:4e`) identifie une interface réseau sur un **réseau local**. Elle ne sert qu'au saut courant : à chaque routeur traversé, l'en-tête Ethernet est **réécrit**, alors que les adresses IP source et destination restent les mêmes de bout en bout (sauf NAT, module suivant).

Pour envoyer un paquet à une IP du même réseau local, la machine doit connaître la MAC correspondante : **ARP** diffuse « qui a 192.168.1.1 ? » à tout le réseau, et le propriétaire répond avec sa MAC (mise en cache : `ip neigh` sous Linux, `arp -a` sous Windows). En IPv6, ARP est remplacé par *Neighbor Discovery*.

## 3. IPv4 : adresses, masques et CIDR

Une adresse IPv4 fait **32 bits**, écrite en 4 octets décimaux : `192.168.1.20`. Elle se divise en une partie **réseau** et une partie **hôte**. La notation **CIDR** `/n` indique que les **n premiers bits** désignent le réseau.

\[ \text{nb d'adresses} = 2^{32-n}, \qquad \text{nb d'hôtes utilisables} = 2^{32-n} - 2 \]

(on retire l'adresse de **réseau**, tous les bits hôte à 0, et l'adresse de **diffusion**, tous les bits hôte à 1).

**Exemple à la main : `192.168.10.77/26`**

- Masque `/26` : 26 bits à 1 → `11111111.11111111.11111111.11000000` = `255.255.255.192`.
- Dernier octet : 77 = `01001101`. Les 2 premiers bits (`01`) sont dans la partie réseau, les 6 derniers (`001101`) dans la partie hôte.
- Réseau : bits hôte à 0 → `01000000` = 64 → **192.168.10.64**.
- Diffusion : bits hôte à 1 → `01111111` = 127 → **192.168.10.127**.
- Hôtes utilisables : 192.168.10.65 à 192.168.10.126, soit \(2^6 - 2 = 62\).

```python
import ipaddress

interface = ipaddress.ip_interface("192.168.10.77/26")
reseau = interface.network
print(reseau, reseau.netmask)                          # 192.168.10.64/26 255.255.255.192
print(reseau.network_address, reseau.broadcast_address)   # 192.168.10.64 192.168.10.127
print(reseau.num_addresses - 2)                        # 62 hôtes utilisables
hotes = list(reseau.hosts())
print(hotes[0], hotes[-1])                             # 192.168.10.65 192.168.10.126
print(f"{int(ipaddress.ip_address('192.168.10.77')):032b}")   # l'adresse en binaire
```

### Les plages à connaître

| Plage | Usage |
| --- | --- |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | **privées** (RFC 1918) : réseaux internes, non routées sur Internet |
| `127.0.0.0/8` | **boucle locale** (`localhost`) : la machine elle-même |
| `169.254.0.0/16` | lien local (pas de DHCP obtenu) ; `169.254.169.254` = service de métadonnées du cloud |
| `100.64.0.0/10` | NAT des opérateurs (CGNAT) |
| `0.0.0.0` | « toutes les interfaces » (pour écouter) ou « aucune adresse » |

::: tip `0.0.0.0` ou `127.0.0.1` pour un serveur ?
Un serveur de développement lancé sur `127.0.0.1` n'est joignable **que depuis la machine** elle-même ; sur `0.0.0.0`, il écoute sur **toutes** les interfaces, donc depuis le réseau. Dans un conteneur Docker, une API doit écouter sur `0.0.0.0` (sinon le port publié ne répond pas) ; sur un portable dans un réseau public, préférer `127.0.0.1` pour un outil de développement.
:::

## 4. Découper en sous-réseaux

Une entreprise reçoit `10.20.0.0/16` et veut des sous-réseaux séparés (production, données, administration, Wi-Fi invité). Emprunter \(k\) bits à la partie hôte crée \(2^k\) sous-réseaux, chacun \(2^k\) fois plus petit.

```python
import ipaddress

bloc = ipaddress.ip_network("10.20.0.0/16")
sous = list(bloc.subnets(new_prefix=20))             # 4 bits empruntés → 16 sous-réseaux de 4096 adresses
print(len(sous), sous[0], sous[1], sous[-1])          # 16 10.20.0.0/20 10.20.16.0/20 10.20.240.0/20

# Combien de bits pour au moins 500 hôtes par sous-réseau ?
for prefixe in range(30, 15, -1):
    if 2 ** (32 - prefixe) - 2 >= 500:
        print("préfixe /", prefixe, "→", 2 ** (32 - prefixe) - 2, "hôtes")   # /23 → 510 hôtes
        break

print(ipaddress.ip_network("10.20.16.0/20").overlaps(ipaddress.ip_network("10.20.20.0/24")))   # True
```

::: warn Choisir ses plages dès le départ
Deux réseaux privés qui utilisent la **même** plage (deux VPC en `10.0.0.0/16`, ou le réseau de l'entreprise et celui d'un partenaire) ne peuvent plus être interconnectés simplement (VPN, peering). Planifier un adressage sans chevauchement est une décision d'architecture, pas un détail.
:::

## 5. Le routage : où envoyer ce paquet ?

Chaque machine possède une **table de routage**. Pour une destination, elle choisit l'entrée dont le préfixe correspond **le plus précisément** (*longest prefix match*). L'entrée `0.0.0.0/0` (route **par défaut**) correspond à tout : c'est la **passerelle** vers « le reste du monde ».

```python
import ipaddress

table = [
    (ipaddress.ip_network("0.0.0.0/0"), "passerelle Internet 192.168.1.1"),
    (ipaddress.ip_network("10.0.0.0/8"), "VPN entreprise"),
    (ipaddress.ip_network("10.20.16.0/20"), "réseau des données (interface eth1)"),
    (ipaddress.ip_network("192.168.1.0/24"), "réseau local (interface wlan0)"),
]

def route(destination):
    ip = ipaddress.ip_address(destination)
    candidats = [(reseau, sortie) for reseau, sortie in table if ip in reseau]
    return max(candidats, key=lambda c: c[0].prefixlen)[1]    # le préfixe le plus long gagne

for d in ["192.168.1.40", "10.20.18.5", "10.99.0.1", "142.250.74.14"]:
    print(d, "→", route(d))
# 192.168.1.40 → réseau local (interface wlan0)
# 10.20.18.5 → réseau des données (interface eth1)
# 10.99.0.1 → VPN entreprise
# 142.250.74.14 → passerelle Internet 192.168.1.1
```

Sur Internet, les routeurs des opérateurs échangent leurs routes avec le protocole **BGP** ; chaque routeur ne connaît que le **prochain saut**. Commandes pour voir sa table : `ip route` (Linux), `route print` (Windows), `netstat -rn` (macOS).

## 6. IPv6

IPv4 offre \(2^{32} \approx 4{,}3\) milliards d'adresses, épuisées au niveau mondial depuis 2011 (d'où le NAT). **IPv6** utilise **128 bits**, soit \(2^{128} \approx 3{,}4\cdot10^{38}\) adresses, écrites en 8 groupes hexadécimaux : `2001:0db8:0000:0000:0000:ff00:0042:8329`, abrégé en `2001:db8::ff00:42:8329` (zéros de tête supprimés, une seule suite de groupes nuls remplacée par `::`).

```python
import ipaddress

a = ipaddress.ip_address("2001:0db8:0000:0000:0000:ff00:0042:8329")
print(a.compressed)                               # 2001:db8::ff00:42:8329
print(a.exploded)                                 # forme complète
print(ipaddress.ip_network("2001:db8::/64").num_addresses == 2 ** 64)   # True : un seul /64 = 2^64 adresses
print(ipaddress.ip_address("::1").is_loopback, ipaddress.ip_address("fe80::1").is_link_local)   # True True
```

Un réseau local IPv6 standard est un `/64`. Les machines configurent souvent leur adresse **elles-mêmes** (SLAAC) ; le NAT n'est plus nécessaire, la sécurité repose sur le **pare-feu**. En 2025, près de la moitié des utilisateurs de Google y accédaient en IPv6, la France étant au-dessus de la moyenne mondiale (voir les statistiques en lien ci-dessous).

::: quiz Quiz 1.1 — Combien d'hôtes ?
Combien d'hôtes utilisables dans `172.16.8.0/22` ?

- [ ] 254
- [ ] 512
- [x] 1022
- [ ] 1024
  > \(2^{32-22} = 1024\) adresses, moins l'adresse de réseau et celle de diffusion : 1022. Le réseau va de 172.16.8.0 à 172.16.11.255.
:::

::: quiz Quiz 1.2 — Que lit un routeur ?
Un paquet traverse 12 routeurs entre ton portable et un serveur. Qu'est-ce qui change à chaque saut ?

- [ ] Les adresses IP source et destination
- [x] Les adresses MAC de l'en-tête de couche 2 (et le TTL de l'en-tête IP)
- [ ] Le port TCP de destination
- [ ] Le contenu HTTP
  > Chaque lien local a sa propre trame : le routeur la retire, décide du prochain saut, puis crée une nouvelle trame avec les MAC du lien suivant. Les IP de bout en bout restent identiques (hors NAT) ; le TTL décrémente de 1 à chaque routeur, ce que `traceroute` exploite.
:::

::: exo Exercice 1 — Calculs d'adressage
Pour l'adresse `10.4.37.200/21`, donne : le masque décimal, l'adresse de réseau, l'adresse de diffusion, la première et la dernière adresse utilisable, le nombre d'hôtes. L'adresse `10.4.40.1` est-elle dans le même réseau ? Vérifie avec `ipaddress`.
?? Voir la solution
`/21` : masque `255.255.248.0` (troisième octet : `11111000` = 248). Les 3 derniers bits du 3e octet et tout le 4e sont la partie hôte. 37 = `00100101` → partie réseau `00100` = 32 : réseau **10.4.32.0**. Diffusion : `00100111.11111111` = **10.4.39.255**. Hôtes : **10.4.32.1** à **10.4.39.254**, soit \(2^{11} - 2 = 2046\). `10.4.40.1` : 40 = `00101000` → partie réseau `00101` ≠ `00100` : **autre réseau** (10.4.40.0/21).

```python
import ipaddress

r = ipaddress.ip_interface("10.4.37.200/21").network
print(r, r.netmask, r.broadcast_address, r.num_addresses - 2)   # 10.4.32.0/21 255.255.248.0 10.4.39.255 2046
print(ipaddress.ip_address("10.4.40.1") in r)                   # False
```
:::

::: exo Exercice 2 — Plan d'adressage d'un VPC
Tu disposes de `10.50.0.0/16` pour un VPC sur 3 zones de disponibilité. Il faut, dans chaque zone, un sous-réseau public (≤ 200 machines), un sous-réseau privé pour un cluster Kubernetes (≥ 3 000 adresses, car chaque pod consomme une IP) et un sous-réseau pour les bases (≤ 50 machines). Propose un plan sans chevauchement, avec de la marge.
?? Voir la solution
- Kubernetes : ≥ 3 000 → `/20` (4 094 hôtes). Zones a, b, c : `10.50.0.0/20`, `10.50.16.0/20`, `10.50.32.0/20`.
- Public : ≤ 200 → `/24` (254 hôtes) : `10.50.48.0/24`, `10.50.49.0/24`, `10.50.50.0/24`.
- Bases : ≤ 50 → `/26` suffirait, mais on prend `/24` pour la lisibilité : `10.50.60.0/24`, `10.50.61.0/24`, `10.50.62.0/24`.
- Reste libre : de `10.50.64.0` à `10.50.255.255` (les trois quarts du bloc) pour la croissance.

```python
import ipaddress

plan = ["10.50.0.0/20", "10.50.16.0/20", "10.50.32.0/20",
        "10.50.48.0/24", "10.50.49.0/24", "10.50.50.0/24",
        "10.50.60.0/24", "10.50.61.0/24", "10.50.62.0/24"]
reseaux = [ipaddress.ip_network(p) for p in plan]
vpc = ipaddress.ip_network("10.50.0.0/16")
print(all(r.subnet_of(vpc) for r in reseaux))                                         # True
print(any(a.overlaps(b) for i, a in enumerate(reseaux) for b in reseaux[i + 1:]))      # False : aucun chevauchement
```

Les fournisseurs cloud réservent en plus quelques adresses par sous-réseau (5 chez AWS), d'où l'intérêt de la marge.
:::

::: culture Une brève histoire d'Internet
- **ARPANET** relie ses premiers nœuds en 1969 ; **Vint Cerf et Bob Kahn** publient TCP en 1974 ; ARPANET bascule sur **TCP/IP** le 1er janvier 1983, date de naissance symbolique d'Internet.
- Le projet français **CYCLADES** (Louis Pouzin, 1971-1973) invente le **datagramme** et l'idée d'un réseau simple aux extrémités intelligentes, qui inspirera directement TCP/IP.
- **CIDR** (1993) remplace les « classes » A/B/C, gaspilleuses d'adresses ; l'IANA distribue ses derniers blocs IPv4 en février 2011 ; IPv6 est normalisé en 1998 (RFC 2460, puis RFC 8200 en 2017).

Ressources : [RFC 1918 — adresses privées](https://www.rfc-editor.org/rfc/rfc1918), [Module ipaddress de Python](https://docs.python.org/3/library/ipaddress.html), [Statistiques IPv6 de Google](https://www.google.com/intl/fr/ipv6/statistics.html), [Cours réseau de Cisco Networking Academy](https://www.netacad.com/).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| Couches | physique, liaison (MAC), réseau (IP), transport (ports), application ; encapsulation |
| MAC / ARP | adresse locale, réécrite à chaque saut ; ARP traduit IP → MAC sur le réseau local |
| CIDR `/n` | \(2^{32-n}\) adresses, \(2^{32-n} - 2\) hôtes ; réseau = bits hôte à 0, diffusion = à 1 |
| Privé | 10/8, 172.16/12, 192.168/16 ; 127/8 boucle locale |
| Routage | plus long préfixe ; `0.0.0.0/0` = route par défaut |
| IPv6 | 128 bits, `::` abrège les zéros, réseaux `/64`, pas besoin de NAT |

## 🔗 Voir aussi

- **Matière** : [[Cours/reseaux/Index Réseaux|Index Réseaux]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/reseaux/md/1-transport-dns-http-diagnostic|TCP/UDP, DNS, NAT, HTTP(S) et diagnostic]]
- **Liens** : [[Cours/cloud/md/1-reseau-iam-couts|Cloud — VPC]] · [[Cours/linux/Index Linux|Linux]]
