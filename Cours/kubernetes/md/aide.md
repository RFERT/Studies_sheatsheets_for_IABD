---
title: Antisèche Kubernetes
subtitle: Architecture, Pod, Deployment, Service, kubectl, ConfigMap et Secret, stockage, Ingress, sondes, ressources, HPA, Helm et charges ML — l'essentiel sur une page.
domains: BIG DATA, IA
tags: Kubernetes, K8s, cluster, control plane, etcd, scheduler, kubelet, pod, Deployment, ReplicaSet, Service, labels, kubectl, ConfigMap, Secret, PVC, StatefulSet, Ingress, Gateway API, sondes, requests, limits, QoS, HPA, namespace, RBAC, Helm, Job, CronJob, GPU
niveau: Révision express
---

Fiche de révision des deux modules : les objets de base, puis configuration, réseau, fiabilité et passage à l'échelle.

## Architecture

- **Control plane** : API server (porte d'entrée), **etcd** (état désiré), **scheduler** (place les pods), contrôleurs (boucles de **réconciliation** : état réel → état désiré).
- **Nœuds** : kubelet (lance les pods), runtime de conteneurs, kube-proxy (réseau des Services).
- On **déclare** l'état voulu (YAML), Kubernetes converge.

## Les objets de base

| Objet | Rôle | À retenir |
| --- | --- | --- |
| **Pod** | un ou plusieurs conteneurs, une IP | éphémère, rarement créé à la main |
| **ReplicaSet** | maintient N pods identiques | géré par le Deployment |
| **Deployment** | versions, mise à jour progressive, rollback | `rollout status / undo` |
| **Service** | adresse stable + répartition de charge | sélectionne les pods **par labels** |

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
          image: registre/api:1.4.2
          ports: [{containerPort: 8000}]
          resources:
            requests: {cpu: 250m, memory: 256Mi}
            limits: {memory: 512Mi}
          readinessProbe:
            httpGet: {path: /health, port: 8000}
---
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector: {app: api}
  ports: [{port: 80, targetPort: 8000}]
```

## kubectl

```bash
kubectl apply -f k8s/ ; kubectl get pods -o wide
kubectl describe pod <pod>        # événements : ImagePullBackOff, OOMKilled, Pending…
kubectl logs -f <pod> --previous  # journaux (du conteneur précédent après un crash)
kubectl exec -it <pod> -- sh
kubectl rollout status deploy/api ; kubectl rollout undo deploy/api
kubectl port-forward svc/api 8080:80
```

## Configuration et stockage

- **ConfigMap** (en clair) et **Secret** (simplement **encodé en base64**, pas chiffré : activer le chiffrement d'etcd, RBAC strict).
- Persistance : **PVC** + StorageClass ; **StatefulSet** pour les bases (identités et volumes stables).

## Exposer et fiabiliser

- HTTP(S) entrant : **Ingress** ou **Gateway API** + un contrôleur + TLS.
- Sondes : **startup** (démarrage lent), **readiness** (reçoit du trafic ?), **liveness** (redémarrer ?).
- **requests** = réservé pour le placement ; **limits** = plafond (mémoire dépassée → `OOMKilled`). Classes QoS : Guaranteed, Burstable, BestEffort.

## HPA

\[ n_{\text{voulu}} = \left\lceil n_{\text{actuel}} \times \frac{\text{métrique actuelle}}{\text{cible}} \right\rceil \]

```python
import math
def hpa(replicas, actuel, cible):
    return math.ceil(replicas * actuel / cible)
print(hpa(4, 90, 60), hpa(6, 20, 60))   # 4 pods à 90 % CPU pour une cible de 60 % → 6 ; 6 à 20 % → 2
```

Le **Cluster Autoscaler** ajoute ou retire des **nœuds**.

## Organiser et ML

- **Namespaces** (isolation logique), **RBAC** (qui peut faire quoi), **Helm** (charts paramétrés par `values.yaml`, releases versionnées).
- **Job** (tâche finie), **CronJob** (planifiée), GPU via `resources.limits: {nvidia.com/gpu: 1}`, KServe (servir des modèles), Kubeflow (pipelines ML).

::: quiz Auto-test — sondes
Un pod démarre mais charge un modèle de 2 Go pendant 40 s. Que faut-il pour qu'il ne reçoive pas de trafic trop tôt ?
- [ ] une liveness probe
- [x] une readiness probe (et éventuellement une startup probe)
- [ ] un HPA
> La readiness probe retire le pod des endpoints du Service tant qu'il n'est pas prêt ; une liveness trop stricte le tuerait en boucle.
:::

::: culture Ressources
- [Documentation Kubernetes](https://kubernetes.io/docs/) · [Aide-mémoire kubectl](https://kubernetes.io/docs/reference/kubectl/quick-reference/) · [Helm](https://helm.sh/docs/) · [Gateway API](https://gateway-api.sigs.k8s.io/)
:::
