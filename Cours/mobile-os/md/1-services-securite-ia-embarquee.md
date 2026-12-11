---
title: Android et iOS — notifications, sécurité, mises à jour, ADB et IA embarquée
subtitle: Comment une notification arrive sans que l'application tourne, comment le téléphone protège vos données en cas de perte, comment il se met à jour, comment l'explorer avec ADB, et quand faire tourner un modèle d'IA sur l'appareil plutôt que dans le cloud.
domains: DATA, IA
tags: Android, iOS, notifications push, FCM, APNs, jeton, localisation, géorepérage, synchronisation, chiffrement par fichier, Data Protection, verrouillage, sauvegarde, chiffrement de bout en bout, effacement à distance, Localiser, Treble, Mainline, mises à jour de sécurité, mode développeur, ADB, logcat, dumpsys, root, jailbreak, IA embarquée, NPU, LiteRT, Core ML, ONNX, quantification, Gemini Nano, Apple Intelligence, Private Cloud Compute
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer le fonctionnement des notifications push (FCM, APNs) et des services de localisation ; comprendre chiffrement, verrouillage, sauvegardes et effacement à distance ; décrire la distribution des mises à jour (Treble, Mainline) et l'importance de la durée de support ; utiliser le mode développeur et ADB pour inspecter un appareil ; mesurer les risques du root et du jailbreak ; choisir entre IA sur l'appareil et IA dans le cloud, et quantifier un modèle.
---

::: goal Prérequis
- [[Cours/mobile-os/md/0-architecture-bac-a-sable-permissions|Module 1]] ; [[Cours/firmware/md/1-tpm-enclaves-mises-a-jour|enclaves et démarrage vérifié]] ; [[Cours/gpu/md/1-vram-precision-cuda|NPU et quantification]].
:::

## 1. Notifications push, localisation et synchronisation

### Les notifications push

Une application ne tourne **pas** en permanence en arrière-plan (module 1). Comment reçoit-elle un message ? Par un **service push** du système, qui maintient **une seule** connexion permanente, très économe, entre le téléphone et les serveurs de Google ou d'Apple :

```text
 Serveur de l'application ──(jeton de l'appareil + message)──► FCM (Google) ou APNs (Apple)
                                                                   │ une connexion permanente partagée
                                                                   ▼
                                       Téléphone : le système affiche la notification ou réveille brièvement l'application
```

1. Au premier lancement, l'application obtient un **jeton** unique de l'appareil auprès du service (après autorisation des notifications) et l'envoie à son serveur.
2. Le serveur envoie ses messages au service push avec ce jeton.
3. Le système affiche la notification, ou réveille l'application quelques secondes pour qu'elle se synchronise (*notification silencieuse*, limitée en fréquence).

Bonnes pratiques : ne pas mettre de données sensibles **en clair** dans le contenu de la notification (elle transite par Google ou Apple et peut s'afficher sur l'écran verrouillé) ; préférer « Nouveau message » puis récupérer le contenu chiffré depuis son serveur ; ne pas abuser des notifications (les utilisateurs les désactivent, et le système peut les regrouper ou les différer).

### La localisation

Le système fusionne GNSS, Wi-Fi, réseau mobile et capteurs (voir le cours Smartphone) et offre aux applications des services de haut niveau, plus économes que d'interroger le GPS elles-mêmes : **fournisseur de localisation fusionnée** (Android), **Core Location** (iOS), **géorepérage** (*geofencing* : être averti à l'entrée ou à la sortie d'une zone, sans suivre en continu), détection d'**activité** (marche, véhicule).

## 2. Protéger les données

| Protection | Principe |
| --- | --- |
| **chiffrement** (activé d'office) | Android : chiffrement **par fichier** (FBE), avec des clés dérivées du code de verrouillage et protégées par l'enclave sécurisée ; iOS : **Data Protection**, avec des classes de protection (certaines données ne sont lisibles que téléphone déverrouillé) |
| **verrouillage** | le code (PIN, mot de passe) protège les clés de chiffrement ; la biométrie n'est qu'un raccourci, et le code reste exigé après un redémarrage ; limitation des tentatives par l'enclave (délais croissants, voire effacement) |
| **avant le premier déverrouillage** | après un redémarrage, les données utilisateur restent chiffrées tant que le code n'a pas été saisi : un téléphone volé et redémarré est bien mieux protégé ; iOS redémarre même automatiquement un appareil resté longtemps verrouillé |
| **sauvegardes** | Google One / iCloud ; le chiffrement de **bout en bout** des sauvegardes (option « Protection avancée des données » chez Apple, sauvegardes chiffrées par le code de l'écran chez Google) empêche même le fournisseur de les lire, mais impose de garder une méthode de récupération |
| **localiser, verrouiller, effacer à distance** | « Localiser mon appareil » (Google), « Localiser » (Apple) ; le **verrou d'activation** (*Activation Lock*, protection contre la réinitialisation d'usine) rend un téléphone volé inutilisable sans le compte du propriétaire |

Pour une entreprise, les outils de **gestion de flotte** (MDM : Intune, Jamf, Android Enterprise) séparent profil **professionnel** et profil **personnel** et imposent les règles (code, chiffrement, version minimale du système), avec effacement à distance des seules données professionnelles.

## 3. Les mises à jour

Les failles de sécurité des téléphones sont nombreuses et activement exploitées : la **durée de support** (combien d'années de mises à jour de sécurité) est un critère d'achat majeur.

| Système | Distribution | Durée de support |
| --- | --- | --- |
| **iOS** | Apple met à jour directement tous les appareils compatibles, le même jour | souvent 6 ans et plus de versions majeures et de correctifs |
| **Android** | historiquement lente : Google publie, puis chaque fabricant adapte et l'opérateur valide | désormais 7 ans pour les Pixel et les Galaxy haut de gamme récents ; beaucoup moins sur l'entrée de gamme |

Android a réduit sa dépendance aux fabricants :

- **Project Treble** (Android 8, 2017) sépare le système des pilotes du fabricant (interface stable du HAL) : mettre à jour le système ne demande plus de réécrire tous les pilotes ;
- **Mainline** et les **mises à jour du système Google Play** (Android 10, 2019) : des composants critiques (médias, réseau, certificats, autorisations) sont mis à jour **directement** par Google, comme des applications ;
- les **bulletins de sécurité** mensuels publiés par Google indiquent les failles corrigées ; le niveau de correctif est visible dans les réglages.

Depuis juin 2025, le règlement européen d'écoconception impose aux fabricants de smartphones vendus dans l'Union de fournir des mises à jour du système pendant **au moins 5 ans** après la fin de la mise sur le marché d'un modèle (voir le cours Smartphone).

## 4. Mode développeur, ADB, root et jailbreak

Sous Android, le **mode développeur** s'active en touchant 7 fois « Numéro de build » dans les réglages. Il donne accès à des options (animations, limites de processus, débogage USB) et à **ADB** (*Android Debug Bridge*), l'outil en ligne de commande qui pilote l'appareil depuis un ordinateur :

```bash
adb devices                                        # appareils connectés (autoriser l'ordinateur sur le téléphone)
adb install appli-debug.apk                        # installer une application
adb shell pm list packages -3                      # applications installées par l'utilisateur
adb shell dumpsys package fr.exemple.meteo | grep permission   # permissions demandées et accordées
adb logcat -s MonAppli:V                           # journaux d'une application (débogage)
adb shell dumpsys battery                          # état de la batterie
adb shell dumpsys deviceidle force-idle            # forcer le mode Doze pour tester son application
adb shell dumpsys deviceidle unforce               # revenir à la normale
adb pull /sdcard/Download/mesures.csv .            # récupérer un fichier
```

L'équivalent côté Apple passe par Xcode (console, instruments, simulateur).

**Root** (Android) et **jailbreak** (iOS) donnent les droits **administrateur** sur le téléphone, en contournant les protections : on peut modifier le système, mais on casse le bac à sable, on rompt la chaîne de démarrage vérifié (voir le cours Firmware), on perd souvent les mises à jour automatiques, et les applications sensibles (banque, paiement sans contact, certains jeux) détectent l'état de l'appareil et refusent de fonctionner. Un jailbreak repose en plus sur l'exploitation d'une **faille** de sécurité. Pour expérimenter, un **émulateur** Android (Android Studio) ou un **téléphone dédié** aux tests est préférable à son téléphone principal.

## 5. IA sur l'appareil ou dans le cloud

| Critère | **Sur l'appareil** (NPU, GPU, CPU du téléphone) | **Dans le cloud** |
| --- | --- | --- |
| latence | très faible, pas de réseau | dépend du réseau (dizaines à centaines de ms) |
| confidentialité | les données ne quittent pas l'appareil | données envoyées au serveur (à protéger, RGPD) |
| hors ligne | fonctionne | ne fonctionne pas |
| coût | gratuit pour le fournisseur (calcul chez l'utilisateur) | coût serveur par requête |
| taille du modèle | limitée par la mémoire (8 à 16 Go partagés) et la chaleur : modèles de quelques milliards de paramètres **quantifiés** au maximum | modèles très grands |
| énergie | consomme la batterie | consomme le réseau et l'énergie du datacenter |

Exemples : transcription et traduction hors ligne, flou d'arrière-plan, reconnaissance de texte dans les photos, clavier prédictif, résumés de notifications. Les systèmes proposent des modèles intégrés (**Gemini Nano** via AICore sur Android, modèles d'**Apple Intelligence**), et des formats pour embarquer ses propres modèles : **LiteRT** (ex-TensorFlow Lite), **Core ML**, **ONNX Runtime Mobile**, ExecuTorch (PyTorch). Les approches **hybrides** se généralisent : petit modèle local par défaut, appel à un modèle plus grand dans le cloud quand c'est nécessaire (Apple a conçu pour cela un cloud « privé », *Private Cloud Compute*, qui ne conserve pas les données).

La **quantification** est la clé de l'IA embarquée : stocker les poids en 8 ou 4 bits au lieu de 32 divise la taille du modèle et le trafic mémoire, pour une perte de qualité souvent faible.

```python
import numpy as np

rng = np.random.default_rng(0)
poids = rng.normal(0, 0.05, size=(512, 512)).astype(np.float32)      # une couche d'un petit réseau
x = rng.normal(0, 1, size=512).astype(np.float32)

def quantifier_int8(w):
    echelle = np.abs(w).max() / 127                                   # quantification symétrique par tenseur
    q = np.clip(np.round(w / echelle), -127, 127).astype(np.int8)
    return q, echelle

q, echelle = quantifier_int8(poids)
sortie_ref = poids @ x
sortie_q = (q.astype(np.float32) * echelle) @ x                         # déquantifier puis calculer
erreur = np.linalg.norm(sortie_q - sortie_ref) / np.linalg.norm(sortie_ref)
print(f"taille : {poids.nbytes // 1024} Kio → {q.nbytes // 1024} Kio ; erreur relative sur la sortie : {erreur:.2%}")

def tient_sur_le_telephone(params_milliards, bits, memoire_dispo_go=4):
    taille = params_milliards * bits / 8
    return f"{params_milliards} Md de paramètres en {bits} bits = {taille:.1f} Go → {'oui' if taille <= memoire_dispo_go else 'non'}"

for p, b in [(1, 16), (3, 4), (8, 4), (8, 16)]:
    print(tient_sur_le_telephone(p, b))
```

On quantifie en pratique **par canal** ou par groupes de poids (meilleure précision), on **calibre** les activations sur un échantillon de données, et l'on **mesure** la qualité sur une tâche réelle avant de déployer (voir le cours MLOps).

::: quiz Quiz 2.1 — Push
Pourquoi une application de messagerie n'a-t-elle pas besoin de rester active en arrière-plan pour recevoir les messages ?

- [ ] Parce que le téléphone télécharge tous les messages du monde
- [x] Parce que le système maintient une unique connexion avec le service push (FCM ou APNs), par laquelle le serveur de l'application fait arriver ses notifications
- [ ] Parce que les SMS transportent les messages
- [ ] Parce que l'application vérifie chaque seconde
  > Une seule connexion partagée par toutes les applications est bien plus économe que des dizaines d'applications qui interrogent chacune leur serveur. Le contenu sensible devrait être récupéré ensuite, chiffré, plutôt que transporté dans la notification.
:::

::: quiz Quiz 2.2 — Verrouillage
Pourquoi un téléphone redémarré exige-t-il le code, même si la reconnaissance faciale est activée ?

- [ ] Pour vérifier la date
- [x] Parce que les clés qui déchiffrent les données utilisateur sont dérivées du code et protégées par l'enclave : après un redémarrage, seul le code permet de les reconstituer ; la biométrie n'est qu'un raccourci une fois le code saisi
- [ ] Parce que la caméra est éteinte
- [ ] Parce que la batterie est faible
  > Cet état « avant le premier déverrouillage » est le plus protégé. C'est aussi pourquoi un code long vaut mieux qu'un code à 4 chiffres.
:::

::: quiz Quiz 2.3 — IA embarquée
Une application doit transcrire en direct des entretiens médicaux, y compris sans réseau. Quelle approche privilégier ?

- [ ] Envoyer l'audio en continu à un grand modèle dans le cloud
- [x] Un modèle de transcription exécuté sur l'appareil (quantifié, accéléré par le NPU) : faible latence, fonctionnement hors ligne, et les données de santé ne quittent pas le téléphone
- [ ] Désactiver la transcription
- [ ] Rooter le téléphone
  > Les contraintes (hors ligne, données de santé sensibles) désignent l'inférence locale. Un post-traitement plus lourd (résumé) peut se faire ensuite côté serveur, avec consentement et protections adaptées.
:::

::: exo Exercice 2 — Tester le comportement d'une application de capteurs
Ton application Android collecte les mesures de l'accéléromètre pendant les trajets et les envoie à un serveur. Des utilisateurs signalent des trous dans les données la nuit et une batterie qui se vide vite. Propose une démarche de diagnostic avec ADB et des corrections.
?? Voir la solution
**Diagnostic** :

```bash
adb logcat -s CollecteCapteurs:V                       # que fait l'application, à quelles heures ?
adb shell dumpsys deviceidle force-idle                # simuler la nuit (Doze) et observer les trous
adb shell dumpsys batterystats --reset                 # remettre les statistiques à zéro, puis utiliser l'appli…
adb shell dumpsys batterystats fr.exemple.collecte     # … et voir réveils, verrous de réveil (wakelocks), réseau
adb shell am get-standby-bucket fr.exemple.collecte    # dans quelle catégorie d'usage est-elle classée ?
```

**Explications probables** : la nuit, le téléphone est en **Doze** et l'application en catégorie d'usage « rare » : ses réveils et son réseau sont différés, d'où les trous si elle n'enregistre pas localement. La batterie se vide parce que l'application maintient un **verrou de réveil** ou envoie chaque mesure immédiatement.

**Corrections** :

1. collecter seulement pendant les **trajets** (API de détection d'activité ou de transitions) plutôt qu'en continu ;
2. pendant un trajet, un **service de premier plan** avec notification visible (collecte légitime et transparente), échantillonnage adapté (20 à 50 Hz suffisent pour la plupart des analyses), et **regroupement** des mesures en mémoire (*batching* des capteurs, pris en charge par le processeur de capteurs) ;
3. **stocker localement** (base SQLite/Room), puis envoyer par **WorkManager**, avec contraintes (réseau disponible, de préférence Wi-Fi ou en charge) ;
4. supprimer tout verrou de réveil superflu ; vérifier l'effet avec `batterystats` ;
5. informer l'utilisateur et lui permettre de mettre la collecte en pause (consentement, RGPD).
:::

::: culture Repères
- **2009** : Apple lance APNs (iPhone OS 3) ; **2010** : Google lance C2DM, devenu GCM puis **Firebase Cloud Messaging** (2016).
- **2017** : Project Treble ; **2019** : Mainline. **2017** : TensorFlow Lite ; **2017** : Core ML ; **2024** : TensorFlow Lite devient **LiteRT**, et Apple présente Apple Intelligence et Private Cloud Compute.
- **2007** : premier jailbreak de l'iPhone, quelques jours après sa sortie ; la communauté Android des « ROM personnalisées » (CyanogenMod, puis LineageOS en 2016) prolonge la vie de nombreux téléphones abandonnés par leurs fabricants.

Ressources : [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging), [Apple : notifications à distance](https://developer.apple.com/documentation/usernotifications), [Android Debug Bridge](https://developer.android.com/tools/adb), [Bulletins de sécurité Android](https://source.android.com/docs/security/bulletin), [LiteRT](https://ai.google.dev/edge/litert), [Core ML](https://developer.apple.com/documentation/coreml).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Push | une connexion partagée (FCM, APNs), jeton par appareil ; notifications silencieuses limitées ; pas de données sensibles en clair |
| Localisation | fusion GNSS, Wi-Fi, réseau, capteurs ; géorepérage et détection d'activité plutôt que suivi continu |
| Protection | chiffrement par fichier / Data Protection, code + enclave, état avant premier déverrouillage, sauvegardes de bout en bout, Localiser, verrou d'activation, MDM |
| Mises à jour | iOS direct ; Android : Treble, Mainline, bulletins mensuels ; durée de support (jusqu'à 7 ans, 5 ans minimum dans l'UE depuis 2025) |
| Développeur | mode développeur, ADB (`install`, `logcat`, `dumpsys`, Doze forcé) ; root et jailbreak cassent la sécurité |
| IA embarquée | latence, confidentialité, hors ligne contre taille et énergie ; LiteRT, Core ML, ONNX, ExecuTorch ; quantification INT8/INT4 ; hybride local + cloud |

## 🔗 Voir aussi

- **Matière** : [[Cours/mobile-os/Index Android & iOS|Index Android & iOS : les fonctionnalités internes]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/mobile-os/md/0-architecture-bac-a-sable-permissions|Architecture, bac à sable, permissions, mémoire et énergie]]
- **Liens** : [[Cours/firmware/Index Firmware|Firmware]] · [[Cours/gpu/Index GPU|GPU et NPU]] · [[Cours/mlops/Index MLOps|MLOps]] · [[Cours/rgpd/Index RGPD|RGPD]]
