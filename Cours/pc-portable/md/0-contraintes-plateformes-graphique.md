---
title: PC portable — contraintes, plates-formes, graphique hybride et extensibilité
subtitle: Un ordinateur entier dans 1,5 cm et 1,3 kg : les compromis thermiques et énergétiques, les puces Intel, AMD, Apple et Qualcomm, la double carte graphique, et ce qu'on peut encore changer soi-même.
domains: DATA, IA
tags: PC portable, enveloppe thermique, poids, autonomie, TDP, Intel Core Ultra, AMD Ryzen AI, Apple Silicon, puce M, Snapdragon X, ARM sous Windows, émulation, Prism, Rosetta, NPU, Copilot+ PC, graphique hybride, iGPU, GPU dédié, Optimus, MUX, mémoire soudée, SO-DIMM, LPCAMM2, SSD M.2 2230 2242 2280, extensibilité
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Expliquer les compromis d'un portable (refroidissement, poids, autonomie) et leur effet sur la performance soutenue ; comparer les plates-formes Intel, AMD, Apple et Qualcomm (x86 contre ARM, émulation, NPU) ; comprendre le graphique hybride (Optimus, commutateur MUX) ; vérifier ce qui est extensible (mémoire soudée, SO-DIMM, LPCAMM2, SSD M.2) avant l'achat.
---

::: goal Prérequis
- [[Cours/processeur/Index Processeur|Processeur]], [[Cours/energie/Index Énergie|Énergie]], [[Cours/gpu/Index GPU|GPU]].
:::

## 1. Les contraintes d'un portable

Un portable doit tenir dans un **volume** réduit, rester **léger**, **silencieux** et **froid** au toucher, et fonctionner des heures sur **batterie**. Tout se joue sur l'**enveloppe thermique** : la puissance que le châssis peut évacuer durablement.

| Catégorie | Épaisseur, poids | Puissance soutenue du processeur | Carte graphique | Autonomie typique |
| --- | --- | --- | --- | --- |
| ultraportable | ≈ 1-1,5 cm, ≈ 1-1,3 kg | 10 à 28 W | intégrée | 10 à 20 h en bureautique |
| polyvalent | ≈ 1,6-2 cm, ≈ 1,5-1,9 kg | 25 à 45 W | intégrée ou dédiée d'entrée de gamme | 6 à 12 h |
| station de travail / jeu | ≈ 2-2,8 cm, ≈ 2-3 kg | 45 à plus de 100 W | dédiée puissante (80 à 175 W) | 2 à 6 h (bien moins en charge) |

Le **même** processeur peut être configuré par le fabricant à 15 W ou à 45 W (limites PL1/PL2, voir le cours Énergie) : ses performances **soutenues** varient alors du simple au double. Les fiches techniques ne le disent pas toujours ; les tests de performance prolongée (rendu de 10 minutes, compilation, entraînement d'un petit modèle) le révèlent.

## 2. Les plates-formes

| Plate-forme | Architecture | Points forts | Points d'attention |
| --- | --- | --- | --- |
| **Intel Core Ultra** | x86-64, cœurs P et E, tuiles (*chiplets*), NPU intégré ; certaines générations ont la mémoire **dans le boîtier** du processeur | compatibilité logicielle totale, large choix de machines | efficacité variable selon les générations |
| **AMD Ryzen** (séries « AI ») | x86-64, cœurs Zen, GPU intégré Radeon souvent puissant, NPU | bon rapport performance/consommation, iGPU capable | — |
| **Apple M** (M1 à M5…) | ARM64, mémoire **unifiée** soudée à très haut débit | efficacité énergétique de référence, autonomie, GPU et Neural Engine ; machines silencieuses | macOS uniquement ; mémoire et stockage **non extensibles** : choisir la capacité à l'achat |
| **Qualcomm Snapdragon X** | ARM64 sous Windows | autonomie excellente, NPU puissant (« Copilot+ PC ») | applications x86 **émulées** (Prism) : la plupart fonctionnent, mais certains pilotes, anti-triche et outils anciens non ; vérifier ses logiciels |

### x86 et ARM : l'émulation

Un programme compilé pour **x86-64** ne s'exécute pas tel quel sur un processeur **ARM** (voir le cours Architecture des ordinateurs). Les systèmes le **traduisent** : **Rosetta 2** sur macOS (traduction surtout à l'installation, très efficace), **Prism** sous Windows sur ARM. Les applications **natives** ARM64 restent plus rapides et plus économes. Pour la data : Python, NumPy, pandas, PyTorch, VS Code, Docker et la plupart des outils existent en natif ARM64 ; les difficultés viennent de pilotes matériels, de bibliothèques compilées anciennes ou propriétaires, et de l'absence de CUDA (pas de GPU NVIDIA) sur ces machines.

### Le NPU

Les processeurs de portables récents intègrent un **NPU** (voir le cours GPU) : 40 à plus de 50 TOPS (INT8) sur les machines « Copilot+ PC ». Il accélère, en consommant très peu, les fonctions d'IA du système (flou d'arrière-plan en visio, transcription, recherche sémantique) et des applications compatibles (ONNX Runtime, Windows ML, Core ML sur Mac). Pour **entraîner** des modèles, le GPU (dédié ou unifié) reste l'outil principal.

## 3. Le graphique hybride

Un portable avec carte graphique **dédiée** possède **aussi** un GPU **intégré** au processeur : on utilise l'intégré, très économe, pour le bureau et la vidéo, et le dédié pour les jeux, la 3D et le calcul. C'est le **graphique hybride** (NVIDIA **Optimus**, AMD Switchable/SmartShift).

```text
 Mode hybride (Optimus) :
   GPU dédié ─(calcule l'image)─► copie ─► GPU intégré ─► écran interne
   + autonomie (le GPU dédié s'éteint quand il ne sert pas)
   − la copie ajoute un peu de latence et coûte quelques pour cent de performance

 Mode « dGPU direct » (commutateur MUX) :
   GPU dédié ─────────────────────────────────────────► écran interne
   + performance maximale, VRR, latence minimale     − autonomie réduite (redémarrage parfois nécessaire)
```

Le **MUX** (multiplexeur) est un commutateur matériel qui relie directement l'écran au GPU dédié ; les versions « avancées » (Advanced Optimus) basculent sans redémarrer. Sous Windows, on choisit le GPU par application (Paramètres → Affichage → Graphiques) ; `nvidia-smi` indique si le GPU dédié est utilisé (voir le cours GPU).

La **puissance** d'une carte graphique de portable dépend de sa limite (TGP, de 35 à 175 W) : une « RTX xx70 » à 60 W est **nettement** moins rapide que la même à 140 W. Et la VRAM (8 Go sur beaucoup de modèles) limite la taille des modèles d'IA utilisables.

## 4. Ce qu'on peut changer (ou pas)

| Composant | Formes possibles | À vérifier avant l'achat |
| --- | --- | --- |
| **mémoire** | **soudée** (LPDDR5X : rapide et économe, non extensible), **SO-DIMM** (DDR5, extensible), **LPCAMM2** (LPDDR sur module démontable, depuis 2024) | prendre d'emblée assez de RAM si elle est soudée (16 Go minimum en data, 32 Go confortable, plus pour l'IA locale) |
| **SSD** | M.2 **2280** (le plus courant), **2242** ou **2230** (portables compacts, consoles portables) ; parfois deux emplacements | nombre d'emplacements, longueur, génération PCIe |
| **batterie** | interne, vissée ou collée | disponibilité de la pièce, réparabilité |
| **Wi-Fi** | carte M.2 ou soudée | — |
| **processeur, GPU** | soudés (BGA) dans presque tous les portables | non remplaçables : bien choisir dès le départ |

Certains constructeurs (Framework, gammes professionnelles de Lenovo, Dell et HP) publient des **manuels de maintenance** et vendent des pièces détachées ; les étiquettes de réparabilité européennes et françaises aident à comparer (voir le cours Smartphone).

::: quiz Quiz 1.1 — Performance soutenue
Deux portables ont le même processeur ; l'un tient 18 W en continu, l'autre 40 W. Que prévoir pour un entraînement de 20 minutes ?

- [ ] Des performances identiques, puisque le processeur est le même
- [x] Le second sera nettement plus rapide en charge prolongée : la performance soutenue dépend de la puissance que le refroidissement permet de tenir
- [ ] Le premier sera plus rapide car il chauffe moins
- [ ] Aucun des deux ne peut entraîner de modèle
  > Après quelques secondes de turbo, chaque machine redescend à sa limite soutenue (PL1) et, si besoin, bride en température. Les tests de performance prolongée sont plus parlants que les scores de pointe.
:::

::: quiz Quiz 1.2 — ARM sous Windows
Un portable Snapdragon X sous Windows doit exécuter un vieil outil interne compilé en x86 32 bits et un pilote de boîtier USB spécifique. Quel est le risque principal ?

- [ ] Aucun risque : ARM et x86 sont identiques
- [x] L'outil sera probablement émulé (avec une perte de performance), mais le **pilote** doit exister en version ARM64 : sans pilote natif, le matériel ne fonctionnera pas
- [ ] Windows ne fonctionne pas sur ARM
- [ ] Le NPU remplacera le pilote
  > L'émulation (Prism) traduit les applications, pas les pilotes du noyau. C'est le point à vérifier en priorité, avec les logiciels anti-triche et certains outils de sécurité.
:::

::: quiz Quiz 1.3 — MUX
À quoi sert un commutateur MUX sur un portable de jeu ou de calcul ?

- [ ] À changer de clavier
- [x] À relier directement l'écran interne au GPU dédié, sans passer par le GPU intégré : un peu plus de performance et moins de latence, au détriment de l'autonomie
- [ ] À ajouter de la VRAM
- [ ] À recharger plus vite
  > En mode hybride, l'image calculée par le GPU dédié transite par l'intégré. Le MUX supprime ce détour, ce qui sert surtout le jeu ; pour du calcul pur (entraînement), le mode hybride ne change presque rien.
:::

::: exo Exercice 1 — Choisir un portable pour une alternance en data/IA
Profil : alternant en data science, Python et notebooks, Docker, analyses pandas sur quelques Go, petits modèles PyTorch, déplacements fréquents entre l'école et l'entreprise ; budget moyen. Compare trois options : (A) ultraportable x86 à 32 Go de RAM soudée, iGPU ; (B) portable 15" x86 avec RTX 8 Go et 16 Go de SO-DIMM ; (C) Mac à puce M avec 24 Go de mémoire unifiée. Formule une recommandation argumentée.
?? Voir la solution
| Critère | A (ultraportable x86, 32 Go) | B (RTX 8 Go, 16 Go extensibles) | C (Mac M, 24 Go unifiés) |
| --- | --- | --- | --- |
| mobilité, autonomie | ✔✔ | ✘ (lourd, 3 à 5 h) | ✔✔ |
| pandas, Docker, notebooks | ✔ (32 Go confortables) | ✔ (16 Go justes, extensibles) | ✔ (Docker via une VM Linux ARM) |
| PyTorch | CPU seulement (petits modèles) | ✔ **CUDA** sur 8 Go de VRAM | ✔ via MPS (GPU Apple), mémoire unifiée large ; certaines bibliothèques spécifiques à CUDA ne fonctionnent pas |
| compatibilité outils de l'entreprise | ✔✔ (x86 Windows/Linux) | ✔✔ | à vérifier (logiciels Windows, VPN, outils internes) |

Recommandation : pour un profil **mobile** dont les entraînements lourds se font sur les serveurs ou le cloud de l'entreprise (cas le plus fréquent en alternance), **A** ou **C** : légers, endurants, assez de mémoire. On choisit C si l'environnement de l'entreprise est compatible macOS, A sinon. **B** se justifie seulement si l'on doit entraîner régulièrement des modèles **sur sa machine** avec CUDA ; il faut alors accepter le poids et l'autonomie, et passer à 32 Go. Dans tous les cas : au moins 16 Go (32 Go si la mémoire est soudée), un SSD de 1 To, et des tests indépendants de performance **soutenue** et de bruit.
:::

::: culture Repères
- **1981** : l'Osborne 1, premier ordinateur « transportable » (11 kg) ; **1989** : NEC UltraLite et Compaq LTE popularisent le format « portable » ; **2008** : le MacBook Air et les netbooks.
- **2010** : NVIDIA Optimus ; **2020** : Apple passe au Mac sur puces M (ARM) ; **2024** : premiers « Copilot+ PC » sous Snapdragon X, et module mémoire LPCAMM2.
- **2021** : Framework commercialise un portable conçu pour être réparé et mis à niveau.

Ressources : [Notebookcheck (tests détaillés de portables)](https://www.notebookcheck.biz/), [Microsoft : Windows sur ARM](https://learn.microsoft.com/fr-fr/windows/arm/overview), [Apple : PyTorch sur Mac (MPS)](https://developer.apple.com/metal/pytorch/), [Framework](https://frame.work/fr/fr).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Contraintes | enveloppe thermique, poids, autonomie ; même processeur configuré de 15 à 45 W ; regarder la performance **soutenue** |
| Plates-formes | Intel Core Ultra, AMD Ryzen AI (x86) ; Apple M et Snapdragon X (ARM) ; émulation Rosetta 2 et Prism ; pilotes ARM64 ; NPU de 40 TOPS et plus |
| Graphique hybride | iGPU + GPU dédié ; Optimus (copie via l'iGPU) ; MUX (direct) ; TGP de 35 à 175 W ; VRAM |
| Extensibilité | mémoire soudée, SO-DIMM ou LPCAMM2 ; SSD M.2 2230/2242/2280 ; processeur et GPU soudés ; réparabilité |

## 🔗 Voir aussi

- **Matière** : [[Cours/pc-portable/Index PC portable|Index Le PC portable de l'intérieur]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/pc-portable/md/1-usage-energie-durabilite|Énergie, périphériques intégrés, ports et durée de vie]]
- **Liens** : [[Cours/energie/Index Énergie|Énergie]] · [[Cours/gpu/Index GPU|GPU]] · [[Cours/memoire-vive/Index Mémoire vive|Mémoire vive]]
