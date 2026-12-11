---
title: Antisèche Réseaux
subtitle: Couches, MAC et ARP, IPv4 et CIDR, sous-réseaux, routage, IPv6, TCP et UDP, sockets, latence, DNS, DHCP, NAT, HTTPS et diagnostic — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: réseau, modèle en couches, encapsulation, MAC, ARP, IPv4, masque, CIDR, sous-réseau, routage, plus long préfixe, IPv6, TCP, UDP, QUIC, socket, port, RTT, débit, DNS, TTL, DHCP, NAT, TLS, HTTP/2, HTTP/3, ping, traceroute
niveau: Révision express
---

Fiche de révision des deux modules : adresser et router, puis transporter, nommer et diagnostiquer.

## Les couches

| Couche | Unité | Adresse | Exemples |
| --- | --- | --- | --- |
| application | message | URL, nom | HTTP, DNS, SSH |
| transport | segment / datagramme | **port** | TCP, UDP, QUIC |
| réseau | paquet | **IP** | IPv4, IPv6, ICMP |
| liaison | trame | **MAC** | Ethernet, Wi-Fi |
| physique | bits | — | câble, ondes |

**Encapsulation** : chaque couche ajoute son en-tête. La MAC est réécrite à chaque saut, l'IP reste de bout en bout (hors NAT). **ARP** traduit IP → MAC sur le réseau local.

## IPv4 et CIDR

`/n` → \(2^{32-n}\) adresses, \(2^{32-n} - 2\) hôtes (réseau = bits hôte à 0, diffusion = bits hôte à 1).

```python
import ipaddress
r = ipaddress.ip_network("192.168.10.0/26")
print(r.netmask, r.num_addresses, r.network_address, r.broadcast_address)
print([str(s) for s in ipaddress.ip_network("10.0.0.0/24").subnets(new_prefix=26)])
print(ipaddress.ip_address("172.20.1.5").is_private, ipaddress.ip_address("8.8.8.8").is_private)
```

| Plage | Rôle |
| --- | --- |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | privées |
| `127.0.0.0/8` | boucle locale |
| `169.254.0.0/16` | lien local (pas de DHCP) |
| `0.0.0.0/0` | route par défaut |

**Routage** : la route au **plus long préfixe** correspondant l'emporte.

## IPv6

128 bits en hexadécimal ; `::` remplace **une seule** suite de groupes nuls (`2001:db8::1`) ; réseaux `/64` ; pas besoin de NAT ; `::1` boucle locale.

## TCP, UDP, QUIC

| | TCP | UDP |
| --- | --- | --- |
| connexion | oui (SYN, SYN-ACK, ACK) | non |
| fiabilité, ordre | oui | non |
| usage | HTTP/1-2, SSH, bases | DNS, vidéo, jeux, QUIC |

**QUIC** = UDP + fiabilité + TLS 1.3 intégré (base de HTTP/3). TCP est un **flux d'octets** : il faut délimiter les messages.

## Performance

Temps ≈ **RTT × allers-retours** + taille / débit. Produit **débit × délai** = données « en vol ». Beaucoup de petites requêtes séquentielles sont dominées par la latence.

## DNS, DHCP, NAT

- DNS : racine → TLD → serveur faisant autorité ; **cache** selon le **TTL**. Enregistrements A, AAAA, CNAME, MX, TXT, NS.
- **DHCP** : attribue IP, masque, passerelle, DNS.
- **NAT** : plusieurs machines partagent une IP publique ; pas de connexion entrante spontanée.

## HTTPS de bout en bout

DNS → TCP (ou QUIC) → **TLS** (certificat, SNI) → HTTP. HTTP/2 multiplexe sur une connexion, HTTP/3 fonctionne sur QUIC.

## Diagnostiquer en remontant les couches

```bash
ip a ; ip route                     # mon adresse, ma passerelle (Windows : ipconfig, route print)
ping 1.1.1.1 ; ping example.com     # IP joignable ? DNS fonctionne ?
nslookup example.com                # résolution
traceroute example.com              # chemin (Windows : tracert)
curl -v https://example.com         # TCP, TLS, HTTP en détail
ss -tlnp                            # qui écoute sur quel port
```

*Connection refused* = rien n'écoute (ou rejet actif) · *timeout* = filtrage ou problème de route.

::: quiz Auto-test — CIDR
Combien d'hôtes utilisables dans un `/27` ?
- [ ] 32
- [x] 30
- [ ] 27
> \(2^{32-27} = 32\) adresses, moins l'adresse de réseau et celle de diffusion.
:::

::: culture Ressources
- [RFC 1918 (adresses privées)](https://www.rfc-editor.org/rfc/rfc1918) · [RFC 9293 (TCP)](https://www.rfc-editor.org/rfc/rfc9293) · [MDN : HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP) · [Cloudflare Learning Center](https://www.cloudflare.com/learning/)
:::
