---
title: Infrastructure as Code — principes et bases de Terraform
subtitle: Décrire son infrastructure dans des fichiers versionnés, relus et rejouables, plutôt que de cliquer dans une console.
domains: DATA, IA, BIG DATA
tags: Infrastructure as Code, IaC, Terraform, OpenTofu, HCL, provider, ressource, data source, variable, output, plan, apply, graphe de dépendances, for_each, déclaratif
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer ce que l'IaC apporte (reproductibilité, revue, dérive, destruction) ; distinguer approche déclarative et impérative, provisionnement et gestion de configuration ; écrire une configuration Terraform (providers, ressources, variables, outputs) ; lire un plan ; exploiter le graphe de dépendances ; créer plusieurs ressources avec for_each.
---

::: goal Prérequis
- **Cloud computing** : stockage objet, IAM, VPC (cours Cloud, modules 1 et 2).
- **Git** et **CI/CD** : branches, pull requests, pipelines.
- Notion de graphe orienté acyclique (cours Algorithmique ou Airflow).
:::

## 1. Pourquoi décrire l'infrastructure en code ?

Créer un bucket, une base de données et un cluster en cliquant dans une console fonctionne… une fois. Six mois plus tard : qui a ouvert ce port ? Pourquoi la préproduction diffère-t-elle de la production ? Comment recréer l'environnement dans une autre région après un incident ? Personne ne sait, car l'infrastructure n'est décrite **nulle part** : ce sont des « serveurs flocons de neige », uniques et irreproductibles.

| Sans IaC (console, scripts ad hoc) | Avec IaC |
| --- | --- |
| état réel inconnu, documentation obsolète | le code **est** la documentation |
| changements invisibles | chaque changement est un **commit** relu en pull request |
| environnements qui divergent | dev, préprod, prod créés par le **même** code |
| recréer = des jours | recréer = une commande |
| ressources oubliées qui coûtent | `destroy` supprime tout ce qui a été créé |

::: def Déclaratif ou impératif
- **Impératif** : on décrit les **étapes** (« crée un bucket, puis active le versionnage ») — scripts shell, SDK. Relancer le script crée des doublons ou échoue.
- **Déclaratif** : on décrit l'**état voulu** (« il existe un bucket versionné nommé X ») ; l'outil compare avec l'existant et calcule les actions. Relancer ne change rien si l'état est déjà atteint : c'est **idempotent**, comme `kubectl apply` ou une tâche Airflow bien écrite.
:::

Deux familles d'outils complémentaires : le **provisionnement** crée l'infrastructure (Terraform/OpenTofu, Pulumi, AWS CloudFormation, Azure Bicep) ; la **gestion de configuration** configure l'intérieur des machines (Ansible, Chef, Puppet). Avec les conteneurs et les services managés, la seconde recule : l'image Docker remplace la configuration de la machine.

## 2. Terraform en quelques notions

**Terraform** (HashiCorp, 2014) décrit l'infrastructure dans le langage **HCL** et s'appuie sur des **providers** (plugins) pour parler aux API de centaines de services : AWS, Azure, GCP, Kubernetes, GitHub, Datadog… Depuis le passage de Terraform sous licence BSL en 2023, la communauté maintient **OpenTofu**, un fork open source sous l'égide de la Linux Foundation, compatible au niveau du langage.

| Bloc | Rôle |
| --- | --- |
| `terraform` | version requise et providers nécessaires |
| `provider` | configuration d'un fournisseur (région, compte) |
| `resource` | un objet que Terraform **crée et gère** |
| `data` | un objet existant que Terraform **lit** sans le gérer |
| `variable` | une entrée paramétrable |
| `output` | une valeur exposée après application |
| `locals` | des valeurs calculées réutilisées |

```hcl
# main.tf — un bucket de data lake versionné, chiffré et privé
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"            # n'importe quelle 6.x, jamais une 7.0 qui pourrait casser
    }
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  type    = string
  default = "eu-west-3"             # Paris
}

variable "environnement" {
  type = string
  validation {
    condition     = contains(["dev", "preprod", "prod"], var.environnement)
    error_message = "environnement doit valoir dev, preprod ou prod."
  }
}

locals {
  prefixe = "esgi-iabd-${var.environnement}"
  tags = {
    projet        = "plateforme-ml"
    environnement = var.environnement
    gere_par      = "terraform"
  }
}

resource "aws_s3_bucket" "lac" {
  bucket = "${local.prefixe}-lac"
  tags   = local.tags
}

resource "aws_s3_bucket_versioning" "lac" {
  bucket = aws_s3_bucket.lac.id     # référence = dépendance implicite
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "lac" {
  bucket                  = aws_s3_bucket.lac.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "nom_du_lac" {
  value = aws_s3_bucket.lac.bucket
}
```

## 3. Le cycle de travail

```bash
terraform init          # télécharge les providers, configure l'état
terraform fmt           # formate les fichiers
terraform validate      # vérifie la syntaxe et la cohérence
terraform plan -var environnement=dev -out plan.tfplan   # calcule les changements, sans rien toucher
terraform apply plan.tfplan                               # applique EXACTEMENT le plan relu
terraform destroy -var environnement=dev                  # supprime tout ce que gère cette configuration
```

Le **plan** est le moment clé : on le **lit** avant d'appliquer.

```text
Terraform will perform the following actions:

  # aws_s3_bucket.lac will be created
  + resource "aws_s3_bucket" "lac" {
      + bucket = "esgi-iabd-dev-lac"
      ...
  # aws_db_instance.entrepot must be replaced
-/+ resource "aws_db_instance" "entrepot" {
      ~ engine_version = "16.4" -> "17.2" # forces replacement
      ...
Plan: 3 to add, 0 to change, 1 to destroy.
```

| Symbole | Signification | Vigilance |
| --- | --- | --- |
| `+` | création | — |
| `~` | modification sur place | vérifier l'impact (redémarrage ?) |
| `-` | suppression | données perdues ? |
| `-/+` | **remplacement** : destruction puis recréation | une base de données remplacée = **données effacées** |

::: warn Le `-/+` qui efface une base
Certains attributs ne peuvent pas être modifiés sur place (nom, moteur, zone…) : Terraform détruit puis recrée la ressource. Sur une base de données, c'est une perte de données. Garde-fous : lire **chaque** plan, `lifecycle { prevent_destroy = true }` sur les ressources critiques, sauvegardes, et revue obligatoire du plan en pull request.
:::

## 4. Le graphe de dépendances

Terraform construit un **graphe orienté acyclique** à partir des **références** entre ressources (`aws_s3_bucket.lac.id` crée une dépendance du versionnage vers le bucket). Il crée les ressources dans un ordre topologique, en **parallèle** quand elles sont indépendantes (10 à la fois par défaut), et les détruit dans l'ordre **inverse**. `depends_on` ajoute une dépendance explicite quand elle n'apparaît pas dans les références (cas rare : un rôle IAM qui doit exister avant qu'un service ne démarre). `terraform graph` exporte ce graphe au format DOT.

C'est exactement le même modèle qu'un DAG Airflow ou que le tri topologique du cours d'algorithmique : les outils d'infrastructure, d'orchestration et de build (Make, Bazel) partagent ce socle.

## 5. Créer plusieurs ressources : `for_each`

```hcl
variable "zones_donnees" {
  type = map(object({
    retention_jours = number
    archive         = bool
  }))
  default = {
    brut    = { retention_jours = 365, archive = true }
    propre  = { retention_jours = 730, archive = false }
    modeles = { retention_jours = 0, archive = false }
  }
}

resource "aws_s3_bucket" "zone" {
  for_each = var.zones_donnees                      # une ressource par clé de la map
  bucket   = "esgi-iabd-${each.key}"
  tags     = { zone = each.key }
}

output "buckets" {
  value = { for nom, b in aws_s3_bucket.zone : nom => b.arn }
}
```

Chaque instance est adressée par sa **clé** : `aws_s3_bucket.zone["brut"]`. Préfère `for_each` à `count` : avec `count`, les instances sont indexées par position (0, 1, 2), et supprimer un élément au milieu de la liste **décale** tous les suivants, ce que Terraform interprète comme des remplacements en cascade.

::: quiz Quiz 1.1 — Lire un plan
Le plan affiche `-/+ resource "aws_db_instance" "entrepot"` avec `# forces replacement` sur `engine_version`. Que va-t-il se passer si l'on applique ?

- [ ] La base sera mise à jour sans interruption
- [x] La base sera détruite puis recréée : sans sauvegarde restaurée, les données sont perdues
- [ ] Rien, c'est seulement un avertissement
- [ ] Terraform va créer une deuxième base à côté
  > `-/+` signifie remplacement. Pour une montée de version majeure d'une base managée, on utilise plutôt le mécanisme du fournisseur (paramètre d'autorisation de mise à niveau majeure, réplica, fenêtre de maintenance) et l'on protège la ressource avec `prevent_destroy`.
:::

::: quiz Quiz 1.2 — Déclaratif
Tu appliques deux fois de suite, sans rien modifier, une configuration Terraform qui crée un bucket. Que fait la seconde exécution ?

- [ ] Elle crée un second bucket
- [ ] Elle échoue car le bucket existe
- [x] Rien : l'état réel correspond déjà à l'état voulu (« No changes »)
- [ ] Elle supprime et recrée le bucket
  > L'approche déclarative compare l'état voulu, l'état enregistré et la réalité, et n'agit que sur les différences. C'est ce qui rend l'application répétable sans risque, contrairement à un script impératif.
:::

::: exo Exercice 1 — Écrire une configuration
Écris une configuration qui crée, pour un environnement donné, un bucket `esgi-<env>-modeles` versionné et dont l'accès public est bloqué, et qui expose son ARN en output. L'environnement doit être une variable validée (`dev` ou `prod`). Comment créer l'environnement `prod` sans dupliquer le code ?
?? Voir la solution
```hcl
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

variable "env" {
  type = string
  validation {
    condition     = contains(["dev", "prod"], var.env)
    error_message = "env doit valoir dev ou prod."
  }
}

resource "aws_s3_bucket" "modeles" {
  bucket = "esgi-${var.env}-modeles"
}

resource "aws_s3_bucket_versioning" "modeles" {
  bucket = aws_s3_bucket.modeles.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_public_access_block" "modeles" {
  bucket                  = aws_s3_bucket.modeles.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

output "arn_modeles" {
  value = aws_s3_bucket.modeles.arn
}
```

Pour `prod` : le **même code** avec une autre valeur (`-var env=prod` ou un fichier `prod.tfvars`) **et un état séparé** (backend ou dossier distinct, module suivant). Sans état séparé, appliquer avec `env=prod` sur l'état de `dev` **renommerait** le bucket de dev (remplacement) au lieu d'en créer un second.
:::

::: culture Repères
- **CFEngine** (Mark Burgess, 1993) pose les bases de la gestion de configuration déclarative ; **Puppet** (2005), **Chef** (2009) et **Ansible** (2012) la popularisent.
- **AWS CloudFormation** (2011) décrit l'infrastructure AWS en JSON/YAML ; **Terraform** (Mitchell Hashimoto, HashiCorp, 2014) généralise l'idée à tous les fournisseurs. En 2023, HashiCorp passe Terraform sous licence BSL ; la communauté crée **OpenTofu** (Linux Foundation). IBM finalise le rachat de HashiCorp en 2025.
- **Pulumi** (2018) et **AWS CDK** (2019) permettent d'écrire l'infrastructure dans des langages généralistes (Python, TypeScript).

Ressources : [Documentation Terraform](https://developer.hashicorp.com/terraform/docs), [OpenTofu](https://opentofu.org/docs/), [Registre des providers et modules](https://registry.terraform.io/), [Tutoriels officiels « Get Started »](https://developer.hashicorp.com/terraform/tutorials).
:::

## Synthèse

| Notion | À retenir |
| --- | --- |
| IaC | infrastructure versionnée, relue, reproductible, destructible |
| Déclaratif | décrire l'état voulu ; l'outil calcule les actions ; idempotent |
| Blocs | `terraform`, `provider`, `resource`, `data`, `variable`, `output`, `locals` |
| Cycle | `init` → `fmt`/`validate` → `plan` (lu !) → `apply` → `destroy` |
| Plan | `+` créer, `~` modifier, `-` supprimer, `-/+` **remplacer** |
| Graphe | dépendances par références, ordre topologique, parallélisme |
| Plusieurs ressources | `for_each` sur une map (adresses stables) plutôt que `count` |

## 🔗 Voir aussi

- **Matière** : [[Cours/iac/Index IaC|Index Infrastructure as Code]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/iac/md/1-etat-modules-equipe|État distant, modules, environnements et travail en équipe]]
- **Liens** : [[Cours/cloud/md/1-reseau-iam-couts|Cloud — IAM et coûts]] · [[Cours/airflow/md/0-pipelines-dags-taches|Airflow — DAG]]
