---
title: Antisèche Cybersécurité
subtitle: Triade CIA, modèle de menace et STRIDE, pare-feu, VPN et bastion, segmentation, zero trust, durcissement Linux, test d'intrusion, cadre légal et CTF — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: cybersécurité, confidentialité, intégrité, disponibilité, surface d'attaque, moindre privilège, défense en profondeur, modèle de menace, STRIDE, MITRE ATT&CK, pare-feu, nftables, ufw, VPN, WireGuard, bastion, segmentation, DMZ, zero trust, durcissement, SSH, fail2ban, Lynis, pentest, article 323-1, CVSS, CTF, Root-Me
niveau: Révision express
---

Fiche de révision des deux modules : menaces et architecture réseau, puis durcissement et test d'intrusion.

## Les fondamentaux

**Triade CIA** : confidentialité, intégrité, disponibilité. Réduire la **surface d'attaque**, appliquer le **moindre privilège**, empiler les protections (**défense en profondeur**).

## Modèle de menace

Quatre questions : *sur quoi travaille-t-on ? qu'est-ce qui peut mal tourner ? que fait-on ? l'a-t-on bien fait ?*

| STRIDE | Menace | Propriété violée |
| --- | --- | --- |
| **S**poofing | usurpation d'identité | authentification |
| **T**ampering | altération | intégrité |
| **R**epudiation | nier une action | non-répudiation |
| **I**nformation disclosure | fuite | confidentialité |
| **D**enial of service | déni de service | disponibilité |
| **E**levation of privilege | élévation de privilèges | autorisation |

Appliquer par élément et par **frontière de confiance**, prioriser ; **MITRE ATT&CK** pour des scénarios réalistes.

## Pare-feu

À **états** (suit les connexions), **refus par défaut**, la **première règle** qui correspond s'applique.

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 10.0.0.0/24 to any port 22 proto tcp   # SSH depuis le réseau d'admin seulement
sudo ufw allow 443/tcp
sudo ufw enable ; sudo ufw status numbered
```

::: warn
Docker insère ses propres règles : un port publié (`-p 5432:5432`) peut être exposé **malgré** ufw. Publier sur `127.0.0.1:5432:5432` ou ne pas publier.
:::

## Accès distant et segmentation

- **VPN** (WireGuard, IPsec, OpenVPN) ou **bastion** journalisé, ou gestionnaire de sessions sans port ouvert.
- **Zones** filtrées entre elles : DMZ, applicative, données, administration ; VLAN, VPC, NetworkPolicies Kubernetes → limiter le **mouvement latéral**.
- **Zero trust** : aucune confiance liée à la position réseau ; identité, appareil et contexte vérifiés **à chaque accès**.

## Durcir un serveur Linux

Mises à jour automatiques · comptes nominatifs + `sudo` · **SSH par clés** · services minimaux · pare-feu · fail2ban · journaux centralisés · AppArmor/SELinux. Référentiels **ANSSI** et **CIS**.

```text
# /etc/ssh/sshd_config.d/durcissement.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
AllowGroups ssh-users
```

Vérifier avec `sudo sshd -t` (syntaxe) et `sshd -T` (configuration effective), **garder une session ouverte** pour ne pas s'enfermer dehors. Auditer : Lynis, OpenSCAP ; configuration codée (Ansible).

```python
from collections import defaultdict, deque
def ips_suspectes(evenements, seuil=5, fenetre_s=60):     # échecs SSH par IP sur une fenêtre glissante
    recents, alertes = defaultdict(deque), set()
    for t, ip in evenements:
        q = recents[ip]; q.append(t)
        while q and t - q[0] > fenetre_s: q.popleft()
        if len(q) >= seuil: alertes.add(ip)
    return alertes
ev = [(i, "203.0.113.7") for i in range(0, 10, 2)] + [(i * 30, "198.51.100.2") for i in range(5)]
print(ips_suspectes(ev))
```

## Test d'intrusion

- **Légal** : accéder ou se maintenir frauduleusement dans un système est puni par l'**article 323-1** du Code pénal (3 ans et 100 000 € d'amende, davantage avec circonstances aggravantes). Autorisation **écrite** du propriétaire, périmètre, règles d'engagement ; divulgation coordonnée ; programmes de bug bounty.
- **Phases** : reconnaissance → cartographie → vulnérabilités → exploitation → post-exploitation → **rapport** (le livrable). Score **CVSS** de 0 à 10 ; boîte noire, grise, blanche.

## S'entraîner légalement

CTF *Jeopardy* ou attaque-défense ; plateformes Root-Me, TryHackMe, Hack The Box, PortSwigger Web Security Academy, OverTheWire ; **FCSC** (ANSSI) ; toujours dans un **laboratoire isolé**.

::: quiz Auto-test — légalité
Tu découvres qu'un site de ta ville semble vulnérable à une injection SQL. Que faire ?
- [ ] Tester l'injection pour en être sûr
- [x] Ne rien exploiter, et signaler par le canal prévu (contact sécurité, `security.txt`, ou l'ANSSI / CERT-FR)
- [ ] Publier la faille sur un forum
> Sans autorisation écrite, tester est une infraction ; la divulgation coordonnée protège les utilisateurs et le découvreur.
:::

::: culture Ressources
- [ANSSI : guides](https://cyber.gouv.fr/publications) · [MITRE ATT&CK](https://attack.mitre.org/) · [OWASP Threat Modeling](https://owasp.org/www-community/Threat_Modeling) · [Root-Me](https://www.root-me.org/) · [CERT-FR](https://www.cert.ssi.gouv.fr/)
:::
