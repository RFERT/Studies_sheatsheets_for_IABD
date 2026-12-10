---
title: Virtualisation — créer et gérer des VM, réseau, stockage, snapshots et sauvegardes
subtitle: VirtualBox, Hyper-V et Proxmox en ligne de commande, modes réseau, formats de disque, snapshots, clones et sauvegardes.
domains: DATA, BIG DATA
tags: virtualisation, VirtualBox, VBoxManage, Hyper-V, PowerShell, Proxmox, qm, vzdump, Vagrant, réseau virtuel, NAT, pont, bridge, host-only, VLAN, disque virtuel, qcow2, VDI, VMDK, VHDX, thin provisioning, copie à l'écriture, snapshot, clone lié, modèle, cloud-init, sauvegarde 3-2-1
niveau: Intermédiaire
duree: 75 min
objectifs: Créer et piloter une VM en ligne de commande (VirtualBox, Hyper-V, Proxmox) ; choisir un mode réseau (NAT, pont, réseau privé hôte, interne) ; comprendre formats de disque, allocation dynamique et copie à l'écriture ; utiliser snapshots, clones et modèles ; distinguer snapshot et sauvegarde et appliquer la règle 3-2-1 ; automatiser un labo avec Vagrant.
---

::: goal Prérequis
- [[Cours/virtualisation/md/0-hyperviseurs-vm-conteneurs|Module 1]] : hyperviseurs, VM et conteneurs.
- [[Cours/reseaux/Index Réseaux|Réseaux]] : adresses IP, NAT, DHCP.
:::

## 1. Créer une VM en ligne de commande

Les interfaces graphiques suffisent pour une VM ; dès qu'il en faut dix, ou pour documenter un labo, on **scripte**.

### VirtualBox (type 2, poste de travail)

```bash
VBoxManage createvm --name ubuntu-lab --ostype Ubuntu_64 --register
VBoxManage modifyvm ubuntu-lab --memory 4096 --cpus 2 --nic1 nat
VBoxManage modifyvm ubuntu-lab --natpf1 "ssh,tcp,,2222,,22"     # redirige le port 2222 de l'hôte vers le 22 de la VM
VBoxManage createmedium disk --filename ubuntu-lab.vdi --size 30000 --variant Standard   # 30 Go, allocation dynamique
VBoxManage storagectl ubuntu-lab --name SATA --add sata
VBoxManage storageattach ubuntu-lab --storagectl SATA --port 0 --device 0 --type hdd --medium ubuntu-lab.vdi
VBoxManage storageattach ubuntu-lab --storagectl SATA --port 1 --device 0 --type dvddrive --medium ubuntu-24.04-live-server-amd64.iso
VBoxManage startvm ubuntu-lab --type headless       # sans fenêtre
ssh -p 2222 etudiant@127.0.0.1                       # une fois l'OS installé
```

### Hyper-V (type 1, intégré à Windows Pro et Entreprise)

```powershell
New-VM -Name "lab-spark" -Generation 2 -MemoryStartupBytes 4GB `
       -NewVHDPath "D:\VMs\lab-spark.vhdx" -NewVHDSizeBytes 40GB -SwitchName "Default Switch"
Set-VMProcessor -VMName "lab-spark" -Count 4
Set-VMMemory -VMName "lab-spark" -DynamicMemoryEnabled $true -MinimumBytes 2GB -MaximumBytes 8GB
Add-VMDvdDrive -VMName "lab-spark" -Path "D:\ISO\ubuntu-24.04-live-server-amd64.iso"
Start-VM -Name "lab-spark"
Get-VM | Select-Object Name, State, CPUUsage, MemoryAssigned
```

Pour un invité Linux en génération 2, il faut souvent choisir le modèle de démarrage sécurisé « Microsoft UEFI Certificate Authority » (`Set-VMFirmware -SecureBootTemplate MicrosoftUEFICertificateAuthority`), sinon l'installateur ne démarre pas.

### Proxmox VE (type 1, serveur de labo)

```bash
qm create 120 --name spark-worker-1 --memory 8192 --cores 4 \
   --net0 virtio,bridge=vmbr0 --scsihw virtio-scsi-pci --scsi0 local-lvm:40 \
   --ide2 local:iso/ubuntu-24.04-live-server-amd64.iso,media=cdrom --ostype l26
qm start 120
qm list
```

Le préfixe `virtio` désigne les périphériques **paravirtualisés** vus au module 1 : bien plus rapides que l'émulation d'une carte réelle.

## 2. Les modes réseau

| Mode | La VM voit… | Accessible depuis… | Usage |
| --- | --- | --- | --- |
| **NAT** | Internet, via l'hôte (adresse privée attribuée par l'hyperviseur) | personne, sauf **redirection de port** | défaut ; navigation, mises à jour |
| **Réseau NAT** (VirtualBox) | Internet + les autres VM du même réseau NAT | personne, sauf redirection | petit cluster isolé avec accès Internet |
| **Pont** (*bridged*) | le réseau physique, comme une vraie machine (son propre DHCP) | tout le réseau local | serveur accessible par d'autres postes |
| **Réseau privé hôte** (*host-only*) | l'hôte et les autres VM, **pas** Internet | l'hôte | labo de sécurité, cluster de test |
| **Réseau interne** | uniquement les autres VM du même réseau | personne | segment totalement isolé (analyse de malware) |

Sous Hyper-V, on parle de **commutateurs virtuels** : *externe* (≈ pont), *interne* (≈ réseau privé hôte), *privé* (≈ interne) ; le « Default Switch » fait du NAT. Sous Proxmox, les VM se branchent sur un **pont Linux** (`vmbr0`) relié à la carte physique, et l'on peut les séparer par **VLAN** (`--net0 virtio,bridge=vmbr0,tag=20`).

::: warn Ponts et réseaux d'entreprise ou d'école
En mode pont, la VM obtient une adresse sur le réseau local : elle est visible de tous, avec ses éventuels services mal sécurisés. Beaucoup de réseaux d'entreprise ou d'école (Wi-Fi notamment) refusent plusieurs adresses MAC sur un même accès. En cas de doute : NAT avec redirection de ports, ou réseau privé hôte.
:::

## 3. Disques virtuels et copie à l'écriture

| Format | Hyperviseur | Remarques |
| --- | --- | --- |
| **VDI** | VirtualBox | format natif |
| **VMDK** | VMware (lu par VirtualBox et QEMU) | très répandu pour l'échange |
| **VHDX** | Hyper-V, Azure (VHD) | jusqu'à 64 To, résistant aux coupures |
| **qcow2** | QEMU/KVM, Proxmox | snapshots internes, compression, allocation dynamique |
| **raw** | tous | le plus simple et le plus rapide, sans fonctionnalité |

```bash
qemu-img create -f qcow2 data.qcow2 100G          # fichier minuscule au départ : allocation dynamique
qemu-img info data.qcow2                          # taille virtuelle vs espace réellement occupé
qemu-img convert -f vmdk -O qcow2 appliance.vmdk appliance.qcow2   # migrer une VM VMware vers KVM
```

- **Allocation fixe** (*thick*) : l'espace est réservé d'emblée. Performances prévisibles.
- **Allocation dynamique** (*thin*) : le fichier grossit au fil des écritures. Économe, mais on peut promettre plus que l'espace réel (surallocation) et, si le stockage se remplit, **toutes** les VM concernées se figent.

Les snapshots et les clones liés reposent sur la **copie à l'écriture** (*copy-on-write*) : au lieu de dupliquer le disque, on fige l'image de base et on écrit les modifications dans un **fichier delta**. Une lecture cherche d'abord dans le delta le plus récent, puis remonte la chaîne.

```python
class DisqueCOW:
    """Chaîne de couches : la base est en lecture seule, chaque snapshot ajoute une couche delta."""
    def __init__(self, base):
        self.couches = [dict(base)]                  # couche 0 = image de base

    def snapshot(self):
        self.couches.append({})                      # les écritures suivantes iront dans un nouveau delta
        return len(self.couches) - 1                 # identifiant du snapshot

    def ecrire(self, bloc, donnee):
        self.couches[-1][bloc] = donnee              # jamais dans les couches figées

    def lire(self, bloc):
        for couche in reversed(self.couches):        # du plus récent au plus ancien
            if bloc in couche:
                return couche[bloc]
        return b"\x00"                               # bloc jamais écrit

    def restaurer(self, snap):
        del self.couches[snap:]                      # jeter les deltas postérieurs…
        self.couches.append({})                      # …et repartir d'un delta vide

disque = DisqueCOW({0: "boot", 1: "système v1"})
avant_maj = disque.snapshot()
disque.ecrire(1, "système v2 (mise à jour ratée)")
disque.ecrire(2, "logs")
print(disque.lire(1), "|", [len(c) for c in disque.couches])   # système v2 … | [2, 2]
disque.restaurer(avant_maj)
print(disque.lire(1), "|", disque.lire(2))                      # système v1 | b'\x00'
```

Conséquences pratiques : chaque snapshot **ralentit** un peu les lectures (chaîne plus longue) et ses deltas **grossissent** avec le temps. Garder des snapshots pendant des mois est donc une mauvaise idée : on les supprime (fusion du delta) une fois la mise à jour validée.

## 4. Snapshots, clones, modèles

| Opération | Ce qu'elle fait | Commandes |
| --- | --- | --- |
| **Snapshot** | fige l'état du disque (et éventuellement de la RAM) à un instant, pour y **revenir** | `VBoxManage snapshot ubuntu-lab take avant-maj` · `Checkpoint-VM -Name lab-spark -SnapshotName avant-maj` · `qm snapshot 120 avant-maj` |
| **Restauration** | revenir à l'état figé ; tout ce qui a suivi est perdu | `VBoxManage snapshot ubuntu-lab restore avant-maj` · `Restore-VMSnapshot -VMName lab-spark -Name avant-maj` · `qm rollback 120 avant-maj` |
| **Clone complet** | copie indépendante de la VM | `VBoxManage clonevm ubuntu-lab --name ubuntu-2 --register` · `qm clone 120 121 --name spark-worker-2 --full` |
| **Clone lié** | partage le disque de base en lecture, delta propre en copie à l'écriture : création instantanée, peu d'espace | `VBoxManage clonevm … --snapshot base --options link` · `qm clone` d'un modèle sans `--full` |
| **Modèle** (*template*) | VM de référence, figée, servant à produire des clones | `qm template 120` |

::: tip Cloner proprement
Deux clones d'une même VM partagent les mêmes **identifiants** : nom d'hôte, adresse MAC (VirtualBox en propose de nouvelles par défaut), clés SSH de l'hôte, `/etc/machine-id` sous Linux, SID sous Windows. Sur un réseau, cela crée des conflits (DHCP qui attribue la même adresse, par exemple). On **généralise** donc le modèle avant de le cloner : `sysprep /generalize` sous Windows, `cloud-init clean` ou vidage de `/etc/machine-id` sous Linux. Avec **cloud-init**, chaque clone reçoit au premier démarrage son nom, son utilisateur et sa clé SSH (Proxmox l'intègre nativement).
:::

## 5. Un snapshot n'est pas une sauvegarde

Un snapshot vit **sur le même stockage** que la VM et **dépend** du disque de base. Si le disque physique meurt, si un rançongiciel chiffre le stockage ou si quelqu'un supprime la VM, le snapshot disparaît avec elle.

Une **sauvegarde** est une **copie indépendante**, stockée **ailleurs** :

```bash
vzdump 120 --mode snapshot --storage sauvegardes --compress zstd    # Proxmox : sauvegarde à chaud cohérente
Export-VM -Name "lab-spark" -Path "E:\Sauvegardes"                   # Hyper-V (PowerShell)
VBoxManage export ubuntu-lab -o ubuntu-lab.ova                       # VirtualBox : archive OVA portable
```

**Règle 3-2-1** : au moins **3** copies des données, sur **2** supports différents, dont **1** hors site. Les variantes récentes (3-2-1-1-0) ajoutent une copie **immuable** ou hors ligne, contre les rançongiciels, et **0** erreur lors des tests de restauration. Une sauvegarde qui n'a jamais été **restaurée en test** n'est qu'un espoir.

## 6. Un labo reproductible avec Vagrant

**Vagrant** (HashiCorp) décrit des VM dans un fichier texte versionnable, sur le modèle de l'Infrastructure as Code (voir [[Cours/iac/Index IaC|IaC]]) :

```ruby
# Vagrantfile : 1 maître + 2 workers Spark sur un réseau privé
Vagrant.configure("2") do |config|
  config.vm.box = "bento/ubuntu-24.04"
  noeuds = { "master" => "192.168.56.10", "worker1" => "192.168.56.11", "worker2" => "192.168.56.12" }
  noeuds.each do |nom, ip|
    config.vm.define nom do |n|
      n.vm.hostname = nom
      n.vm.network "private_network", ip: ip          # réseau privé hôte : les VM se voient
      n.vm.provider "virtualbox" do |vb|
        vb.memory = 4096
        vb.cpus = 2
      end
      n.vm.provision "shell", path: "installer_spark.sh"
    end
  end
end
```

`vagrant up` crée les trois VM, `vagrant ssh master` s'y connecte, `vagrant destroy -f` supprime tout. Le labo se recrée à l'identique sur la machine d'un autre membre de l'équipe.

::: quiz Quiz 2.1 — Mode réseau
Tu veux qu'une VM serveur web soit joignable depuis les autres postes du réseau local, sans redirection de port. Quel mode choisir ?

- [ ] NAT
- [x] Pont (bridged), ou commutateur externe sous Hyper-V
- [ ] Réseau interne
- [ ] Réseau privé hôte
  > En pont, la VM obtient sa propre adresse sur le réseau local et se comporte comme une machine physique. En NAT, elle est cachée derrière l'hôte ; les réseaux interne et privé hôte ne sont pas visibles depuis le réseau local.
:::

::: quiz Quiz 2.2 — Snapshot
Pourquoi un snapshot ne remplace-t-il pas une sauvegarde ?

- [ ] Parce qu'un snapshot ne contient jamais les données du disque
- [x] Parce qu'il dépend du disque de base et réside sur le même stockage : une panne ou une suppression de celui-ci le détruit aussi
- [ ] Parce qu'un snapshot ne peut pas être restauré
- [ ] Parce qu'il est toujours chiffré
  > Le snapshot n'enregistre que les **différences** par rapport au disque de base, sur le même support. C'est un point de retour rapide avant une opération risquée, pas une copie indépendante. La sauvegarde, elle, suit la règle 3-2-1 et se teste.
:::

::: quiz Quiz 2.3 — Copie à l'écriture
Dans la chaîne base → delta 1 (snapshot A) → delta 2 (état courant), le bloc 7 a été écrit dans la base et dans le delta 1, mais pas dans le delta 2. Quelle version la VM lit-elle ?

- [ ] Celle de la base
- [x] Celle du delta 1
- [ ] Un bloc vide
- [ ] Une erreur de lecture
  > La lecture remonte la chaîne du plus récent au plus ancien et s'arrête à la **première** couche qui contient le bloc : le delta 2 ne l'a pas, le delta 1 l'a.
:::

::: exo Exercice 2 — Procédure de mise à jour sûre
Tu dois passer la VM PostgreSQL de production du labo à une nouvelle version majeure. Rédige une procédure en étapes, avec les commandes Proxmox, qui permet de revenir en arrière en moins de 5 minutes en cas d'échec et qui protège aussi contre une panne du serveur.
?? Voir la solution
1. **Sauvegarde indépendante** (protège contre la panne du serveur) :
   `vzdump 130 --mode snapshot --storage nas-sauvegardes --compress zstd`, puis vérifier qu'elle se restaure (au moins périodiquement, sur une VM de test : `qmrestore <fichier> 999`).
2. **Arrêt propre de l'application**, puis cohérence des données : arrêter PostgreSQL dans la VM (ou faire un `CHECKPOINT`) pour que le snapshot soit cohérent du point de vue de la base.
3. **Snapshot** (retour rapide) : `qm snapshot 130 avant-pg-maj --description "avant passage version majeure"`.
4. **Mise à jour**, puis **tests** : connexion, requêtes métier, jobs Airflow de recette.
5. En cas d'échec : `qm rollback 130 avant-pg-maj`, ce qui prend quelques secondes à quelques minutes.
6. En cas de succès, après quelques jours d'observation : **supprimer** le snapshot (`qm delsnapshot 130 avant-pg-maj`) pour ne pas laisser grossir le delta ni ralentir les lectures.

Points clés : le snapshot sert au retour **rapide**, la sauvegarde sert à la **survie** ; on supprime les snapshots une fois validés ; pour une base de données, la cohérence se garantit en arrêtant ou en figeant les écritures (et la vraie stratégie de sauvegarde d'une base inclut aussi `pg_dump` ou l'archivage des WAL).
:::

::: culture Repères
- **2007** : la société allemande innotek publie VirtualBox ; Sun la rachète en 2008, puis Oracle rachète Sun en 2010. **2008** : Proxmox VE 1.0 et Hyper-V (Windows Server 2008).
- **2010** : Mitchell Hashimoto crée **Vagrant**, premier outil de ce qui deviendra HashiCorp. **2012** : le format VHDX arrive avec Windows Server 2012.
- La règle **3-2-1** est généralement attribuée au photographe Peter Krogh (*The DAM Book*, 2005), à propos de l'archivage photo.

Ressources : [Manuel VirtualBox : VBoxManage](https://www.virtualbox.org/manual/), [Hyper-V et PowerShell](https://learn.microsoft.com/fr-fr/powershell/module/hyper-v/), [Proxmox : qm](https://pve.proxmox.com/pve-docs/qm.1.html), [Documentation Vagrant](https://developer.hashicorp.com/vagrant/docs), [qemu-img](https://www.qemu.org/docs/master/tools/qemu-img.html).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Création | VBoxManage (type 2), PowerShell Hyper-V, `qm` Proxmox ; périphériques virtio |
| Réseau | NAT (+ redirection), réseau NAT, pont, réseau privé hôte, interne ; VLAN sous Proxmox |
| Disques | VDI, VMDK, VHDX, qcow2, raw ; fixe vs dynamique ; surveiller la surallocation |
| Copie à l'écriture | base figée + deltas ; lecture du plus récent au plus ancien ; chaînes longues = lenteur |
| Snapshots, clones | snapshot = retour rapide (à supprimer ensuite) ; clone complet vs lié ; modèles généralisés (sysprep, cloud-init) |
| Sauvegardes | copie indépendante, ailleurs ; 3-2-1 ; tester la restauration ; Vagrant pour un labo reproductible |

## 🔗 Voir aussi

- **Matière** : [[Cours/virtualisation/Index Virtualisation|Index Virtualisation]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/virtualisation/md/0-hyperviseurs-vm-conteneurs|Hyperviseurs, VM et conteneurs]]
- **Liens** : [[Cours/reseaux/Index Réseaux|Réseaux]] · [[Cours/iac/Index IaC|Infrastructure as Code]] · [[Cours/powershell/Index PowerShell|PowerShell]]
