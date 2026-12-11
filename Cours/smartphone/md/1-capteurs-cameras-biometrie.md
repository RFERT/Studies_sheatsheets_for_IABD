---
title: Smartphone — capteurs, caméras, biométrie, audio et robustesse
subtitle: Les capteurs MEMS qui comptent vos pas, la photographie computationnelle qui compense de minuscules capteurs, la biométrie, le son, et ce que valent étanchéité et réparabilité.
domains: DATA, IA
tags: smartphone, capteurs, MEMS, accéléromètre, gyroscope, magnétomètre, baromètre, proximité, luminosité, fusion de capteurs, podomètre, caméra, capteur d'image, pixel binning, objectif, OIS, EIS, ISP, photographie computationnelle, empilement, HDR, mode nuit, portrait, biométrie, empreinte, reconnaissance faciale 3D, haptique, micros, réduction de bruit, IP68, réparabilité
niveau: Intermédiaire
duree: 70 min
objectifs: Expliquer le fonctionnement des capteurs MEMS et de la fusion de capteurs, et détecter des pas dans un signal d'accéléromètre ; décrire la chaîne photo (capteur, objectifs, stabilisation, ISP) et la photographie computationnelle (empilement, HDR, nuit, portrait) ; comparer les technologies biométriques et leurs taux d'erreur ; comprendre haptique et audio ; interpréter l'indice IP et les critères de réparabilité.
---

::: goal Prérequis
- [[Cours/smartphone/md/0-anatomie-soc-telephonie-localisation|Module 1]] : anatomie, SoC, localisation.
- Bases de NumPy et de traitement du signal (moyenne, bruit).
:::

## 1. Les capteurs

Les capteurs de mouvement sont des **MEMS** (*Micro-Electro-Mechanical Systems*) : de minuscules structures mécaniques gravées dans le silicium, dont on mesure les déplacements électriquement.

| Capteur | Mesure | Usages |
| --- | --- | --- |
| **accéléromètre** | accélération sur 3 axes (dont la gravité) | orientation portrait/paysage, podomètre, détection de chute ou d'accident |
| **gyroscope** | vitesse de rotation sur 3 axes | stabilisation d'image, jeux, réalité augmentée |
| **magnétomètre** | champ magnétique (boussole) | cap, cartes |
| **baromètre** | pression atmosphérique | altitude relative, **étage** dans un bâtiment, prévision météo |
| **proximité** | présence d'un objet proche (infrarouge) | éteindre l'écran pendant un appel |
| **luminosité ambiante** | intensité (et souvent couleur) de la lumière | luminosité automatique, True Tone |

Aucun capteur n'est parfait : l'accéléromètre est **bruité**, le gyroscope **dérive** lentement, le magnétomètre est perturbé par le métal. La **fusion de capteurs** combine leurs mesures (filtres complémentaires, filtres de Kalman) pour obtenir une orientation stable et précise. Ces traitements tournent en permanence sur un processeur basse consommation dédié (*sensor hub*), sans réveiller les gros cœurs.

### Compter les pas

```python
import numpy as np

frequence = 50                                             # 50 mesures par seconde
t = np.arange(0, 20, 1 / frequence)                        # 20 secondes de marche
cadence = 1.8                                              # pas par seconde
rng = np.random.default_rng(1)
norme = 9.81 + 2.5 * np.sin(2 * np.pi * cadence * t) + rng.normal(0, 0.8, t.size)   # |accélération| bruitée

lisse = np.convolve(norme, np.ones(9) / 9, mode="same")    # moyenne glissante : réduit le bruit

def compter_pas(signal, seuil=10.8, refractaire=0.3):
    pas, dernier = 0, -np.inf
    for i in range(1, len(signal) - 1):
        pic = signal[i] > signal[i - 1] and signal[i] >= signal[i + 1] and signal[i] > seuil
        if pic and (t[i] - dernier) > refractaire:          # un pas dure au moins 0,3 s
            pas, dernier = pas + 1, t[i]
    return pas

print("pas attendus :", round(cadence * 20), "| sur signal brut :", compter_pas(norme), "| sur signal lissé :", compter_pas(lisse))
```

Sans lissage, le bruit crée de faux pics et le compteur surestime. C'est un petit exemple de traitement de **séries temporelles** issues de capteurs, au cœur de l'IoT et de la santé connectée (voir le cours Embarqué & IoT) : on filtre, on détecte des événements, puis on peut entraîner un modèle (reconnaissance d'activité : marche, course, vélo).

## 2. Les caméras

### Le matériel

| Élément | Rôle | Ordres de grandeur |
| --- | --- | --- |
| **capteur** CMOS | des millions de photosites qui convertissent la lumière en charge électrique, derrière un filtre de couleurs (matrice de Bayer) | 1/1,3" à 1" pour les meilleurs capteurs principaux ; 12 à 200 Mpx |
| **pixel binning** | regrouper 4 ou 9 photosites voisins en un « gros » pixel | un capteur de 48 Mpx produit des photos de 12 Mpx, moins bruitées en basse lumière |
| **objectifs** | principal (grand-angle), ultra grand-angle, téléobjectif (souvent **périscope** : un prisme replie le trajet optique dans l'épaisseur du téléphone) | ouvertures f/1,4 à f/2,8 |
| **stabilisation** | **OIS** (optique : l'objectif ou le capteur bouge pour compenser le tremblement, guidé par le gyroscope) ; **EIS** (électronique : recadrage numérique) | indispensables pour les poses longues et la vidéo |
| **mise au point** | autofocus à détection de phase, parfois aidé par un capteur laser ou de profondeur | — |

La loi physique de base est implacable : un **petit capteur** capte **peu de lumière**, et le **bruit** dépend de la quantité de photons reçus (bruit de photons, qui suit une loi de Poisson). D'où l'importance du logiciel.

### La photographie computationnelle

L'**ISP** et le **NPU** traitent chaque photo par des algorithmes avancés. L'idée centrale : prendre **plusieurs images** très rapidement (souvent en continu, même avant l'appui sur le déclencheur) et les **combiner**.

```python
import numpy as np

rng = np.random.default_rng(42)
scene = np.tile(np.linspace(10, 60, 200), (100, 1))             # une « scène » sombre (photons moyens par pixel)

def prise(scene):
    return rng.poisson(scene).astype(float)                      # bruit de photons (loi de Poisson)

def rapport_signal_bruit(image):
    return float(np.mean(scene) / np.std(image - scene))

for n in (1, 4, 16):
    empile = np.mean([prise(scene) for _ in range(n)], axis=0)  # empilement de n images alignées
    print(f"{n:2} image(s) : RSB ≈ {rapport_signal_bruit(empile):5.1f}")
```

Moyenner \(N\) images multiplie le rapport signal sur bruit par environ \(\sqrt{N}\) : 4 images le doublent, 16 le quadruplent. C'est le principe du **mode nuit**, qui empile des dizaines d'images après les avoir **alignées** (le téléphone bouge) et en écartant les zones qui ont bougé (personnes, branches).

| Technique | Principe |
| --- | --- |
| **HDR** | fusionner des images sous-exposées (ciel) et surexposées (ombres) pour garder les détails partout |
| **mode nuit** | empilement de nombreuses images, alignement, débruitage |
| **portrait** | estimer la **profondeur** (double caméra, autofocus, réseau de neurones) pour flouter l'arrière-plan |
| **segmentation et réglages locaux** | un réseau de neurones distingue ciel, peau, végétation, et règle chaque zone différemment |
| **super-résolution, zoom hybride** | combiner les légers décalages entre images pour reconstruire des détails |

La contrepartie : une photo de téléphone est une **reconstruction** algorithmique, plus une simple capture. Le format **RAW** (ProRAW, DNG) conserve les données du capteur (plus ou moins pré-traitées) pour les retouches. Et la frontière avec la génération d'images par IA (retouche générative, suppression d'objets) pose des questions d'**authenticité**, auxquelles répondent des normes de traçabilité comme les *Content Credentials* (C2PA).

## 3. La biométrie

| Technologie | Principe | Remarques |
| --- | --- | --- |
| empreinte **capacitive** | une matrice capacitive mesure les crêtes et les vallées (bouton, tranche) | rapide, fiable, doigt sec |
| empreinte **optique** sous l'écran | une petite caméra photographie le doigt éclairé par l'OLED | moins chère, sensible aux reproductions 2D sur certains modèles |
| empreinte **à ultrasons** sous l'écran | cartographie 3D du relief par ultrasons | plus sûre, fonctionne doigt mouillé |
| **reconnaissance faciale 3D** (Face ID) | un projecteur infrarouge projette plus de 30 000 points, une caméra infrarouge mesure leur déformation : modèle 3D du visage | fonctionne dans le noir, résiste aux photos et à la plupart des masques |
| reconnaissance faciale **2D** | la caméra frontale seule | pratique mais trompée par une photo sur certains appareils : souvent non acceptée pour les paiements |

On compare ces systèmes par leurs **taux d'erreur** : **fausse acceptation** (un inconnu est accepté) et **faux rejet** (le propriétaire est refusé). Apple annonce par exemple une probabilité d'environ 1 sur 50 000 qu'un inconnu déverrouille avec Touch ID, et moins de 1 sur 1 000 000 pour Face ID (avec un seul visage enregistré, hors jumeaux et jeunes enfants). Le seuil de décision règle le compromis entre les deux erreurs, comme pour un classifieur (voir la courbe ROC du cours Machine Learning). Les modèles biométriques restent dans l'**enclave sécurisée** (voir le cours Firmware) ; et le **code** de déverrouillage reste la sécurité de dernier recours (après un redémarrage, ou après plusieurs échecs).

## 4. Haptique, son et micros

- **Haptique** : un moteur linéaire (LRA, *Linear Resonant Actuator*) produit des vibrations courtes et précises (le « clic » simulé d'un bouton, les retours du clavier), bien plus fines que les anciens moteurs à masse excentrique.
- **Haut-parleurs** : minuscules, souvent en stéréo (l'écouteur d'appel sert de second haut-parleur), avec un traitement numérique pour élargir l'image sonore.
- **Micros** : trois ou quatre micros MEMS permettent la **formation de faisceau** (*beamforming*) pour capter la voix dans une direction, et la **réduction de bruit** (souvent par réseau de neurones) pendant les appels et les vidéos.

## 5. Robustesse et réparabilité

### L'indice IP

L'indice **IP** (norme CEI 60529) s'écrit **IPXY** : le premier chiffre (0 à 6) indique la protection contre les **solides** (6 : étanche à la poussière), le second (0 à 9) contre les **liquides** (7 : immersion temporaire jusqu'à 1 m ; 8 : immersion plus profonde ou plus longue, selon les conditions **précisées par le fabricant**, souvent 1,5 à 6 m pendant 30 minutes). Un « X » signifie « non testé ».

Un téléphone **IP68** résiste à une immersion en eau douce dans les conditions du test, mais l'étanchéité **se dégrade** avec le temps, les chocs et les réparations ; l'eau salée, chlorée ou chaude, la pression d'un jet ou d'un saut dans l'eau ne sont pas couvertes, et la garantie exclut souvent les dégâts des eaux.

### Réparabilité

Colles, joints d'étanchéité, nappes fragiles et pièces **appariées** par logiciel (une pièce d'origine prise sur un autre téléphone peut être refusée ou limitée) compliquent les réparations. Les réglementations évoluent :

- en France, un **indice de réparabilité** sur 10 a été affiché à partir de 2021 ;
- dans l'Union européenne, depuis **juin 2025**, les smartphones et tablettes doivent afficher une **étiquette énergie** comprenant une **classe de réparabilité** (de A à E), l'endurance de la batterie (nombre de cycles) et la résistance aux chutes, et les fabricants doivent fournir des pièces détachées pendant 7 ans et des mises à jour du système pendant au moins 5 ans après la fin de la commercialisation ;
- le règlement européen sur les batteries impose par ailleurs que les batteries des appareils portables deviennent **remplaçables** par l'utilisateur, avec des exceptions, à partir de 2027.

Les réparations les plus courantes (écran, batterie, port de charge) sont traitées dans le cours Diagnostic & réparation.

::: quiz Quiz 2.1 — Photo
Pourquoi le mode nuit d'un téléphone empile-t-il plusieurs images ?

- [ ] Pour augmenter la résolution à 200 Mpx
- [x] Parce que moyenner N images alignées réduit le bruit aléatoire (le rapport signal sur bruit est multiplié par environ \(\sqrt{N}\)), ce qui compense la petite taille du capteur
- [ ] Pour économiser la batterie
- [ ] Parce que le capteur ne peut prendre qu'une couleur à la fois
  > Le bruit de photons est aléatoire d'une image à l'autre, la scène ne l'est pas : la moyenne garde la scène et atténue le bruit. L'alignement et le rejet des zones en mouvement sont les parties délicates.
:::

::: quiz Quiz 2.2 — Biométrie
Abaisser le seuil de décision d'un lecteur d'empreintes (pour qu'il refuse moins souvent le propriétaire) a quel effet ?

- [ ] Aucun effet sur la sécurité
- [x] Le taux de faux rejets baisse, mais le taux de fausses acceptations augmente : le système devient plus pratique et moins sûr
- [ ] Les deux taux baissent
- [ ] Le capteur devient plus précis
  > C'est le compromis classique d'un classifieur : déplacer le seuil échange un type d'erreur contre l'autre. Seul un meilleur capteur ou un meilleur modèle améliore les deux à la fois.
:::

::: quiz Quiz 2.3 — IP68
Un téléphone IP68 tombe dans une piscine chlorée. Que dit l'indice ?

- [ ] Il est garanti sans dommage dans toutes les conditions
- [x] Rien de certain : l'indice est obtenu en eau douce, dans des conditions précises (profondeur, durée), sur un appareil neuf ; l'eau chlorée, les chocs et l'âge peuvent compromettre l'étanchéité
- [ ] IP68 signifie résistance à l'eau salée
- [ ] L'indice ne concerne que la poussière
  > Il faut rincer à l'eau douce, sécher, ne pas charger le téléphone tant que le port est humide (les téléphones le détectent souvent), et garder à l'esprit que la garantie couvre rarement les dégâts des eaux.
:::

::: exo Exercice 2 — Reconnaître l'activité à partir de l'accéléromètre
Tu disposes de séries de mesures d'accéléromètre (norme du vecteur, 50 Hz) étiquetées « immobile », « marche » et « course ». Propose des caractéristiques simples à calculer sur des fenêtres de 2 secondes et une démarche pour entraîner un classifieur, puis implémente le calcul des caractéristiques sur des données simulées.
?? Voir la solution
Caractéristiques par fenêtre : **moyenne** et **écart-type** de la norme (l'écart-type sépare immobile / marche / course), **amplitude** (max − min), **fréquence dominante** (FFT : environ 1,6 à 2 Hz pour la marche, 2,5 à 3,5 Hz pour la course), **nombre de pics**.

```python
import numpy as np

rng = np.random.default_rng(0)
f = 50
t = np.arange(0, 2, 1 / f)                       # fenêtre de 2 secondes

def simuler(activite):
    if activite == "immobile":
        return 9.81 + rng.normal(0, 0.05, t.size)
    cadence, amplitude = (1.8, 2.5) if activite == "marche" else (2.9, 7.0)
    return 9.81 + amplitude * np.sin(2 * np.pi * cadence * t) + rng.normal(0, 0.8, t.size)

def caracteristiques(fenetre):
    centre = fenetre - fenetre.mean()
    spectre = np.abs(np.fft.rfft(centre))
    freqs = np.fft.rfftfreq(fenetre.size, 1 / f)
    return {"ecart_type": round(float(fenetre.std()), 2),
            "amplitude": round(float(np.ptp(fenetre)), 2),
            "freq_dominante": round(float(freqs[spectre.argmax()]), 2)}

for activite in ("immobile", "marche", "course"):
    print(f"{activite:9}", caracteristiques(simuler(activite)))
```

Démarche : découper les enregistrements en fenêtres (avec recouvrement de 50 %), calculer ces caractéristiques, entraîner un modèle simple (arbre de décision, forêt aléatoire), et **valider par personne** (les fenêtres d'une même personne ne doivent pas se retrouver à la fois en entraînement et en test, sinon le score est trop optimiste : c'est une fuite de données, voir le cours Machine Learning). Sur le téléphone, le modèle tourne sur le processeur de capteurs ou le NPU pour économiser la batterie.
:::

::: culture Repères
- **1969** : Willard Boyle et George Smith inventent le capteur CCD (prix Nobel 2009) ; les capteurs CMOS l'emportent ensuite dans les téléphones. **2000** : premier téléphone avec appareil photo (Sharp J-SH04).
- **2007** : l'iPhone intègre un accéléromètre ; **2010** : un gyroscope ; **2013** : Touch ID ; **2017** : Face ID.
- **2018** : le mode « Night Sight » des Pixel de Google popularise la photographie computationnelle de nuit, issue des travaux de Marc Levoy.

Ressources : [Marc Levoy : cours de photographie computationnelle](https://sites.google.com/view/marclevoylectures/), [Apple : sécurité des plateformes (Face ID, Touch ID)](https://support.apple.com/fr-fr/guide/security/welcome/web), [Android : capteurs](https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview), [C2PA (Content Credentials)](https://c2pa.org/), [Commission européenne : écoconception des smartphones](https://eur-lex.europa.eu/eli/reg/2023/1670/oj).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Capteurs | MEMS : accéléromètre, gyroscope, magnétomètre, baromètre ; proximité, luminosité ; fusion de capteurs ; filtrer avant de détecter |
| Caméras | capteur CMOS et Bayer, binning, objectifs dont périscope, OIS/EIS ; petits capteurs = bruit de photons |
| Photographie computationnelle | empilement (RSB × \(\sqrt{N}\)), HDR, nuit, portrait, segmentation ; RAW ; authenticité (C2PA) |
| Biométrie | empreinte capacitive, optique, ultrasons ; visage 3D ; fausse acceptation contre faux rejet (seuil) ; modèles dans l'enclave |
| Son | LRA, haut-parleurs stéréo, micros en faisceau, réduction de bruit neuronale |
| Robustesse | IP68 : conditions du fabricant, eau douce, appareil neuf ; réparabilité, étiquette européenne (2025), batteries remplaçables (2027) |

## 🔗 Voir aussi

- **Matière** : [[Cours/smartphone/Index Smartphone|Index Le smartphone de l'intérieur]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/smartphone/md/0-anatomie-soc-telephonie-localisation|Anatomie, SoC, téléphonie et localisation]]
- **Liens** : [[Cours/machine-learning/Index Machine Learning|Machine Learning]] · [[Cours/embarque/Index Embarqué & IoT|Embarqué & IoT]] · [[Cours/firmware/Index Firmware|Firmware]] · [[Cours/maintenance/Index Diagnostic & réparation|Diagnostic & réparation]]
