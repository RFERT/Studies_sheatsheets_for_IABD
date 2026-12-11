---
title: GPU — VRAM, Tensor Cores, précisions, NPU et CUDA
subtitle: Pourquoi la bande passante mémoire limite les LLM, ce que font les Tensor Cores avec FP16, BF16 et FP8, la place des NPU et TPU, et comment utiliser et surveiller un GPU avec PyTorch.
domains: DATA, IA
tags: GPU, VRAM, GDDR, HBM, bande passante, intensité arithmétique, modèle roofline, limité par la mémoire, limité par le calcul, TFLOPS, Tensor Cores, FP32, TF32, FP16, BF16, FP8, INT8, quantification, précision mixte, iGPU, GPU dédié, NPU, TOPS, TPU, CUDA, cuDNN, NCCL, ROCm, Metal, PyTorch, nvidia-smi
niveau: Intermédiaire
duree: 80 min
objectifs: Estimer la VRAM nécessaire pour l'inférence et l'entraînement d'un modèle ; utiliser le modèle roofline pour savoir si un calcul est limité par la mémoire ou par le calcul ; expliquer les Tensor Cores et les formats FP32, TF32, FP16, BF16, FP8, INT8 et la précision mixte ; comparer GPU intégré, GPU dédié, NPU et TPU ; utiliser un GPU avec PyTorch et le surveiller avec nvidia-smi.
---

::: goal Prérequis
- [[Cours/gpu/md/0-pipeline-architecture|Module 1]] : architecture des GPU.
- [[Cours/architecture-ordinateurs/md/0-transistors-portes-nombres|IEEE 754]] et [[Cours/memoire-vive/Index Mémoire vive|HBM]].
:::

## 1. La VRAM : capacité et bande passante

La **VRAM** (mémoire vidéo) est la mémoire propre du GPU : GDDR6/GDDR7 sur les cartes grand public, **HBM** sur les accélérateurs de datacenter. Deux chiffres comptent :

| Grandeur | Détermine | Ordres de grandeur |
| --- | --- | --- |
| **capacité** (Go) | **si** le modèle et ses données tiennent | 8 à 32 Go (grand public), 80 à plus de 180 Go (datacenter) |
| **bande passante** (To/s) | **à quelle vitesse** on relit les poids et les activations | ≈ 0,3 à 1,8 To/s (GDDR), ≈ 3 à 8 To/s (HBM) |

### Combien de VRAM pour un modèle ?

```python
def memoire_inference_go(params_milliards, octets_par_param, marge=1.2):
    """Poids + ~20 % pour le cache KV, les activations et le contexte (ordre de grandeur)."""
    return params_milliards * octets_par_param * marge

def memoire_entrainement_go(params_milliards):
    """Adam en précision mixte : poids FP16 (2) + gradients FP16 (2) + copie FP32 (4) + 2 moments FP32 (8) = 16 octets/param,
    hors activations (qui dépendent de la taille de lot et de la longueur des séquences)."""
    return params_milliards * 16

for nom, p in [("7 milliards", 7), ("13 milliards", 13), ("70 milliards", 70)]:
    print(f"{nom:13} inférence : BF16 {memoire_inference_go(p, 2):5.0f} Go | INT8 {memoire_inference_go(p, 1):4.0f} Go | "
          f"4 bits {memoire_inference_go(p, 0.5):4.0f} Go | entraînement complet ≥ {memoire_entrainement_go(p):5.0f} Go")
```

Un modèle de 7 milliards de paramètres tient donc en inférence sur une carte de 16 à 24 Go en BF16, ou sur une carte de 8 Go une fois **quantifié** en 4 bits, mais son **entraînement complet** demande plus de 100 Go : on utilise alors plusieurs GPU, ou des techniques comme **LoRA** (on n'entraîne qu'une petite fraction des paramètres) et la quantification de l'optimiseur.

### Le modèle roofline : limité par la mémoire ou par le calcul ?

L'**intensité arithmétique** d'un calcul est le nombre d'opérations effectuées par octet lu en mémoire :

\[ I = \frac{\text{FLOP}}{\text{octets transférés}} \]

Un GPU a une puissance de calcul maximale \(P\) (FLOP/s) et une bande passante \(B\) (octets/s). La performance atteignable est :

\[ \text{performance} = \min(P,\; I \times B) \]

En dessous du **point d'équilibre** \(I^* = P / B\), le calcul est **limité par la mémoire** : les unités attendent les données.

```python
def roofline(intensite, tflops, to_s):
    return min(tflops, intensite * to_s)                # en TFLOP/s ; I en FLOP/octet, B en To/s

gpu = {"carte grand public (82 TFLOPS FP16, 1 To/s)": (82, 1.0),
       "accélérateur HBM (990 TFLOPS BF16, 3,35 To/s)": (990, 3.35)}

n = 4096
calculs = {
    "génération d'un jeton (matrice × vecteur)": 1.0,          # ≈ 2 FLOP par paramètre, 2 octets par paramètre
    "addition élément par élément FP16": 1 / 6,                # 1 FLOP pour 3 valeurs de 2 octets
    f"produit matriciel {n}×{n} FP16": 2 * n**3 / (3 * n * n * 2),
}
for nom_gpu, (p, b) in gpu.items():
    print(f"{nom_gpu} — point d'équilibre ≈ {p / b:.0f} FLOP/octet")
    for nom, i in calculs.items():
        perf = roofline(i, p, b)
        print(f"   {nom:42} I = {i:7.1f} → {perf:6.1f} TFLOP/s ({'mémoire' if perf < p else 'calcul'})")
```

Le produit matriciel de grande taille est **limité par le calcul** (on exploite les Tensor Cores) ; la **génération de texte** jeton par jeton, avec une intensité d'environ 1, est **limitée par la mémoire** : le GPU n'utilise qu'une infime fraction de sa puissance. D'où les techniques qui augmentent l'intensité : **traiter plusieurs requêtes par lot** (*batching*, les poids lus une fois servent à plusieurs utilisateurs), **quantifier** (moins d'octets par paramètre), le **décodage spéculatif**, et les noyaux fusionnés (FlashAttention).

## 2. Tensor Cores et formats numériques

Les **Tensor Cores** (NVIDIA, depuis 2017 ; « Matrix Cores » chez AMD, « XMX » chez Intel) calculent en une instruction un petit **produit matriciel avec accumulation** (\(D = A \times B + C\) sur des tuiles de quelques dizaines d'éléments), en précision réduite. Ils offrent un débit de calcul **8 à 16 fois** supérieur aux unités FP32 classiques.

| Format | Bits (signe/exposant/mantisse) | Plage | Usage |
| --- | --- | --- | --- |
| **FP32** | 1 / 8 / 23 | ≈ \(10^{\pm 38}\) | référence, accumulations |
| **TF32** (NVIDIA) | 1 / 8 / 10 (stocké sur 32 bits) | comme FP32 | calculs FP32 accélérés par les Tensor Cores, transparents |
| **FP16** | 1 / 5 / 10 | max ≈ 65 504 | inférence, entraînement avec mise à l'échelle de la perte |
| **BF16** | 1 / 8 / 7 | comme FP32 | **standard de l'entraînement** actuel : pas de débordement, précision suffisante |
| **FP8** (E4M3, E5M2) | 8 bits | réduite | entraînement et inférence sur les GPU récents (depuis 2022) |
| **INT8, INT4, FP4** | 8, 4 bits | entiers ou très réduite | inférence **quantifiée** |

```python
import numpy as np

print(np.float16(70_000), np.float32(70_000))          # inf 70000.0 : FP16 déborde au-delà de 65 504
print(np.float16(1e-8))                                 # 0.0 : les très petits gradients disparaissent (sous-dépassement)
print(np.float16(2048) + np.float16(1))                 # 2048.0 : FP16 n'a que ≈ 3 chiffres significatifs
print(np.float32(np.float16(0.1)) - np.float32(0.1))    # erreur d'arrondi ≈ 2e-5
```

La **précision mixte** combine le meilleur des deux mondes : les produits matriciels en FP16/BF16 (rapides, deux fois moins de mémoire), les **accumulations** et la copie maîtresse des poids en FP32 (précises). En FP16, on multiplie la perte par un facteur (*loss scaling*) pour éviter que les petits gradients ne tombent à zéro ; le BF16, qui a la même plage que le FP32, n'en a pas besoin. Avec PyTorch, quelques lignes suffisent (`torch.autocast`, section 4).

## 3. GPU intégré, GPU dédié, NPU, TPU

| Accélérateur | Mémoire | Points forts | Limites |
| --- | --- | --- | --- |
| **GPU intégré** (iGPU, dans le processeur) | partage la RAM du système | économe, suffisant pour l'affichage, la vidéo, les petits modèles ; très performant en mémoire unifiée (puces Apple M) | puissance et débit limités sur PC classique |
| **GPU dédié** (carte graphique) | VRAM propre (GDDR) | puissance de calcul et débit élevés ; écosystème CUDA | consommation (200 à 575 W), coût, VRAM limitée sur les cartes grand public |
| **GPU de datacenter** (H100, H200, B200, MI300…) | HBM (80 à 192 Go et plus) | entraînement à grande échelle, liaisons rapides entre GPU (NVLink) | très coûteux, refroidissement liquide fréquent |
| **NPU** (*Neural Processing Unit*) | partage la RAM | **très économe** pour l'inférence de modèles modestes en continu (flou d'arrière-plan, transcription, assistants locaux) ; dans les téléphones et les PC « IA » (40 TOPS et plus) | programmation moins ouverte, surtout INT8/FP16, peu adapté à l'entraînement |
| **TPU** (Google) | HBM | conçu pour les produits matriciels massifs ; grappes de milliers de puces dans Google Cloud | disponible uniquement via Google Cloud ; écosystème JAX/TensorFlow (et PyTorch/XLA) |

Les **TOPS** (*Tera Operations Per Second*) annoncés pour les NPU sont généralement des opérations **INT8** : ils ne se comparent pas directement aux TFLOPS FP16 ou BF16 des GPU.

## 4. CUDA, PyTorch et la surveillance

**CUDA** est la plate-forme de calcul de NVIDIA : un langage (extension de C++), un compilateur et surtout des **bibliothèques** optimisées (**cuBLAS** pour l'algèbre linéaire, **cuDNN** pour les réseaux de neurones, **NCCL** pour la communication entre GPU). Cet écosystème, construit depuis 2007, explique la domination de NVIDIA. Les alternatives : **ROCm/HIP** (AMD), **Metal/MPS** (Apple), **oneAPI/SYCL** (Intel), et des langages comme **Triton** (OpenAI) qui génèrent des noyaux pour plusieurs fabricants.

```python
import contextlib
import torch

peripherique = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
print("calcul sur :", peripherique)

modele = torch.nn.Sequential(torch.nn.Linear(512, 1024), torch.nn.ReLU(), torch.nn.Linear(1024, 10)).to(peripherique)
optimiseur = torch.optim.AdamW(modele.parameters(), lr=1e-3)
x = torch.randn(256, 512, device=peripherique)        # créer les données DIRECTEMENT sur le GPU
y = torch.randint(0, 10, (256,), device=peripherique)

# Précision mixte BF16 sur GPU NVIDIA ; ailleurs, on reste en FP32 dans cet exemple
precision_mixte = (torch.autocast(device_type="cuda", dtype=torch.bfloat16)
                   if peripherique == "cuda" else contextlib.nullcontext())

for etape in range(3):
    with precision_mixte:
        perte = torch.nn.functional.cross_entropy(modele(x), y)   # produits matriciels en BF16 sur GPU
    optimiseur.zero_grad()
    perte.backward()
    optimiseur.step()                                  # poids et moments restent en FP32
    print(f"étape {etape} : perte = {perte.item():.3f}")   # .item() synchronise : à éviter à chaque étape en vrai
```

| Bonne pratique | Pourquoi |
| --- | --- |
| déplacer modèle et données **une fois** sur le GPU (`.to(device)`), éviter les allers-retours | chaque transfert passe par le PCIe |
| éviter `.item()`, `.cpu()`, `print(tenseur)` dans la boucle | ils **synchronisent** le CPU et le GPU (le GPU travaille de façon asynchrone) |
| `DataLoader(num_workers=…, pin_memory=True)` | préparer les lots en parallèle sur le CPU pendant que le GPU calcule |
| précision mixte (`torch.autocast`), `torch.compile` | débit et mémoire |
| lots aussi grands que la VRAM le permet | meilleure intensité arithmétique |

Pour **surveiller** un GPU NVIDIA :

```bash
nvidia-smi                        # modèle, pilote, version CUDA, température, consommation, mémoire, processus
nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw --format=csv -l 2
nvtop                             # vue interactive façon « htop » (Linux)
```

Une **utilisation GPU** qui oscille entre 0 et 100 % pendant l'entraînement révèle presque toujours un **goulot côté CPU** (chargement et prétraitement des données trop lents) : le GPU attend les lots. Une **mémoire** pleine provoque l'erreur `CUDA out of memory` : réduire la taille de lot, activer la précision mixte, le *gradient checkpointing* (recalculer les activations plutôt que les stocker) ou l'accumulation de gradients.

::: quiz Quiz 2.1 — Roofline
Pourquoi la génération de texte d'un LLM, jeton par jeton et pour un seul utilisateur, utilise-t-elle mal la puissance de calcul d'un GPU ?

- [ ] Parce que les LLM n'utilisent pas de produits matriciels
- [x] Parce que son intensité arithmétique est d'environ 1 FLOP par octet : le débit est limité par la bande passante mémoire (relire tous les poids à chaque jeton), bien en dessous du point d'équilibre du GPU
- [ ] Parce que le texte est trop court
- [ ] Parce que le GPU ne sait pas calculer en BF16
  > Avec une intensité de 1 et 3,35 To/s, on plafonne autour de 3 TFLOP/s sur une puce capable de près de 1 000. Le traitement par lots de nombreuses requêtes et la quantification sont les principaux leviers.
:::

::: quiz Quiz 2.2 — Formats
Pourquoi le BF16 a-t-il remplacé le FP16 comme format standard d'entraînement ?

- [ ] Parce qu'il est plus précis que le FP16
- [x] Parce qu'il a la même plage d'exposant que le FP32 (8 bits) : pas de débordement ni de sous-dépassement des gradients, donc pas besoin de mise à l'échelle de la perte, au prix d'une mantisse plus courte
- [ ] Parce qu'il occupe 8 bits
- [ ] Parce que le FP16 n'est pas supporté par les GPU
  > Le FP16 a plus de bits de mantisse (10 contre 7), donc plus de précision, mais une plage limitée (max 65 504). Pour l'entraînement, la plage compte plus que les derniers chiffres significatifs.
:::

::: quiz Quiz 2.3 — Diagnostic
`nvidia-smi` montre une utilisation du GPU qui alterne entre 0 % et 100 % pendant un entraînement. Quelle est la cause la plus probable ?

- [ ] Le GPU surchauffe
- [x] Le chargement ou le prétraitement des données sur le CPU est trop lent : le GPU attend chaque nouveau lot
- [ ] La VRAM est défectueuse
- [ ] Le modèle est trop petit pour être entraîné
  > Remèdes : `num_workers` et `pin_memory` dans le `DataLoader`, données prétraitées et stockées dans un format rapide, augmentations faites sur le GPU, profilage avec le profileur de PyTorch.
:::

::: exo Exercice 2 — Choisir une configuration pour un projet IA
Ton équipe veut (1) affiner par LoRA un modèle de 8 milliards de paramètres sur des données internes, puis (2) le servir à 50 utilisateurs internes. Budget : une machine. Options : A) une carte grand public de 24 Go (GDDR, ≈ 1 To/s) ; B) une carte professionnelle de 48 Go (GDDR, ≈ 0,9 To/s) ; C) un portable à mémoire unifiée de 64 Go (≈ 400 Go/s).

Estime les besoins mémoire et le débit de génération, puis recommande une option.
?? Voir la solution
```python
params = 8                                           # milliards
poids_bf16 = params * 2                              # 16 Go
poids_4bits = params * 0.5                           # 4 Go
lora_bf16 = poids_bf16 * 1.3                         # poids gelés + adaptateurs + activations : ordre de grandeur
qlora = poids_4bits * 1.6                            # poids gelés en 4 bits (QLoRA)
print(f"affinage LoRA en BF16 ≈ {lora_bf16:.0f} Go ; QLoRA ≈ {qlora:.0f} Go")

for nom, vram, to_s in [("A : 24 Go, 1 To/s", 24, 1.0), ("B : 48 Go, 0,9 To/s", 48, 0.9), ("C : 64 Go unifiés, 0,4 To/s", 64, 0.4)]:
    jetons_un_utilisateur = to_s * 1e12 / (poids_bf16 * 1e9)
    print(f"{nom:28} : ≈ {jetons_un_utilisateur:4.0f} jetons/s pour 1 utilisateur (BF16)")
```

- **Affinage** : un LoRA en BF16 demande environ 20 Go et plus selon la longueur des séquences ; QLoRA (poids gelés en 4 bits) environ 6 à 10 Go. Les trois options y parviennent, A et B avec l'écosystème CUDA le plus mûr ; C est plus lent pour l'entraînement.
- **Service** : en BF16, une seule requête plafonne autour de 60 jetons/s sur A, 55 sur B et 25 sur C. Pour 50 utilisateurs, le **batching** (serveurs comme vLLM ou TGI) mutualise la lecture des poids : le débit total augmente fortement, mais chaque requête active consomme de la VRAM pour son **cache KV**. Avec 48 Go, B laisse environ 30 Go pour le cache KV des requêtes simultanées, contre environ 8 Go pour A.
- **Recommandation** : **B**, pour la marge de VRAM au service (plus de requêtes simultanées, contextes plus longs) avec CUDA. A convient si l'on quantifie le modèle pour le service (8 bits ou 4 bits) et que la charge est modérée. C est excellent pour une démonstration ou un usage individuel, moins pour servir une équipe.
:::

::: culture Repères
- **2007** : CUDA 1.0 ; **2014** : cuDNN. **2016** : Google dévoile le **TPU**, utilisé en interne depuis 2015. **2017** : Tensor Cores (architecture Volta, V100).
- **2018** : le format **BF16** (« brain float », Google Brain) se généralise ; **2022** : FP8 sur l'architecture Hopper (H100) et FlashAttention. **2020** : la puce Apple M1 intègre un « Neural Engine » ; **2024** : Microsoft fixe à 40 TOPS le seuil des « Copilot+ PC ».
- **2009** : Samuel Williams, Andrew Waterman et David Patterson proposent le **modèle roofline**, devenu l'outil standard d'analyse de performance des accélérateurs.

Ressources : [Roofline (Williams et al., 2009)](https://dl.acm.org/doi/10.1145/1498765.1498785), [PyTorch : précision mixte automatique](https://pytorch.org/docs/stable/amp.html), [Hugging Face : entraînement efficace sur un GPU](https://huggingface.co/docs/transformers/perf_train_gpu_one), [nvidia-smi](https://docs.nvidia.com/deploy/nvidia-smi/index.html), [ROCm (AMD)](https://rocm.docs.amd.com/), [Triton](https://triton-lang.org/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| VRAM | capacité (le modèle tient-il ?) et bande passante (à quelle vitesse ?) ; inférence ≈ paramètres × octets/param ; entraînement Adam ≈ 16 octets/param + activations |
| Roofline | performance = min(P, I × B) ; génération de texte ≈ 1 FLOP/octet → limitée par la mémoire ; batching, quantification, noyaux fusionnés |
| Formats | FP32, TF32, FP16 (plage limitée), BF16 (standard), FP8, INT8/INT4 ; précision mixte avec accumulation FP32 |
| Accélérateurs | iGPU, GPU dédié, GPU de datacenter (HBM, NVLink), NPU (TOPS INT8, économe), TPU (Google Cloud) |
| Logiciel | CUDA, cuBLAS, cuDNN, NCCL ; ROCm, Metal, Triton ; PyTorch : `.to(device)`, `autocast`, éviter les synchronisations |
| Surveillance | nvidia-smi, nvtop ; GPU qui oscille = goulot côté données ; `CUDA out of memory` : lot, précision, checkpointing |

## 🔗 Voir aussi

- **Matière** : [[Cours/gpu/Index GPU|Index GPU & accélérateurs]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/gpu/md/0-pipeline-architecture|Du pipeline graphique à l'architecture parallèle]]
- **Liens** : [[Cours/deep-learning/Index Deep Learning|Deep Learning]] · [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/memoire-vive/Index Mémoire vive|Mémoire vive]] · [[Cours/energie/Index Énergie|Énergie]]
