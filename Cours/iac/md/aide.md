---
title: Antisèche Infrastructure as Code (Terraform)
subtitle: Déclaratif, blocs Terraform, cycle init-plan-apply, graphe, for_each, état, backend distant, dérive, import, moved, modules, environnements, CI/CD et tests — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: IaC, Terraform, OpenTofu, déclaratif, idempotent, provider, resource, data, variable, output, locals, init, plan, apply, destroy, graphe, for_each, count, état, tfstate, backend, verrouillage, dérive, import, moved, module, environnement, OIDC, policy as code, terraform test
niveau: Révision express
---

Fiche de révision des deux modules : écrire et appliquer une configuration, puis gérer l'état et travailler en équipe.

## Pourquoi l'IaC ?

Infrastructure **versionnée**, **relue** (pull request), **reproductible** (recette = production), **destructible** et documentée par le code. **Déclaratif** : on décrit l'état voulu, l'outil calcule les actions ; réappliquer ne change rien (**idempotent**).

## Les blocs

```hcl
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
}
provider "aws" { region = var.region }

variable "region" {
  type    = string
  default = "eu-west-3"
}
locals { prefixe = "iabd-${terraform.workspace}" }

resource "aws_s3_bucket" "lac" {
  for_each = toset(["brut", "propre", "or"])           # adresses stables : aws_s3_bucket.lac["brut"]
  bucket   = "${local.prefixe}-${each.key}"
}
data "aws_caller_identity" "moi" {}                    # lire l'existant sans le gérer
output "buckets" { value = [for b in aws_s3_bucket.lac : b.bucket] }
```

## Le cycle

`terraform init` (providers, backend) → `fmt` / `validate` → **`plan`** (à lire !) → `apply` → `destroy`.

| Symbole du plan | Action |
| --- | --- |
| `+` | créer |
| `~` | modifier sur place |
| `-` | supprimer |
| **`-/+`** | **remplacer** (détruire puis recréer : perte de données possible !) |

## Graphe et for_each

Les **références** (`aws_s3_bucket.lac["brut"].arn`) créent les dépendances → ordre topologique, création en parallèle de ce qui est indépendant. Préférer **`for_each`** sur une map/un set à `count` : supprimer un élément au milieu d'une liste `count` décale les index et recrée les suivants.

## L'état

- `terraform.tfstate` relie le code aux ressources réelles ; contient des **secrets en clair** → **jamais dans Git**.
- **Backend distant** chiffré, versionné et **verrouillé** (S3 avec `use_lockfile = true`, ou backend équivalent) : deux `apply` simultanés corrompraient l'état.

## Évoluer sans casser

| Besoin | Outil |
| --- | --- |
| détecter une modification manuelle (dérive) | `terraform plan -refresh-only` |
| reprendre une ressource existante | bloc `import` |
| renommer une ressource dans le code | bloc `moved` (évite destruction + recréation) |
| ne plus gérer sans détruire | bloc `removed` |
| interdire la destruction | `lifecycle { prevent_destroy = true }` |

## Modules, environnements, équipe

- **Module** = dossier réutilisable avec variables (entrées) et outputs ; encapsule des standards (chiffrement, étiquettes) ; version **épinglée**.
- Un **état par environnement** (et idéalement un compte cloud par environnement) ; découper par couche (réseau, données, calcul).
- CI/CD : `plan` commenté sur la PR, `apply` après fusion et approbation, authentification **OIDC**, analyse statique (tflint, Checkov…), *policy as code*.
- `terraform test` : fichiers `.tftest.hcl` avec des assertions.

::: quiz Auto-test — plan
Le plan affiche `aws_db_instance.principale must be replaced` (`-/+`, avec `# forces replacement` sur `engine_version`). Que faire ?
- [ ] Appliquer, c'est une simple modification
- [x] S'arrêter : la base va être détruite puis recréée ; comprendre quel attribut force le remplacement
- [ ] Lancer `terraform destroy`
> Certains attributs ne se modifient pas sur place ; sur une base de données, un remplacement signifie une perte de données sans sauvegarde.
:::

::: culture Ressources
- [Documentation Terraform](https://developer.hashicorp.com/terraform/docs) · [OpenTofu](https://opentofu.org/docs/) · [Registry des providers et modules](https://registry.terraform.io/) · [terraform test](https://developer.hashicorp.com/terraform/language/tests)
:::
