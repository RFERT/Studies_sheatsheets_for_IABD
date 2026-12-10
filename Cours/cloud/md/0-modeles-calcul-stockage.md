---
title: Cloud computing — modèles de service, calcul, stockage et bases managées
subtitle: Louer de l'infrastructure à la demande : ce qu'on gagne, ce qu'on délègue, et ce qui reste sa responsabilité.
domains: DATA, IA, BIG DATA
tags: cloud, IaaS, PaaS, SaaS, serverless, responsabilité partagée, région, zone de disponibilité, VM, conteneurs managés, stockage objet, S3, durabilité, base managée, AWS, GCP, Azure
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Définir IaaS, PaaS, SaaS et FaaS et le modèle de responsabilité partagée ; raisonner en régions et zones de disponibilité ; choisir entre VM, conteneurs managés et serverless ; choisir un type de stockage (objet, bloc, fichier) et une classe de stockage ; faire correspondre les services AWS, GCP et Azure.
---

::: goal Prérequis
- **Réseaux** : IP, DNS, HTTP (cours Réseaux informatiques).
- **Docker** : image et conteneur ; **Linux** : SSH.
- **Big Data — Module stockage** (conseillé) : formats Parquet, data lake.
:::

## 1. Qu'est-ce que le cloud ?

::: def Définition du NIST (2011)
Le cloud computing est un modèle d'accès **à la demande**, par le **réseau**, à un **pool partagé** de ressources informatiques configurables (serveurs, stockage, réseau, applications), **provisionnées et libérées rapidement** avec un effort de gestion minimal, et **facturées à l'usage** (*measured service*).
:::

Ce qui change concrètement : une machine à 96 cœurs et 8 GPU s'obtient en **minutes** au lieu de mois d'achat, et se paie **à la seconde** ; l'infrastructure devient du **code** (API, Terraform). Le revers : la facture devient variable et peut exploser, et l'on dépend d'un fournisseur (*lock-in*).

| Modèle | Tu gères | Le fournisseur gère | Exemples |
| --- | --- | --- | --- |
| **On-premise** | tout | rien | serveurs de l'école |
| **IaaS** | OS, runtime, application, données | matériel, réseau physique, virtualisation | AWS EC2, GCP Compute Engine, Azure VM |
| **PaaS** / CaaS | application, données, configuration | OS, mises à jour, scaling | Cloud Run, Azure App Service, EKS/GKE/AKS |
| **FaaS** (serverless) | le code d'une fonction | tout le reste, y compris le scaling à zéro | AWS Lambda, Cloud Functions, Azure Functions |
| **SaaS** | données et paramétrage | tout le logiciel | Google Workspace, Salesforce, Snowflake |

## 2. Le modèle de responsabilité partagée

Le fournisseur est responsable de la sécurité **du** cloud (centres de données, matériel, hyperviseur) ; le client est responsable de la sécurité **dans** le cloud (configuration, identités, données, chiffrement, correctifs de ses VM). Plus on monte vers le SaaS, plus la part du fournisseur augmente — mais la gestion des **identités** et des **données** reste **toujours** au client.

::: warn La plupart des incidents viennent du client
Un bucket de stockage rendu public par erreur, une clé d'accès commitée sur GitHub, un port de base de données ouvert sur Internet : la majorité des fuites de données dans le cloud sont des **erreurs de configuration** du client, pas des failles du fournisseur. « Security Misconfiguration » est à la 2e place du Top 10 OWASP 2025.
:::

## 3. Régions et zones de disponibilité

- Une **région** est une zone géographique (`eu-west-3` Paris chez AWS, `europe-west9` Paris chez GCP, `France Central` chez Azure).
- Une **zone de disponibilité** (AZ) est un ou plusieurs centres de données **indépendants** (alimentation, réseau, refroidissement) d'une région, reliés aux autres zones par un réseau à faible latence.

| Niveau de résilience | Architecture | Survit à |
| --- | --- | --- |
| Une instance, une zone | — | rien (panne de machine = coupure) |
| Plusieurs instances, une zone | répartiteur de charge | panne d'une machine |
| Plusieurs zones | instances réparties sur 2-3 AZ | incendie ou coupure d'un centre de données |
| Plusieurs régions | réplication inter-régions | catastrophe régionale (coûteux, complexe) |

Le choix de la région dépend aussi de la **latence** vers les utilisateurs, du **prix** (variable selon les régions), de la disponibilité des services (les GPU récents ne sont pas partout) et du **droit** : des données personnelles de citoyens européens se placent de préférence dans l'UE (RGPD, cours dédié).

## 4. Calcul : VM, conteneurs, serverless

| Option | Démarrage | Facturation | Idéal pour | Limite |
| --- | --- | --- | --- | --- |
| **VM** (EC2, Compute Engine) | minute | à la seconde tant qu'elle tourne | contrôle total, GPU, logiciels spécifiques | à patcher, à dimensionner soi-même |
| **Conteneurs managés** (Cloud Run, ECS/Fargate, Azure Container Apps) | secondes | à l'usage (requêtes ou vCPU·s) | API, microservices, scaling automatique | contraintes de durée et d'état |
| **Kubernetes managé** (EKS, GKE, AKS) | — | nœuds + frais de cluster | nombreuses applications, portabilité | complexité d'exploitation |
| **Fonctions** (Lambda, Cloud Functions) | millisecondes à secondes (*cold start*) | par invocation et par Go·s | événements ponctuels (fichier déposé → traitement) | durée maximale (15 min sur Lambda), démarrage à froid |

::: tip Pour un projet data / ML
- Notebook d'exploration, entraînement ponctuel avec GPU : **VM** (ou service managé : SageMaker, Vertex AI, Azure ML).
- API de prédiction légère : **conteneur managé** (Cloud Run) qui descend à zéro la nuit.
- Déclencher un nettoyage quand un fichier arrive dans un bucket : **fonction**.
- Plateforme d'équipe avec Airflow, Spark, MLflow, plusieurs API : **Kubernetes managé**.
:::

## 5. Stockage : objet, bloc, fichier

| Type | Accès | Exemples | Usage |
| --- | --- | --- | --- |
| **Objet** | API HTTP (`PUT`/`GET` par clé), pas de modification partielle | S3, Google Cloud Storage, Azure Blob | data lake, fichiers Parquet, modèles, sauvegardes, sites statiques |
| **Bloc** | disque attaché à une VM | EBS, Persistent Disk, Managed Disks | système d'une VM, base de données auto-gérée |
| **Fichier** | système de fichiers partagé (NFS/SMB) | EFS, Filestore, Azure Files | partage entre plusieurs machines |

Le **stockage objet** est le socle du Big Data dans le cloud : capacité quasi illimitée, coût faible, accès parallèle massif, **durabilité** très élevée (S3 annonce 99,999999999 %, « onze 9 », par réplication sur plusieurs zones). Un « dossier » n'y est qu'un **préfixe** de clé (`s3://lac/ventes/annee=2026/mois=12/part-0001.parquet`) : renommer un dossier revient à copier chaque objet.

```python
# Ordres de grandeur de durabilité : probabilité de perdre un objet sur une année
durabilite = 0.99999999999                      # « onze 9 »
objets = 10_000_000
pertes_par_an = objets * (1 - durabilite)
print(f"{pertes_par_an:.4f} objet perdu par an en moyenne")        # 0.0001
print(f"soit un objet tous les {1 / pertes_par_an:,.0f} ans")      # 10,000 ans
```

::: warn Durabilité ≠ disponibilité ≠ sauvegarde
La **durabilité** mesure le risque de **perdre** une donnée ; la **disponibilité** (souvent 99,9 % ou 99,99 %) le risque de ne pas pouvoir y **accéder** temporairement. Et aucune des deux ne protège d'un `rm` malencontreux ou d'un rançongiciel : il faut le **versionnage** des objets, des sauvegardes dans un autre compte, voire un verrouillage (*object lock*).
:::

### Classes de stockage

Les fournisseurs proposent des classes moins chères au gigaoctet mais plus chères à lire, pour les données rarement consultées : standard → accès peu fréquent → archive (lecture en heures). Une **règle de cycle de vie** déplace automatiquement les objets (« après 30 jours en accès peu fréquent, après 1 an en archive, suppression après 7 ans »). Pour un data lake, les données brutes anciennes partent en archive, les tables actives restent en standard.

## 6. Bases de données et analytique managées

| Besoin | AWS | GCP | Azure |
| --- | --- | --- | --- |
| Relationnel (PostgreSQL, MySQL) | RDS, Aurora | Cloud SQL, AlloyDB | Azure Database for PostgreSQL |
| Clé-valeur / documents | DynamoDB | Firestore, Bigtable | Cosmos DB |
| Entrepôt analytique (SQL sur To) | Redshift | BigQuery | Synapse / Fabric |
| Spark / Hadoop managé | EMR | Dataproc | HDInsight, Databricks |
| Streaming | Kinesis, MSK (Kafka) | Pub/Sub | Event Hubs |
| Machine Learning | SageMaker | Vertex AI | Azure Machine Learning |
| Calcul | EC2 | Compute Engine | Virtual Machines |
| Stockage objet | S3 | Cloud Storage | Blob Storage |
| Conteneurs | ECS, EKS | Cloud Run, GKE | Container Apps, AKS |
| Fonctions | Lambda | Cloud Functions / Cloud Run functions | Azure Functions |

Un service **managé** prend en charge sauvegardes, réplication, correctifs et bascule automatique ; on paie ce confort par un prix unitaire plus élevé et une moindre portabilité. Les entrepôts « serverless » comme **BigQuery** facturent au volume de données **scannées** : une requête `SELECT *` sur une table de 10 To coûte cher, alors que sélectionner deux colonnes d'une table partitionnée par date ne lit qu'une fraction — d'où l'importance des formats colonnes et du partitionnement vus en Big Data.

::: quiz Quiz 1.1 — Qui est responsable ?
Une entreprise héberge son API sur des VM (IaaS). Une faille du système d'exploitation est publiée. Qui doit appliquer le correctif ?

- [ ] Le fournisseur cloud, puisque c'est son infrastructure
- [x] Le client : en IaaS, le système d'exploitation de la VM est de sa responsabilité
- [ ] Personne, le cloud est sécurisé par défaut
- [ ] L'éditeur du système d'exploitation, à distance
  > En IaaS, le fournisseur gère le matériel et l'hyperviseur ; l'OS invité, les paquets et l'application sont au client. Passer à un service PaaS ou à des conteneurs managés transfère une partie de ce travail au fournisseur.
:::

::: quiz Quiz 1.2 — Où ranger le data lake ?
Une équipe stocke 50 To de fichiers Parquet lus par Spark depuis des dizaines de machines. Quel stockage ?

- [ ] Un disque bloc attaché à une VM
- [x] Du stockage objet (S3, GCS, Blob)
- [ ] Une base relationnelle managée
- [ ] Le disque local de chaque nœud Spark
  > Le stockage objet offre une capacité quasi illimitée, un coût faible, une durabilité élevée et une lecture **parallèle** depuis de nombreux clients. Un disque bloc ne s'attache qu'à une machine (ou quelques-unes) ; le disque local disparaît avec le nœud.
:::

::: exo Exercice 1 — Architecturer une petite plateforme ML
Une start-up veut : (a) stocker les données brutes reçues chaque jour (2 Go/jour) ; (b) entraîner un modèle une fois par semaine avec un GPU pendant 3 heures ; (c) servir les prédictions via une API, avec un trafic faible la nuit et des pics le midi ; (d) conserver les données brutes 5 ans pour l'audit. Propose une architecture cloud en justifiant chaque choix.
?? Voir la solution
- (a) **Stockage objet** dans une région de l'UE, partitionné par date, avec **versionnage** activé.
- (b) **VM GPU à la demande** (ou job d'entraînement managé, ou VM *spot* avec points de reprise, voir module suivant) démarrée par l'orchestrateur, **arrêtée** à la fin : on paie 3 h par semaine, pas 168.
- (c) **Conteneur managé** (Cloud Run, Container Apps, Fargate) qui s'adapte à la charge et descend à zéro (ou à 1 instance pour éviter le démarrage à froid) ; modèle chargé depuis le stockage objet ou embarqué dans l'image.
- (d) **Règle de cycle de vie** : standard 30 jours → accès peu fréquent → **archive** après 90 jours ; suppression automatique après 5 ans ; verrouillage (*object lock*) si l'audit exige l'immuabilité.
- Transverse : IAM au moindre privilège (l'API lit seulement le modèle), journaux d'audit, budget avec alertes (module suivant).
:::

::: culture Une brève histoire du cloud
- **John McCarthy** évoque dès 1961 l'informatique comme « service public », à la manière de l'électricité.
- **Amazon Web Services** lance S3 (mars 2006) puis EC2 (août 2006) : naissance du cloud public moderne. Google App Engine suit en 2008, Microsoft Azure en 2010.
- Le terme *serverless* se popularise avec **AWS Lambda** (2014) ; Kubernetes managé arrive avec GKE (2015).
- En 2025-2026, AWS, Microsoft et Google se partagent environ deux tiers du marché mondial de l'infrastructure cloud ; en France, des offres qualifiées **SecNumCloud** par l'ANSSI (OVHcloud, Outscale, S3NS…) répondent aux besoins de souveraineté.

Ressources : [Définition du NIST (SP 800-145)](https://csrc.nist.gov/pubs/sp/800/145/final), [AWS — modèle de responsabilité partagée](https://aws.amazon.com/compliance/shared-responsibility-model/), [Comparaison officielle des services Google Cloud / AWS / Azure](https://cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison).
:::

## Synthèse

| Question | Réponse |
| --- | --- |
| IaaS / PaaS / FaaS / SaaS | plus on monte, plus le fournisseur gère ; identités et données restent au client |
| Résilience | multi-instances, multi-zones ; multi-régions si nécessaire |
| Calcul | VM (contrôle, GPU), conteneurs managés (API), fonctions (événements), Kubernetes managé (plateforme) |
| Stockage | objet (data lake), bloc (disque de VM), fichier (partage) ; classes + cycle de vie |
| Durabilité | ≠ disponibilité ≠ sauvegarde : versionnage et copies séparées |

## 🔗 Voir aussi

- **Matière** : [[Cours/cloud/Index Cloud|Index Cloud computing]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/cloud/md/1-reseau-iam-couts|Réseau, IAM, sécurité et maîtrise des coûts]]
- **Liens** : [[Cours/big-data/md/3-stockage|Big Data — stockage]] · [[Cours/kubernetes/Index Kubernetes|Kubernetes]] · [[Cours/rgpd/Index RGPD|RGPD]]
