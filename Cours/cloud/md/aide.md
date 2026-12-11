---
title: Antisèche Cloud
subtitle: Modèles de service, responsabilité partagée, régions et zones, calcul, stockage, bases managées, VPC, IAM, chiffrement, coûts, FinOps et souveraineté — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: cloud, IaaS, PaaS, FaaS, SaaS, responsabilité partagée, région, zone de disponibilité, VM, serverless, stockage objet, S3, bloc, fichier, classes de stockage, VPC, sous-réseau, NAT, groupe de sécurité, IAM, moindre privilège, KMS, egress, spot, FinOps, SecNumCloud, CLOUD Act
niveau: Révision express
---

Fiche de révision des deux modules : les briques du cloud, puis réseau, identités et coûts.

## Modèles de service

| Modèle | Le client gère | Exemples |
| --- | --- | --- |
| **IaaS** | OS, runtime, appli, données | VM (EC2, Compute Engine, Azure VM) |
| **PaaS** | appli, données | App Service, Cloud Run, bases managées |
| **FaaS** | code de fonctions | Lambda, Cloud Functions, Azure Functions |
| **SaaS** | usage, données | Gmail, Salesforce |

**Responsabilité partagée** : plus on monte, plus le fournisseur gère ; **identités, configuration et données** restent toujours au client.

## Régions et zones

- **Région** = zone géographique ; **zone de disponibilité** = un ou plusieurs centres indépendants dans la région.
- Résilience : plusieurs instances sur **plusieurs zones** ; plusieurs régions si l'exigence le justifie (coût, complexité).

## Calcul

| Besoin | Choix |
| --- | --- |
| contrôle total, GPU | VM |
| API conteneurisée | conteneurs managés |
| réaction à des événements, trafic irrégulier | fonctions (serverless) |
| plateforme multi-services | Kubernetes managé |

## Stockage

| Type | Usage |
| --- | --- |
| **objet** (S3, Blob, GCS) | data lake, fichiers, sauvegardes ; accès HTTP par clé |
| **bloc** | disque d'une VM |
| **fichier** | partage réseau entre machines |

Classes chaude / froide / archive + **règles de cycle de vie**. **Durabilité ≠ disponibilité ≠ sauvegarde** : une suppression est durablement répliquée ; il faut versionnage et copies séparées.

## Réseau (VPC)

- Sous-réseaux **publics** (passerelle Internet), **privés** (sortie via **NAT**), isolés.
- **Groupes de sécurité** (pare-feu par instance, avec état) : autoriser par **groupe source** plutôt que par IP.
- La base de données ne doit jamais être dans un sous-réseau public.

## IAM

- **Refus par défaut** ; un `Deny` explicite l'emporte sur un `Allow`.
- **Moindre privilège**, **rôles** temporaires plutôt que clés d'accès longues, MFA, comptes séparés par environnement.
- Chiffrement au repos (**KMS**) et en transit (TLS), journaux d'audit dans un compte séparé.

## Coûts

Postes : calcul, stockage, requêtes, **sortie de données (egress)**.

| Tarification | Remise | Risque |
| --- | --- | --- |
| à la demande | — | — |
| réservé / engagement | forte | engagement sur 1 à 3 ans |
| **spot** | très forte | interruption avec court préavis |

```python
heures_mois = 730
prix_h = 3.0                              # GPU à la demande (ordre de grandeur fictif)
toujours = prix_h * heures_mois
bureau = prix_h * 10 * 22                 # 10 h par jour ouvré
print(f"allumé en permanence : {toujours:.0f} $, heures de bureau : {bureau:.0f} $ ({1 - bureau / toujours:.0%} d'économie)")
```

**FinOps** : budgets et alertes, étiquettes (*tags*) par projet, arrêt automatique, quotas, infrastructure en code. Éteindre et redimensionner avant de négocier.

## Souveraineté

RGPD (transferts hors UE), **CLOUD Act** (accès des autorités américaines aux données de fournisseurs américains), qualification **SecNumCloud** (ANSSI), hébergement de données de santé **HDS**.

::: quiz Auto-test — stockage
Un fichier supprimé par erreur dans un bucket objet « durable à 99,999999999 % » est-il récupérable ?
- [ ] Oui, grâce à la durabilité
- [x] Seulement si le versionnage ou une sauvegarde séparée était en place
- [ ] Oui, en contactant le support
> La durabilité protège contre la perte matérielle, pas contre une suppression volontaire ou erronée, qui est elle aussi répliquée.
:::

::: culture Ressources
- [AWS Well-Architected](https://aws.amazon.com/architecture/well-architected/) · [Azure Architecture Center](https://learn.microsoft.com/en-us/azure/architecture/) · [Google Cloud Architecture Framework](https://cloud.google.com/architecture/framework) · [FinOps Foundation](https://www.finops.org/) · [ANSSI : SecNumCloud](https://cyber.gouv.fr/secnumcloud)
:::
