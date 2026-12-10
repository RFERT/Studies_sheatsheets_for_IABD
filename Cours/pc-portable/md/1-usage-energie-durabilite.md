---
title: PC portable — énergie au quotidien, périphériques intégrés, ports et durée de vie
subtitle: Estimer et prolonger l'autonomie réelle, comprendre clavier, trackpad, webcam et Windows Hello, bien utiliser USB-C et docks, et faire durer sa machine.
domains: DATA, IA
tags: PC portable, autonomie, profils d'énergie, rapport de batterie, powercfg, TLP, powertop, budget de puissance, écran, Modern Standby, clavier, trackpad de précision, webcam, Windows Hello, caméra infrarouge, lecteur d'empreinte, micros, ports, USB-C, charge, dock, durée de vie, usure de la batterie, mises à jour, fin de support, réparabilité
niveau: Débutant à intermédiaire
duree: 50 min
objectifs: Estimer l'autonomie à partir d'un budget de puissance et identifier les postes qui consomment ; mesurer l'état de la batterie (rapport de batterie) et appliquer les bons réglages ; comprendre les périphériques intégrés (clavier, trackpad, webcam, Windows Hello) ; organiser la connectique d'un portable (charge USB-C, dock) ; prolonger la durée de vie (batterie, entretien, support logiciel).
---

::: goal Prérequis
- [[Cours/pc-portable/md/0-contraintes-plateformes-graphique|Module 1]] ; [[Cours/energie/Index Énergie|Énergie]] (batteries, veille).
:::

## 1. L'autonomie réelle

L'autonomie annoncée est mesurée dans des conditions favorables (luminosité réduite, lecture vidéo locale). Pour estimer **sa** propre autonomie, on dresse un **budget de puissance** :

```python
batterie_wh = 70 * 0.92                                      # 70 Wh nominaux, batterie à 92 % de santé
consommations_w = {                                          # ordres de grandeur pour un portable 14" moderne
    "écran (luminosité moyenne)": 2.5,
    "processeur et mémoire (bureautique)": 2.5,
    "Wi-Fi, SSD, divers": 1.0,
}
scenarios = {
    "bureautique": consommations_w,
    "visio (caméra, processeur occupé)": {**consommations_w, "processeur et mémoire (bureautique)": 7.0, "caméra et encodage": 1.5},
    "notebook pandas en continu": {**consommations_w, "processeur et mémoire (bureautique)": 15.0},
    "luminosité maximale + bureautique": {**consommations_w, "écran (luminosité moyenne)": 6.0},
}
for nom, postes in scenarios.items():
    total = sum(postes.values())
    print(f"{nom:36}: {total:5.1f} W → {batterie_wh / total:4.1f} h")
```

Les gros consommateurs : l'**écran** (surtout à forte luminosité, et en haute fréquence), le **processeur** sous charge, le **GPU dédié** s'il s'active, la **visioconférence** (caméra, encodage, réseau), et les **onglets** ou programmes qui tournent en arrière-plan.

| Réglage | Effet |
| --- | --- |
| profil d'énergie « économie » ou « équilibré » sur batterie | limite le turbo et la consommation |
| luminosité automatique, 60 Hz sur batterie (si l'écran est à 120 Hz et plus) | l'écran est souvent le premier poste |
| GPU intégré pour les applications qui n'ont pas besoin du dédié | évite le réveil du GPU dédié |
| gestionnaire des tâches / moniteur d'activité : programmes énergivores en arrière-plan | navigateurs, synchronisations, mises à jour |
| Linux : **TLP** ou power-profiles-daemon, **powertop** | réglages d'économie, diagnostic des réveils |

### Mesurer l'état de la batterie

```powershell
powercfg /batteryreport /output "$env:USERPROFILE\rapport-batterie.html"   # capacité d'origine vs actuelle, historique, cycles
powercfg /sleepstudy                                                        # consommation pendant le Modern Standby
```

Sous macOS : informations système → Alimentation (nombre de cycles, état) ; sous Linux : `upower -i $(upower -e | grep BAT)`. La **santé** est le rapport entre la capacité actuelle à pleine charge et la capacité d'origine ; en dessous de 80 % environ, l'autonomie devient gênante et le remplacement est conseillé.

## 2. Les périphériques intégrés

| Élément | À savoir |
| --- | --- |
| **clavier** | course, rétroéclairage, disposition (AZERTY, pavé numérique sur les 15-16") ; un clavier abîmé est souvent solidaire du châssis supérieur (réparation coûteuse) |
| **trackpad** | les « trackpads de précision » Windows (gestes à plusieurs doigts, rejet de la paume) et ceux des Mac sont bien supérieurs aux modèles anciens ; certains sont à retour **haptique** (pas de mécanisme qui s'enfonce) |
| **webcam** | 720p à 1440p ; la qualité dépend surtout du capteur et du traitement (NPU : cadrage, flou d'arrière-plan, correction du regard) ; un **cache physique** ou un interrupteur protège la vie privée |
| **Windows Hello** | reconnaissance faciale par **caméra infrarouge** (fonctionne dans le noir, résiste aux photos) ou **lecteur d'empreinte** ; les données biométriques restent sur la machine, protégées par le TPM ou l'enclave (voir le cours Firmware) ; le code PIN Windows Hello est lié **à la machine**, contrairement à un mot de passe |
| **micros et haut-parleurs** | plusieurs micros pour la réduction de bruit ; haut-parleurs souvent faibles sur les ultraportables : prévoir un casque pour les visios |

## 3. Ports, charge et docks

La plupart des portables récents se **chargent par USB-C** (USB Power Delivery, voir le cours Énergie) :

- un chargeur USB-C de **puissance suffisante** charge à pleine vitesse ; un chargeur plus faible (téléphone 20 W) charge **lentement** ou seulement à l'arrêt, et peut ne pas suffire en pleine charge de travail ;
- tous les ports USB-C ne se valent pas : charge, vidéo, Thunderbolt/USB4 peuvent être limités à certains ports (logos près des ports, fiche technique) ;
- un **dock** USB4/Thunderbolt alimenté transforme le portable en poste fixe avec un seul câble (voir le cours Connectique).

Un port **HDMI** natif et un port **USB-A** restent pratiques en déplacement (vidéoprojecteurs, clés USB) ; sinon, un petit adaptateur multiport USB-C dans le sac évite bien des soucis.

## 4. Faire durer sa machine

| Levier | Pratique |
| --- | --- |
| **batterie** | éviter de la laisser longtemps à 100 % et chaude : activer la **charge limitée** (80 %) si le portable reste branché au bureau ; ne pas la laisser à 0 % pendant des semaines ; la remplacer quand la santé chute (pièce d'origine ou de qualité équivalente) |
| **chaleur** | ne pas obstruer les grilles (lit, canapé) ; dépoussiérer ; renouveler la pâte thermique après quelques années si la machine chauffe et souffle beaucoup (voir le cours Diagnostic) |
| **transport** | housse rembourrée ; ne pas porter l'écran ouvert par le coin ; rien entre clavier et écran à la fermeture (marques sur l'écran) |
| **stockage** | garder 15 à 20 % d'espace libre sur le SSD ; sauvegardes 3-2-1 |
| **logiciel** | système et firmware à jour ; désinstaller les logiciels préinstallés inutiles |
| **support du système** | vérifier jusqu'à quand le système reçoit des **mises à jour de sécurité** : Windows 10 a perdu son support standard le **14 octobre 2025** (des mises à jour de sécurité étendues sont proposées à certaines conditions) ; un Mac reçoit des mises à jour pendant plusieurs années, puis seulement des correctifs de sécurité ; un PC qui ne peut plus être mis à jour peut souvent passer sous Linux et rester utile |

En fin de vie, on **efface** les données de façon sûre (réinitialisation avec nettoyage du disque, ou effacement sécurisé du SSD par l'outil du constructeur ; avec un disque chiffré, détruire la clé suffit), puis on **revend**, on **donne** à une association de reconditionnement, ou on dépose la machine dans une filière de **recyclage** (D3E). Voir le cours Diagnostic & réparation.

::: quiz Quiz 2.1 — Autonomie
Sur un portable de 60 Wh, quel changement prolonge le plus l'autonomie en bureautique, si l'écran consomme 4 W à luminosité maximale et 1,5 W à luminosité modérée, et le reste 3,5 W ?

- [ ] Désactiver le Bluetooth (gain de 0,05 W)
- [x] Réduire la luminosité : on passe de 7,5 W à 5 W, soit de 8 h à 12 h environ
- [ ] Changer de fond d'écran
- [ ] Débrancher la souris
  > \(60 / 7{,}5 = 8\) h contre \(60 / 5 = 12\) h. L'écran est souvent le premier poste de consommation en usage léger ; agir dessus est bien plus efficace que de couper des radios qui consomment peu.
:::

::: quiz Quiz 2.2 — Windows Hello
Pourquoi la reconnaissance faciale Windows Hello exige-t-elle une caméra infrarouge plutôt que la webcam ordinaire ?

- [ ] Pour filmer en meilleure qualité
- [x] Pour fonctionner dans le noir et résister aux tentatives d'usurpation par photo ou vidéo, grâce à une image infrarouge du visage (et souvent une mesure de profondeur)
- [ ] Parce que la webcam ordinaire est trop lente
- [ ] Pour économiser de la batterie
  > Une photo imprimée ou un écran ne renvoient pas la lumière infrarouge comme un vrai visage. Les données biométriques restent sur la machine, protégées par le matériel.
:::

::: quiz Quiz 2.3 — Charge
Un portable de 65 W ne se charge presque pas quand on l'utilise avec un chargeur USB-C de téléphone de 20 W. Pourquoi ?

- [ ] Le port est défectueux
- [x] Le chargeur fournit moins de puissance que le portable n'en consomme en fonctionnement : la batterie ne se recharge que lentement, voire se vide
- [ ] L'USB-C ne transporte pas d'énergie
- [ ] Il faut un câble HDMI
  > USB PD négocie la puissance : un chargeur de 20 W fonctionne, mais ne suffit pas à couvrir la consommation de la machine sous charge. Il faut un chargeur et un câble adaptés à la puissance du portable (65 W, 100 W…).
:::

::: exo Exercice 2 — Diagnostiquer une autonomie décevante
Un portable de 2 ans, annoncé pour « 12 heures », tient 4 heures. Le rapport de batterie indique 58 Wh de capacité d'origine, 46 Wh actuellement, 410 cycles. Le gestionnaire des tâches montre un navigateur avec 35 onglets et un outil de synchronisation très actifs ; l'écran est à 120 Hz et 100 % de luminosité. Analyse et propose un plan d'action.
?? Voir la solution
```python
origine, actuelle = 58, 46
print(f"santé de la batterie : {actuelle / origine:.0%}")
print(f"consommation moyenne observée : {actuelle / 4:.1f} W pour 4 h")
for nom, watts in [("après réglage de l'écran", 11.5 - 3.0), ("+ onglets et synchronisation maîtrisés", 11.5 - 3.0 - 2.5)]:
    print(f"{nom:40}: {watts:4.1f} W → {actuelle / watts:4.1f} h")
```

1. **Batterie** : 46/58 ≈ **79 %** de santé : l'usure explique environ un cinquième de la perte, pas la totalité.
2. **Consommation** : 46 Wh en 4 h ≈ **11,5 W**, alors qu'une bureautique sobre tourne autour de 5 à 6 W. Les causes probables : écran à 120 Hz et pleine luminosité (≈ 3 W de trop), navigateur et synchronisation actifs en permanence (≈ 2 à 3 W).
3. **Plan** : luminosité automatique et 60 Hz sur batterie ; profil d'énergie « équilibré » ; limiter les onglets (mise en veille des onglets du navigateur) ; régler la synchronisation (pause sur batterie) ; vérifier les programmes au démarrage ; mettre à jour le système et le firmware. Objectif réaliste : ≈ 6 W, soit environ **7 à 8 heures**.
4. Si l'on garde la machine longtemps : activer la **charge limitée à 80 %** quand elle reste branchée, et prévoir le **remplacement** de la batterie quand la santé passera sous 70-75 %.
:::

::: culture Repères
- **1991** : les PowerBook d'Apple placent le dispositif de pointage devant le clavier (une boule, puis un *trackpad* en 1994), disposition devenue universelle ; **1992** : l'IBM ThinkPad 700 et son TrackPoint rouge.
- **2013-2015** : trackpads de précision (Windows 8.1), puis Windows Hello (Windows 10) ; **2015** : le premier MacBook se charge par USB-C.
- **2025** : fin du support standard de Windows 10, et étiquettes européennes de réparabilité pour les smartphones et tablettes.

Ressources : [Microsoft : rapport de batterie (powercfg)](https://learn.microsoft.com/fr-fr/windows-hardware/design/device-experiences/powercfg-command-line-options), [TLP (Linux)](https://linrunner.de/tlp/), [Microsoft : fin du support de Windows 10](https://www.microsoft.com/fr-fr/windows/end-of-support), [Notebookcheck](https://www.notebookcheck.biz/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Autonomie | budget de puissance : écran, processeur, GPU dédié, visio, arrière-plan ; profils, luminosité, 60 Hz sur batterie |
| Batterie | `powercfg /batteryreport`, santé = capacité actuelle / d'origine ; charge limitée à 80 % si toujours branché |
| Périphériques | trackpad de précision, webcam et cache, Windows Hello (IR, empreinte, PIN lié à la machine), micros |
| Ports | charge USB-C (puissance du chargeur), ports aux capacités différentes, dock USB4/Thunderbolt |
| Durée de vie | chaleur, poussière, pâte thermique, transport, SSD, mises à jour ; fin de support (Windows 10 : octobre 2025) ; effacement, reconditionnement, recyclage |

## 🔗 Voir aussi

- **Matière** : [[Cours/pc-portable/Index PC portable|Index Le PC portable de l'intérieur]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/pc-portable/md/0-contraintes-plateformes-graphique|Contraintes, plates-formes, graphique hybride et extensibilité]]
- **Liens** : [[Cours/connectique/Index Connectique|Connectique]] · [[Cours/maintenance/Index Diagnostic & réparation|Diagnostic & réparation]] · [[Cours/powershell/Index PowerShell|PowerShell]]
