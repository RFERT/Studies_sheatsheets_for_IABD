---
title: Kubernetes — architecture, pods, déploiements et services
subtitle: Passer de « je lance un conteneur » à « je déclare l'état voulu de mon application et le cluster le maintient ».
domains: DATA, IA, BIG DATA
tags: Kubernetes, orchestration, cluster, control plane, etcd, kubelet, pod, ReplicaSet, Deployment, rolling update, Service, label, selector, kubectl
niveau: Intermédiaire
duree: 75 min
objectifs: Expliquer pourquoi un orchestrateur est nécessaire ; décrire l'architecture d'un cluster et la boucle de réconciliation ; écrire les manifestes d'un Pod, d'un Deployment et d'un Service ; mettre à jour et revenir en arrière ; exposer une application ; utiliser kubectl pour inspecter et déboguer.
---

::: goal Prérequis
- **Docker** : image, conteneur, registre, ports, variables d'environnement (cours Docker, modules 1 et 2).
- **Réseaux** : adresse IP, port, DNS (cours Réseaux informatiques).
- **Linux** : ligne de commande. **YAML** : syntaxe de base (vue dans le cours CI/CD).
:::

## 1. Pourquoi un orchestrateur ?

Docker Compose lance quelques conteneurs sur **une** machine. En production, il faut répondre à d'autres questions : sur **quelle** machine placer chaque conteneur ? Que faire quand une machine tombe ? Comment passer de 3 à 30 copies pendant un pic ? Comment mettre à jour sans coupure ? Comment les conteneurs se trouvent-ils entre eux alors que leurs adresses changent ?

Un **orchestrateur** gère un **cluster** de machines comme une seule ressource de calcul. Kubernetes (« K8s », 8 lettres entre le K et le s) est devenu le standard : il est proposé par tous les clouds (EKS, AKS, GKE) et sert de socle aux plateformes data et ML (Spark sur Kubernetes, Kubeflow, KServe, Airflow avec le `KubernetesExecutor`).

::: def Le modèle déclaratif
On ne dit pas à Kubernetes **quoi faire** (« lance 3 conteneurs ») mais **ce qu'on veut obtenir** (« il doit exister 3 réplicas de cette image »). Des **contrôleurs** comparent en permanence l'**état observé** à l'**état désiré** et agissent pour réduire l'écart : c'est la **boucle de réconciliation**. Si un conteneur meurt, l'état observé tombe à 2, le contrôleur en recrée un — sans intervention humaine.
:::

## 2. L'architecture d'un cluster

```text
                 ┌──────────────── Control plane ────────────────┐
 kubectl ──────► │ kube-apiserver ◄──► etcd (état du cluster)     │
                 │      ▲    ▲                                    │
                 │      │    └── kube-scheduler (place les pods)  │
                 │      └─────── controller-manager (boucles)     │
                 └──────────────────────┬─────────────────────────┘
                                        │
          ┌─────────────────────────────┼─────────────────────────────┐
     ┌────▼─────┐                  ┌────▼─────┐                  ┌────▼─────┐
     │  Nœud 1  │                  │  Nœud 2  │                  │  Nœud 3  │
     │ kubelet  │                  │ kubelet  │                  │ kubelet  │
     │ kube-proxy│                 │ kube-proxy│                 │ kube-proxy│
     │ containerd│                 │ containerd│                 │ containerd│
     │ [pod][pod]│                 │ [pod]     │                 │ [pod][pod]│
     └──────────┘                  └──────────┘                  └──────────┘
```

| Composant | Rôle |
| --- | --- |
| **kube-apiserver** | point d'entrée unique (API REST) ; tout passe par lui, y compris `kubectl` |
| **etcd** | base clé-valeur distribuée (consensus Raft) qui stocke l'état désiré et observé |
| **kube-scheduler** | choisit un nœud pour chaque nouveau pod (ressources disponibles, contraintes) |
| **controller-manager** | exécute les contrôleurs (Deployment, ReplicaSet, Node…) |
| **kubelet** | agent sur chaque nœud : démarre les conteneurs des pods qui lui sont assignés, rapporte leur état |
| **kube-proxy** | programme les règles réseau qui implémentent les Services |
| **runtime** | containerd ou CRI-O exécute réellement les conteneurs (images OCI, compatibles Docker) |

## 3. Le Pod, unité de base

Un **pod** est un groupe d'un ou plusieurs conteneurs qui partagent la **même adresse IP**, les mêmes volumes, et qui sont toujours placés **ensemble** sur le même nœud. Dans 90 % des cas : un pod = un conteneur. Plusieurs conteneurs dans un pod se justifient pour des **sidecars** étroitement liés (un proxy, un collecteur de logs).

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: api-demo
  labels:
    app: api            # étiquette : c'est par elle que les autres objets trouvent ce pod
spec:
  containers:
    - name: api
      image: ghcr.io/esgi/api-prediction:a1b2c3d
      ports:
        - containerPort: 8000
      env:
        - name: LOG_LEVEL
          value: info
```

::: warn On ne crée (presque) jamais un pod à la main
Un pod est **éphémère** : s'il meurt ou si son nœud tombe, rien ne le recrée. On décrit plutôt un **Deployment**, qui gère des pods identiques et les remplace. Les pods créés directement servent au débogage.
:::

## 4. Deployment et ReplicaSet

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api                 # le Deployment gère les pods portant ce label…
  template:                    # … et voici le modèle de ces pods
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: ghcr.io/esgi/api-prediction:a1b2c3d
          ports:
            - containerPort: 8000
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0        # ne jamais descendre sous 3 pods prêts
      maxSurge: 1              # au plus 1 pod en plus pendant la mise à jour
```

Le Deployment crée un **ReplicaSet** (qui maintient exactement `replicas` pods). À chaque changement du `template` (nouvelle image), il crée un **nouveau** ReplicaSet et transfère progressivement les pods de l'ancien vers le nouveau : c'est la mise à jour **progressive** (*rolling update*). L'ancien ReplicaSet est conservé (à 0 réplica) pour permettre le **retour arrière**.

```bash
kubectl apply -f deployment.yaml                 # créer ou mettre à jour (déclaratif)
kubectl get deploy,rs,pods -l app=api            # voir les objets portant le label
kubectl set image deploy/api api=ghcr.io/esgi/api-prediction:d4e5f6a
kubectl rollout status deploy/api                # suivre la mise à jour
kubectl rollout history deploy/api
kubectl rollout undo deploy/api                  # revenir à la version précédente
kubectl scale deploy/api --replicas=5
```

::: tip `apply` plutôt que `create`
`kubectl apply -f` est **idempotent** : il crée l'objet s'il n'existe pas, le met à jour sinon. Les manifestes YAML vivent dans Git, et le cluster est mis à jour depuis Git — c'est l'approche **GitOps** (Argo CD, Flux), qui applique automatiquement l'état du dépôt au cluster.
:::

## 5. Services : une adresse stable pour des pods éphémères

Les pods naissent et meurent, leurs IP changent. Un **Service** fournit une adresse **stable** (une IP virtuelle et un nom DNS) et **répartit la charge** entre tous les pods qui correspondent à son **sélecteur** de labels.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  type: ClusterIP              # accessible seulement depuis l'intérieur du cluster
  selector:
    app: api                   # tous les pods prêts avec ce label reçoivent le trafic
  ports:
    - port: 80                 # port du Service
      targetPort: 8000         # port du conteneur
```

Depuis n'importe quel pod du même namespace, l'API est joignable à `http://api` (nom DNS complet : `api.<namespace>.svc.cluster.local`).

| Type | Accessible depuis | Usage |
| --- | --- | --- |
| `ClusterIP` (défaut) | l'intérieur du cluster | communication entre services (API → base de données) |
| `NodePort` | `IP_d'un_nœud:30000-32767` | tests, clusters sur machines physiques |
| `LoadBalancer` | une IP publique fournie par le cloud | exposer un service directement |
| `ExternalName` | — | alias DNS vers un service externe |

Pour exposer **plusieurs** services HTTP derrière **une seule** entrée (routage par nom d'hôte ou par chemin, TLS), on utilise un **Ingress** ou la **Gateway API** (module suivant).

::: def Labels et sélecteurs : la colle de Kubernetes
Les objets ne se référencent presque jamais par leur nom, mais par **labels**. Un Service ne « connaît » pas le Deployment : il sélectionne les pods `app=api`, d'où qu'ils viennent. Ce couplage lâche permet par exemple un déploiement **canary** : un second Deployment `api-canary` avec 1 réplica portant aussi `app=api` reçoit automatiquement une part du trafic (ici 1/4 avec 3 + 1 pods).
:::

## 6. Déboguer avec kubectl

```bash
kubectl get pods -o wide                      # état, redémarrages, nœud, IP
kubectl describe pod api-7c9f8-xk2lp          # événements : image introuvable, ressources insuffisantes…
kubectl logs api-7c9f8-xk2lp --previous       # logs du conteneur AVANT son dernier crash
kubectl exec -it api-7c9f8-xk2lp -- sh        # ouvrir un shell dans le conteneur
kubectl port-forward svc/api 8080:80          # tester le Service depuis son poste : http://localhost:8080
kubectl get events --sort-by=.metadata.creationTimestamp
```

| Statut | Cause fréquente | Où regarder |
| --- | --- | --- |
| `Pending` | aucun nœud n'a assez de CPU/mémoire, ou volume non disponible | `describe pod` → Events |
| `ImagePullBackOff` | nom ou tag d'image faux, registre privé sans identifiants | `describe pod` |
| `CrashLoopBackOff` | le conteneur démarre puis plante en boucle | `logs --previous` |
| `Running` mais pas de trafic | sonde de disponibilité en échec, labels qui ne correspondent pas au sélecteur | `get endpoints api`, `describe pod` |
| `OOMKilled` | dépassement de la limite mémoire | `describe pod` (Last State) |

::: quiz Quiz 1.1 — Qui recrée le pod ?
Un nœud tombe en panne. Il hébergeait un pod du Deployment `api` (3 réplicas). Que se passe-t-il ?

- [ ] Rien : il faut relancer le pod à la main
- [ ] Le kubelet du nœud en panne le redémarre
- [x] Le contrôleur du ReplicaSet constate 2 pods sur 3 et en crée un nouveau, que le scheduler place sur un nœud sain
- [ ] Le Service crée un nouveau pod
  > C'est la boucle de réconciliation : l'état observé (2) diffère de l'état désiré (3). Le kubelet du nœud mort ne peut plus rien faire ; le Service, lui, se contente d'arrêter d'envoyer du trafic aux pods qui ne sont plus prêts.
:::

::: quiz Quiz 1.2 — Trafic absent
Le Deployment `api` a 3 pods `Running`, mais le Service `api` ne répond pas et `kubectl get endpoints api` est vide. Cause la plus probable ?

- [ ] L'image est trop grosse
- [x] Le sélecteur du Service ne correspond pas aux labels des pods (ex. `app: api` contre `app: API`)
- [ ] Il faut un Service de type LoadBalancer
- [ ] etcd est en panne
  > Les endpoints d'un Service sont les pods **prêts** qui correspondent à son sélecteur. Une faute de frappe dans un label, ou une sonde `readinessProbe` en échec, vide la liste. Les labels sont sensibles à la casse.
:::

::: exo Exercice 1 — Écrire les manifestes
Écris un Deployment `modele` (2 réplicas, image `registry.exemple.fr/scoring:1.4.0`, port 8080, variable `MODEL_PATH=/models/v14`) et un Service `ClusterIP` nommé `scoring` qui l'expose sur le port 80. Comment une autre application du cluster l'appelle-t-elle ?
?? Voir la solution
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: modele
spec:
  replicas: 2
  selector:
    matchLabels:
      app: scoring
  template:
    metadata:
      labels:
        app: scoring
    spec:
      containers:
        - name: scoring
          image: registry.exemple.fr/scoring:1.4.0
          ports:
            - containerPort: 8080
          env:
            - name: MODEL_PATH
              value: /models/v14
---
apiVersion: v1
kind: Service
metadata:
  name: scoring
spec:
  selector:
    app: scoring
  ports:
    - port: 80
      targetPort: 8080
```

Le `---` sépare deux documents YAML dans un même fichier. Une application du même namespace appelle `http://scoring/…` (port 80 par défaut) ; depuis un autre namespace : `http://scoring.<namespace>.svc.cluster.local`. Points de contrôle : `selector.matchLabels` = labels du `template` = `selector` du Service ; `targetPort` = `containerPort`.
:::

::: exo Exercice 2 — Diagnostiquer
Après `kubectl set image deploy/api api=ghcr.io/esgi/api:v2`, `kubectl rollout status` reste bloqué. `kubectl get pods` montre 3 anciens pods `Running` et 1 nouveau en `ImagePullBackOff`. Explique pourquoi le service n'est pas coupé, et comment corriger.
?? Voir la solution
Avec `maxUnavailable: 0` et `maxSurge: 1`, Kubernetes crée **un** nouveau pod en plus des 3 anciens et n'en supprime aucun tant que le nouveau n'est pas **prêt**. Le nouveau ne démarre jamais (image introuvable : tag `v2` inexistant, faute de frappe, ou registre privé sans `imagePullSecrets`), donc la mise à jour est bloquée **sans coupure** : c'est exactement le but de la mise à jour progressive. Correction : `kubectl describe pod <nouveau>` pour lire le message exact, puis soit corriger le tag (`kubectl set image …:v2.0.0`), soit annuler (`kubectl rollout undo deploy/api`). Un `progressDeadlineSeconds` (600 s par défaut) fait passer le déploiement en échec visible.
:::

::: culture Une brève histoire de Kubernetes
- Google exploite depuis le milieu des années 2000 un orchestrateur interne, **Borg** (décrit publiquement en 2015), puis **Omega**. **Kubernetes** (« timonier » en grec) en est la réécriture open source, annoncée en juin 2014 par Joe Beda, Brendan Burns et Craig McLuckie ; la version 1.0 sort en juillet 2015 et est confiée à la toute nouvelle **CNCF** (Cloud Native Computing Foundation).
- Docker Swarm et Apache Mesos ont été ses concurrents ; Kubernetes s'est imposé vers 2017-2018. Depuis la version 1.24 (2022), Kubernetes n'utilise plus Docker Engine comme runtime (retrait de « dockershim ») mais containerd ou CRI-O ; les images construites avec Docker restent parfaitement compatibles (standard OCI).
- Une nouvelle version mineure sort environ tous les 4 mois.

Ressources : [Documentation officielle Kubernetes](https://kubernetes.io/docs/home/), [Tutoriel interactif officiel](https://kubernetes.io/docs/tutorials/kubernetes-basics/), [kind (Kubernetes dans Docker, pour tester en local)](https://kind.sigs.k8s.io/), [Article Borg (Google, 2015)](https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/).
:::

## Synthèse

| Objet | Rôle | À retenir |
| --- | --- | --- |
| Pod | un ou plusieurs conteneurs, une IP | éphémère, rarement créé à la main |
| ReplicaSet | maintient N pods identiques | géré par le Deployment |
| Deployment | versions, mise à jour progressive, rollback | `apply`, `rollout status/undo` |
| Service | adresse stable + répartition de charge | sélectionne les pods **par labels** |
| Control plane | API server, etcd, scheduler, contrôleurs | boucle de réconciliation |

## 🔗 Voir aussi

- **Matière** : [[Cours/kubernetes/Index Kubernetes|Index Kubernetes]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/kubernetes/md/1-configuration-reseau-scaling|Configuration, stockage, ressources, autoscaling et Helm]]
- **Prérequis** : [[Cours/docker/md/0-conteneurs-images|Docker — conteneurs et images]] · [[Cours/reseaux/Index Réseaux|Réseaux]]
