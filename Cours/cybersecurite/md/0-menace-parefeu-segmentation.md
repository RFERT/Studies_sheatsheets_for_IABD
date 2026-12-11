---
title: Cybersécurité — surface d'attaque, modèle de menace, pare-feu, VPN et segmentation
subtitle: Penser comme un attaquant pour défendre comme un ingénieur : réduire l'exposition, filtrer, chiffrer et cloisonner.
domains: DATA, BIG DATA
tags: cybersécurité, surface d'attaque, modèle de menace, STRIDE, triade CIA, défense en profondeur, moindre privilège, pare-feu, filtrage, iptables, nftables, ufw, à états, NAT, VPN, WireGuard, IPsec, bastion, segmentation, VLAN, DMZ, zero trust, MITRE ATT&CK
niveau: Intermédiaire
duree: 75 min
objectifs: Définir surface d'attaque et triade CIA ; construire un modèle de menace avec STRIDE ; appliquer défense en profondeur et moindre privilège ; écrire des règles de pare-feu à états (ufw, nftables) en refus par défaut ; comparer VPN (WireGuard, IPsec) et bastion ; segmenter un réseau (VLAN, DMZ) et expliquer le modèle zero trust.
---

::: goal Prérequis
- [[Cours/reseaux/Index Réseaux|Réseaux]] : IP, ports, TCP/UDP, NAT, DNS.
- [[Cours/linux/Index Linux|Linux]] : terminal, services, droits.
- Complète [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]] (failles du code) et [[Cours/cryptographie/Index Cryptographie|Cryptographie]].
:::

## 1. Les fondamentaux

La sécurité protège trois propriétés, la **triade CIA** :

| Propriété | Question | Attaque typique |
| --- | --- | --- |
| **Confidentialité** | seuls les ayants droit lisent ? | fuite d'une base clients, écoute réseau |
| **Intégrité** | les données et systèmes sont-ils non altérés ? | modification de transactions, empoisonnement d'un jeu d'entraînement |
| **Disponibilité** | le service répond-il quand il faut ? | rançongiciel, déni de service (DDoS) |

On y ajoute souvent la **traçabilité** (qui a fait quoi) et l'**authenticité**.

::: def Surface d'attaque
L'ensemble des points par lesquels un attaquant peut interagir avec un système : ports ouverts, services exposés, interfaces web, API, comptes, dépendances logicielles, mais aussi les **personnes** (hameçonnage) et le **matériel** (clé USB). La première règle de défense est de la **réduire** : tout service non nécessaire est arrêté, tout port non utilisé est fermé, tout compte inutile est supprimé.
:::

Deux principes structurent toute la défense :

- **Moindre privilège** : chaque utilisateur, service ou clé n'a que les droits strictement nécessaires (un job ETL lit un bucket, il ne l'administre pas).
- **Défense en profondeur** : plusieurs couches indépendantes (pare-feu, authentification forte, chiffrement, journalisation, sauvegardes), pour qu'une seule défaillance ne suffise pas. Le modèle du « fromage suisse » : chaque tranche a des trous, mais ils s'alignent rarement.

## 2. Le modèle de menace

**Modéliser la menace**, c'est se demander méthodiquement, **avant** l'attaquant : *qu'est-ce qu'on protège, contre qui, par où, et qu'est-ce qu'on fait ?* La méthode en quatre questions (Adam Shostack) :

1. **Sur quoi travaille-t-on ?** Un schéma des flux de données, avec les **frontières de confiance** (Internet / DMZ / réseau interne / poste d'administration).
2. **Qu'est-ce qui peut mal tourner ?** On parcourt chaque élément avec **STRIDE**.
3. **Que fait-on ?** Mesures : supprimer, atténuer, transférer (assurance), accepter le risque.
4. **A-t-on fait du bon travail ?** Revue, tests, mise à jour.

| STRIDE | Menace | Propriété violée | Exemple sur une plateforme data | Contre-mesure |
| --- | --- | --- | --- | --- |
| **S**poofing | usurpation d'identité | authenticité | vol de la clé d'API d'un partenaire | authentification forte, rotation des clés, mTLS |
| **T**ampering | altération | intégrité | modification des fichiers déposés sur S3 avant ingestion | contrôle d'intégrité (hachage, signature), droits en écriture minimaux |
| **R**epudiation | répudiation | traçabilité | « ce n'est pas moi qui ai supprimé la table » | journaux d'audit centralisés et non modifiables |
| **I**nformation disclosure | fuite | confidentialité | bucket public, logs contenant des données personnelles | chiffrement, contrôle d'accès, pseudonymisation |
| **D**enial of service | déni de service | disponibilité | requêtes massives sur l'API de prédiction | limitation de débit, mise à l'échelle, protection DDoS |
| **E**levation of privilege | élévation de privilèges | autorisation | un conteneur compromis accède au nœud Kubernetes | moindre privilège, conteneurs non root, isolation |

On **priorise** ensuite les risques selon leur **vraisemblance** et leur **impact**. Le référentiel **MITRE ATT&CK** catalogue les tactiques et techniques réellement observées chez les attaquants (reconnaissance, accès initial, persistance, mouvement latéral, exfiltration…) : il sert à vérifier que la défense couvre les scénarios réalistes.

## 3. Les pare-feu

Un **pare-feu** filtre le trafic selon des **règles** : adresses source et destination, protocole, ports, interface, état de la connexion.

| Génération | Principe |
| --- | --- |
| **sans état** (filtrage de paquets) | chaque paquet est jugé isolément ; il faut autoriser explicitement les réponses |
| **à états** (*stateful*) | le pare-feu suit les connexions : une réponse à une connexion **établie** est acceptée automatiquement |
| **applicatif** (WAF, pare-feu « nouvelle génération ») | inspecte le contenu (HTTP, DNS), reconnaît les applications, bloque des attaques connues |

Le principe fondamental : **refus par défaut** (*default deny*) en entrée, puis on autorise **uniquement** ce qui est nécessaire. Les règles sont évaluées **dans l'ordre**, et la **première** qui correspond s'applique.

```python
import ipaddress

REGLES = [   # (action, réseau source, port destination ; None = tous)
    ("accepter", "10.0.50.0/24", 22),      # SSH depuis le seul réseau d'administration
    ("refuser",  "0.0.0.0/0",     22),      # SSH refusé à tous les autres
    ("accepter", "0.0.0.0/0",     443),     # HTTPS ouvert à tous
    ("accepter", "10.0.20.0/24",  5432),    # PostgreSQL depuis le réseau applicatif
]
POLITIQUE_PAR_DEFAUT = "refuser"

def decider(ip_source, port, etat="nouvelle"):
    if etat == "etablie":                   # pare-feu à états : les réponses passent
        return "accepter"
    ip = ipaddress.ip_address(ip_source)
    for action, reseau, p in REGLES:        # première règle qui correspond
        if ip in ipaddress.ip_network(reseau) and p in (None, port):
            return action
    return POLITIQUE_PAR_DEFAUT

for paquet in [("10.0.50.12", 22), ("203.0.113.9", 22), ("203.0.113.9", 443),
               ("10.0.20.5", 5432), ("203.0.113.9", 5432), ("203.0.113.9", 8080)]:
    print(f"{paquet[0]:>12}:{paquet[1]:<5} → {decider(*paquet)}")
```

Sous Linux, le noyau filtre avec **netfilter**, configuré par **nftables** (successeur d'iptables), ou plus simplement par **ufw** sous Ubuntu :

```bash
sudo ufw default deny incoming                  # refus par défaut en entrée
sudo ufw default allow outgoing
sudo ufw allow from 10.0.50.0/24 to any port 22 proto tcp   # SSH depuis l'administration uniquement
sudo ufw allow 443/tcp
sudo ufw limit 22/tcp                           # limite les tentatives répétées (anti force brute basique)
sudo ufw enable
sudo ufw status numbered
```

```text
# /etc/nftables.conf (équivalent, extrait)
table inet filtre {
  chain entree {
    type filter hook input priority 0; policy drop;          # refus par défaut
    ct state established,related accept                      # à états : réponses autorisées
    iif "lo" accept                                           # boucle locale
    ip saddr 10.0.50.0/24 tcp dport 22 accept                 # SSH depuis l'administration
    tcp dport 443 accept
    icmp type echo-request limit rate 5/second accept
  }
}
```

::: warn Pare-feu et Docker
Docker publie les ports des conteneurs (`-p 5432:5432`) en écrivant **ses propres règles** netfilter, prioritaires sur celles d'ufw : une base « protégée » par ufw peut se retrouver exposée sur Internet. Publier sur la boucle locale (`-p 127.0.0.1:5432:5432`), ne pas publier les ports internes (réseau Docker interne) et filtrer dans la chaîne `DOCKER-USER`. Dans le cloud, on filtre **aussi** au niveau des groupes de sécurité (voir le cours Cloud).
:::

## 4. VPN et accès d'administration

Un **VPN** (*Virtual Private Network*) crée un **tunnel chiffré** entre un poste et un réseau, ou entre deux réseaux, à travers Internet.

| Solution | Caractéristiques |
| --- | --- |
| **WireGuard** | moderne (intégré au noyau Linux depuis la 5.6, en 2020), environ 4 000 lignes de code, cryptographie fixe (Curve25519, ChaCha20-Poly1305), configuration minimale par paires de clés |
| **IPsec** (IKEv2) | standard historique, très répandu entre sites et sur les équipements réseau ; configuration plus complexe |
| **OpenVPN** | basé sur TLS, très portable, passe facilement les pare-feu (TCP 443) |

```ini
# /etc/wireguard/wg0.conf, côté serveur (les clés sont générées avec : wg genkey | tee priv | wg pubkey > pub)
[Interface]
Address = 10.8.0.1/24
ListenPort = 51820
PrivateKey = <clé privée du serveur>

[Peer]
# poste de l'administratrice
PublicKey = <clé publique du poste>
AllowedIPs = 10.8.0.2/32
```

Pour administrer des serveurs, deux modèles :

- **VPN** puis accès aux machines : simple, mais une fois connecté on accède souvent à **tout** le réseau.
- **Bastion** (*jump host*) : un seul serveur durci, exposé et journalisé, par lequel passent les connexions SSH (`ssh -J bastion serveur-interne`). Les clouds proposent des bastions gérés (AWS Systems Manager Session Manager, Azure Bastion, IAP de Google Cloud) **sans** port SSH ouvert.

## 5. Segmentation et zero trust

Un réseau **plat**, où tout le monde voit tout, permet à un attaquant entré par un poste de travail d'atteindre directement la base de données : c'est le **mouvement latéral**, au cœur des attaques par rançongiciel. La **segmentation** découpe le réseau en **zones** et filtre les flux entre elles.

```text
 Internet
    │
 [Pare-feu périmétrique]
    │
 ┌──┴───────────── DMZ (exposée) ─────────────┐
 │  répartiteur de charge, proxy inverse, WAF │
 └──┬─────────────────────────────────────────┘
    │ 443 seulement
 [Pare-feu interne]
    │
 ┌──┴──── zone applicative ────┐      ┌──── zone données ─────┐
 │ API, workers, Airflow        │─5432─► PostgreSQL, entrepôt  │
 └──────────────────────────────┘      └───────────────────────┘
                 ▲ 22 (via bastion)
 ┌───────── zone administration ───────────┐   ┌── postes utilisateurs ──┐
 │ bastion, supervision, sauvegardes        │   │ aucun accès direct aux  │
 └──────────────────────────────────────────┘   │ zones données           │
                                                └─────────────────────────┘
```

Moyens techniques : **VLAN** (segmentation au niveau 2 sur les commutateurs), sous-réseaux et pare-feu entre eux, groupes de sécurité et VPC dans le cloud, **NetworkPolicies** dans Kubernetes.

::: def Zero trust
Le modèle traditionnel « château fort » fait confiance à tout ce qui est **à l'intérieur** du périmètre. Le modèle **zero trust** (NIST SP 800-207, 2020) part du principe que le réseau est **déjà compromis** : aucune confiance implicite liée à l'emplacement ; **chaque** accès est authentifié, autorisé selon l'identité, l'état de l'appareil et le contexte, chiffré, et journalisé. Google l'a déployé en interne avec **BeyondCorp** (à partir de 2011, publié en 2014) après l'opération Aurora. La segmentation fine (micro-segmentation) et le mTLS entre services en sont des briques.
:::

::: quiz Quiz 1.1 — STRIDE
Un analyste modifie discrètement le fichier de référence des prix déposé sur S3, ce qui fausse les prévisions. Quelle catégorie STRIDE ?

- [ ] Spoofing
- [x] Tampering
- [ ] Repudiation
- [ ] Denial of service
  > Une altération non autorisée de données menace l'**intégrité** : c'est du *Tampering*. Contre-mesures : droits d'écriture minimaux, versionnage du bucket, contrôle d'empreinte avant ingestion, et journaux d'audit (qui traitent aussi la répudiation).
:::

::: quiz Quiz 1.2 — Ordre des règles
Avec la politique « refuser » par défaut et les règles, dans cet ordre, `accepter tout vers 22` puis `refuser 203.0.113.0/24 vers 22`, que devient un paquet de 203.0.113.9 vers le port 22 ?

- [x] Accepté, car la première règle correspondante s'applique
- [ ] Refusé, car la règle de refus est plus précise
- [ ] Refusé par la politique par défaut
- [ ] Le pare-feu combine les deux règles
  > Les pare-feu comme netfilter évaluent les règles dans l'**ordre**, et la première qui correspond décide. Les exceptions (refus ciblés) doivent donc être placées **avant** les règles générales.
:::

::: quiz Quiz 1.3 — Zero trust
Quelle affirmation décrit le zero trust ?

- [ ] Un VPN suffit, puisque tout ce qui est dans le réseau est sûr
- [ ] On supprime tous les pare-feu
- [x] Chaque accès est vérifié (identité, appareil, contexte), quel que soit l'endroit d'où il vient, et chiffré de bout en bout
- [ ] Les administrateurs ont tous les droits pour aller plus vite
  > Le zero trust supprime la confiance **implicite** accordée au réseau interne. Les pare-feu et la segmentation restent utiles (défense en profondeur), mais l'autorisation repose d'abord sur l'identité vérifiée de l'utilisateur, du service et de l'appareil.
:::

::: exo Exercice 1 — Modèle de menace d'une API de scoring
Une API FastAPI de scoring de crédit est exposée sur Internet pour des partenaires (clé d'API) ; elle lit des features dans PostgreSQL et un modèle stocké sur S3 ; les logs partent vers un service centralisé ; un data scientist déploie les nouveaux modèles depuis son poste.

Identifie au moins une menace par lettre de STRIDE, puis propose les règles de filtrage réseau principales.
?? Voir la solution
| STRIDE | Menace | Mesure |
| --- | --- | --- |
| S | une clé d'API de partenaire volée est réutilisée | une clé par partenaire, rotation, restriction par IP source, mTLS pour les partenaires critiques |
| T | un modèle piégé est déposé sur S3 (le format `pickle` exécute du code au chargement !) | écriture sur S3 réservée à la CI, modèles signés ou empreinte vérifiée, formats sûrs (ONNX, safetensors, `skops`) |
| R | un partenaire conteste une décision de refus de crédit | journal d'audit horodaté : requête, version du modèle, score, décision |
| I | les logs contiennent des revenus et des identités | pseudonymisation, journaliser des identifiants seulement, chiffrement, accès restreint aux logs |
| D | un partenaire (ou un attaquant) envoie 10 000 requêtes par seconde | limitation de débit par clé, mise à l'échelle automatique, protection DDoS en amont |
| E | une injection dans l'API donne accès à la base avec un compte administrateur | requêtes paramétrées, compte de base **en lecture seule** sur les seules tables de features, conteneur non root |

Filtrage :

- Internet → DMZ (répartiteur/WAF) : **443** seulement ; refus par défaut.
- DMZ → API : port de l'application seulement.
- API → PostgreSQL : **5432** depuis le sous-réseau de l'API uniquement ; aucun accès depuis Internet ni depuis les postes.
- API → S3 : via un point de terminaison privé (VPC endpoint), en lecture seule.
- Administration : SSH **uniquement** via un bastion (ou un gestionnaire de sessions sans port ouvert), avec MFA ; le data scientist ne déploie **pas** depuis son poste mais via la CI/CD (voir le cours CI/CD).
:::

::: culture Repères
- **1988** : le **ver Morris** paralyse une partie notable d'Internet ; le CERT/CC est créé dans la foulée. **1988-1989** : premiers pare-feu à filtrage de paquets (DEC, AT&T Bell Labs).
- **1999** : Loren Kohnfelder et Praerit Garg (Microsoft) formalisent **STRIDE**. **2013** : MITRE lance **ATT&CK**. **2010** : John Kindervag (Forrester) nomme le modèle **zero trust** ; le NIST le normalise en 2020 (SP 800-207).
- **2015** : Jason Donenfeld commence **WireGuard**, intégré au noyau Linux 5.6 en mars 2020.

Ressources : [ANSSI : guide d'hygiène informatique (42 mesures)](https://messervices.cyber.gouv.fr/guides/guide-dhygiene-informatique), [OWASP Threat Modeling](https://owasp.org/www-community/Threat_Modeling), [MITRE ATT&CK](https://attack.mitre.org/), [NIST SP 800-207 (zero trust)](https://csrc.nist.gov/pubs/sp/800/207/final), [WireGuard](https://www.wireguard.com/), [Wiki nftables](https://wiki.nftables.org/), [cybermalveillance.gouv.fr](https://www.cybermalveillance.gouv.fr/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Fondamentaux | triade CIA ; surface d'attaque à réduire ; moindre privilège ; défense en profondeur |
| Modèle de menace | 4 questions ; STRIDE par élément et frontière de confiance ; prioriser ; MITRE ATT&CK pour le réalisme |
| Pare-feu | à états, refus par défaut, première règle qui correspond ; ufw et nftables ; attention aux règles de Docker |
| Accès distant | VPN (WireGuard, IPsec, OpenVPN) ; bastion journalisé ou gestionnaire de sessions sans port ouvert |
| Segmentation | zones (DMZ, applicative, données, administration) filtrées entre elles ; VLAN, VPC, NetworkPolicies ; contre le mouvement latéral |
| Zero trust | aucune confiance liée au réseau ; identité, appareil et contexte vérifiés à chaque accès |

## 🔗 Voir aussi

- **Matière** : [[Cours/cybersecurite/Index Cybersécurité|Index Cybersécurité]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/cybersecurite/md/1-durcissement-pentest-ctf|Durcissement Linux, test d'intrusion et CTF]]
- **Liens** : [[Cours/reseaux/Index Réseaux|Réseaux]] · [[Cours/securite-applicative/Index Sécurité applicative|Sécurité applicative]] · [[Cours/cryptographie/Index Cryptographie|Cryptographie]] · [[Cours/cloud/Index Cloud|Cloud]]
