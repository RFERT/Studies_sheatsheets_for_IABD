---
title: Diagnostic — méthode, outils de surveillance et pannes typiques
subtitle: Trouver la cause d'une panne matérielle avec méthode, à l'aide des bons outils, et reconnaître les pannes les plus courantes : surchauffe, mémoire, disque, alimentation, écran, batterie.
domains: DATA, IA
tags: diagnostic, panne, méthode, symptôme, hypothèse, test, isolement, HWiNFO, CrystalDiskInfo, smartctl, MemTest86, observateur d'événements, journalctl, dmesg, écran bleu, kernel panic, surchauffe, throttling, mémoire défectueuse, disque défaillant, SMART, alimentation, écran, batterie gonflée, journaux de capteurs, pandas
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Appliquer une méthode de diagnostic (symptôme, hypothèses, tests du moins coûteux au plus coûteux, isolement) ; utiliser les outils de surveillance et les journaux du système ; reconnaître les signes des pannes typiques ; analyser un journal de capteurs pour détecter un épisode de surchauffe.
---

::: goal Prérequis
- Les cours matériel (au moins [[Cours/processeur/Index Processeur|Processeur]], [[Cours/stockage/Index Stockage|Stockage]], [[Cours/energie/Index Énergie|Énergie]]).
- [[Cours/debogage/md/0-methode-stack-traces-debogueur|Débogage : méthode scientifique]] (la même démarche, appliquée au matériel).
:::

## 1. La méthode

Un diagnostic matériel suit la même logique que le débogage d'un programme :

```text
 1. OBSERVER le symptôme précis : quoi, quand, depuis quand, après quel changement ?
 2. RECUEILLIR des indices : messages d'erreur, codes POST, journaux, températures, SMART
 3. HYPOTHÈSES, classées par probabilité ET par coût de vérification
 4. TESTER une hypothèse à la fois, du moins coûteux au plus coûteux
 5. ISOLER : configuration minimale, échange d'un composant par un composant connu sain
 6. CORRIGER, puis VÉRIFIER que le symptôme a disparu (et noter ce qui a été fait)
```

Questions clés : **qu'est-ce qui a changé** récemment (mise à jour, nouveau matériel, déménagement, chute, été caniculaire) ? Le problème est-il **reproductible** (sous charge, au démarrage, au hasard) ? Les pannes **intermittentes** sont les plus difficiles : il faut des **journaux** et parfois des tests longs.

::: warn Sauvegarder d'abord
Si un disque montre le moindre signe de faiblesse (bruits, lenteurs, erreurs SMART), la **première** action est de **sauvegarder** les données importantes, avant tout test qui solliciterait davantage le disque.
:::

## 2. Les outils

| Outil | Système | Usage |
| --- | --- | --- |
| **HWiNFO** | Windows | toutes les sondes : températures, fréquences, tensions, puissance, ventilateurs ; enregistrement en CSV |
| `sensors`, `nvtop`, `htop` | Linux | températures, GPU, charge |
| **CrystalDiskInfo** | Windows | état SMART des disques, résumé « Bon / Prudence / Mauvais » |
| `smartctl -a` | Linux, Windows, macOS | état SMART détaillé ; `smartctl -t long` lance un test long du disque |
| **MemTest86** | clé USB de démarrage | test de la mémoire indépendant du système |
| **Observateur d'événements** (`eventvwr`) | Windows | journal « Système » : erreurs de disque, plantages, événements « Kernel-Power 41 » (arrêt brutal) ; `Get-WinEvent` en PowerShell |
| **Moniteur de fiabilité** (`perfmon /rel`) | Windows | historique chronologique des plantages et des installations |
| `journalctl -b -1 -p err`, `dmesg` | Linux | erreurs du démarrage précédent, messages du noyau (erreurs d'entrée/sortie, MCE, throttling) |
| outils du fabricant | tous | diagnostics intégrés aux PC de marque (souvent au démarrage : F12, ou D au démarrage d'un Mac) |

Un **écran bleu** (Windows) ou un **kernel panic** (Linux, macOS) affiche un **code d'arrêt** (par exemple `MEMORY_MANAGEMENT`, `WHEA_UNCORRECTABLE_ERROR`, `IRQL_NOT_LESS_OR_EQUAL`) : à noter, car il oriente vers le pilote, la mémoire ou le processeur en cause.

## 3. Les pannes typiques

| Symptôme | Causes probables | Tests |
| --- | --- | --- |
| **ralentissements en charge**, ventilateurs à fond, arrêt brutal sous charge | **surchauffe** : poussière, pâte thermique sèche, ventilateur en panne, flux d'air obstrué | températures avec HWiNFO pendant un test de charge ; nettoyage (module 2) |
| écrans bleus **aléatoires**, fichiers corrompus, erreurs de décompression | **mémoire** défectueuse ou réglée trop haut (XMP/EXPO) | MemTest86 ; désactiver XMP ; tester barrette par barrette |
| lenteurs extrêmes, gels de quelques secondes, bruits de clic (disque dur), erreurs d'E/S dans les journaux | **disque** défaillant | SMART (secteurs réalloués, erreurs NVMe), sauvegarde immédiate, remplacement |
| redémarrages sous forte charge (jeu, entraînement), PC qui ne démarre plus | **alimentation** sous-dimensionnée ou défaillante, connecteurs mal branchés | Kernel-Power 41 dans les journaux, essai avec une autre alimentation, vérification des câbles |
| écran noir mais PC allumé | câble, source d'entrée, carte graphique, rétroéclairage (portable : une lampe torche contre l'écran révèle parfois une image très faible) | autre câble/écran, sortie de la carte mère, écran externe sur le portable |
| lignes, taches, zones mortes, tactile fantôme | **dalle** endommagée (choc, pression) ou nappe mal connectée | test en plein écran de couleurs unies, écran externe pour isoler |
| **batterie gonflée** : coque qui se déforme, trackpad qui ne clique plus, écran de téléphone qui se décolle | gaz produit par la dégradation des cellules | **arrêter** l'appareil, ne pas charger, ne pas percer ni comprimer, faire remplacer et déposer la batterie en point de collecte |
| pas d'allumage du tout | alimentation, interrupteur, bouton de façade, carte mère | voir le cours Monter un PC (LED de diagnostic, configuration minimale) |

## 4. Lire un journal de capteurs

HWiNFO (et beaucoup d'outils de surveillance) peut **enregistrer** les capteurs dans un fichier CSV. Analyser ce journal permet de relier un ralentissement à une **cause** : c'est de l'analyse de données appliquée au matériel.

```python
import numpy as np
import pandas as pd

# Journal simulé d'un entraînement de 10 minutes, 1 mesure par seconde (à remplacer par pd.read_csv(...))
t = np.arange(600)
temperature = np.clip(45 + 0.15 * t, None, 100) + np.random.default_rng(0).normal(0, 0.7, t.size)
frequence = np.where(temperature > 97, 3200, 4800) + np.random.default_rng(1).normal(0, 40, t.size)
journal = pd.DataFrame({"temps_s": t, "cpu_temp_c": temperature.round(1), "cpu_freq_mhz": frequence.round()})

journal["temp_lissee"] = journal["cpu_temp_c"].rolling(15, center=True, min_periods=1).mean()   # le bruit ferait osciller autour du seuil
journal["bride"] = (journal["temp_lissee"] >= 97) & (journal["cpu_freq_mhz"] < 4000)
episodes = journal["bride"].ne(journal["bride"].shift()).cumsum()[journal["bride"]]
resume = journal[journal["bride"]].groupby(episodes)["temps_s"].agg(debut="min", fin="max")

print(f"température max : {journal['cpu_temp_c'].max():.1f} °C")
print(f"temps passé bridé : {journal['bride'].mean():.0%} de la session, en {len(resume)} épisode(s)")
print(f"fréquence moyenne : {journal['cpu_freq_mhz'].mean():.0f} MHz (au lieu de ≈ 4 800)")
print("premier épisode de bridage :", resume.iloc[0].to_dict() if len(resume) else "aucun")
```

Sans le lissage (moyenne glissante sur 15 secondes), le bruit de mesure ferait alterner « bridé » et « normal » autour de 97 °C et produirait des dizaines de micro-épisodes d'une seconde. Le journal montre que le processeur atteint sa limite thermique au bout d'environ 6 minutes et **perd un tiers de sa fréquence** pendant le reste de la session : la lenteur de l'entraînement n'est pas logicielle. Les mêmes outils (lissage, seuils, `groupby` sur des épisodes, agrégations) servent à analyser n'importe quelle série temporelle de capteurs.

::: quiz Quiz 1.1 — Méthode
Un PC plante depuis l'installation d'une deuxième paire de barrettes mémoire. Quel test faire en premier ?

- [ ] Remplacer l'alimentation
- [ ] Réinstaller le système
- [x] Retirer les nouvelles barrettes (revenir à la configuration qui fonctionnait), puis tester les barrettes une à une avec MemTest86, et vérifier la vitesse mémoire (4 barrettes DDR5 sont souvent instables à haute vitesse)
- [ ] Changer de processeur
  > Le changement récent est l'hypothèse la plus probable et la moins coûteuse à vérifier. On revient à l'état connu, puis on isole.
:::

::: quiz Quiz 1.2 — Disque
CrystalDiskInfo affiche « Prudence » pour un disque dur, avec 8 secteurs en attente de réallocation. Que faire ?

- [ ] Défragmenter le disque pour réparer les secteurs
- [x] Sauvegarder immédiatement les données importantes, puis planifier le remplacement du disque
- [ ] Ignorer l'alerte, 8 secteurs c'est peu
- [ ] Formater le disque en exFAT
  > Des secteurs en attente ou réalloués indiquent une dégradation de la surface, qui s'accélère souvent. La sauvegarde passe avant tout diagnostic approfondi.
:::

::: quiz Quiz 1.3 — Batterie
La coque d'un portable se soulève et le trackpad ne clique plus. Que faire ?

- [ ] Appuyer sur la coque pour la remettre en place
- [x] Éteindre l'appareil, ne plus le charger, ne pas percer ni comprimer la batterie, et la faire remplacer rapidement ; la déposer ensuite en point de collecte
- [ ] Mettre le portable au congélateur
- [ ] Continuer à l'utiliser sur secteur
  > Une batterie gonflée contient des gaz et peut s'enflammer si on l'abîme ou si on continue de la charger. C'est une urgence de sécurité, pas une simple gêne.
:::

::: exo Exercice 1 — Diagnostiquer des redémarrages aléatoires
Un serveur de calcul redémarre sans écran bleu, 2 ou 3 fois par semaine, pendant de longs entraînements. Les journaux Windows contiennent des événements « Kernel-Power 41 » sans code d'arrêt. Le serveur a reçu récemment une seconde carte graphique. Établis la liste des hypothèses, classées, et les tests correspondants.
?? Voir la solution
« Kernel-Power 41 » sans code d'arrêt signifie que le système s'est arrêté **brutalement**, sans avoir pu enregistrer de plantage : coupure d'alimentation plutôt que plantage logiciel.

| Ordre | Hypothèse | Pourquoi | Test |
| --- | --- | --- | --- |
| 1 | **alimentation** insuffisante ou à la limite depuis l'ajout de la seconde carte | changement récent, charges lourdes, arrêt brutal | additionner les puissances (pics des cartes compris) ; mesurer la consommation à la prise ; essayer avec une seule carte, ou limiter la puissance des cartes (`nvidia-smi -pl`) ; tester une alimentation plus puissante |
| 2 | **câblage** : connecteurs mal enfoncés, câble partagé entre deux cartes | changement récent | vérifier chaque connecteur, un câble par connecteur |
| 3 | **surchauffe** de l'alimentation ou d'une carte (protection OTP) | charges longues, flux d'air modifié par la seconde carte | journal HWiNFO pendant un entraînement (températures, puissance) |
| 4 | **réseau électrique** : prise, multiprise, micro-coupures | — | onduleur, autre prise |
| 5 | carte mère ou processeur | moins probable | tests de stabilité processeur seul |

Le test le plus discriminant et peu coûteux : relancer les entraînements avec une **seule** carte graphique, puis avec les deux **bridées** en puissance. Si les redémarrages disparaissent, l'alimentation (ou son câblage) est en cause.
:::

::: culture Repères
- **1947** : le « premier bug » trouvé dans un relais du Harvard Mark II (voir le cours Débogage) rappelle que le diagnostic matériel est aussi vieux que l'informatique.
- **1992-1995** : la norme **SMART** naît des travaux d'IBM (PFA, 1992) et de Compaq, puis est adoptée par l'industrie.
- **1996** : Martin Malík publie la première version de HWiNFO (alors sous DOS).

Ressources : [HWiNFO](https://www.hwinfo.com/), [CrystalDiskInfo](https://crystalmark.info/en/software/crystaldiskinfo/), [smartmontools](https://www.smartmontools.org/), [Microsoft : dépanner les écrans bleus](https://learn.microsoft.com/fr-fr/troubleshoot/windows-client/performance/stop-error-or-blue-screen-error-troubleshooting), [iFixit : guides de dépannage](https://fr.ifixit.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Méthode | symptôme précis, indices, hypothèses classées (probabilité, coût), un test à la fois, isolement, vérification ; « qu'est-ce qui a changé ? » ; sauvegarder d'abord |
| Outils | HWiNFO, sensors/nvtop, CrystalDiskInfo/smartctl, MemTest86, Observateur d'événements, Moniteur de fiabilité, journalctl/dmesg ; codes d'arrêt |
| Pannes | surchauffe, mémoire (XMP), disque (SMART), alimentation (Kernel-Power 41), écran (isoler), batterie gonflée (danger) |
| Journaux | enregistrer les capteurs, détecter les épisodes (seuils, groupby), relier lenteur et cause |

## 🔗 Voir aussi

- **Matière** : [[Cours/maintenance/Index Diagnostic & réparation|Index Diagnostic, entretien & réparation]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/maintenance/md/1-entretien-reparation-fin-de-vie|Entretien, réparation et fin de vie]]
- **Liens** : [[Cours/debogage/Index Débogage|Débogage]] · [[Cours/monter-pc/Index Monter un PC|Monter un PC]] · [[Cours/stockage/Index Stockage|Stockage]] · [[Cours/powershell/Index PowerShell|PowerShell]]
