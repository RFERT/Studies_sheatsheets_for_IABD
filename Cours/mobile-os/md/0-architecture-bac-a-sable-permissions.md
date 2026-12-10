---
title: Android et iOS — architecture, bac à sable, permissions, mémoire et énergie
subtitle: Comment les systèmes mobiles isolent chaque application, contrôlent l'accès à vos données et à vos capteurs, et tuent ou endorment les applications pour économiser la mémoire et la batterie.
domains: DATA, IA
tags: Android, iOS, architecture, noyau Linux, XNU, HAL, ART, Kotlin, Swift, bac à sable, sandbox, UID, SELinux, permissions, permissions d'exécution, AndroidManifest, localisation approximative, sélecteur de photos, stockage cloisonné, App Tracking Transparency, cycle de vie, low memory killer, jetsam, Doze, App Standby, WorkManager, tâches de fond
niveau: Intermédiaire
duree: 65 min
objectifs: Décrire l'architecture en couches d'Android et d'iOS ; expliquer le bac à sable applicatif et ses mécanismes (UID, SELinux, signatures) ; comprendre le modèle de permissions (au manifeste, à l'exécution, granulaires) et auditer les permissions d'une application ; expliquer pourquoi les systèmes mobiles tuent ou suspendent les applications (gestion mémoire, Doze, tâches de fond) et ce que cela implique pour un développeur.
---

::: goal Prérequis
- [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]] (processus, mémoire virtuelle, droits) ; [[Cours/smartphone/Index Smartphone|Smartphone]].
:::

## 1. Deux architectures en couches

| Couche | **Android** | **iOS** (et iPadOS) |
| --- | --- | --- |
| noyau | **Linux** (modifié, avec un noyau générique commun, GKI) | **XNU** (hybride Mach + BSD), cœur de **Darwin**, partagé avec macOS |
| abstraction matérielle | **HAL** : interfaces normalisées entre le système et les pilotes des fabricants | pilotes intégrés par Apple, qui contrôle tout le matériel |
| environnement d'exécution | **ART** (*Android Runtime*) : le bytecode (issu de Kotlin ou Java) est compilé à l'avance ou à la volée en code natif | code **natif** compilé (Swift, Objective-C) |
| frameworks | Android Framework (activités, services, gestionnaires), Jetpack | Foundation, UIKit / SwiftUI, Core ML… |
| applications | Google Play, autres magasins, installation directe d'APK possible | App Store (et, dans l'Union européenne depuis 2024, magasins alternatifs encadrés par le DMA) |

Philosophies différentes : Android est **ouvert** (code source AOSP publié, dizaines de fabricants, personnalisations) ; iOS est **intégré** (un seul fabricant pour le matériel et le logiciel, contrôle strict de la distribution). Les deux convergent pourtant sur les grands principes de sécurité ci-dessous.

## 2. Le bac à sable

Chaque application s'exécute dans un **bac à sable** (*sandbox*) : elle n'accède qu'à **ses propres** fichiers et ne peut ni lire les données des autres applications, ni modifier le système.

| Mécanisme | Android | iOS |
| --- | --- | --- |
| isolation des processus | chaque application reçoit un **identifiant utilisateur Linux (UID)** distinct : le noyau applique les droits Unix habituels | chaque application a son conteneur, avec un profil de bac à sable du noyau |
| contrôle d'accès obligatoire | **SELinux** en mode strict : même un processus compromis reste confiné par la politique | profils Sandbox (Seatbelt) |
| intégrité du code | les APK sont **signés** ; une mise à jour doit avoir la même signature | le code doit être signé par Apple (ou un certificat de développeur) pour s'exécuter |
| communication entre applications | **intents**, fournisseurs de contenu (*content providers*), contrôlés par permissions | extensions, partage contrôlé par le système, schémas d'URL |
| système de fichiers | **stockage cloisonné** (*scoped storage*, Android 10-11) : accès limité aux fichiers de l'application et aux médias autorisés | conteneur par application ; accès aux fichiers via des sélecteurs du système |

Le bac à sable est la raison pour laquelle un « antivirus » sur téléphone a peu de pouvoir, et pourquoi **rooter** ou **jailbreaker** (module 2) affaiblit profondément la sécurité : on brise ces cloisons.

## 3. Les permissions

L'accès aux données **sensibles** (localisation, contacts, photos, micro, caméra, calendrier, capteurs de santé, appareils à proximité) passe par des **permissions**.

| Étape | Android | iOS |
| --- | --- | --- |
| déclaration | dans le fichier **AndroidManifest.xml** (`<uses-permission>`) | dans le fichier `Info.plist`, avec une **phrase d'explication** obligatoire montrée à l'utilisateur |
| demande | à l'**exécution**, au moment du besoin (depuis Android 6, 2015) pour les permissions « dangereuses » | à l'exécution, au premier usage |
| granularité | localisation **précise** ou **approximative**, « seulement pendant l'utilisation », accès **ponctuel** ; **sélecteur de photos** (Android 13+) qui ne donne accès qu'aux images choisies | idem : approximatif, une fois, photos sélectionnées ; **App Tracking Transparency** (iOS 14.5) pour le suivi publicitaire entre applications |
| retrait | réglages ; Android **révoque automatiquement** les permissions des applications inutilisées depuis des mois | réglages |
| transparence | indicateurs à l'écran quand la caméra ou le micro sont actifs, tableau de bord de confidentialité | indicateurs, rapport de confidentialité des applications |

Auditer les permissions **demandées** par une application est un bon réflexe, en tant qu'utilisateur comme en tant que développeur (une permission inutile inquiète les utilisateurs et complique la conformité au RGPD) :

```python
import xml.etree.ElementTree as ET

MANIFESTE = """<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="fr.exemple.meteo">
  <uses-permission android:name="android.permission.INTERNET"/>
  <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
  <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION"/>
  <uses-permission android:name="android.permission.READ_CONTACTS"/>
  <uses-permission android:name="android.permission.RECORD_AUDIO"/>
</manifest>"""

SENSIBLES = {   # permission → (niveau, question à se poser)
    "ACCESS_FINE_LOCATION": ("élevé", "la position approximative ne suffit-elle pas ?"),
    "ACCESS_BACKGROUND_LOCATION": ("très élevé", "pourquoi suivre l'utilisateur quand l'appli est fermée ?"),
    "READ_CONTACTS": ("élevé", "quel rapport avec la fonction principale ?"),
    "RECORD_AUDIO": ("élevé", "quelle fonction utilise le micro ?"),
    "ACCESS_COARSE_LOCATION": ("modéré", "nécessaire pour la météo locale"),
}
NS = "{http://schemas.android.com/apk/res/android}name"

racine = ET.fromstring(MANIFESTE)
print("application :", racine.get("package"))
for p in racine.iter("uses-permission"):
    nom = p.get(NS).rsplit(".", 1)[-1]
    niveau, question = SENSIBLES.get(nom, ("normal", "accordée automatiquement"))
    print(f"  {nom:28} [{niveau:10}] {question}")
```

Une application météo qui demande les **contacts**, le **micro** et la **localisation en arrière-plan** mérite des questions : c'est le principe de **minimisation** des données du RGPD appliqué au mobile (voir le cours RGPD).

## 4. Mémoire et énergie : le système décide

Sur un PC, une application reste ouverte tant que l'utilisateur ne la ferme pas. Sur un téléphone, mémoire et batterie sont limitées : c'est le **système** qui décide de **suspendre** ou de **tuer** les applications.

### Le cycle de vie

| État | Ce qui se passe |
| --- | --- |
| **au premier plan** | l'application est visible et active |
| **en arrière-plan** | elle n'est plus visible ; elle dispose de peu de temps (quelques secondes) pour enregistrer son état, puis est **suspendue** |
| **tuée** | quand la mémoire manque, le système termine les processus en arrière-plan, du moins important au plus important : **low memory killer** (lmkd) sous Android, **jetsam** sous iOS |

L'utilisateur ne doit **rien** remarquer : une application bien écrite **enregistre son état** (texte en cours, position dans une liste) avant d'être suspendue, et le **restaure** au retour, même si son processus a été tué entre-temps. C'est une contrainte de conception majeure : on ne garde jamais de données importantes seulement en mémoire.

### Les tâches de fond et Doze

Une application qui se réveille sans cesse en arrière-plan (synchronisation, localisation) **vide la batterie**. Les systèmes encadrent donc strictement le travail en arrière-plan :

| Mécanisme | Principe |
| --- | --- |
| **Doze** (Android 6+) | téléphone immobile, écran éteint : le réseau et les réveils des applications sont différés et regroupés dans de courtes **fenêtres de maintenance**, de plus en plus espacées |
| **App Standby Buckets** (Android 9+) | chaque application est classée selon son usage (active, fréquente, rare, restreinte) ; moins elle est utilisée, moins elle peut travailler en arrière-plan |
| **WorkManager** (Android), **BackgroundTasks** (iOS) | l'application **demande** au système d'exécuter une tâche « quand ce sera opportun » (Wi-Fi, en charge, batterie suffisante) au lieu de se réveiller elle-même |
| modes d'arrière-plan iOS | seules certaines catégories (audio, navigation, VoIP, localisation) peuvent continuer à s'exécuter ; le reste est suspendu |
| **notifications push** | plutôt que de demander sans cesse « du nouveau ? », l'application attend que son serveur **pousse** un message via le service du système (module 2) |

Pour une application de collecte de données (capteurs, localisation), cela signifie : regrouper les envois, accepter des **délais**, et tester le comportement en Doze (`adb shell dumpsys deviceidle force-idle`, module 2).

::: quiz Quiz 1.1 — Bac à sable
Comment Android empêche-t-il une application de lire les fichiers privés d'une autre ?

- [ ] Grâce à l'antivirus de Google
- [x] Chaque application s'exécute sous son propre identifiant utilisateur Linux (UID), avec ses fichiers privés, et SELinux confine en plus chaque processus
- [ ] Les fichiers sont tous publics mais cachés
- [ ] Le Play Store vérifie chaque lecture
  > C'est l'isolation multi-utilisateurs d'Unix, détournée : une application = un utilisateur. SELinux ajoute un contrôle d'accès obligatoire que même un processus compromis ne peut pas contourner.
:::

::: quiz Quiz 1.2 — Permissions
Une application de fitness veut tracer les parcours de course, y compris écran éteint. Quelle combinaison de permissions est justifiée et comment la demander ?

- [ ] Toutes les permissions dès l'installation
- [x] La localisation précise, puis la localisation en arrière-plan, demandées au moment où l'utilisateur lance une course, avec une explication claire, et éventuellement un service de premier plan avec une notification visible
- [ ] Les contacts et le micro
- [ ] Aucune, la localisation est publique
  > La demande au moment du besoin, accompagnée d'une explication, augmente l'acceptation et respecte la minimisation. Android impose de demander la localisation en arrière-plan séparément, et les deux systèmes affichent que l'application utilise la position.
:::

::: quiz Quiz 1.3 — Cycle de vie
Un utilisateur saisit un long commentaire, passe sur un appel vidéo de 20 minutes, puis revient : son texte a disparu. Quelle est l'erreur de conception ?

- [ ] Le téléphone est défectueux
- [x] L'application n'a pas enregistré son état avant d'être suspendue : le système l'a tuée en arrière-plan pour libérer de la mémoire, et elle ne l'a pas restauré
- [ ] L'appel vidéo efface la mémoire
- [ ] Il fallait désactiver Doze
  > Sur mobile, toute application en arrière-plan peut être tuée à tout moment. Il faut sauvegarder l'état (brouillon, position) aux transitions du cycle de vie et le restaurer au retour.
:::

::: exo Exercice 1 — Auditer une application de collecte de données
Ton équipe développe une application qui collecte, pour une étude de mobilité, la position des participants volontaires toutes les 5 minutes pendant un mois. Propose les permissions, la stratégie technique d'arrière-plan (Android et iOS) et les mesures de protection des données.
?? Voir la solution
**Permissions** : localisation (précise si l'étude l'exige vraiment, sinon approximative), puis localisation **en arrière-plan**, demandées dans l'application après une page d'explication (consentement éclairé de l'étude) ; notifications (pour informer de l'état de la collecte). Aucune autre permission.

**Arrière-plan** :

- Android : un **service de premier plan** de type « location » avec une **notification permanente** (obligatoire pour une collecte continue et transparente pour l'utilisateur), ou des requêtes de localisation à faible fréquence regroupées ; envoi des données au serveur par **WorkManager**, contraint au Wi-Fi ou par lots, pour économiser la batterie ; tester en Doze ;
- iOS : mode d'arrière-plan « localisation » (ou l'API des **changements significatifs** de position et des visites, plus économe), avec l'autorisation « Toujours » ; envoi des données regroupé.

**Protection** : informer clairement et recueillir le **consentement** (finalité, durée, droit de retrait), permettre de **mettre en pause** la collecte, **chiffrer** les données sur le téléphone et en transit (TLS), **pseudonymiser** côté serveur, **réduire la précision** (par exemple arrondir à 100 m) dès que l'analyse le permet, durée de conservation limitée, analyse d'impact (AIPD) puisque la localisation continue est une donnée particulièrement sensible (voir le cours RGPD).
:::

::: culture Repères
- **2007** : l'iPhone et iPhone OS ; **2008** : l'App Store et le premier téléphone Android (HTC Dream). Android a été fondé en 2003 (Andy Rubin), puis racheté par Google en 2005.
- **2014** : ART remplace la machine virtuelle Dalvik (Android 5) ; **2015** : permissions à l'exécution et Doze (Android 6). **2017** : Kotlin devient langage officiel d'Android.
- **2021** : App Tracking Transparency (iOS 14.5) ; **2024** : le règlement européen sur les marchés numériques (DMA) impose à Apple d'autoriser des magasins d'applications alternatifs dans l'Union européenne.

Ressources : [Android : architecture de la plate-forme](https://developer.android.com/guide/platform), [Android : permissions](https://developer.android.com/guide/topics/permissions/overview), [Android : Doze et App Standby](https://developer.android.com/training/monitoring-device-state/doze-standby), [Apple : sécurité des plateformes](https://support.apple.com/fr-fr/guide/security/welcome/web), [Apple : confidentialité des données utilisateur](https://developer.apple.com/documentation/uikit/protecting-the-user-s-privacy).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Architecture | Android : noyau Linux, HAL, ART, framework, ouvert (AOSP) ; iOS : XNU/Darwin, natif Swift, intégré |
| Bac à sable | un UID par application, SELinux, signatures, stockage cloisonné ; iOS : conteneurs et profils de sandbox |
| Permissions | déclarées (manifeste, Info.plist) puis demandées à l'exécution ; précise/approximative, ponctuelle, sélecteur de photos, ATT ; révocation automatique ; minimisation |
| Mémoire | premier plan, arrière-plan, suspendu, tué (low memory killer, jetsam) ; sauvegarder et restaurer l'état |
| Énergie | Doze, App Standby Buckets, WorkManager, BackgroundTasks, modes d'arrière-plan iOS ; regrouper, différer, notifications push |

## 🔗 Voir aussi

- **Matière** : [[Cours/mobile-os/Index Android & iOS|Index Android & iOS : les fonctionnalités internes]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/mobile-os/md/1-services-securite-ia-embarquee|Notifications, sécurité, mises à jour, ADB et IA embarquée]]
- **Liens** : [[Cours/systemes-exploitation/Index Systèmes d'exploitation|Systèmes d'exploitation]] · [[Cours/smartphone/Index Smartphone|Smartphone]] · [[Cours/rgpd/Index RGPD|RGPD]]
