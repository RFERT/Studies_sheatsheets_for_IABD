---
title: Antisèche PC portable
subtitle: Contraintes thermiques, plates-formes x86 et ARM, émulation, NPU, graphique hybride, extensibilité, autonomie, batterie, périphériques intégrés, ports, docks et durée de vie — l'essentiel sur une page.
domains: DATA, IA
tags: PC portable, enveloppe thermique, performance soutenue, Intel Core Ultra, AMD Ryzen AI, Apple M, Snapdragon X, ARM, émulation, Rosetta 2, Prism, NPU, TOPS, Copilot+ PC, graphique hybride, Optimus, MUX, TGP, LPDDR5X, LPCAMM2, M.2 2230, autonomie, powercfg, santé de la batterie, Windows Hello, USB-C, dock, Thunderbolt, Windows 10, reconditionnement
niveau: Révision express
---

Fiche de révision des deux modules : bien choisir sa plate-forme, puis l'utiliser et la faire durer.

## Les contraintes

**Enveloppe thermique**, poids, autonomie. Un même processeur est configuré de **15 à 45 W** (ou plus) selon le châssis : les noms ne suffisent pas, regarder les tests de performance **soutenue** (après plusieurs minutes de charge).

## Plates-formes

| Famille | Architecture | Points clés |
| --- | --- | --- |
| Intel Core Ultra | x86 | compatibilité totale, NPU intégré |
| AMD Ryzen AI | x86 | bon iGPU, NPU |
| **Apple M** | ARM | très efficace, mémoire unifiée, macOS |
| **Snapdragon X** | ARM | autonomie, Windows on ARM |

Sur ARM, les applications x86 passent par l'**émulation** (Rosetta 2 sur Mac, **Prism** sur Windows) ; les **pilotes** (imprimantes, VPN, anti-triche) doivent exister en ARM64. NPU de **40 TOPS et plus** exigés pour les fonctions « Copilot+ PC ».

## Graphique hybride

iGPU pour l'économie + GPU dédié pour la puissance. **Optimus** : l'image du GPU dédié passe par l'iGPU (une copie, un peu de latence) ; **MUX** : l'écran est relié directement au GPU dédié. Le **TGP** (35 à 175 W) change tout entre deux portables avec la « même » carte ; la **VRAM** limite l'IA locale.

## Ce qu'on peut changer

| Élément | Souvent |
| --- | --- |
| mémoire | **soudée** (LPDDR5X), parfois SO-DIMM ou **LPCAMM2** |
| SSD | M.2 **2230**, 2242 ou 2280 : vérifier la taille et le nombre d'emplacements |
| processeur, GPU | soudés |
| batterie | vissée ou collée : regarder la réparabilité |

→ Acheter **dès le départ** assez de RAM pour un usage data/IA (32 Go conseillés).

## Autonomie

Budget de puissance : **écran** (luminosité, 120 Hz), processeur, GPU dédié, **visioconférence**, applications en arrière-plan. Leviers : profil d'énergie, luminosité, **60 Hz sur batterie**, désactiver le GPU dédié.

```python
capacite_wh = 70
for usage, watts in [("bureautique, écran 50 %", 6), ("visioconférence", 14), ("entraînement GPU dédié", 95)]:
    print(f"{usage:26} : ≈ {capacite_wh / watts:4.1f} h")
```

Santé de la batterie : `powercfg /batteryreport` (Windows) → capacité **actuelle / d'origine** ; limiter la charge à **80 %** si le portable reste branché.

## Périphériques, ports, docks

Trackpad de précision, webcam (avec cache), **Windows Hello** (caméra IR, empreinte, PIN **lié à la machine**), micros. Charge **USB-C** : vérifier la puissance du chargeur ; tous les ports USB-C n'ont **pas les mêmes capacités** (vidéo, Thunderbolt, charge). Un **dock** USB4/Thunderbolt = un câble pour écrans, réseau, charge.

## Faire durer

Chaleur et **poussière** (nettoyer les entrées d'air), pâte thermique après quelques années, transport protégé, SSD avec espace libre, **mises à jour**. Fin de support de **Windows 10 : 14 octobre 2025** (passer à Windows 11 ou Linux). En fin de vie : **effacement** sûr, reconditionnement, recyclage.

::: quiz Auto-test — TGP
Deux portables affichent la même carte graphique. L'un est nettement plus lent en entraînement. Explication la plus probable ?
- [ ] Une erreur d'étiquette
- [x] Un TGP (puissance allouée) plus faible et/ou un refroidissement moins bon, qui limitent la performance soutenue
- [ ] Une VRAM d'une autre couleur
> Le même GPU peut être configuré de 35 à 175 W selon le châssis : la fiche technique doit indiquer le TGP.
:::

::: culture Ressources
- [Notebookcheck (tests)](https://www.notebookcheck.net/) · [Microsoft : fin du support de Windows 10](https://www.microsoft.com/fr-fr/windows/end-of-support) · [Windows on ARM](https://learn.microsoft.com/en-us/windows/arm/overview) · [iFixit](https://fr.ifixit.com/)
:::
