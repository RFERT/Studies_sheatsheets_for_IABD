---
title: Monter un PC — montage pas à pas, premier démarrage, réglages et tests de stabilité
subtitle: Assembler sans risque (électricité statique, broches, câbles), réussir le premier démarrage, régler l'UEFI (XMP/EXPO), installer système et pilotes, puis valider performances, températures et stabilité.
domains: DATA, IA
tags: monter un PC, montage, électricité statique, ESD, bracelet antistatique, socket, pâte thermique, entretoises, câble 24 broches, EPS, 12V-2x6, gestion des câbles, flux d'air, premier démarrage, entraînement mémoire, LED de diagnostic, codes POST, UEFI, XMP, EXPO, courbe de ventilateurs, clé USB d'installation, pilotes, benchmark, test de stabilité, MemTest86, OCCT, Prime95, Cinebench, températures
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Monter un PC dans le bon ordre en évitant les dommages (électricité statique, broches, connecteurs) ; diagnostiquer un premier démarrage qui échoue (LED et codes POST) ; régler l'UEFI (profil mémoire, ventilateurs, ordre de démarrage) ; installer le système et les pilotes ; valider la machine par des tests de performance et de stabilité en surveillant les températures.
---

::: goal Prérequis
- [[Cours/monter-pc/md/0-besoin-equilibre-compatibilites|Module 1]] : besoin, équilibre et compatibilités.
- [[Cours/firmware/md/0-demarrage-uefi-secure-boot|Démarrage et UEFI]].
:::

## 1. Préparer le poste

- Une **table** dégagée, bien éclairée, un tournevis cruciforme (PH2, aimanté de préférence), des colliers ou bandes velcro, une lampe.
- **Électricité statique** (ESD) : une décharge invisible peut endommager un composant. Toucher régulièrement une partie métallique **reliée à la terre** (le boîtier de l'alimentation branchée mais interrupteur éteint, par exemple), ou porter un **bracelet antistatique** ; éviter la moquette et les vêtements en laine ; manipuler les cartes par leurs **bords**.
- Lire le **manuel** de la carte mère : emplacements mémoire à privilégier (souvent A2 et B2), emplacements M.2, connecteurs de la façade.

## 2. Le montage pas à pas

Un ordre éprouvé : on équipe la carte mère **hors du boîtier**, posée sur sa boîte en carton.

| Étape | Points de vigilance |
| --- | --- |
| 1. **Processeur** | lever le levier du socket ; aligner le **repère** (triangle doré) ; poser le processeur **sans le faire glisser ni forcer** ; refermer le levier (le capot de protection saute) ; ne **jamais** toucher les broches du socket LGA |
| 2. **SSD M.2** | retirer le radiateur M.2 éventuel, insérer le SSD en biais à environ 30°, l'abaisser, visser ou clipser ; retirer le film du pad thermique |
| 3. **Mémoire** | ouvrir les clips, aligner l'**encoche**, appuyer fermement aux deux extrémités jusqu'au clic, dans les emplacements recommandés |
| 4. **Ventirad** | installer la plaque de fixation ; **pâte thermique** : un petit point ou une croix au centre suffit (beaucoup de ventirads ont déjà de la pâte appliquée) ; serrer en croix, progressivement ; brancher le ventilateur sur `CPU_FAN` ; retirer le film protecteur de la base ! |
| 5. **Test hors boîtier** (facultatif mais précieux) | brancher alimentation, carte graphique et écran, démarrer en court-circuitant brièvement les broches `PWR_SW` avec un tournevis : vérifier qu'on atteint l'écran de l'UEFI avant de tout installer |
| 6. **Boîtier** | vérifier les **entretoises** (aux bons emplacements, aucune en trop qui toucherait la carte), installer la plaque arrière (si elle n'est pas intégrée), puis la carte mère et ses vis |
| 7. **Alimentation** | ventilateur orienté vers une entrée d'air (souvent vers le bas, filtre en dessous) |
| 8. **Carte graphique** | retirer les caches d'emplacement, insérer jusqu'au clic, visser, utiliser un **support** si elle est lourde ; câbles d'alimentation **séparés** et connecteur 12V-2x6 **entièrement** enfoncé |
| 9. **Câblage** | 24 broches (carte mère), **EPS 8 broches** (processeur, en haut à gauche), connecteurs de façade (`PWR_SW`, `RESET`, LED : suivre le schéma du manuel), USB et audio de façade, ventilateurs |
| 10. **Rangement des câbles** | derrière le plateau de la carte mère ; un bon rangement améliore le flux d'air et facilite la maintenance |

Le **flux d'air** : entrée à l'avant et en bas, sortie à l'arrière et en haut, avec légèrement plus d'entrée que de sortie (pression positive, moins de poussière par les interstices).

## 3. Le premier démarrage

Au premier allumage, il est **normal** que l'écran reste noir une à plusieurs minutes : le firmware **entraîne** la mémoire DDR5 (voir le cours Firmware). Ne pas couper le courant. Ensuite, l'écran de l'UEFI doit s'afficher.

Si rien ne vient, les **LED de diagnostic** (ou l'afficheur de codes POST) de la carte mère indiquent l'étape bloquante :

| LED allumée fixe | Causes probables | Vérifications |
| --- | --- | --- |
| **CPU** | processeur mal installé, câble EPS débranché, firmware trop ancien pour ce processeur | EPS 8 broches, socket, mise à jour par *BIOS Flashback* |
| **DRAM** | barrette mal enfoncée, mauvais emplacements, barrette défectueuse | réinsérer, tester une seule barrette en A2 |
| **VGA** | carte graphique mal insérée ou mal alimentée, écran branché sur la sortie de la carte mère au lieu de la carte graphique | câble vidéo sur la **carte graphique**, connecteurs d'alimentation |
| **BOOT** | aucun périphérique de démarrage | normal avant l'installation du système |

Rien du tout (ni ventilateur, ni LED) : interrupteur de l'alimentation, câble secteur, connecteur `PWR_SW` de la façade, câble 24 broches. En dernier recours : **réinitialiser le CMOS** (voir le cours Carte mère) et revenir à une configuration minimale (processeur, une barrette, carte graphique ou graphique intégré).

## 4. Régler l'UEFI

| Réglage | Pourquoi |
| --- | --- |
| **mettre à jour le firmware** (si une version plus récente corrige des problèmes de stabilité, de compatibilité mémoire ou de sécurité) | voir le cours Firmware ; après la mise à jour, revérifier les réglages |
| activer le profil mémoire **XMP** (Intel) ou **EXPO** (AMD) | sinon la mémoire tourne à une vitesse standard plus basse (voir le cours Mémoire vive) ; si l'instabilité apparaît, baisser d'un cran la vitesse |
| vérifier que la mémoire fonctionne en **double canal** et la capacité totale | — |
| **courbes de ventilateurs** | silence au repos, refroidissement en charge |
| **ordre de démarrage**, UEFI natif, **Secure Boot**, **TPM** activé | nécessaires à Windows 11 et à la sécurité |
| limites de puissance (PL1/PL2) éventuellement abaissées | moins de chaleur et de bruit pour une perte de performance minime (voir le cours Énergie) |

## 5. Système et pilotes

1. Créer une **clé USB d'installation** (outil de création de média de Windows, ou image ISO Linux écrite avec un outil comme Ventoy ou balenaEtcher).
2. Installer le système sur le SSD NVMe (GPT, UEFI).
3. Installer les **pilotes** : chipset et réseau (site du fabricant de la carte mère), carte graphique (site de NVIDIA, AMD ou Intel, ou paquets de la distribution Linux), puis les mises à jour du système.
4. Vérifier qu'aucun périphérique n'apparaît en erreur (Gestionnaire de périphériques sous Windows, `lspci -k` et `dmesg` sous Linux).
5. Pour la data et l'IA : pilote NVIDIA, puis environnement Python (uv ou conda), PyTorch avec CUDA, et un test (`torch.cuda.is_available()`, voir le cours GPU).

## 6. Valider : performances, températures, stabilité

Une machine qui démarre n'est pas forcément **stable** : un réglage mémoire trop agressif peut provoquer, des jours plus tard, un plantage ou une **corruption silencieuse** de données.

| Test | Ce qu'il vérifie | Durée indicative |
| --- | --- | --- |
| **MemTest86** (démarrage sur clé USB) ou TestMem5 | erreurs de mémoire | plusieurs passes, plusieurs heures (par exemple une nuit) |
| **OCCT**, **Prime95**, **y-cruncher** | stabilité du processeur et de la mémoire sous charge maximale, températures | 30 minutes à quelques heures |
| **Cinebench**, **Geekbench** | performance du processeur (mono et multicœur), comparaison avec des résultats publiés | quelques minutes |
| **3DMark**, **Unigine**, `gpu-burn` (Linux) | carte graphique : performance et stabilité | 15 à 30 minutes |
| **CrystalDiskMark**, `fio` | débit et IOPS du SSD (voir le cours Stockage) | quelques minutes |
| **HWiNFO** (Windows), `sensors` et `nvtop` (Linux) | températures, fréquences, puissance, pendant les tests | en continu |

Repères de températures en charge prolongée : processeur **sous 85-90 °C** idéalement (beaucoup de processeurs récents montent volontairement vers 95 °C en turbo, sans danger, mais c'est le signe d'un refroidissement à la limite), carte graphique **sous 80-85 °C**, SSD sous 70 °C. Une **comparaison** avec des tests publiés du même processeur et de la même carte graphique indique si la machine tient ses promesses (sinon : profil mémoire, refroidissement, limites de puissance, pilotes).

```python
# Comparer ses résultats à une référence publiée (scores fictifs, à remplacer par ses mesures)
reference = {"Cinebench multi": 24000, "Cinebench mono": 2100, "3DMark": 21000, "SSD lecture (Mo/s)": 7000}
mesures = {"Cinebench multi": 21300, "Cinebench mono": 2080, "3DMark": 20800, "SSD lecture (Mo/s)": 3500}

for test, ref in reference.items():
    ecart = mesures[test] / ref - 1
    alerte = "  ← à investiguer" if ecart < -0.08 else ""
    print(f"{test:20}: {mesures[test]:6} contre {ref:6} ({ecart:+.0%}){alerte}")
```

Ici, le score multicœur bas suggère un **throttling** (refroidissement, limites de puissance) et la lecture du SSD à 3 500 Mo/s un SSD placé dans un emplacement M.2 en **PCIe 3.0** ou partagé (voir le cours Carte mère).

::: quiz Quiz 2.1 — Premier démarrage
Après le montage, la LED « DRAM » de la carte mère reste allumée et l'écran reste noir depuis 20 secondes. Que faire d'abord ?

- [ ] Remplacer immédiatement la carte mère
- [x] Patienter quelques minutes (entraînement de la DDR5 au premier démarrage) ; si rien ne change, vérifier l'insertion et les emplacements des barrettes, puis tester avec une seule barrette
- [ ] Débrancher et rebrancher l'alimentation en boucle
- [ ] Installer Windows
  > Le premier démarrage avec de la DDR5 peut durer plusieurs minutes. Ensuite, on procède du plus probable au moins probable : barrette mal enfoncée, mauvais emplacement, barrette défectueuse, vitesse mémoire.
:::

::: quiz Quiz 2.2 — XMP/EXPO
Une machine plante aléatoirement (écran bleu, erreurs de décompression) depuis l'activation du profil EXPO à 6 400 MT/s. Que faire ?

- [ ] Réinstaller le système
- [x] Lancer un test mémoire (MemTest86), puis baisser la vitesse mémoire d'un cran (ou désactiver le profil) et retester : la configuration n'est pas stable à cette vitesse
- [ ] Changer la carte graphique
- [ ] Ignorer, c'est normal
  > Les profils mémoire sont des réglages au-delà des spécifications standard, qui ne sont pas garantis sur toutes les combinaisons processeur/carte mère. Une mémoire instable peut corrompre des fichiers et des données sans plantage visible.
:::

::: quiz Quiz 2.3 — Pâte thermique
Le processeur atteint 100 °C en quelques secondes de charge sur une machine neuve. Quelle cause est la plus probable ?

- [ ] Une pâte thermique trop fine
- [x] Le film plastique protecteur laissé sous la base du ventirad, un ventirad mal serré, ou le ventilateur non branché
- [ ] Une mémoire trop rapide
- [ ] Un SSD défectueux
  > Une montée de température aussi rapide indique un contact thermique raté. On vérifie le film, le serrage (en croix), la présence de pâte, et le branchement du ventilateur sur `CPU_FAN`.
:::

::: exo Exercice 2 — Rédiger une procédure de validation
Tu as monté une station d'entraînement pour ton laboratoire. Rédige la procédure de validation (étapes, outils, critères d'acceptation) à exécuter avant de la mettre à disposition des étudiants.
?? Voir la solution
1. **Inventaire** : vérifier que le processeur, la quantité de mémoire (en double canal et à la vitesse prévue), la carte graphique, le SSD (génération PCIe) et le système sont bien ceux attendus (HWiNFO, `lscpu`, `free -h`, `nvidia-smi`, `lsblk`).
2. **Firmware et pilotes à jour** ; Secure Boot et TPM activés ; mot de passe administrateur du firmware.
3. **Mémoire** : MemTest86, au moins 4 passes, **0 erreur** (critère éliminatoire).
4. **Processeur et mémoire en charge** : OCCT ou y-cruncher, 1 heure, **aucune erreur**, températures sous 90 °C, fréquence stable (pas de chute brutale).
5. **Carte graphique** : test de charge 30 minutes (3DMark ou `gpu-burn`), aucune erreur, température sous 85 °C ; puis un **entraînement réel** de référence de 20 minutes avec PyTorch.
6. **Stockage** : `fio` ou CrystalDiskMark : débits conformes à la fiche (à ±10 %) ; SMART sans erreur.
7. **Performances** : comparaison des scores avec des références publiées (écart toléré : −8 %).
8. **Mesures consignées** dans un document (date, versions, résultats, températures), qui servira de **référence** pour diagnostiquer de futurs problèmes (voir le cours Diagnostic & réparation).
9. **Sauvegarde** : image du système une fois configuré, pour réinstaller rapidement.
:::

::: culture Repères
- **1970-1980** : la sensibilisation aux décharges électrostatiques (ESD) se développe avec la miniaturisation des composants ; des normes encadrent aujourd'hui leur manipulation en usine.
- **1994** : Chris Brady publie **MemTest86** ; **1996** : George Woltman lance le projet GIMPS (recherche de nombres premiers de Mersenne) et son logiciel **Prime95**, devenu un test de stabilité de référence.
- **2007** : Intel introduit les profils mémoire **XMP** ; **2022** : AMD lance les profils **EXPO** avec la DDR5.

Ressources : [MemTest86](https://www.memtest86.com/), [OCCT](https://www.ocbase.com/), [HWiNFO](https://www.hwinfo.com/), [Ventoy](https://www.ventoy.net/), [Guide de montage (Gamers Nexus, vidéo)](https://www.youtube.com/@GamersNexus).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Préparation | table dégagée, électricité statique (terre, bracelet), manuel de la carte mère |
| Montage | processeur sans forcer, M.2, mémoire (A2/B2), ventirad (film retiré, pâte, CPU_FAN), test hors boîtier, entretoises, alimentation, carte graphique (câbles séparés, 12V-2x6 enfoncé), façade, câbles, flux d'air |
| Premier démarrage | entraînement mémoire (patienter), LED CPU/DRAM/VGA/BOOT, configuration minimale, réinitialisation du CMOS |
| UEFI | mise à jour, XMP/EXPO, double canal, ventilateurs, UEFI + Secure Boot + TPM, limites de puissance |
| Système | clé d'installation, pilotes chipset/réseau/graphique, vérification des périphériques, environnement data/IA |
| Validation | MemTest86, OCCT/Prime95, Cinebench, 3DMark, fio ; températures ; comparaison aux références ; mesures consignées |

## 🔗 Voir aussi

- **Matière** : [[Cours/monter-pc/Index Monter un PC|Index Choisir & monter un PC]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/monter-pc/md/0-besoin-equilibre-compatibilites|Besoin, équilibre et compatibilités]]
- **Liens** : [[Cours/firmware/Index Firmware|Firmware]] · [[Cours/maintenance/Index Diagnostic & réparation|Diagnostic & réparation]] · [[Cours/stockage/Index Stockage|Stockage]]
