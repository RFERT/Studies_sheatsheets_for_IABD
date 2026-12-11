---
title: Antisèche GPU
subtitle: Latence contre débit, pipeline graphique, SM, warps et SIMT, divergence, hiérarchie mémoire, VRAM nécessaire, roofline, formats numériques, accélérateurs, CUDA et PyTorch — l'essentiel sur une page.
domains: IA, BIG DATA
tags: GPU, CPU, débit, pipeline graphique, shader, rastérisation, GPGPU, CUDA, SM, Tensor Cores, warp, SIMT, divergence, occupation, mémoire partagée, VRAM, HBM, accès coalescés, FlashAttention, roofline, intensité arithmétique, FP32, TF32, BF16, FP8, INT8, quantification, précision mixte, NPU, TPU, PyTorch, autocast, nvidia-smi
niveau: Révision express
---

Fiche de révision des deux modules : architecture et exécution, puis mémoire, précision et logiciel.

## CPU ou GPU ?

**CPU** = optimisé pour la **latence** (gros caches, spéculation, peu de cœurs puissants). **GPU** = optimisé pour le **débit** (milliers d'unités simples, bascule entre threads pour masquer la latence mémoire).

Pipeline graphique : vertex shader → **rastérisation** → fragment shader. Les shaders devenus **programmables et unifiés** ont permis le **GPGPU** (CUDA, 2007), puis le ray tracing matériel et les unités d'IA.

## Architecture et exécution

- **SM** (NVIDIA) / CU (AMD) : cœurs, **Tensor Cores** (multiplications de matrices), registres, **mémoire partagée** ; L2 commun ; **VRAM**.
- Un noyau lance une **grille** de **blocs** de threads ; un SM exécute les threads par **warps de 32** en **SIMT** (même instruction).
- **Divergence** : un `if` qui sépare un warp fait exécuter les deux branches **l'une après l'autre**.
- **Occupation** : assez de warps actifs pour masquer les attentes mémoire.

## Hiérarchie mémoire

Registres → mémoire partagée → L2 → **VRAM** → (PCIe) → RAM du CPU. Travailler par **tuiles** en mémoire partagée, accès **coalescés** (threads voisins → adresses voisines) ; FlashAttention calcule l'attention par tuiles sans matérialiser la matrice complète.

Bon candidat : calcul **régulier et massif** sur des données qui **restent en VRAM**. Mauvais : branchements, petits volumes, transferts fréquents.

## Combien de VRAM ?

```python
def vram_go(params_milliards, octets_par_param, entrainement=False):
    if entrainement:                     # poids + gradients + 2 moments d'Adam (≈ 16 octets/param en précision mixte), hors activations
        return params_milliards * 16
    return params_milliards * octets_par_param
for nom, p in [("7 milliards", 7), ("70 milliards", 70)]:
    print(f"{nom} : inférence BF16 ≈ {vram_go(p, 2):.0f} Go, INT4 ≈ {vram_go(p, 0.5):.1f} Go, "
          f"entraînement Adam ≈ {vram_go(p, 2, True):.0f} Go + activations")
```

Ajouter le **cache KV** et les activations ; la **bande passante** VRAM détermine la vitesse de génération.

## Roofline

\[ \text{performance} = \min(P_{\text{crête}},\ I \times B) \]

\(I\) = intensité arithmétique (FLOP par octet lu), \(B\) = bande passante. Génération de texte token par token ≈ 1-2 FLOP/octet → **limitée par la mémoire** : *batching*, quantification, noyaux fusionnés.

## Formats numériques

| Format | Usage |
| --- | --- |
| FP32 | référence, accumulation |
| TF32 | matmul FP32 accélérées par Tensor Cores |
| FP16 | plage limitée (risque de débordement) |
| **BF16** | standard de l'entraînement |
| FP8 | entraînement et inférence récents |
| INT8 / INT4 | inférence quantifiée |

**Précision mixte** : calcul en BF16/FP16, **accumulation en FP32**.

## Accélérateurs

GPU intégré (iGPU) · GPU dédié · GPU de datacenter (**HBM**, **NVLink**) · **NPU** (TOPS en INT8, très économe, sur PC et téléphones) · **TPU** (Google Cloud).

## Logiciel

CUDA, cuBLAS, cuDNN, NCCL (communication multi-GPU) ; alternatives ROCm (AMD), Metal (Apple), Triton (noyaux en Python).

```python
import torch
device = "cuda" if torch.cuda.is_available() else "cpu"
modele = torch.nn.Linear(512, 10).to(device)
x = torch.randn(64, 512, device=device)               # créer directement sur le bon périphérique
with torch.autocast(device_type=device, dtype=torch.bfloat16):
    y = modele(x)
print(device, y.dtype, y.shape)
```

Surveiller avec `nvidia-smi` / nvtop : un GPU dont l'utilisation **oscille** attend ses données (DataLoader). `CUDA out of memory` → réduire le lot, la précision, *gradient checkpointing*. Éviter les synchronisations (`.item()`, `.cpu()`) dans la boucle.

::: quiz Auto-test — divergence
Dans un warp, la moitié des threads prend le `if`, l'autre le `else`. Conséquence ?
- [ ] Les deux branches s'exécutent en parallèle sans coût
- [x] Les deux branches s'exécutent successivement, chaque thread inactif pendant la branche de l'autre moitié
- [ ] Le programme plante
> En SIMT, un warp exécute une seule instruction à la fois ; les threads hors branche sont masqués.
:::

::: culture Ressources
- [CUDA C++ Programming Guide](https://docs.nvidia.com/cuda/cuda-programming-guide/) · [PyTorch : précision mixte](https://docs.pytorch.org/docs/stable/amp.html) · [FlashAttention](https://github.com/Dao-AILab/flash-attention) · [Roofline (Williams et al., 2009)](https://doi.org/10.1145/1498765.1498785)
:::
