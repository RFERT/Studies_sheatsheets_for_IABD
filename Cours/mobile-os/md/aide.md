---
title: Antisèche Android & iOS
subtitle: Architectures, bac à sable, permissions, cycle de vie et mémoire, tâches de fond, notifications push, localisation, protection des données, mises à jour, ADB, root et IA embarquée — l'essentiel sur une page.
domains: DATA, IA
tags: Android, iOS, AOSP, noyau Linux, HAL, ART, XNU, bac à sable, UID, SELinux, permissions, manifeste, Info.plist, ATT, cycle de vie, low memory killer, jetsam, Doze, WorkManager, BackgroundTasks, notifications push, FCM, APNs, géorepérage, chiffrement par fichier, MDM, Project Treble, Mainline, ADB, logcat, root, jailbreak, LiteRT, Core ML, quantification
niveau: Révision express
---

Fiche de révision des deux modules : architecture et règles du système, puis services, sécurité et IA embarquée.

## Deux architectures

| | Android | iOS |
| --- | --- | --- |
| noyau | **Linux** | **XNU** (Darwin) |
| couches | HAL → bibliothèques natives + **ART** → framework Java/Kotlin → apps | Core OS → services → frameworks (Swift) → apps |
| modèle | ouvert (AOSP), nombreux fabricants | intégré, un seul fabricant |

## Bac à sable

Android : **un UID Linux par application**, **SELinux**, signatures, stockage cloisonné. iOS : **conteneur** par application et profils de sandbox. Une application ne lit pas les données d'une autre sans passer par le système.

## Permissions

Déclarées (manifeste Android, **Info.plist** iOS) **puis demandées à l'exécution**, au moment utile. Localisation **précise ou approximative**, autorisation **ponctuelle**, **sélecteur de photos** (accès à quelques images seulement), **ATT** sur iOS (suivi publicitaire), révocation automatique des permissions des applications inutilisées. Principe : **minimisation** (RGPD).

## Mémoire et cycle de vie

Premier plan → arrière-plan → suspendu → **tué** quand la mémoire manque (*low memory killer* Android, **jetsam** iOS). L'application doit **sauvegarder et restaurer son état** : l'utilisateur ne doit pas voir la différence.

## Énergie et tâches de fond

Android : **Doze**, App Standby Buckets, **WorkManager** (tâches différées garanties). iOS : **BackgroundTasks**, modes d'arrière-plan limités (audio, navigation, VoIP). Règle : **regrouper, différer**, et préférer une notification push à une interrogation périodique.

## Notifications push

Une seule connexion persistante **partagée** par le système (**FCM** pour Android, **APNs** pour Apple) ; un **jeton par appareil** ; notifications silencieuses limitées. Ne pas mettre de **données sensibles en clair** dans le contenu.

## Localisation

Fusion GNSS + Wi-Fi + réseau + capteurs. Pour économiser la batterie et respecter la vie privée : **géorepérage** et détection d'activité plutôt qu'un suivi continu.

## Protéger les données

Chiffrement **par fichier** (Android) / **Data Protection** (iOS) ; clés liées au **code** et à l'**enclave** ; état « avant premier déverrouillage » plus protégé ; sauvegardes chiffrées de bout en bout ; **Localiser** et **verrou d'activation** ; flotte d'entreprise gérée par **MDM**.

## Mises à jour

iOS : directement par Apple. Android : **Project Treble** (séparation fabricant / système), **Mainline** (modules mis à jour par le Play Store), bulletins de sécurité mensuels. Durée de support : jusqu'à 7 ans chez certains fabricants ; **5 ans minimum** pour les nouveaux téléphones vendus dans l'UE depuis juin 2025.

## Développeur

```bash
adb devices                                  # mode développeur + débogage USB activés
adb install app-debug.apk
adb logcat -s MonApp                         # journaux filtrés
adb shell dumpsys battery                    # état de la batterie
adb shell dumpsys deviceidle force-idle      # forcer Doze pour tester
```

**Root** (Android) et **jailbreak** (iOS) cassent le modèle de sécurité : applications bancaires refusées, attestation échouée, surface d'attaque accrue.

## IA sur l'appareil ou dans le cloud ?

| Sur l'appareil | Dans le cloud |
| --- | --- |
| latence faible, hors ligne | gros modèles |
| **confidentialité** | mises à jour faciles |
| contraintes de taille et d'énergie | coût serveur, réseau requis |

Outils : **LiteRT** (ex-TensorFlow Lite), **Core ML**, ONNX Runtime, ExecuTorch ; **quantification** INT8/INT4 ; souvent **hybride** (local par défaut, cloud pour les requêtes lourdes).

```python
params = 3e9
for bits in (16, 8, 4):
    print(f"modèle de 3 milliards de paramètres en {bits} bits ≈ {params * bits / 8 / 1e9:.1f} Go")
```

::: quiz Auto-test — arrière-plan
Une application doit synchroniser des photos chaque nuit sur Android, même après un redémarrage. Quel outil ?
- [ ] Un thread lancé au démarrage de l'application
- [x] WorkManager, avec des contraintes (Wi-Fi, en charge)
- [ ] Une boucle `while True` dans un service
> WorkManager respecte Doze et les restrictions d'énergie et garantit l'exécution différée, même après un redémarrage.
:::

::: culture Ressources
- [Android Developers](https://developer.android.com/) · [Apple Platform Security Guide](https://support.apple.com/fr-fr/guide/security/welcome/web) · [LiteRT](https://ai.google.dev/edge/litert) · [Core ML](https://developer.apple.com/documentation/coreml)
:::
