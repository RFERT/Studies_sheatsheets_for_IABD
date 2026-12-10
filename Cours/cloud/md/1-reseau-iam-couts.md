---
title: Cloud computing — réseau, identités (IAM), sécurité et maîtrise des coûts
subtitle: Isoler, autoriser au plus juste, chiffrer, surveiller… et ne pas recevoir une facture de 40 000 € un lundi matin.
domains: DATA, IA, BIG DATA
tags: cloud, VPC, sous-réseau, groupe de sécurité, NAT, IAM, moindre privilège, rôle, politique, chiffrement, KMS, journaux d'audit, coûts, spot, instances réservées, egress, FinOps, souveraineté
niveau: Intermédiaire
duree: 75 min
objectifs: Concevoir un réseau virtuel avec sous-réseaux publics et privés ; écrire et lire une politique IAM au moindre privilège ; préférer les rôles aux clés ; activer chiffrement et journaux d'audit ; estimer un coût et choisir un modèle de tarification ; mettre en place des garde-fous budgétaires ; prendre en compte la souveraineté des données.
---

::: goal Prérequis
- **Module précédent** : modèles de service, régions/zones, calcul et stockage.
- **Réseaux** : adressage IPv4, notation CIDR, ports, TCP (cours Réseaux informatiques).
- **RGPD** (conseillé) : données personnelles, transferts hors UE.
:::

## 1. Le réseau virtuel (VPC)

Un **VPC** (*Virtual Private Cloud* ; « VNet » chez Azure) est un réseau privé isolé, défini par une plage d'adresses en notation CIDR, par exemple `10.0.0.0/16` (65 536 adresses). On le découpe en **sous-réseaux**, chacun dans une zone de disponibilité :

```text
VPC 10.0.0.0/16  (région Paris)
├── sous-réseau public   10.0.1.0/24  zone a  ── route 0.0.0.0/0 → passerelle Internet
│     répartiteur de charge, bastion
├── sous-réseau public   10.0.2.0/24  zone b
├── sous-réseau privé    10.0.11.0/24 zone a  ── route 0.0.0.0/0 → passerelle NAT (sortie seulement)
│     conteneurs de l'API, workers Spark
├── sous-réseau privé    10.0.12.0/24 zone b
└── sous-réseau isolé    10.0.21.0/24         ── aucune route vers Internet
      base de données managée
```

- Un sous-réseau est **public** si sa table de routage envoie le trafic Internet vers une **passerelle Internet** ; les ressources y ont une IP publique.
- Une **passerelle NAT** permet aux machines **privées** de sortir (télécharger des paquets, appeler une API) sans être **joignables** depuis Internet.
- Les **groupes de sécurité** sont des pare-feu **avec état** attachés aux ressources : « la base accepte le port 5432 **uniquement** depuis le groupe de sécurité de l'API ». Raisonner par **groupe source** plutôt que par adresse IP est plus robuste.

```python
import ipaddress

vpc = ipaddress.ip_network("10.0.0.0/16")
sous_reseaux = list(vpc.subnets(new_prefix=24))           # découpage en /24
print(vpc.num_addresses, len(sous_reseaux))                # 65536 256
print(sous_reseaux[1], sous_reseaux[11])                   # 10.0.1.0/24 10.0.11.0/24
print(ipaddress.ip_address("10.0.11.42") in sous_reseaux[11])   # True
print(ipaddress.ip_address("10.0.11.42").is_private)       # True : plage privée RFC 1918
```

::: warn Les règles « 0.0.0.0/0 »
Une règle entrante `0.0.0.0/0` sur le port 22 (SSH), 3389 (RDP), 5432 (PostgreSQL) ou 27017 (MongoDB) expose le service à tout Internet : des robots le scannent en quelques minutes. Administre via un bastion, un VPN, ou mieux un accès par identité (AWS Systems Manager Session Manager, GCP IAP), et garde les bases dans des sous-réseaux privés.
:::

## 2. Identités et autorisations (IAM)

L'**IAM** (*Identity and Access Management*) répond à : **qui** (identité : utilisateur, groupe, rôle, compte de service) peut faire **quoi** (action : `s3:GetObject`) sur **quelle ressource** (ARN, chemin), sous **quelles conditions** (adresse IP, heure, MFA, tag).

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "LectureDesModeles",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::ml-esgi-modeles/production/*"
    },
    {
      "Sid": "EcritureDesPredictions",
      "Effect": "Allow",
      "Action": ["s3:PutObject"],
      "Resource": "arn:aws:s3:::ml-esgi-lac/predictions/*"
    }
  ]
}
```

Cette politique (format AWS ; `2012-10-17` est la **version du langage** de politique, pas une date à modifier) autorise l'API de prédiction à **lire** les modèles de production et à **écrire** ses prédictions — rien d'autre : ni lister le bucket, ni supprimer, ni lire les données brutes.

::: def Règles d'évaluation
Par défaut, **tout est refusé**. Un `Allow` explicite accorde un droit ; un `Deny` explicite l'emporte **toujours** sur un `Allow`. Les mêmes principes existent chez GCP (rôles attribués à des principaux sur une ressource) et Azure (RBAC).
:::

**Bonnes pratiques IAM**

1. **Moindre privilège** : partir de zéro et ajouter les droits nécessaires ; jamais `"Action": "*"` sur `"Resource": "*"` pour une application.
2. **Rôles plutôt que clés** : une VM, un conteneur ou une fonction reçoit un **rôle** dont les identifiants temporaires sont fournis et renouvelés automatiquement. Les clés d'accès longue durée sont la première cause de compromission (commitées, copiées, jamais renouvelées). Pour la CI : **OIDC** (cours CI/CD).
3. **MFA** obligatoire pour les humains, compte racine verrouillé et jamais utilisé au quotidien.
4. **Séparation des environnements** : comptes ou projets distincts pour dev, préprod, prod (une erreur en dev ne touche pas la prod, la facture est lisible).
5. Revoir régulièrement les droits inutilisés (les consoles indiquent les permissions jamais utilisées).

## 3. Chiffrement et traçabilité

- **Au repos** : les services de stockage chiffrent par défaut (AES-256). Avec un service de gestion de clés (**KMS**), on contrôle qui peut utiliser la clé, on journalise chaque usage, et l'on peut révoquer l'accès en désactivant la clé (*crypto-shredding*).
- **En transit** : TLS partout, y compris entre services internes.
- **Journaux d'audit** : CloudTrail (AWS), Cloud Audit Logs (GCP), Activity Log (Azure) enregistrent **qui** a fait **quoi** et **quand** sur l'infrastructure. Indispensables pour enquêter après un incident ; à conserver dans un compte séparé que l'attaquant ne pourra pas effacer.
- **Détection** : GuardDuty, Security Command Center, Defender for Cloud signalent les comportements anormaux (clé utilisée depuis un pays inhabituel, minage de cryptomonnaie).

## 4. Comprendre la facture

| Poste | Facturé sur | Piège fréquent |
| --- | --- | --- |
| Calcul | temps d'exécution (seconde), vCPU, mémoire, GPU | VM de test oubliée allumée tout le week-end |
| Stockage | Go·mois, par classe | snapshots et anciennes versions qui s'accumulent |
| Requêtes | nombre d'appels API (lecture/écriture d'objets) | des millions de petits fichiers |
| **Transfert sortant** (*egress*) | Go qui **sortent** du cloud ou d'une région | servir des fichiers volumineux au public, réplication inter-régions |
| Services managés | à l'heure, au volume scanné (BigQuery), à la requête | `SELECT *` sur des téraoctets |
| Réseau | passerelles NAT (heure + Go traité), IP publiques | NAT traversé par tout le trafic vers le stockage (préférer un *endpoint* privé) |

Les entrées de données sont généralement **gratuites**, les sorties **payantes** : c'est un des mécanismes du *lock-in*.

### Modèles de tarification du calcul

| Modèle | Remise typique | Engagement | Pour |
| --- | --- | --- | --- |
| **À la demande** | — | aucun | charges imprévisibles, tests |
| **Réservé / plans d'économies** | jusqu'à ~70 % | 1 ou 3 ans | charge de fond stable (bases, API toujours allumées) |
| **Spot / préemptible** | jusqu'à ~90 % | aucun, mais la machine peut être **reprise** avec un préavis de 30 s à 2 min | traitements interruptibles : entraînement avec points de reprise, Spark, rendus |

```python
# Prix FICTIFS mais réalistes en ordre de grandeur : vérifie toujours le calculateur officiel du fournisseur.
PRIX_GPU_HEURE = 3.00          # VM avec 1 GPU, à la demande (€/h)
REMISE_SPOT = 0.70             # -70 %
HEURES_PAR_MOIS = 730

toujours_allumee = PRIX_GPU_HEURE * HEURES_PAR_MOIS
entrainement_hebdo = PRIX_GPU_HEURE * 3 * 52 / 12                      # 3 h par semaine
entrainement_spot = entrainement_hebdo * (1 - REMISE_SPOT) * 1.15      # +15 % pour les reprises après interruption
print(f"VM GPU allumée en permanence : {toujours_allumee:8.2f} €/mois")   # 2190.00
print(f"Allumée 3 h/semaine          : {entrainement_hebdo:8.2f} €/mois")   #   39.00
print(f"Idem en spot                 : {entrainement_spot:8.2f} €/mois")    #   13.46

# Egress : servir un modèle de 2 Go téléchargé 10 000 fois par mois
PRIX_EGRESS_GO = 0.09
print(f"Egress : {2 * 10_000 * PRIX_EGRESS_GO:,.0f} €/mois")              # 1,800
```

Le premier levier d'économie n'est ni la remise ni la négociation : c'est d'**éteindre** ce qui ne sert pas (VM, clusters, notebooks GPU), puis de **dimensionner** correctement (*rightsizing* : une VM à 10 % de CPU est trop grosse).

## 5. Garde-fous : FinOps

La **FinOps** est la discipline qui rend les équipes responsables de leurs dépenses cloud :

- **Budgets et alertes** (à 50 %, 80 %, 100 % du budget mensuel), avec alertes sur les **anomalies** de dépense.
- **Étiquetage** systématique des ressources (`projet`, `equipe`, `environnement`) pour savoir qui dépense quoi.
- **Arrêt automatique** des environnements de développement la nuit et le week-end (un environnement allumé 50 h par semaine au lieu de 168 coûte 70 % de moins).
- **Quotas** et limites de dépassement, surtout sur les GPU et les services facturés au volume.
- **Infrastructure as Code** (Terraform, cours IaC) : ce qui est décrit en code est revu, reproductible, et se détruit d'une commande (`terraform destroy`).

::: warn L'histoire classique
Une clé d'accès commitée dans un dépôt public est trouvée par un robot ; en une nuit, des centaines d'instances GPU sont lancées dans toutes les régions pour miner de la cryptomonnaie. Facture : des dizaines de milliers d'euros. Les garde-fous : pas de clés longue durée, MFA, quotas GPU bas par défaut, alertes budgétaires, détection d'anomalies.
:::

## 6. Souveraineté et conformité

- Le **RGPD** encadre les transferts de données personnelles hors de l'UE ; le **Data Privacy Framework** UE–États-Unis (2023) les autorise vers les entreprises américaines certifiées, mais il est contesté juridiquement.
- Le **CLOUD Act** américain (2018) permet aux autorités américaines de demander des données à un fournisseur américain **même si elles sont stockées en Europe**.
- En France, la qualification **SecNumCloud** de l'ANSSI garantit notamment l'immunité aux lois extra-européennes ; elle est exigée pour certaines données sensibles de l'État et des opérateurs d'importance vitale (doctrine « cloud au centre »).
- Pour un projet de santé, des données doivent être hébergées chez un hébergeur certifié **HDS** (Hébergeur de Données de Santé).

::: quiz Quiz 2.1 — Accéder au stockage depuis un conteneur
Une API déployée dans le cloud doit lire un fichier de modèle dans un bucket. Quelle est la meilleure façon de lui donner accès ?

- [ ] Mettre la clé d'accès d'un utilisateur administrateur dans une variable d'environnement
- [ ] Rendre le bucket public en lecture
- [x] Attacher au conteneur un rôle (compte de service) autorisé à lire uniquement le préfixe des modèles
- [ ] Copier la clé d'accès dans l'image Docker
  > Le rôle fournit des identifiants **temporaires**, renouvelés automatiquement, avec des droits **limités** à ce dont l'API a besoin. Une clé administrateur ou une clé dans l'image est une bombe à retardement ; un bucket public expose le modèle (propriété intellectuelle, attaques par extraction).
:::

::: quiz Quiz 2.2 — Quel modèle de tarification ?
Un entraînement de 20 heures, qui sauvegarde un point de reprise toutes les 15 minutes, doit être lancé chaque semaine. Quel modèle de tarification ?

- [ ] Réservé sur 3 ans
- [x] Spot / préemptible
- [ ] À la demande, toujours allumé
- [ ] Le plus cher, pour être prioritaire
  > Le travail est **interruptible** (points de reprise fréquents) et ponctuel : le spot offre la plus forte remise ; une interruption ne fait perdre que quelques minutes de calcul. La réservation ne se justifie que pour une charge de fond permanente.
:::

::: exo Exercice 1 — Revue de configuration
Une équipe data a mis en place : un bucket `donnees-clients` public « pour que le dashboard puisse lire les fichiers » ; une base PostgreSQL avec une IP publique et le port 5432 ouvert à `0.0.0.0/0` ; un utilisateur IAM `etl` avec les droits `AdministratorAccess` et une clé d'accès créée il y a 3 ans ; aucun budget. Liste les risques et propose une configuration corrigée.
?? Voir la solution
- **Bucket public** contenant des données clients : fuite de données personnelles (violation RGPD, notification CNIL sous 72 h). → Bucket **privé**, blocage de l'accès public au niveau du compte ; le dashboard lit via un rôle, ou des URL **pré-signées** à durée de vie courte.
- **Base exposée sur Internet** : attaques par force brute, exploitation de vulnérabilités. → Base dans un sous-réseau **privé**, groupe de sécurité n'acceptant que le groupe des applications, accès d'administration par bastion ou accès par identité ; TLS obligatoire.
- **Utilisateur `etl` administrateur avec une vieille clé** : toute fuite de la clé donne le contrôle total du compte. → **Rôle** dédié au job ETL (lecture des sources, écriture dans le lac, rien d'autre), identifiants temporaires ; révoquer la clé.
- **Aucun budget** : pas de détection d'une dérive ou d'un minage frauduleux. → Budget mensuel avec alertes et détection d'anomalies, étiquettes par projet.
- En plus : journaux d'audit activés et stockés dans un compte séparé, chiffrement avec une clé KMS dédiée, comptes séparés dev/prod.
:::

::: exo Exercice 2 — Estimer et réduire un coût
Un environnement de développement comprend : 3 VM à 0,20 €/h allumées en permanence, une VM GPU à 3 €/h allumée en permanence mais utilisée 10 h par semaine, et 4 To de stockage objet à 0,02 €/Go·mois dont 3 To de données brutes jamais relues depuis 6 mois. Calcule le coût mensuel (730 h/mois, 1 To = 1 000 Go), puis le coût après optimisation (VM de dev allumées 50 h/semaine, GPU uniquement pendant l'usage, 3 To en classe archive à 0,004 €/Go·mois).
?? Voir la solution
```python
H = 730
semaines_par_mois = 52 / 12
avant = 3 * 0.20 * H + 3.00 * H + 4000 * 0.02
apres = (3 * 0.20 * 50 * semaines_par_mois
         + 3.00 * 10 * semaines_par_mois
         + 1000 * 0.02 + 3000 * 0.004)
print(round(avant, 2), round(apres, 2), f"{1 - apres / avant:.0%} d'économie")   # 2708.0 292.0 89% d'économie
```

Avant : 438 € (VM) + 2 190 € (GPU) + 80 € (stockage) = **2 708 €/mois**. Après : 130 € + 130 € + 32 € = **292 €/mois**, soit environ 89 % d'économie, sans aucune remise commerciale : uniquement en éteignant ce qui ne sert pas et en archivant ce qui n'est plus lu. Le GPU inutilisé représentait à lui seul 80 % de la facture.
:::

::: culture Repères
- La **FinOps Foundation** (2019, Linux Foundation) formalise la discipline de gestion financière du cloud.
- L'**Agence nationale de la sécurité des systèmes d'information** publie le référentiel SecNumCloud (version 3.2 en 2022) ; la doctrine « cloud au centre » de l'État date de 2021.
- La fuite de **Capital One** (2019, plus de 100 millions de clients) a combiné une faille applicative (SSRF) et un rôle IAM trop permissif : un cas d'école du modèle de responsabilité partagée.

Ressources : [AWS Well-Architected Framework (piliers sécurité et optimisation des coûts)](https://aws.amazon.com/architecture/well-architected/), [FinOps Foundation](https://www.finops.org/), [ANSSI — SecNumCloud](https://cyber.gouv.fr/secnumcloud), [CNIL — cloud et RGPD](https://www.cnil.fr/fr/cloud-computing).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| Réseau | VPC, sous-réseaux publics/privés/isolés, NAT pour sortir, groupes de sécurité par groupe source |
| IAM | refus par défaut, `Deny` > `Allow`, moindre privilège, rôles plutôt que clés, MFA, comptes séparés |
| Sécurité | chiffrement (KMS), TLS, journaux d'audit dans un compte séparé, détection d'anomalies |
| Coûts | calcul, stockage, requêtes, **egress** ; à la demande, réservé, spot ; éteindre et redimensionner d'abord |
| FinOps | budgets, alertes, étiquettes, arrêt automatique, quotas, IaC |
| Souveraineté | RGPD, CLOUD Act, SecNumCloud, HDS |

## 🔗 Voir aussi

- **Matière** : [[Cours/cloud/Index Cloud|Index Cloud computing]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/cloud/md/0-modeles-calcul-stockage|Modèles de service, calcul, stockage]]
- **Liens** : [[Cours/reseaux/Index Réseaux|Réseaux]] · [[Cours/cicd/md/1-gitlab-deploiement-securite|CI/CD — secrets et OIDC]] · [[Cours/rgpd/Index RGPD|RGPD]]
