---
title: Infrastructure as Code — état distant, modules, environnements et travail en équipe
subtitle: Ce qui permet à une équipe entière de modifier la même infrastructure sans se marcher dessus.
domains: DATA, IA, BIG DATA
tags: Terraform, état, tfstate, backend distant, verrouillage, dérive, import, moved, module, environnement, workspace, CI, plan en pull request, policy as code, sensitive, terraform test
niveau: Intermédiaire à avancé
duree: 75 min
objectifs: Expliquer le rôle du fichier d'état et ses risques ; configurer un état distant verrouillé ; détecter et traiter une dérive ; importer des ressources existantes et renommer sans détruire ; factoriser avec des modules ; isoler les environnements ; intégrer Terraform à un pipeline CI/CD sûr ; protéger les secrets ; tester une configuration.
---

::: goal Prérequis
- **Module précédent** : blocs Terraform, cycle plan/apply, graphe, `for_each`.
- **CI/CD** : pull requests, environnements protégés, OIDC (cours CI/CD, module 2).
- **Cloud** : stockage objet, IAM.
:::

## 1. L'état : la mémoire de Terraform

Après un `apply`, Terraform écrit un fichier d'**état** (`terraform.tfstate`, JSON) qui associe chaque adresse du code (`aws_s3_bucket.lac`) à l'**objet réel** (identifiant, attributs). À chaque `plan`, il compare trois choses : la **configuration** (le code), l'**état** enregistré, et la **réalité** interrogée via les API (rafraîchissement).

```python
# Simulation du calcul d'un plan : configuration voulue vs réalité (rafraîchie via l'état)
config = {                                              # ce que décrit le code
    "bucket.lac": {"versionnage": True, "public": False},
    "bucket.modeles": {"versionnage": True, "public": False},
}
etat = {                                                # ce que Terraform a créé et mémorisé
    "bucket.lac": {"versionnage": True, "public": False},
    "bucket.logs": {"versionnage": False, "public": False},
}
realite = {                                             # ce que renvoient les API aujourd'hui
    "bucket.lac": {"versionnage": True, "public": True},   # quelqu'un l'a rendu public dans la console !
    "bucket.logs": {"versionnage": False, "public": False},
}

def plan(config, etat, realite):
    actions = []
    for adresse, voulu in config.items():
        if adresse not in etat:
            actions.append(("+", adresse, voulu))
        elif realite.get(adresse) != voulu:
            diff = {k: (realite[adresse].get(k), v) for k, v in voulu.items() if realite[adresse].get(k) != v}
            actions.append(("~", adresse, diff))
    for adresse in etat:
        if adresse not in config:
            actions.append(("-", adresse, None))         # retiré du code → détruit
    return actions

for action in plan(config, etat, realite):
    print(*action)
# ~ bucket.lac {'public': (True, False)}          ← la dérive sera corrigée
# + bucket.modeles {'versionnage': True, 'public': False}
# - bucket.logs None                               ← supprimé du code, donc détruit
```

Trois enseignements :
- une ressource **retirée du code** est **détruite** (pour l'abandonner sans la détruire : bloc `removed` ou `terraform state rm`) ;
- un changement manuel dans la console (**dérive**, *drift*) est **annulé** au prochain `apply` ;
- une ressource créée à la main, absente de l'état, est **invisible** pour Terraform.

::: warn L'état contient des secrets
Mots de passe de bases générés, clés, chaînes de connexion : ils apparaissent **en clair** dans l'état, même si la variable est marquée `sensitive` (qui ne fait que les masquer à l'affichage). L'état ne se **commite jamais** dans Git (`*.tfstate` dans `.gitignore`), se stocke dans un backend **chiffré** à accès restreint, et l'on préfère laisser les secrets dans un coffre (le service génère et garde le mot de passe, Terraform ne fait que le référencer ; valeurs **éphémères** depuis Terraform 1.10).
:::

## 2. L'état distant et le verrouillage

En local, chaque membre de l'équipe aurait son propre état : deux personnes créeraient deux fois la même infrastructure, ou s'écraseraient. On configure un **backend distant**, partagé, **versionné** et **verrouillé** :

```hcl
terraform {
  backend "s3" {
    bucket       = "esgi-iabd-terraform-etat"   # bucket dédié, versionné, chiffré, accès restreint
    key          = "plateforme-ml/prod/terraform.tfstate"
    region       = "eu-west-3"
    encrypt      = true
    use_lockfile = true                         # verrou natif S3 (Terraform 1.10+) : un seul apply à la fois
  }
}
```

Le **verrou** empêche deux `apply` simultanés de corrompre l'état : le second attend ou échoue avec un message explicite. Équivalents : `gcs` (GCP), `azurerm` (Azure), HCP Terraform / Terraform Cloud, ou les backends des forges (GitLab gère un état Terraform intégré). Le **versionnage** du bucket permet de restaurer un état précédent après un incident.

## 3. Faire évoluer sans casser : dérive, import, moved

| Situation | Outil |
| --- | --- |
| Voir ce qui a été modifié hors Terraform | `terraform plan -refresh-only` (montre la dérive sans rien changer) |
| Accepter la réalité dans l'état | `terraform apply -refresh-only` |
| Reprendre une ressource créée à la main | bloc `import` (Terraform 1.5+), puis écrire la ressource correspondante (`terraform plan -generate-config-out=…` aide) |
| Renommer une ressource ou la déplacer dans un module | bloc `moved`, sinon Terraform détruirait l'ancienne et créerait la nouvelle |
| Protéger une ressource critique | `lifecycle { prevent_destroy = true }` |

```hcl
import {
  to = aws_s3_bucket.historique
  id = "esgi-historique-2019"          # bucket créé à la main il y a des années
}

resource "aws_s3_bucket" "historique" {
  bucket = "esgi-historique-2019"
  lifecycle {
    prevent_destroy = true
  }
}

moved {
  from = aws_s3_bucket.lac
  to   = module.data_lake.aws_s3_bucket.lac   # le bucket est désormais géré par un module : pas de destruction
}
```

## 4. Modules : factoriser l'infrastructure

Un **module** est un dossier de fichiers Terraform avec des **variables** (entrées) et des **outputs** (sorties). On l'appelle comme une fonction :

```text
infra/
├── modules/
│   └── data_lake/
│       ├── main.tf          # buckets, versionnage, chiffrement, cycle de vie, blocage public
│       ├── variables.tf     # environnement, durées de rétention…
│       └── outputs.tf       # noms et ARN des buckets
└── environnements/
    ├── dev/main.tf          # appelle les modules avec des paramètres de dev, état dev
    └── prod/main.tf         # mêmes modules, paramètres et état de prod
```

```hcl
module "data_lake" {
  source        = "../../modules/data_lake"
  environnement = "prod"
  retention = {
    brut   = 1825
    propre = 730
  }
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"   # module public du registre
  version = "~> 6.0"                          # toujours épingler la version d'un module externe
  name    = "plateforme-ml-prod"
  cidr    = "10.50.0.0/16"
}

output "lac_brut" {
  value = module.data_lake.bucket_brut
}
```

Un bon module encapsule une **décision** (« un data lake chez nous, c'est versionné, chiffré, privé, avec cycle de vie ») : la conformité devient le **chemin par défaut** pour toutes les équipes. Pièges : modules trop génériques (des dizaines de variables pour tout configurer) ou trop imbriqués, difficiles à faire évoluer.

## 5. Isoler les environnements

| Approche | Principe | Pour | Contre |
| --- | --- | --- | --- |
| **Un dossier par environnement** + modules partagés | `environnements/dev`, `environnements/prod`, chacun son état | isolation forte, différences explicites, droits distincts | un peu de duplication des appels |
| **Workspaces** | même code, plusieurs états (`terraform workspace select prod`) | rapide pour des copies identiques | facile de se tromper de workspace ; mêmes identifiants pour tous |

Pour la production, la pratique courante est **un état par environnement, idéalement un compte cloud par environnement**, avec des identifiants différents : une erreur dans `dev` ne peut pas toucher `prod`. On limite aussi le **rayon d'impact** en découpant en plusieurs états (réseau, données, applications) plutôt qu'un énorme état unique.

## 6. Terraform dans la CI/CD

```yaml
name: terraform
on:
  pull_request:
    paths: ["infra/**"]
  push:
    branches: [main]
    paths: ["infra/**"]
permissions:
  contents: read
  id-token: write              # OIDC : identifiants cloud temporaires, aucune clé stockée
  pull-requests: write         # pour commenter le plan sur la PR
jobs:
  plan:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infra/environnements/prod
    steps:
      - uses: actions/checkout@v7
      - uses: hashicorp/setup-terraform@v3
      - run: terraform fmt -check -recursive
      - run: terraform init -input=false
      - run: terraform validate
      - run: terraform plan -input=false -out=plan.tfplan
  apply:
    if: github.ref == 'refs/heads/main'
    needs: plan
    environment: production    # environnement protégé : approbation humaine requise
    runs-on: ubuntu-latest
    steps:
      - run: echo "terraform apply du plan relu"
```

Le flux standard : **plan automatique sur chaque pull request** (publié en commentaire pour la revue), **apply uniquement après fusion** et approbation, par un compte de service à droits limités. Personne n'applique depuis son poste en production. On ajoute des analyses statiques (`tflint`, **Checkov**, **Trivy** en mode configuration) qui détectent un bucket public ou un groupe de sécurité ouvert **avant** l'apply, et des règles de **policy as code** (OPA/Conftest, Sentinel) qui bloquent ce qui viole la politique de l'entreprise. Les versions des actions de la forme `@v3` sont à vérifier comme pour toute action (cours CI/CD).

## 7. Tester une configuration

La commande `terraform test` (Terraform 1.6+) exécute des fichiers `*.tftest.hcl` : elle peut faire un `plan` (ou un `apply` dans un compte de test, puis tout détruire) et vérifier des **assertions** :

```hcl
# tests/data_lake.tftest.hcl
variables {
  environnement = "dev"
}

run "le_bucket_brut_est_versionne" {
  command = plan

  assert {
    condition     = aws_s3_bucket_versioning.brut.versioning_configuration[0].status == "Enabled"
    error_message = "le bucket brut doit être versionné"
  }
}
```

::: quiz Quiz 2.1 — L'état dans Git ?
Un développeur propose de commiter `terraform.tfstate` dans le dépôt « pour que toute l'équipe ait le même état ». Pourquoi refuser ?

- [ ] Parce que le fichier est trop volumineux
- [x] Parce qu'il contient des secrets en clair et qu'il n'offre aucun verrouillage contre les exécutions concurrentes
- [ ] Parce que Terraform ne sait pas lire un fichier versionné
- [ ] Il faut accepter, c'est la bonne pratique
  > L'état expose mots de passe et identifiants à tous ceux qui lisent le dépôt (et à son historique pour toujours) ; deux `apply` simultanés à partir de copies différentes le corrompent. La solution est un backend distant chiffré, versionné et verrouillé.
:::

::: quiz Quiz 2.2 — Renommer sans casser
Tu renommes `resource "aws_s3_bucket" "lac"` en `resource "aws_s3_bucket" "data_lake"` dans le code, sans autre précaution. Que propose le plan ?

- [ ] Rien, Terraform reconnaît la ressource
- [x] La destruction de `aws_s3_bucket.lac` et la création de `aws_s3_bucket.data_lake`
- [ ] Une modification sur place du nom
- [ ] Une erreur de syntaxe
  > Pour Terraform, l'adresse **est** l'identité de la ressource : une nouvelle adresse est une nouvelle ressource, l'ancienne n'est plus dans le code donc détruite. Un bloc `moved { from = aws_s3_bucket.lac  to = aws_s3_bucket.data_lake }` met simplement l'état à jour.
:::

::: exo Exercice 1 — Diagnostiquer une dérive
Lundi matin, `terraform plan` en production annonce : `~ aws_security_group_rule.postgres : cidr_blocks = ["0.0.0.0/0"] -> ["10.50.0.0/16"]`. Personne n'a modifié le code. Que s'est-il passé, que faire, et comment éviter que cela se reproduise ?
?? Voir la solution
Quelqu'un a modifié la règle **dans la console** (ou par un script) pour ouvrir PostgreSQL à tout Internet : c'est une **dérive**. Le plan propose de revenir à l'état du code (réseau interne seulement).

1. **Urgence sécurité** : appliquer rapidement le plan (ou corriger dans la console puis vérifier avec `plan`), et considérer la base comme potentiellement exposée : vérifier les journaux de connexion, faire tourner les mots de passe.
2. **Enquête** : les journaux d'audit du cloud (CloudTrail…) indiquent qui a fait la modification et quand.
3. **Prévention** : retirer les droits d'écriture manuels en production (lecture seule pour les humains, changements uniquement par la CI) ; exécuter un `plan -refresh-only` planifié chaque nuit et alerter en cas de dérive ; règles de détection de configuration (AWS Config, Security Command Center) qui signalent tout groupe de sécurité ouvert à `0.0.0.0/0`.
:::

::: exo Exercice 2 — Organiser un dépôt d'infrastructure
Une équipe IABD doit gérer : un réseau (VPC), un data lake (buckets), un cluster Kubernetes managé et un entrepôt de données, en dev et en prod. Propose l'arborescence, le découpage des états, les modules et le pipeline.
?? Voir la solution
```text
infra/
├── modules/
│   ├── reseau/            # VPC, sous-réseaux, NAT
│   ├── data_lake/         # buckets standardisés
│   ├── kubernetes/        # cluster managé + pools de nœuds
│   └── entrepot/          # entrepôt + rôles d'accès
├── environnements/
│   ├── dev/
│   │   ├── reseau/        # état : dev/reseau.tfstate
│   │   ├── donnees/       # état : dev/donnees.tfstate (data_lake + entrepot)
│   │   └── plateforme/    # état : dev/plateforme.tfstate (kubernetes)
│   └── prod/              # même structure, autre compte cloud, autre état
└── tests/
```

- **États séparés** par couche (le réseau change rarement, les applications souvent) et par environnement : rayon d'impact limité, plans plus rapides. Les couches se lisent entre elles par des sources de données ou des outputs d'état distant.
- **Modules** internes versionnés (tags Git), modules publics épinglés.
- **Pipeline** : sur PR, pour chaque dossier modifié, `fmt`, `validate`, `tflint`, Checkov/Trivy, `plan` commenté ; après fusion, `apply` automatique en dev, `apply` avec approbation en prod ; OIDC vers un rôle différent par environnement ; dérive vérifiée chaque nuit.
:::

::: culture Repères
- **Kief Morris** formalise les pratiques dans *Infrastructure as Code* (O'Reilly, 2016, éditions révisées depuis).
- L'idée d'**infrastructure immuable** (on remplace au lieu de modifier) vient de Chad Fowler (2013) et des « serveurs Phoenix » de Martin Fowler.
- **GitOps** (Weaveworks, 2017) étend l'IaC : Git est la source de vérité, un agent (Argo CD, Flux) applique en continu l'état du dépôt à un cluster.

Ressources : [Terraform — backends et état](https://developer.hashicorp.com/terraform/language/state), [Terraform — modules](https://developer.hashicorp.com/terraform/language/modules), [Terraform — tests](https://developer.hashicorp.com/terraform/language/tests), [Checkov](https://www.checkov.io/).
:::

## Synthèse

| Sujet | À retenir |
| --- | --- |
| État | lien code ↔ réalité ; secrets en clair ; jamais dans Git |
| Backend | distant, chiffré, versionné, **verrouillé** (`use_lockfile`) |
| Évolution | `plan -refresh-only` (dérive), `import`, `moved`, `removed`, `prevent_destroy` |
| Modules | entrées/sorties, encapsulent des standards, versions épinglées |
| Environnements | un état (et idéalement un compte) par environnement ; découper par couche |
| CI/CD | plan sur PR, apply après fusion et approbation, OIDC, analyses statiques, policy as code |
| Tests | `terraform test` avec assertions |

## 🔗 Voir aussi

- **Matière** : [[Cours/iac/Index IaC|Index Infrastructure as Code]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/iac/md/0-terraform-bases|Principes et bases de Terraform]]
- **Liens** : [[Cours/cicd/md/1-gitlab-deploiement-securite|CI/CD — OIDC et environnements]] · [[Cours/kubernetes/Index Kubernetes|Kubernetes]]
