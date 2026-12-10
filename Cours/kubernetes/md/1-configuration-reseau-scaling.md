---
title: Kubernetes — configuration, stockage, ressources, autoscaling et Helm
subtitle: Rendre une application configurable, persistante, robuste et élastique sur un cluster.
domains: DATA, IA, BIG DATA
tags: Kubernetes, ConfigMap, Secret, volume, PersistentVolumeClaim, Ingress, Gateway API, probes, requests, limits, QoS, HPA, autoscaling, Helm, namespace, RBAC, Job, CronJob, GPU
niveau: Intermédiaire à avancé
duree: 80 min
objectifs: Externaliser la configuration (ConfigMap, Secret) ; persister des données (PVC, StatefulSet) ; exposer des services HTTP (Ingress, Gateway API) ; fiabiliser un pod (sondes, requests/limits, classes QoS) ; dimensionner un autoscaling horizontal ; empaqueter une application avec Helm ; lancer des traitements batch et des charges GPU.
---

::: goal Prérequis
- **Module précédent** : pods, Deployments, Services, labels, kubectl.
- **Docker** : variables d'environnement, volumes. **Réseaux** : HTTP, DNS, TLS.
:::

## 1. Configuration : ConfigMap et Secret

Une même image doit tourner en développement, préproduction et production : la configuration est **injectée** au démarrage (principe des *12-factor apps*).

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
data:
  LOG_LEVEL: info
  SEUIL_FRAUDE: "0.35"            # toujours des chaînes
---
apiVersion: v1
kind: Secret
metadata:
  name: api-secrets
type: Opaque
stringData:                       # stringData : en clair dans le manifeste, encodé en base64 par l'API
  DB_PASSWORD: change-moi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 2
  selector:
    matchLabels: {app: api}
  template:
    metadata:
      labels: {app: api}
    spec:
      containers:
        - name: api
          image: ghcr.io/esgi/api-prediction:a1b2c3d
          envFrom:
            - configMapRef: {name: api-config}     # toutes les clés deviennent des variables d'environnement
          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef: {name: api-secrets, key: DB_PASSWORD}
```

::: warn Un Secret n'est pas chiffré par défaut
Les valeurs d'un Secret sont seulement **encodées en base64** (`echo Y2hhbmdlLW1vaQ== | base64 -d` les révèle). La protection repose sur : le **contrôle d'accès** (RBAC) aux Secrets, le **chiffrement au repos** d'etcd (à activer), et surtout le fait de **ne jamais commiter** un manifeste Secret en clair dans Git. En pratique : External Secrets Operator (synchronise depuis Vault ou le coffre du cloud) ou Sealed Secrets (secrets chiffrés commitables).
:::

## 2. Stockage persistant

Le système de fichiers d'un conteneur disparaît avec lui. Pour des données qui doivent survivre :

- **PersistentVolume (PV)** : un morceau de stockage réel (disque cloud, NFS…) ;
- **PersistentVolumeClaim (PVC)** : une **demande** de stockage par une application (« 20 Go en lecture-écriture ») ; une **StorageClass** crée dynamiquement le PV correspondant ;
- **StatefulSet** : comme un Deployment, mais avec des pods à **identité stable** (`postgres-0`, `postgres-1`) et un volume **dédié** par pod — pour les bases de données, Kafka, Elasticsearch.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: donnees-modeles
spec:
  accessModes: [ReadWriteOnce]      # monté en écriture par un seul nœud à la fois
  resources:
    requests:
      storage: 20Gi
```

::: tip Faut-il mettre sa base de données dans Kubernetes ?
C'est possible (StatefulSet + opérateurs comme CloudNativePG), mais une base **managée** du cloud (RDS, Cloud SQL) décharge sauvegardes, réplication et mises à jour. Règle courante : applications sans état dans Kubernetes, données critiques dans des services managés, sauf compétence d'exploitation solide.
:::

## 3. Exposer en HTTP : Ingress et Gateway API

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: plateforme
spec:
  ingressClassName: traefik           # le contrôleur installé dans le cluster
  tls:
    - hosts: [ml.exemple.fr]
      secretName: ml-tls              # certificat (souvent géré par cert-manager + Let's Encrypt)
  rules:
    - host: ml.exemple.fr
      http:
        paths:
          - path: /predict
            pathType: Prefix
            backend:
              service: {name: api, port: {number: 80}}
          - path: /
            pathType: Prefix
            backend:
              service: {name: dashboard, port: {number: 80}}
```

Un Ingress n'est qu'une **règle** : il faut un **contrôleur** (NGINX, Traefik, HAProxy, ou celui du cloud) qui la met en œuvre. La **Gateway API** (stable depuis 2023) est son successeur, plus expressif (séparation des rôles infra/application, routage pondéré pour le canary, gRPC). Le contrôleur communautaire *ingress-nginx*, très répandu, a été mis à la retraite en mars 2026 : les nouveaux projets partent sur la Gateway API ou un autre contrôleur maintenu.

## 4. Fiabiliser un pod : sondes et ressources

### 4.1 Les sondes

| Sonde | Question | Si elle échoue |
| --- | --- | --- |
| `startupProbe` | le démarrage est-il terminé ? (chargement d'un gros modèle) | les autres sondes attendent ; après le délai, redémarrage |
| `readinessProbe` | le pod peut-il recevoir du trafic **maintenant** ? | retiré des endpoints du Service (pas redémarré) |
| `livenessProbe` | le processus est-il bloqué ? | conteneur **redémarré** |

```yaml
containers:
  - name: api
    image: ghcr.io/esgi/api-prediction:a1b2c3d
    startupProbe:
      httpGet: {path: /health, port: 8000}
      failureThreshold: 30            # jusqu'à 30 × 10 s = 5 min pour charger le modèle
      periodSeconds: 10
    readinessProbe:
      httpGet: {path: /ready, port: 8000}
      periodSeconds: 5
    livenessProbe:
      httpGet: {path: /health, port: 8000}
      periodSeconds: 20
    resources:
      requests: {cpu: 500m, memory: 1Gi}     # réservé : sert au placement par le scheduler
      limits: {memory: 2Gi}                  # plafond : au-delà, OOMKilled
```

::: warn Piège classique des sondes
Une `livenessProbe` qui vérifie la **base de données** : si la base a un incident, **tous** les pods sont redémarrés en boucle, aggravant la panne. La liveness ne teste que le processus lui-même ; les dépendances relèvent de la readiness (ou de rien du tout).
:::

### 4.2 Requests, limits et classes QoS

- `requests` : ce que le scheduler **réserve** sur un nœud ; un pod n'est placé que là où la somme des requests tient.
- `limits` : plafond. Dépasser la limite **CPU** → le conteneur est **ralenti** (*throttling*) ; dépasser la limite **mémoire** → il est **tué** (`OOMKilled`).
- `500m` = 0,5 cœur (millicœurs) ; `1Gi` = \(2^{30}\) octets, `1G` = \(10^9\).

| Classe QoS | Condition | Évincée en cas de pression mémoire |
| --- | --- | --- |
| `Guaranteed` | requests = limits pour CPU et mémoire, sur tous les conteneurs | en dernier |
| `Burstable` | au moins une request, sans être Guaranteed | ensuite |
| `BestEffort` | aucune request ni limit | en premier |

## 5. Autoscaling horizontal (HPA)

Le **HorizontalPodAutoscaler** ajuste le nombre de réplicas selon une métrique (CPU, mémoire, ou métrique personnalisée comme les requêtes par seconde ou la longueur d'une file) :

\[ \text{réplicas désirés} = \Big\lceil \text{réplicas actuels} \times \frac{\text{valeur actuelle}}{\text{valeur cible}} \Big\rceil \]

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: api}
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: {type: Utilization, averageUtilization: 60}   # 60 % des requests CPU
```

```python
import math

def replicas_desires(actuels, valeur, cible, mini=2, maxi=20, tolerance=0.1):
    ratio = valeur / cible
    if abs(ratio - 1) <= tolerance:          # zone morte : pas de changement pour de petits écarts
        return actuels
    return max(mini, min(maxi, math.ceil(actuels * ratio)))

print(replicas_desires(4, 90, 60))    # 6  : 4 × 1,5
print(replicas_desires(4, 63, 60))    # 4  : écart de 5 %, sous la tolérance
print(replicas_desires(10, 15, 60))   # 3  : 10 × 0,25 = 2,5 arrondi au-dessus
print(replicas_desires(3, 600, 60))   # 20 : plafonné par maxReplicas
```

Le pourcentage d'utilisation est calculé **par rapport aux requests** : sans `requests` CPU, l'HPA ne peut pas fonctionner. La réduction est volontairement lente (fenêtre de stabilisation de 5 minutes par défaut) pour éviter les oscillations. Pour des charges pilotées par une file de messages (Kafka, RabbitMQ), **KEDA** permet de descendre à zéro réplica. Le **Cluster Autoscaler** (ou Karpenter) ajoute ou retire des **nœuds** quand des pods ne trouvent plus de place.

## 6. Organiser : namespaces, RBAC, Helm

- **Namespaces** : cloisons logiques (`dev`, `staging`, `prod`, ou une par équipe), avec quotas de ressources (`ResourceQuota`).
- **RBAC** : `Role` (permissions dans un namespace) + `RoleBinding` (à qui) ; `ClusterRole` pour tout le cluster. Les pods utilisent un **ServiceAccount** dont on limite les droits.
- **Helm** : le gestionnaire de paquets de Kubernetes. Un **chart** est un ensemble de manifestes **paramétrés** par un fichier `values.yaml` ; `helm install` / `upgrade` / `rollback` gèrent des **releases** versionnées. On installe ainsi PostgreSQL, Airflow, Prometheus ou JupyterHub en une commande.

```bash
helm repo add apache-airflow https://airflow.apache.org
helm install airflow apache-airflow/airflow -n airflow --create-namespace -f mes-valeurs.yaml
helm upgrade airflow apache-airflow/airflow -n airflow -f mes-valeurs.yaml
helm rollback airflow 1 -n airflow
```

## 7. Batch et Machine Learning

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: reentrainement
spec:
  schedule: "0 2 * * *"              # chaque nuit à 2 h
  concurrencyPolicy: Forbid          # pas de nouvelle exécution si la précédente tourne encore
  jobTemplate:
    spec:
      backoffLimit: 2                # 2 nouvelles tentatives en cas d'échec
      template:
        spec:
          restartPolicy: Never
          containers:
            - name: train
              image: ghcr.io/esgi/train:a1b2c3d
              resources:
                limits:
                  nvidia.com/gpu: 1  # GPU exposé par le device plugin NVIDIA
```

Un **Job** exécute un traitement **jusqu'à sa fin** (contrairement à un Deployment qui maintient des processus vivants) ; un **CronJob** en crée un selon un horaire. Pour le ML, l'écosystème ajoute : **Kubeflow** (pipelines d'entraînement), **KServe** (service de modèles avec autoscaling à zéro et canary), **Ray** et **Spark on Kubernetes** (calcul distribué). Pour des chaînes de traitements avec dépendances, rejouabilité et suivi, un orchestrateur de workflows comme **Airflow** reste plus adapté qu'un empilement de CronJobs.

::: quiz Quiz 2.1 — Readiness ou liveness ?
Un modèle met 3 minutes à se charger en mémoire au démarrage. Pendant ce temps, Kubernetes tue et redémarre le conteneur en boucle. Que corriger ?

- [ ] Augmenter `replicas`
- [x] Ajouter une `startupProbe` (ou allonger le délai) pour que la liveness n'agisse qu'après le démarrage
- [ ] Supprimer les `requests`
- [ ] Passer le Service en `LoadBalancer`
  > La `livenessProbe` échoue pendant le chargement et déclenche des redémarrages. La `startupProbe` suspend les autres sondes jusqu'à la fin du démarrage ; la `readinessProbe` empêche ensuite d'envoyer du trafic avant que le modèle soit prêt.
:::

::: quiz Quiz 2.2 — Le calcul de l'HPA
Un Deployment a 6 réplicas, une cible CPU de 50 % et une utilisation moyenne mesurée de 20 %. Combien de réplicas l'HPA demande-t-il (min 2, max 10) ?

- [ ] 2
- [x] 3
- [ ] 6
- [ ] 15
  > \(\lceil 6 \times 20/50\rceil = \lceil 2{,}4\rceil = 3\). La réduction sera appliquée après la fenêtre de stabilisation (5 minutes par défaut), pour éviter de supprimer des pods lors d'un creux passager.
:::

::: exo Exercice 1 — Rendre un déploiement robuste
Le Deployment suivant tombe régulièrement en `OOMKilled` et reçoit du trafic avant d'être prêt. Ajoute ce qui manque (le service écoute sur 8000, expose `/health` et `/ready`, consomme 1,2 Go en régime normal).

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: {app: api}
  template:
    metadata:
      labels: {app: api}
    spec:
      containers:
        - name: api
          image: ghcr.io/esgi/api-prediction:a1b2c3d
```

?? Voir la solution
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: {app: api}
  template:
    metadata:
      labels: {app: api}
    spec:
      containers:
        - name: api
          image: ghcr.io/esgi/api-prediction:a1b2c3d
          ports:
            - containerPort: 8000
          resources:
            requests: {cpu: 500m, memory: 1536Mi}   # ≥ la consommation normale (1,2 Go) avec marge
            limits: {memory: 2Gi}
          readinessProbe:
            httpGet: {path: /ready, port: 8000}
            periodSeconds: 5
          livenessProbe:
            httpGet: {path: /health, port: 8000}
            initialDelaySeconds: 30
            periodSeconds: 20
```

Sans `requests` mémoire, le scheduler peut placer le pod sur un nœud déjà saturé, et le pod est en classe `BestEffort`, premier évincé. La limite fixe un plafond explicite ; on la place au-dessus du pic normal. La `readinessProbe` empêche le Service d'envoyer du trafic avant que l'application ne soit prête.
:::

::: exo Exercice 2 — Choisir l'objet Kubernetes
Pour chaque besoin, quel objet utiliser ?
1. Une API sans état, 3 copies, mises à jour sans coupure.
2. Un cluster PostgreSQL à 3 nœuds, chacun avec son disque.
3. Un script de nettoyage des données lancé chaque nuit.
4. Un agent de collecte de logs sur **chaque** nœud du cluster.
5. Une URL publique `https://api.exemple.fr` vers deux services selon le chemin.
6. Un paramètre `SEUIL=0.4` modifiable sans reconstruire l'image.
?? Voir la solution
1. **Deployment** + **Service**. 2. **StatefulSet** (identité et volume stables), idéalement via un opérateur. 3. **CronJob**. 4. **DaemonSet** (un pod par nœud, automatiquement sur les nouveaux nœuds). 5. **Ingress** (ou HTTPRoute de la Gateway API) avec TLS. 6. **ConfigMap** injectée en variable d'environnement (un redémarrage des pods est nécessaire pour que la nouvelle valeur soit lue : `kubectl rollout restart deploy/api`).
:::

::: culture Repères
- **Helm** (2016, Deis puis CNCF) est le gestionnaire de paquets de l'écosystème ; sa version 3 (2019) a supprimé le composant serveur Tiller, et la version 4 est sortie fin 2025.
- L'**HPA** existe depuis Kubernetes 1.1 (2015) ; l'API `autoscaling/v2` (métriques multiples et personnalisées) est stable depuis la 1.23.
- Les **opérateurs** (CoreOS, 2016) encodent l'expertise d'un administrateur dans un contrôleur : sauvegardes, bascules et mises à jour de bases de données automatisées.

Ressources : [Kubernetes — configuration](https://kubernetes.io/docs/concepts/configuration/), [HPA — algorithme officiel](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/), [Gateway API](https://gateway-api.sigs.k8s.io/), [Helm](https://helm.sh/docs/), [KServe](https://kserve.github.io/website/).
:::

## Synthèse

| Besoin | Objet / mécanisme |
| --- | --- |
| Configuration | ConfigMap (clair), Secret (base64, protéger !) |
| Données persistantes | PVC + StorageClass, StatefulSet |
| Entrée HTTP(S) | Ingress / Gateway API + contrôleur + TLS |
| Santé | startup, readiness (trafic), liveness (redémarrage) |
| Placement et stabilité | requests, limits, classes QoS |
| Élasticité | HPA : \(\lceil n \times \text{actuel}/\text{cible}\rceil\) ; Cluster Autoscaler pour les nœuds |
| Empaquetage | Helm (charts, values, releases) |
| Batch / ML | Job, CronJob, GPU `nvidia.com/gpu`, KServe, Kubeflow |

## 🔗 Voir aussi

- **Matière** : [[Cours/kubernetes/Index Kubernetes|Index Kubernetes]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/kubernetes/md/0-architecture-pods-deployments|Architecture, pods, déploiements et services]]
- **Liens** : [[Cours/cicd/Index CI-CD|CI/CD]] · [[Cours/cloud/Index Cloud|Cloud computing]] · [[Cours/airflow/Index Airflow|Airflow]]
