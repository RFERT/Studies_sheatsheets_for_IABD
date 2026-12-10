---
title: Déployer et surveiller un modèle
subtitle: Mettre un modèle en production sans risque, puis détecter quand le monde change et qu'il faut le réentraîner.
domains: IA, DATA
tags: déploiement, batch, temps réel, shadow, canary, blue-green, A/B test, monitoring, dérive des données, concept drift, PSI, réentraînement
niveau: Intermédiaire
duree: 60 min
objectifs: Choisir un mode de déploiement (batch, API, streaming, embarqué) ; déployer progressivement (shadow, canary, blue-green) ; distinguer dérive des données, dérive conceptuelle et dérive des prédictions ; calculer un PSI ; définir une politique de réentraînement.
---

::: goal Ce que tu sauras faire à la fin
- Choisir entre prédiction par lots et en temps réel selon le besoin métier.
- Remplacer un modèle en production en limitant le risque.
- Mettre en place des alertes de dérive chiffrées.
:::

## 1. Quatre façons de servir des prédictions

| Mode | Principe | Latence | Exemples |
|---|---|---|---|
| **Batch** | on prédit pour tout le monde à intervalle régulier, on stocke les résultats | heures | score de churn de chaque client chaque nuit, prévisions de ventes hebdomadaires |
| **API en ligne** | une requête → une prédiction (cours FastAPI) | millisecondes | estimation de prix sur un site, recommandation à l'affichage |
| **Streaming** | le modèle consomme un flux d'événements (cours Big Data) | secondes | détection de fraude sur chaque paiement |
| **Embarqué (edge)** | le modèle tourne sur l'appareil | immédiate, hors ligne | clavier de téléphone, caméra, véhicule |

::: tip Commencer par le batch
Si le métier peut attendre le lendemain, le batch est le plus **simple** et le plus **robuste** : pas de serveur à maintenir disponible, prédictions vérifiables avant usage, facile à rejouer. Ne passer au temps réel que si la décision l'exige.
:::

## 2. Déployer progressivement

Remplacer brutalement un modèle par un autre, c'est découvrir les problèmes **sur tous les utilisateurs à la fois**. On réduit le risque :

| Stratégie | Principe | Ce qu'on apprend | Risque |
|---|---|---|---|
| **Shadow** (fantôme) | le nouveau modèle reçoit le trafic réel **en parallèle** ; ses prédictions sont journalisées mais **pas utilisées** | comportement réel, latence, écarts avec l'ancien | nul pour l'utilisateur |
| **Canary** | 1 %, puis 10 %, puis 50 %… du trafic sur le nouveau modèle | erreurs et métriques métier sur une petite population | limité et réversible |
| **Blue-green** | deux environnements complets ; on bascule tout d'un coup et on peut rebasculer immédiatement | — | retour arrière instantané |
| **A/B test** | répartition aléatoire et durable entre A et B, **test statistique** sur une métrique métier | lequel apporte vraiment plus (conversion, revenu) | demande du temps et assez de trafic |

::: warn Le meilleur modèle hors ligne n'est pas forcément le meilleur en production
Une AUC plus élevée sur le jeu de test ne garantit pas une meilleure métrique **métier** (chiffre d'affaires, satisfaction) : biais du jeu de test, effet du modèle sur le comportement des utilisateurs, latence plus élevée. Seul un test en conditions réelles (canary, A/B) tranche.
:::

## 3. Pourquoi un modèle se dégrade

Un modèle apprend une relation entre \(X\) et \(y\) **à un moment donné**. Le monde, lui, change : nouvelles habitudes, nouveaux produits, crise, saisonnalité, changement d'un capteur ou d'un formulaire en amont.

| Dérive | Ce qui change | Exemple | Détectable sans les vraies étiquettes ? |
|---|---|---|---|
| **Dérive des données** (*data drift*, *covariate shift*) | la distribution de \(X\) | l'âge moyen des clients passe de 35 à 50 ans après une campagne | **oui** |
| **Dérive conceptuelle** (*concept drift*) | la relation \(P(y \mid X)\) | après une hausse de prix, les mêmes profils résilient davantage | non : il faut les étiquettes |
| **Dérive des prédictions** | la distribution de \(\hat y\) | le taux de churn prédit passe de 5 % à 20 % | **oui** |
| **Problème de qualité** | données cassées | une colonne devient vide, une unité passe de € à k€ | **oui** |

Les vraies étiquettes arrivent souvent **en retard** (on sait qu'un client a résilié des semaines plus tard ; un défaut de paiement, des mois plus tard). D'où l'importance de surveiller aussi les **entrées** et les **sorties**.

## 4. Mesurer une dérive : le PSI

Le **Population Stability Index** compare la distribution d'une variable entre une période de **référence** (entraînement) et la période **actuelle**, découpées en classes :

\[ \text{PSI} = \sum_{i} (a_i - r_i) \, \ln\frac{a_i}{r_i} \]

où \(r_i\) et \(a_i\) sont les proportions de la classe \(i\) dans la référence et dans l'actuel. C'est une version symétrisée de la divergence de Kullback-Leibler (maths, module 8).

| PSI | Interprétation usuelle (règle empirique) |
|---|---|
| < 0,1 | stable |
| 0,1 à 0,25 | dérive modérée : à surveiller |
| > 0,25 | dérive importante : investiguer, envisager un réentraînement |

```python
import numpy as np

def psi(reference, actuel, n_classes=10, eps=1e-6):
    # classes définies par les quantiles de la RÉFÉRENCE
    bords = np.quantile(reference, np.linspace(0, 1, n_classes + 1))
    bords[0], bords[-1] = -np.inf, np.inf
    r = np.histogram(reference, bords)[0] / len(reference)
    a = np.histogram(actuel, bords)[0] / len(actuel)
    r, a = np.clip(r, eps, None), np.clip(a, eps, None)       # éviter log(0)
    return float(np.sum((a - r) * np.log(a / r)))

rng = np.random.default_rng(0)
ages_train = rng.normal(35, 10, 50_000)
print(round(psi(ages_train, rng.normal(35, 10, 5_000)), 3))   # ≈ 0 : même distribution
print(round(psi(ages_train, rng.normal(42, 10, 5_000)), 3))   # décalage de 7 ans : PSI élevé
```

::: viz normale Visualiser un décalage de distribution
mu: 0.7
sigma: 1
a: -1
b: 1
La courbe pointillée N(0, 1) joue le rôle de la distribution d'entraînement (variable standardisée) ; la courbe pleine, celle de la production. Décale μ ou change σ : la part de la population dans un même intervalle change, et c'est exactement ce que le PSI cumule classe par classe.
:::

D'autres outils existent : test de **Kolmogorov-Smirnov** (variables continues), test du χ² (catégorielles), distance de Wasserstein. Des bibliothèques comme **Evidently** ou **NannyML** produisent ces rapports automatiquement.

::: quiz Quiz 2.1 — Type de dérive
Un modèle de fraude conserve exactement la même distribution d'entrées, mais les fraudeurs ont changé de technique et le taux de fraudes détectées s'effondre. De quelle dérive s'agit-il ?
- [ ] Dérive des données
- [x] Dérive conceptuelle
- [ ] Aucune, c'est un bug d'infrastructure
> La distribution de X n'a pas changé : un test de dérive des données ne verrait rien. C'est la relation entre X et y qui a changé. Seules les étiquettes (fraudes confirmées) ou des indicateurs métier révèlent ce type de dérive — d'où l'importance de les collecter, même en retard.
:::

## 5. Que surveiller ?

| Couche | Indicateurs |
|---|---|
| Service | latence (p50, p95, p99), taux d'erreur, débit, mémoire, coût |
| Données d'entrée | valeurs manquantes, valeurs hors plage, catégories inconnues, PSI par variable |
| Prédictions | distribution des scores, taux de positifs, PSI des scores |
| Performance | métriques (AUC, MAE…) dès que les étiquettes arrivent, par segment |
| Métier | conversion, pertes évitées, plaintes |
| Équité | performances et taux de décision par groupe (cours RGPD & IA responsable) |

Journaliser pour chaque prédiction : horodatage, **version du modèle**, entrées (ou leur empreinte si données sensibles), sortie. Sans ce journal, impossible d'analyser un incident ni de constituer le prochain jeu d'entraînement.

## 6. Quand réentraîner ?

| Politique | Principe | Avantage | Inconvénient |
|---|---|---|---|
| **Périodique** | chaque semaine / mois | simple, prévisible | réentraîne inutilement, ou trop tard |
| **Sur déclenchement** | alerte de dérive ou de performance | réactif | demande une surveillance fiable |
| **Continue / en ligne** | mise à jour à chaque nouvelle donnée | suit le monde de près | instable, difficile à valider |

Dans tous les cas : le nouveau modèle passe par le **même pipeline de validation** (tests de données, évaluation sur un jeu récent, comparaison au champion) avant d'être promu — puis déploiement progressif.

::: warn Boucles de rétroaction
Un modèle influence parfois les données qui serviront à le réentraîner : un modèle de crédit qui refuse certains profils ne verra jamais s'ils auraient remboursé ; un système de recommandation n'observe que les clics sur ce qu'il a lui-même proposé. Garder une petite part de décisions **non pilotées** par le modèle (exploration) permet de mesurer ce biais.
:::

::: exo Exercice 1 — Calculer un PSI
Une variable découpée en 3 classes a les proportions de référence (0,5 ; 0,3 ; 0,2) et actuelles (0,3 ; 0,3 ; 0,4). Calcule le PSI et interprète-le.
?? Voir la solution
- Classe 1 : \((0{,}3 - 0{,}5)\ln(0{,}3/0{,}5) = (-0{,}2)(-0{,}511) = 0{,}102\)
- Classe 2 : \((0{,}3 - 0{,}3)\ln 1 = 0\)
- Classe 3 : \((0{,}4 - 0{,}2)\ln 2 = 0{,}2 \times 0{,}693 = 0{,}139\)

PSI ≈ **0,241** : dérive modérée, à la limite du seuil de 0,25. On examine la variable (changement de population, de collecte ?) et on vérifie si les performances du modèle ont bougé sur les données étiquetées les plus récentes.
:::

::: exo Exercice 2 — Plan de mise en production
Tu remplaces un modèle de scoring de crédit (décision quotidienne sur 2 000 dossiers, étiquette connue après 6 mois). Propose : la stratégie de déploiement, ce que tu surveilles les premières semaines, et le critère de retour arrière.
?? Voir la solution
**Déploiement** : d'abord **shadow** pendant 2 à 4 semaines (le nouveau modèle score tous les dossiers sans décider ; comparer distributions de scores, taux d'acceptation simulé, cas de désaccord relus par des experts), puis **canary** sur 10 % des dossiers, puis généralisation. **Surveillance immédiate** (les étiquettes n'arrivent qu'à 6 mois) : PSI des variables d'entrée et des scores, taux d'acceptation global et **par groupe** (équité), latence et erreurs, indicateurs précoces (premiers incidents de paiement à 1–3 mois). **Retour arrière** défini à l'avance : par exemple taux d'acceptation qui s'écarte de plus de 5 points de celui du champion, PSI des scores > 0,25, écart d'acceptation entre groupes au-delà d'un seuil fixé avec la conformité, ou toute erreur de service. Le retour arrière consiste à remettre l'alias `champion` sur l'ancienne version.
:::

::: culture Culture & histoire
- Le **PSI** vient du monde bancaire, où il sert depuis longtemps à surveiller la stabilité des modèles de scoring de crédit, sous le regard des régulateurs.
- **2020** — la pandémie de COVID-19 provoque des dérives brutales : des modèles de prévision de la demande, de fraude ou de logistique entraînés sur les années précédentes deviennent soudain faux, et beaucoup d'entreprises découvrent qu'elles n'avaient aucune supervision de leurs modèles.
- Les déploiements **canary** doivent leur nom aux canaris que les mineurs emmenaient dans les galeries : plus sensibles au grisou, ils donnaient l'alerte avant les humains.
- [Evidently AI (rapports de dérive open source)](https://www.evidentlyai.com/)
- [Designing Machine Learning Systems (Chip Huyen)](https://huyenchip.com/books/)
- [Google — Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml)
:::

## Synthèse

::: note À retenir
- Servir : **batch** (le plus simple), API, streaming, embarqué — selon la latence exigée.
- Déployer progressivement : **shadow** → **canary** → généralisation ; blue-green pour revenir vite ; A/B pour décider sur une métrique métier.
- Dérives : des **données** (X), **conceptuelle** (P(y|X), invisible sans étiquettes), des **prédictions**, de qualité.
- PSI \(= \sum (a_i - r_i)\ln(a_i/r_i)\) : < 0,1 stable, > 0,25 dérive importante.
- Surveiller service, entrées, sorties, performance, métier, équité ; journaliser la version du modèle.
- Réentraîner périodiquement ou sur alerte, avec validation et déploiement progressif ; attention aux boucles de rétroaction.
:::

---

## 🔗 Voir aussi

- **Matière** : [[Cours/mlops/Index MLOps|Index MLOps]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/mlops/md/0-cycle-suivi-versions|Cycle de vie, suivi d'expériences et versionnement]]
- **Servir et tester** : [[Cours/api/md/1-fastapi-ml|FastAPI — de la route au modèle de ML en production]] · [[Cours/docker/md/1-compose-production|Volumes, réseaux et Docker Compose]]
