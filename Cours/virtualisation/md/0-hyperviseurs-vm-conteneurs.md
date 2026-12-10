---
title: Virtualisation — hyperviseurs, VM et conteneurs
subtitle: Faire tourner plusieurs systèmes complets sur une seule machine physique, et savoir quand préférer un conteneur.
domains: DATA, BIG DATA
tags: virtualisation, machine virtuelle, hyperviseur, type 1, type 2, KVM, Hyper-V, ESXi, Xen, Proxmox, VirtualBox, QEMU, VT-x, AMD-V, paravirtualisation, virtio, conteneurs, namespaces, cgroups, microVM, Firecracker, WSL2, surallocation, GPU passthrough
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer ce qu'est une machine virtuelle et comment un hyperviseur partage CPU, mémoire et périphériques ; distinguer hyperviseurs de type 1 et 2 ; comprendre la virtualisation assistée par le matériel et la paravirtualisation ; comparer VM, conteneurs et microVM (isolation, démarrage, densité, noyau) ; dimensionner un hôte en tenant compte de la surallocation.
---

::: goal Prérequis
- [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]] : noyau, modes d'exécution, mémoire virtuelle.
- [[Cours/docker/Index Docker|Docker]] (bases), pour la comparaison avec les conteneurs.
:::

## 1. Qu'est-ce qu'une machine virtuelle ?

Une **machine virtuelle** (VM) est un ordinateur **simulé** : processeurs virtuels (vCPU), mémoire, disques, cartes réseau. On y installe un **système d'exploitation invité** (*guest*) complet, qui croit tourner sur du vrai matériel. Le logiciel qui crée et arbitre ces VM est l'**hyperviseur** (ou VMM, *Virtual Machine Monitor*) ; la machine physique est l'**hôte** (*host*).

Pourquoi c'est devenu la base de l'informatique moderne :

| Besoin | Apport de la virtualisation |
| --- | --- |
| **Consolidation** | un serveur physique chargé à 10 % devient 10 VM chargées raisonnablement : moins de matériel, d'énergie et de place |
| **Isolation** | une VM compromise ou plantée n'affecte pas les autres |
| **Agilité** | créer une machine en quelques minutes, la cloner, la déplacer à chaud (*live migration*) |
| **Tests et labos** | tester un autre OS, une mise à jour, un malware dans un environnement jetable |
| **Cloud** | une instance EC2, une VM Azure ou une VM Compute Engine est une VM sur un hyperviseur du fournisseur |

## 2. Hyperviseurs de type 1 et de type 2

```text
        TYPE 1 (« bare metal »)                       TYPE 2 (« hébergé »)
 ┌───────┐ ┌───────┐ ┌───────┐               ┌───────┐ ┌───────┐
 │  VM 1 │ │  VM 2 │ │  VM 3 │               │  VM 1 │ │  VM 2 │   ┌──────────────┐
 │ (OS)  │ │ (OS)  │ │ (OS)  │               │ (OS)  │ │ (OS)  │   │ navigateur,  │
 └───┬───┘ └───┬───┘ └───┬───┘               └───┬───┘ └───┬───┘   │ IDE…         │
 ┌───┴─────────┴─────────┴───┐               ┌───┴─────────┴───┐   └──────┬───────┘
 │       HYPERVISEUR         │               │ HYPERVISEUR     │ (application)
 └─────────────┬─────────────┘               └───────┬─────────┘          │
 ┌─────────────┴─────────────┐               ┌───────┴────────────────────┴─────┐
 │        MATÉRIEL           │               │   OS HÔTE (Windows, macOS, Linux)│
 └───────────────────────────┘               └───────────────┬──────────────────┘
                                                      MATÉRIEL
```

| | Type 1 | Type 2 |
| --- | --- | --- |
| S'exécute | directement sur le matériel | comme une application dans un OS hôte |
| Exemples | VMware ESXi, Microsoft **Hyper-V**, **KVM** (Linux), Xen, **Proxmox VE** (basé sur KVM) | **VirtualBox**, VMware Workstation, Parallels Desktop, UTM (QEMU) sur macOS |
| Performances | proches du natif | légèrement inférieures (l'OS hôte s'interpose) |
| Usage | datacenters, cloud, serveurs de labo | poste de travail : tests, cours, développement |

La frontière est floue : **KVM** est un module du noyau Linux qui transforme Linux lui-même en hyperviseur de type 1, et **Hyper-V**, une fois activé, se glisse **sous** Windows, qui devient lui-même une partition privilégiée. C'est d'ailleurs ainsi que fonctionne **WSL2** : le noyau Linux tourne dans une VM Hyper-V légère, gérée automatiquement.

## 3. Comment virtualiser un processeur ?

Le système invité veut exécuter des instructions **privilégiées** (modifier la table des pages, désactiver les interruptions), réservées au mode noyau. Or l'hyperviseur ne peut pas laisser une VM contrôler le vrai matériel. Trois approches se sont succédé :

| Technique | Principe | Époque |
| --- | --- | --- |
| **Émulation / traduction binaire** | l'hyperviseur réécrit à la volée les instructions sensibles du noyau invité | VMware, fin des années 1990 |
| **Paravirtualisation** | l'OS invité est **modifié** pour appeler l'hyperviseur (*hypercalls*) au lieu d'exécuter les instructions sensibles | Xen, 2003 |
| **Virtualisation assistée par le matériel** | le processeur ajoute un mode dédié : **Intel VT-x**, **AMD-V** (2005-2006), puis la traduction d'adresse à deux niveaux (**EPT**, **NPT**) | standard actuel |

Aujourd'hui, le CPU et la mémoire tournent quasiment à vitesse native grâce au matériel. Les **entrées/sorties** restent le point délicat : émuler une vraie carte réseau Intel est lent. On utilise donc des **pilotes paravirtualisés** (**virtio** sous KVM, pilotes Hyper-V, VMware Tools, Guest Additions de VirtualBox) : le système invité sait qu'il est virtualisé et dialogue efficacement avec l'hyperviseur.

::: warn Activer la virtualisation dans le firmware
Si VirtualBox affiche « VT-x is disabled in the BIOS » ou si WSL2 refuse de démarrer, il faut activer **Intel VT-x** (parfois nommé « Intel Virtualization Technology ») ou **AMD-V** (« SVM Mode ») dans l'UEFI de la machine. Sous Windows, le Gestionnaire des tâches (onglet Performances, CPU) indique « Virtualisation : Activé ».
:::

Pour un GPU (entraînement de modèles dans une VM), on utilise le **passthrough PCI** (la VM reçoit la carte entière, grâce à l'IOMMU : Intel VT-d, AMD-Vi) ou le partitionnement de GPU (NVIDIA vGPU, MIG sur les GPU de datacenter).

## 4. VM ou conteneur ?

Un **conteneur** n'est **pas** une petite VM : c'est un **processus** de l'hôte, isolé par des mécanismes du noyau Linux. Les **namespaces** lui donnent sa propre vue des PID, du réseau, des points de montage et des utilisateurs ; les **cgroups** limitent ses ressources. Tous les conteneurs **partagent le noyau de l'hôte**.

```text
       Machines virtuelles                             Conteneurs
 ┌────────────┐ ┌────────────┐               ┌──────────┐ ┌──────────┐ ┌──────────┐
 │ App + libs │ │ App + libs │               │App + libs│ │App + libs│ │App + libs│
 │ NOYAU invité│ │ NOYAU invité│              └────┬─────┘ └────┬─────┘ └────┬─────┘
 └─────┬──────┘ └─────┬──────┘               ┌─────┴────────────┴────────────┴─────┐
 ┌─────┴──────────────┴──────┐               │ moteur (containerd) + NOYAU HÔTE    │
 │        HYPERVISEUR        │               │ (namespaces + cgroups)              │
 └─────────────┬─────────────┘               └──────────────────┬──────────────────┘
           MATÉRIEL                                         MATÉRIEL
```

| Critère | Machine virtuelle | Conteneur |
| --- | --- | --- |
| Isolation | **forte** : frontière matérielle, noyau séparé | plus faible : noyau **partagé** (une faille du noyau touche tout le monde) |
| Démarrage | dizaines de secondes à minutes (boot d'un OS) | fraction de seconde (lancer un processus) |
| Taille | Go (OS complet) | Mo à quelques centaines de Mo |
| Densité | dizaines par serveur | centaines à milliers |
| OS invité | n'importe lequel (Windows sur Linux, etc.) | même famille de noyau que l'hôte (un conteneur Linux sur Windows ou macOS tourne en fait dans une VM Linux) |
| Usage typique | multi-locataire, OS différents, systèmes complets, frontière de sécurité | microservices, CI, environnements reproductibles, déploiement d'applications |

En pratique, les deux se **combinent** : un cluster Kubernetes dans le cloud fait tourner des conteneurs **dans** des VM. Entre les deux, les **microVM** (Firecracker, créé par AWS pour Lambda et Fargate en 2018) démarrent une VM minimale en environ 125 ms : on obtient l'isolation d'une VM avec presque l'agilité d'un conteneur. **Kata Containers** et **gVisor** offrent des compromis comparables pour Kubernetes.

## 5. Dimensionner un hôte : la surallocation

Un hyperviseur permet d'attribuer **plus** de ressources virtuelles qu'il n'en existe physiquement (*overcommit*), car les VM n'utilisent pas toutes leur maximum en même temps.

```python
hote = {"coeurs": 32, "ram_go": 256}
vms = [
    {"nom": "bdd",     "vcpu": 8, "ram_go": 64, "charge_cpu": 0.6},
    {"nom": "spark-1", "vcpu": 8, "ram_go": 48, "charge_cpu": 0.8},
    {"nom": "spark-2", "vcpu": 8, "ram_go": 48, "charge_cpu": 0.8},
    {"nom": "web-1",   "vcpu": 4, "ram_go": 8,  "charge_cpu": 0.2},
    {"nom": "web-2",   "vcpu": 4, "ram_go": 8,  "charge_cpu": 0.2},
    {"nom": "ci",      "vcpu": 16, "ram_go": 32, "charge_cpu": 0.3},
]
vcpu = sum(v["vcpu"] for v in vms)
ram = sum(v["ram_go"] for v in vms)
cpu_reel = sum(v["vcpu"] * v["charge_cpu"] for v in vms)
print(f"vCPU alloués : {vcpu} pour {hote['coeurs']} cœurs → ratio {vcpu / hote['coeurs']:.2f}:1")
print(f"cœurs réellement occupés en moyenne : {cpu_reel:.1f} / {hote['coeurs']}")
print(f"RAM allouée : {ram} Go / {hote['ram_go']} Go ({ram / hote['ram_go']:.0%})")
```

| Ressource | Surallocation | Pourquoi |
| --- | --- | --- |
| **CPU** | courante (ratios de 2:1 à 4:1 pour des charges légères) | un vCPU inactif ne consomme rien ; au-delà, les VM attendent leur tour (*CPU ready* / *steal time*) |
| **Mémoire** | prudente | quand la RAM réelle manque, l'hyperviseur récupère de la mémoire (*ballooning*), déduplique les pages identiques (KSM) ou **swappe**, et les performances s'effondrent |
| **Disque** | courante (*thin provisioning*) | un disque de 100 Go qui n'en contient que 10 n'en occupe que 10 ; il faut **surveiller** le remplissage réel du stockage |

Pour des bases de données et des jobs Spark sensibles à la latence, on évite la surallocation de la mémoire ; dans le cloud, le *steal time* élevé (visible dans `top`, colonne `st`) indique des voisins bruyants sur l'hôte.

::: quiz Quiz 1.1 — Type d'hyperviseur
Lequel de ces produits est un hyperviseur de type 2 ?

- [ ] VMware ESXi
- [ ] KVM
- [x] Oracle VirtualBox
- [ ] Proxmox VE
  > VirtualBox s'installe comme une **application** dans un OS hôte (Windows, Linux, macOS). ESXi s'installe directement sur le serveur ; KVM fait du noyau Linux un hyperviseur ; Proxmox VE est une distribution basée sur Debian qui utilise KVM.
:::

::: quiz Quiz 1.2 — VM ou conteneur
Une plateforme d'enseignement veut exécuter du code **non fiable** soumis par des étudiants inconnus, avec une forte isolation et un démarrage rapide. Quelle solution est la plus adaptée ?

- [ ] Un conteneur Docker standard lancé en mode `--privileged`
- [x] Des microVM (Firecracker) ou des conteneurs « sandboxés » (gVisor, Kata Containers)
- [ ] Exécuter le code directement sur le serveur
- [ ] Une VM Windows complète par soumission
  > Un conteneur standard partage le noyau : une faille noyau permet de s'échapper, et `--privileged` supprime presque toute isolation. Une VM complète isole bien mais démarre trop lentement. Les microVM combinent frontière matérielle et démarrage en une fraction de seconde : c'est ce qu'utilisent AWS Lambda et beaucoup de plateformes de type « bac à sable ».
:::

::: quiz Quiz 1.3 — Matériel
Pourquoi les performances CPU d'une VM moderne sont-elles proches du natif, alors que l'émulation était lente ?

- [ ] Parce que les VM n'exécutent que du code interprété
- [x] Parce que le processeur offre un mode de virtualisation (VT-x, AMD-V) et une traduction d'adresse à deux niveaux (EPT, NPT) : le code invité s'exécute directement sur le CPU
- [ ] Parce que l'hyperviseur désactive le système invité
- [ ] Parce que les VM n'ont pas de mémoire virtuelle
  > Les instructions ordinaires s'exécutent nativement ; seules les opérations sensibles provoquent une sortie contrôlée vers l'hyperviseur (*VM exit*). EPT/NPT évitent à l'hyperviseur de maintenir à la main des tables de pages « fantômes ».
:::

::: exo Exercice 1 — Choisir une plateforme de labo
Ton équipe de 4 personnes doit monter un labo pour un projet Big Data : un cluster Spark de 3 nœuds, un Kafka, une base PostgreSQL, et une VM Windows pour tester un connecteur Power BI. Vous disposez d'un serveur de 32 cœurs et 128 Go de RAM.

1. Choisis entre « VirtualBox sur un poste », « Proxmox VE sur le serveur » et « tout en conteneurs Docker », en argumentant.
2. Propose une répartition des ressources et indique où la surallocation est acceptable.
?? Voir la solution
**1. Proxmox VE sur le serveur** (hyperviseur de type 1, gratuit, interface web, snapshots, sauvegardes intégrées) :

- la **VM Windows** impose la virtualisation : un conteneur Linux ne peut pas exécuter Windows ;
- l'équipe partage le labo à distance, ce qu'un VirtualBox sur un poste personnel permet mal ;
- les services Linux (Spark, Kafka, PostgreSQL) peuvent tourner en **conteneurs** dans une ou plusieurs VM Linux, ou dans des conteneurs LXC de Proxmox. On combine les deux approches.

**2. Répartition indicative :**

| Machine | vCPU | RAM | Remarque |
| --- | --- | --- | --- |
| 3 VM Spark worker | 3 × 8 | 3 × 24 Go | charge CPU élevée pendant les jobs |
| VM Kafka + ZooKeeper/KRaft | 4 | 8 Go | — |
| VM PostgreSQL | 4 | 12 Go | mémoire **non** surallouée (cache de la base) |
| VM Windows | 4 | 8 Go | allumée seulement pour les tests |
| Total | 40 vCPU | 100 Go | |

- **CPU** : 40 vCPU pour 32 cœurs, soit un ratio de 1,25:1, acceptable car tout ne calcule pas en même temps. On peut donner une priorité plus faible à la VM Windows.
- **RAM** : 100 Go sur 128 Go, sans surallocation, en gardant de la marge pour l'hyperviseur (ZFS en consomme beaucoup).
- **Disque** : *thin provisioning* acceptable, avec une alerte sur le taux de remplissage du stockage.
- Les **snapshots** se prennent avant chaque mise à jour, et une **sauvegarde** planifiée (`vzdump`) part vers un autre support, puisqu'un snapshot n'est pas une sauvegarde (voir module 2).
:::

::: culture Repères
- **1967-1972** : IBM développe CP-40 puis **VM/370** : la virtualisation naît sur mainframe. **1974** : Gerald Popek et Robert Goldberg formalisent les conditions pour qu'une architecture soit virtualisable ; le x86 ne les remplissait pas.
- **1998-1999** : VMware contourne ce problème par la traduction binaire. **2003** : Xen (université de Cambridge) popularise la paravirtualisation ; **2005-2006** : Intel VT-x et AMD-V ; **2007** : KVM entre dans le noyau Linux 2.6.20.
- **2013** : Docker démocratise les conteneurs, qui reposent sur des fonctions du noyau plus anciennes (cgroups, namespaces). **2018** : AWS publie **Firecracker**. **2023** : Broadcom rachète VMware et modifie ses licences, ce qui pousse de nombreuses organisations à évaluer Proxmox ou Hyper-V.

Ressources : [Popek & Goldberg (1974)](https://dl.acm.org/doi/10.1145/361011.361073), [Documentation KVM](https://linux-kvm.org/page/Documents), [Proxmox VE](https://www.proxmox.com/en/products/proxmox-virtual-environment/overview), [Firecracker](https://firecracker-microvm.github.io/), [Microsoft : WSL2 et Hyper-V](https://learn.microsoft.com/fr-fr/windows/wsl/compare-versions).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| VM | ordinateur simulé avec son propre OS ; hyperviseur = arbitre ; hôte et invités |
| Types | 1 = sur le matériel (ESXi, Hyper-V, KVM, Proxmox) ; 2 = application dans un OS (VirtualBox, Workstation) |
| Technique | traduction binaire → paravirtualisation → VT-x/AMD-V + EPT/NPT ; pilotes virtio pour les E/S ; passthrough GPU |
| Conteneurs | processus isolés par namespaces et cgroups, noyau partagé ; démarrage rapide, isolation plus faible |
| Entre les deux | microVM (Firecracker), gVisor, Kata ; conteneurs dans des VM dans le cloud |
| Dimensionnement | surallocation CPU courante, mémoire prudente, disque fin surveillé ; *steal time* |

## 🔗 Voir aussi

- **Matière** : [[Cours/virtualisation/Index Virtualisation|Index Virtualisation]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/virtualisation/md/1-gerer-vm-reseau-stockage|Gérer des VM : réseau, stockage, snapshots et sauvegardes]]
- **Liens** : [[Cours/docker/Index Docker|Docker]] · [[Cours/cloud/Index Cloud|Cloud]] · [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]]
