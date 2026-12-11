---
title: Antisèche Virtualisation
subtitle: Machine virtuelle, hyperviseurs de type 1 et 2, virtualisation matérielle, VM contre conteneur, surallocation, création de VM, modes réseau, disques, snapshots, sauvegardes et Vagrant — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: virtualisation, machine virtuelle, hyperviseur, type 1, type 2, KVM, Hyper-V, ESXi, Proxmox, VirtualBox, VT-x, AMD-V, EPT, virtio, passthrough, conteneur, microVM, Firecracker, surallocation, steal time, NAT, pont, réseau privé hôte, VDI, VHDX, qcow2, snapshot, clone, 3-2-1, Vagrant
niveau: Révision express
---

Fiche de révision des deux modules : comprendre les hyperviseurs, puis gérer VM, réseau et stockage.

## VM et hyperviseurs

Une **VM** est un ordinateur simulé avec **son propre OS** (invité) ; l'**hyperviseur** arbitre l'accès au matériel de l'**hôte**.

| Type | Où il tourne | Exemples |
| --- | --- | --- |
| **1** (*bare metal*) | directement sur le matériel | ESXi, Hyper-V, KVM, Proxmox VE, Xen |
| **2** (hébergé) | application dans un OS | VirtualBox, VMware Workstation |

## Comment virtualiser un CPU ?

Traduction binaire → **paravirtualisation** (OS invité modifié) → **virtualisation matérielle** (Intel VT-x, AMD-V) + traduction d'adresses matérielle (EPT / NPT). E/S rapides avec les pilotes **virtio** ; GPU dédié par **passthrough** (IOMMU).

## VM ou conteneur ?

| | VM | Conteneur |
| --- | --- | --- |
| isole | un OS complet | un processus (namespaces, cgroups) |
| noyau | le sien | **partagé** |
| démarrage | dizaines de secondes | secondes ou moins |
| isolation | **forte** | plus faible |
| usage | OS différent, multi-locataire | applications, CI, microservices |

Entre les deux : **microVM** (Firecracker), gVisor, Kata Containers. Dans le cloud, les conteneurs tournent souvent **dans des VM**.

## Dimensionner un hôte

Surallocation **CPU** courante (les VM ne calculent pas toutes en même temps), **mémoire** prudente, disque fin (*thin*) **surveillé**. Indicateur : **steal time** (temps où la VM attend un cœur physique).

```python
vcpu_alloues, coeurs = 48, 16
ram_allouee, ram_physique = 120, 128
print(f"ratio CPU {vcpu_alloues / coeurs:.0f}:1 (acceptable selon la charge), "
      f"RAM {ram_allouee / ram_physique:.0%} (marge {ram_physique - ram_allouee} Go pour l'hôte)")
```

## Créer une VM

- VirtualBox : `VBoxManage createvm`, `modifyvm --memory 4096 --cpus 2`, `startvm --type headless`.
- Hyper-V (PowerShell) : `New-VM -Name labo -MemoryStartupBytes 4GB -Generation 2`.
- Proxmox : `qm create 101 --memory 4096 --net0 virtio,bridge=vmbr0`.

## Modes réseau

| Mode | La VM… |
| --- | --- |
| **NAT** | sort vers Internet, invisible du réseau (redirection de ports pour entrer) |
| réseau NAT | idem, mais les VM se voient entre elles |
| **pont** | obtient une IP sur le réseau physique, comme une vraie machine |
| privé hôte | dialogue avec l'hôte et les autres VM, sans Internet |
| interne | dialogue seulement avec les autres VM |

## Disques, snapshots, clones

- Formats : VDI, VMDK, VHDX, **qcow2**, raw ; taille fixe (rapide) ou dynamique (économe).
- **Copie à l'écriture** : image de base figée + deltas ; une longue chaîne de snapshots **ralentit** les lectures.
- **Snapshot** = point de retour rapide, à supprimer ensuite. **Clone** complet (indépendant) ou lié (partage la base). **Modèles** généralisés (sysprep, cloud-init).

::: warn
Un snapshot **n'est pas une sauvegarde** : il dépend du disque d'origine, sur le même stockage. Sauvegarde = copie indépendante, ailleurs ; règle **3-2-1** (3 copies, 2 supports, 1 hors site) ; **tester la restauration**.
:::

## Vagrant

```ruby
Vagrant.configure("2") do |config|
  config.vm.box = "bento/ubuntu-24.04"
  config.vm.network "private_network", ip: "192.168.56.10"
  config.vm.provision "shell", inline: "apt-get update && apt-get install -y python3-pip"
end
```

`vagrant up` · `vagrant ssh` · `vagrant destroy` : un labo **reproductible** décrit en code.

::: quiz Auto-test — réseau
Une VM doit être joignable par les autres machines du réseau de la salle avec sa propre IP. Quel mode ?
- [ ] NAT
- [x] pont (bridged)
- [ ] réseau interne
> En pont, la VM est vue comme une machine physique de plus sur le réseau local.
:::

::: culture Ressources
- [Documentation VirtualBox](https://www.virtualbox.org/manual/) · [Proxmox VE](https://pve.proxmox.com/pve-docs/) · [Hyper-V](https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/) · [Vagrant](https://developer.hashicorp.com/vagrant/docs) · [Firecracker](https://firecracker-microvm.github.io/)
:::
