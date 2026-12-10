---
title: Réseaux — TCP/UDP, DNS, NAT, HTTP(S) et diagnostic
subtitle: De la connexion TCP à la page web chiffrée, et les outils pour comprendre pourquoi « ça ne marche pas ».
domains: DATA, BIG DATA
tags: réseau, TCP, UDP, poignée de main, port, socket, latence, débit, DNS, enregistrements, TTL, DHCP, NAT, HTTP, HTTP/2, HTTP/3, QUIC, TLS, ping, traceroute, curl, dig, ss, Wireshark
niveau: Intermédiaire
duree: 80 min
objectifs: Comparer TCP et UDP et expliquer la poignée de main ; écrire un client et un serveur TCP avec des sockets ; raisonner en latence, débit et produit débit-délai ; décrire la résolution DNS et les principaux enregistrements ; expliquer DHCP et NAT ; suivre une requête HTTPS de bout en bout ; diagnostiquer méthodiquement un problème réseau avec les bons outils.
---

::: goal Prérequis
- **Module précédent** : couches, adresses IP, sous-réseaux, routage.
- **API** : méthodes et codes HTTP (cours API, module 1).
- Python : fonctions, `threading` (notions).
:::

## 1. La couche transport : TCP et UDP

L'IP achemine des paquets **de machine à machine**, sans garantie (pertes, désordre, doublons possibles). La couche transport ajoute les **ports** (16 bits, 0 à 65 535), qui identifient le **processus** destinataire, et éventuellement la fiabilité.

| | **TCP** | **UDP** |
| --- | --- | --- |
| Connexion | oui (poignée de main) | non |
| Fiabilité | accusés de réception, retransmission, ordre garanti | aucune : un datagramme peut être perdu ou arriver dans le désordre |
| Contrôle de flux et de congestion | oui (ralentit si le réseau sature) | non |
| En-tête | 20 octets minimum | 8 octets |
| Usages | HTTP/1.1 et HTTP/2, SSH, bases de données, Kafka | DNS, streaming temps réel, jeux, VoIP, **QUIC** (HTTP/3) |

### La poignée de main en trois temps

```text
Client                                    Serveur (écoute sur le port 443)
  │ ── SYN (seq = x) ─────────────────────────► │
  │ ◄──────────────── SYN-ACK (seq = y, ack = x+1) │
  │ ── ACK (ack = y+1) ───────────────────────► │
  │      connexion établie : données dans les deux sens
```

Elle coûte **un aller-retour** (RTT) avant le premier octet utile ; TLS en ajoute un (TLS 1.3). Sur une liaison transatlantique (RTT ≈ 80 ms), ouvrir une connexion HTTPS coûte déjà ~160 ms : d'où la **réutilisation des connexions** (*keep-alive*, pools de connexions vers une base de données) et HTTP/3, qui fusionne transport et chiffrement.

Une connexion est identifiée par le quadruplet **(IP source, port source, IP destination, port destination)**. Le port source est choisi aléatoirement par le client (port éphémère) : c'est ce qui permet à un même navigateur d'ouvrir des dizaines de connexions vers le même serveur.

| Port | Service | Port | Service |
| --- | --- | --- | --- |
| 22 | SSH | 443 | HTTPS |
| 53 | DNS | 5432 | PostgreSQL |
| 80 | HTTP | 6379 | Redis |
| 123 | NTP | 9092 | Kafka |

## 2. Les sockets : le réseau vu par un programme

Une **socket** est l'interface du système d'exploitation pour communiquer : le serveur **écoute** (`bind` + `listen`) et **accepte**, le client se **connecte**, puis chacun **envoie** et **reçoit** des octets.

```python
import socket
import threading

serveur = socket.socket(socket.AF_INET, socket.SOCK_STREAM)    # IPv4 + TCP
serveur.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
serveur.bind(("127.0.0.1", 0))                                 # port 0 : le système en choisit un libre
serveur.listen()
port = serveur.getsockname()[1]

def servir():
    conn, adresse_client = serveur.accept()                    # bloque jusqu'à une connexion
    with conn:
        donnees = conn.recv(1024)
        conn.sendall(b"ECHO " + donnees.upper())

t = threading.Thread(target=servir)
t.start()

with socket.create_connection(("127.0.0.1", port), timeout=5) as client:
    client.sendall(b"bonjour reseau")
    print(client.recv(1024))                                   # b'ECHO BONJOUR RESEAU'
    print("port local éphémère du client :", client.getsockname()[1] > 1024)   # True
t.join()
serveur.close()
```

::: warn TCP transporte un flux d'octets, pas des messages
Deux `send` de 100 octets peuvent arriver en un seul `recv` de 200 octets, ou en trois morceaux. Un protocole applicatif doit donc **délimiter** ses messages : longueur en préfixe, caractère de fin (`\n`), ou format auto-délimité (HTTP utilise `Content-Length`). C'est une source classique de bugs quand on écrit son premier client réseau.
:::

## 3. Latence, débit et ordres de grandeur

- **Latence** (RTT) : temps d'un aller-retour, limité par la **vitesse de la lumière** dans la fibre (~200 000 km/s) : Paris–New York (≈ 5 800 km) ne peut pas descendre sous ~58 ms aller-retour.
- **Débit** (bande passante) : quantité de données par seconde.
- Temps de transfert ≈ latence + taille / débit. Pour de **petits** messages, la latence domine ; pour de **gros** fichiers, le débit.

```python
def temps_transfert(taille_octets, debit_bits_s, rtt_s, allers_retours=2):
    return allers_retours * rtt_s + taille_octets * 8 / debit_bits_s

Mo, Go = 10**6, 10**9
print(f"{temps_transfert(2_000, 1 * Go, 0.080) * 1000:.1f} ms")      # requête d'API de 2 Ko, fibre 1 Gb/s, RTT 80 ms : 160.0 ms
print(f"{temps_transfert(2 * Go, 1 * Go, 0.080):.1f} s")             # modèle de 2 Go : 16.2 s
print(f"{temps_transfert(2 * Go, 100 * Mo, 0.020) / 60:.1f} min")    # 2 Go en 100 Mb/s : 2.7 min

# Produit débit × délai : octets « en vol » nécessaires pour remplir le tuyau
print(f"{1 * Go * 0.080 / 8 / Mo:.0f} Mo en vol pour 1 Gb/s et 80 ms de RTT")   # 10 Mo
```

Le **produit débit-délai** explique pourquoi une seule connexion TCP peine à saturer une liaison rapide et lointaine (il faut une fenêtre TCP de 10 Mo), et pourquoi les outils de transfert de données massives (`aws s3 cp`, `gsutil`, `rclone`) ouvrent **plusieurs connexions en parallèle**. Pour un cluster Big Data, c'est aussi pourquoi on place calcul et données dans la **même région** : la latence intra-zone est de l'ordre de la milliseconde.

## 4. DNS : l'annuaire d'Internet

Le **DNS** traduit des noms (`api.exemple.fr`) en adresses IP. C'est une base **hiérarchique et distribuée** :

```text
Navigateur → cache local → résolveur récursif (FAI, 1.1.1.1, 8.8.8.8)
   résolveur → serveur racine « . »        : « pour .fr, demande à ces serveurs »
   résolveur → serveur de .fr (AFNIC)       : « pour exemple.fr, demande à ns1.hebergeur.net »
   résolveur → serveur faisant autorité     : « api.exemple.fr = 203.0.113.7, TTL 300 »
   résolveur met en cache 300 s et répond au navigateur
```

| Enregistrement | Contenu | Exemple |
| --- | --- | --- |
| `A` / `AAAA` | adresse IPv4 / IPv6 | `api.exemple.fr. 300 IN A 203.0.113.7` |
| `CNAME` | alias vers un autre nom | `www → exemple.fr` |
| `MX` | serveurs de messagerie | `10 mail.exemple.fr.` |
| `TXT` | texte libre : vérification de domaine, SPF, DKIM | `"v=spf1 include:_spf.google.com ~all"` |
| `NS` | serveurs faisant autorité pour la zone | `ns1.hebergeur.net.` |

Le **TTL** (durée de vie en cache) explique le classique « j'ai changé l'enregistrement DNS mais certains voient encore l'ancienne adresse » : il faut attendre l'expiration des caches. Avant une migration, on **réduit le TTL** à l'avance. Dans Kubernetes, le DNS interne résout les noms de Services (`api.prod.svc.cluster.local`).

```python
import socket

for famille, _, _, _, adresse in socket.getaddrinfo("localhost", 443, proto=socket.IPPROTO_TCP):
    print(famille.name, adresse)
# AF_INET6 ('::1', 443, 0, 0)  et/ou  AF_INET ('127.0.0.1', 443) selon la configuration de la machine
```

## 5. DHCP et NAT

- **DHCP** attribue automatiquement à une machine qui arrive sur un réseau son adresse IP, son masque, sa passerelle et ses serveurs DNS, en quatre messages : *Discover, Offer, Request, Acknowledge* (« DORA »). Sans réponse DHCP, la machine se donne une adresse `169.254.x.x` — symptôme typique d'un problème de réseau local.
- **NAT** (traduction d'adresses) : la box ou la passerelle remplace l'adresse privée source (`192.168.1.20:51234`) par **sa** adresse publique (`198.51.100.4:62001`) et mémorise la correspondance pour renvoyer les réponses. Des milliers de machines partagent ainsi une seule IPv4 publique. Conséquence : une machine derrière un NAT peut **initier** des connexions vers Internet mais n'est pas **joignable** spontanément depuis l'extérieur (sauf redirection de port) — un effet de bord souvent confondu avec un pare-feu.

## 6. HTTP et HTTPS de bout en bout

Taper `https://api.exemple.fr/predict` déclenche :

1. **DNS** : résolution de `api.exemple.fr` (cache ou requête récursive).
2. **TCP** : poignée de main vers l'IP, port 443 (1 RTT).
3. **TLS 1.3** : négociation des clés, envoi du **certificat** du serveur ; le client vérifie qu'il est signé par une autorité de confiance, valide et émis **pour ce nom** (1 RTT). L'extension SNI indique le nom demandé, ce qui permet d'héberger plusieurs sites sur une IP.
4. **HTTP** : requête `POST /predict` avec en-têtes et corps, réponse `200 OK` (1 RTT + temps serveur).

| Version | Transport | Apport principal |
| --- | --- | --- |
| HTTP/1.1 (1997) | TCP | connexions persistantes ; une requête à la fois par connexion |
| HTTP/2 (2015) | TCP + TLS | **multiplexage** de flux sur une connexion, en-têtes compressés, binaire |
| HTTP/3 (2022) | **QUIC sur UDP** | plus de blocage en tête de ligne de TCP, établissement 0-1 RTT, migration de connexion (Wi-Fi → 4G) |

TLS garantit **confidentialité** (chiffrement), **intégrité** et **authentification du serveur**. Il ne cache pas le **nom de domaine** visité (SNI, DNS en clair sauf DNS chiffré DoH/DoT) ni les volumes échangés. Le cours de cryptographie appliquée détaille l'échange de clés et les certificats.

## 7. Diagnostiquer méthodiquement

Quand « l'API ne répond pas », on remonte les couches **dans l'ordre** :

| Étape | Question | Linux / macOS | Windows |
| --- | --- | --- | --- |
| 1 | Ai-je une adresse et une passerelle ? | `ip addr`, `ip route` | `ipconfig /all` |
| 2 | La machine distante est-elle joignable ? | `ping 203.0.113.7` | `ping` |
| 3 | Par où passent les paquets, où ça bloque ? | `traceroute` / `mtr` | `tracert` |
| 4 | Le nom se résout-il, vers quoi ? | `dig api.exemple.fr`, `nslookup` | `nslookup`, `Resolve-DnsName` |
| 5 | Le port est-il ouvert ? | `nc -zv hote 443` | `Test-NetConnection hote -Port 443` |
| 6 | Que répond HTTP / TLS ? | `curl -v https://…` | `curl.exe -v` |
| 7 | Qui écoute sur ma machine ? | `ss -tlnp` | `netstat -ano` |
| 8 | Que passe-t-il réellement sur le fil ? | `tcpdump`, **Wireshark** | Wireshark |

::: tip Lire les erreurs de connexion
- **Connection refused** : la machine répond, mais **aucun processus** n'écoute sur ce port (service arrêté, mauvais port, écoute sur `127.0.0.1` seulement).
- **Timeout** : aucune réponse — souvent un **pare-feu** (groupe de sécurité) qui jette les paquets, ou une route manquante.
- **Name or service not known** / `NXDOMAIN` : problème **DNS**.
- **Certificate verify failed** : certificat expiré, autosigné ou émis pour un autre nom.
- `ping` qui échoue ne prouve rien : beaucoup de serveurs filtrent ICMP. Tester le **port** réellement utilisé.
:::

::: quiz Quiz 2.1 — TCP ou UDP ?
Pourquoi le DNS utilise-t-il principalement UDP ?

- [ ] Parce qu'UDP est chiffré
- [x] Parce qu'une question-réponse courte tient dans un datagramme : on évite l'aller-retour de la poignée de main TCP, et le client réémet simplement en cas de perte
- [ ] Parce que TCP ne fonctionne pas sur le port 53
- [ ] Parce qu'UDP garantit l'ordre des messages
  > Pour une requête minuscule, la poignée de main doublerait la latence. Le DNS bascule sur TCP pour les grosses réponses (DNSSEC, transferts de zone). UDP ne garantit ni l'ordre ni la livraison.
:::

::: quiz Quiz 2.2 — Interpréter un message
`curl http://10.0.11.42:8000/health` renvoie immédiatement « Connection refused ». Que vérifier d'abord ?

- [ ] Le DNS
- [ ] Le certificat TLS
- [x] Que le service tourne et écoute bien sur le port 8000 et sur une adresse joignable (pas seulement 127.0.0.1)
- [ ] La table de routage d'Internet
  > Un refus immédiat signifie que la machine a répondu par un « RST » : le réseau fonctionne, mais rien n'écoute à cet endroit. Un pare-feu qui jette les paquets provoquerait plutôt un **timeout**. Ici, l'URL utilise une IP : le DNS n'intervient pas.
:::

::: exo Exercice 1 — Diagnostic guidé
Depuis un notebook dans le cloud, `requests.get("https://api.partenaire.fr/v1/data")` échoue après 30 secondes avec un timeout. Depuis ton portable, la même URL répond. Propose une démarche de diagnostic pas à pas et les causes probables.
?? Voir la solution
1. **DNS** : `dig api.partenaire.fr` depuis le notebook. S'il échoue → résolveur du VPC, zone DNS privée qui masque le nom.
2. **Route de sortie** : le notebook est-il dans un sous-réseau **privé** sans passerelle NAT ? (`ip route` : pas de route par défaut, ou une route vers un NAT absent). Cause très fréquente : un sous-réseau privé ne sort pas vers Internet sans NAT.
3. **Pare-feu sortant** : groupe de sécurité ou pare-feu d'entreprise qui interdit le port 443 sortant ; proxy obligatoire (`HTTPS_PROXY`).
4. **Pare-feu du partenaire** : il n'autorise que certaines **IP sources** (liste blanche) ; ton portable est autorisé, l'IP publique du NAT cloud ne l'est pas → lui communiquer l'IP fixe de la passerelle NAT.
5. Test du port : `nc -zv api.partenaire.fr 443` ; puis `curl -v` pour voir à quelle étape ça bloque (connexion TCP, TLS, réponse HTTP).

Le **timeout** (et non « connection refused ») oriente vers un **filtrage** ou une **route** manquante plutôt que vers un service arrêté.
:::

::: exo Exercice 2 — Combien de temps pour charger les données ?
Un job doit télécharger 500 fichiers Parquet de 40 Mo depuis un stockage objet situé dans une autre région (RTT 40 ms, débit par connexion plafonné à 200 Mb/s, débit total de la VM 2 Gb/s). Estime le temps avec 1 connexion, puis avec 10 connexions en parallèle. Que gagnerait-on à rapprocher le calcul des données ?
?? Voir la solution
```python
fichiers, taille = 500, 40e6 * 8           # bits par fichier
rtt = 0.040
def duree(connexions, debit_connexion=200e6, debit_vm=2e9):
    debit = min(connexions * debit_connexion, debit_vm)
    allers_retours = fichiers / connexions * 2 * rtt   # 2 RTT d'ouverture par fichier, en parallèle sur les connexions
    return fichiers * taille / debit + allers_retours

print(round(duree(1)), "s ;", round(duree(10)), "s")   # 840 s ; 84 s
```

Avec 1 connexion : 160 Gb / 200 Mb/s = 800 s + 40 s d'allers-retours ≈ **14 minutes**. Avec 10 connexions, on atteint le plafond de la VM (2 Gb/s) : 80 s + 4 s ≈ **1 min 24 s**. Rapprocher le calcul des données (même région) réduit le RTT à ~1 ms, supprime les **frais de transfert inter-régions** (egress, cours Cloud) et autorise souvent des débits supérieurs.
:::

::: culture Repères
- **Paul Mockapetris** invente le DNS en 1983 (RFC 882/883) pour remplacer le fichier `HOSTS.TXT` centralisé, maintenu à la main au SRI.
- **Tim Berners-Lee** crée HTTP et le Web au CERN en 1989-1991 ; **QUIC**, conçu chez Google à partir de 2012, devient standard IETF en 2021 (RFC 9000), et HTTP/3 en 2022 (RFC 9114).
- **Wireshark** (né Ethereal, Gerald Combs, 1998) est l'outil d'analyse de paquets de référence ; **TLS 1.3** (RFC 8446, 2018) a réduit la négociation à un aller-retour et supprimé les algorithmes obsolètes.

Ressources : [High Performance Browser Networking — Ilya Grigorik (livre libre)](https://hpbn.co/), [Documentation du module socket](https://docs.python.org/3/library/socket.html), [Wireshark](https://www.wireshark.org/docs/), [Cloudflare Learning Center — DNS, HTTP, TLS](https://www.cloudflare.com/learning/).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| TCP / UDP | fiable et connecté (3 temps) / léger sans garantie ; QUIC = UDP + fiabilité + TLS |
| Sockets | `bind`/`listen`/`accept` côté serveur, `connect` côté client ; TCP = flux d'octets à délimiter |
| Performance | temps ≈ RTT × allers-retours + taille/débit ; produit débit-délai ; connexions parallèles |
| DNS | hiérarchie racine → TLD → autorité, cache et TTL ; A, AAAA, CNAME, MX, TXT, NS |
| DHCP / NAT | configuration automatique ; partage d'une IP publique, pas d'entrée spontanée |
| HTTPS | DNS → TCP → TLS (certificat, SNI) → HTTP ; HTTP/2 multiplexe, HTTP/3 sur QUIC |
| Diagnostic | remonter les couches ; *refused* = rien n'écoute, *timeout* = filtrage ou route |

## 🔗 Voir aussi

- **Matière** : [[Cours/reseaux/Index Réseaux|Index Réseaux]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/reseaux/md/0-modeles-adressage|Modèles en couches, adressage IP et sous-réseaux]]
- **Liens** : [[Cours/api/md/0-http-rest|API — HTTP et REST]] · [[Cours/cloud/md/1-reseau-iam-couts|Cloud — réseau]] · [[Cours/kubernetes/md/0-architecture-pods-deployments|Kubernetes — Services et DNS]]
