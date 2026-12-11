---
title: Soutenance — démo en direct, stress, temps et questions du jury
subtitle: Réussir la partie la plus risquée (la démo), apprivoiser le trac, tenir le temps sans sacrifier la conclusion, et transformer les questions du jury en occasion de montrer sa maîtrise.
domains: DATA, IA
tags: soutenance, démo, démonstration en direct, plan B, vidéo de secours, environnement figé, données locales, graine aléatoire, check-list, répétition, stress, trac, respiration, posture, voix, rythme, gestion du temps, repères, questions du jury, reformuler, réponse courte, je ne sais pas, contribution personnelle, confidentialité, alternance, visioconférence
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Préparer une démo robuste (scénario, données locales, environnement figé, vérifications automatiques, vidéo de secours) ; répéter efficacement et gérer le trac ; tenir le temps et savoir couper ; répondre aux questions du jury avec méthode (écouter, reformuler, répondre court, justifier, admettre une limite) ; adapter la soutenance à la visioconférence.
---

::: goal Prérequis
- [[Cours/soutenance/md/0-structure-slides|Module 1]] ; utile : [[Cours/portfolio/Index Portfolio|Portfolio]] et [[Cours/environnement-dev/Index Environnement de dev|Environnement de dev]].
:::

## 1. La démo en direct

Une démo prouve que le système **fonctionne** ; c'est souvent le moment le plus marquant d'une soutenance, et le plus risqué. La loi de Murphy y est redoutable : réseau de la salle coupé, mise à jour du système, mot de passe expiré, modèle trop long à charger, résolution du projecteur qui cache la moitié de l'écran.

### Préparer une démo robuste

| Risque | Parade |
| --- | --- |
| le réseau tombe | données et modèle **en local** ; pas de dépendance à une API externe, ou une réponse enregistrée en secours |
| l'environnement casse | environnement **figé** (versions fixées, conteneur Docker), testé la veille sur la machine de la soutenance |
| le scénario part dans tous les sens | **scénario écrit** : trois ou quatre étapes, entrées préparées, résultat attendu connu |
| le résultat change d'une fois à l'autre | **graine aléatoire fixée**, données figées |
| le chargement est long | modèle **déjà chargé**, application **déjà lancée** et onglets ouverts avant la soutenance |
| l'écran est illisible | zoom de l'éditeur et du terminal augmenté, thème clair à fort contraste, notifications désactivées |
| tout échoue malgré tout | **vidéo de secours** de la démo, ou captures dans les annexes ; on bascule sans s'excuser longuement |

::: tip Une démo raconte une histoire
Ne pas montrer « tous les écrans ». Choisir **un cas d'usage** réaliste qui illustre le message clé : *« Le gestionnaire du magasin 12 ouvre le tableau de bord lundi matin ; le système signale trois produits à risque de rupture ; il clique sur l'un d'eux et voit pourquoi. »* Annoncer ce qu'on va montrer, le montrer, puis dire ce qu'il fallait voir.
:::

### Automatiser les vérifications d'avant démo

```python
import importlib.metadata as meta
import os
import socket
import sys
import tempfile
from pathlib import Path

def port_libre(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) != 0

def verifier(fichiers, paquets, variables, port, python_min=(3, 10)):
    controles = [(f"Python ≥ {python_min[0]}.{python_min[1]}", sys.version_info[:2] >= python_min)]
    controles += [(f"fichier {f.name}", f.exists()) for f in fichiers]
    for nom, version_attendue in paquets.items():
        try:
            installee = meta.version(nom)
            controles.append((f"{nom}=={version_attendue} (installé : {installee})", installee == version_attendue))
        except meta.PackageNotFoundError:
            controles.append((f"{nom} installé", False))
    controles += [(f"variable {v}", bool(os.environ.get(v))) for v in variables]
    controles.append((f"port {port} libre pour l'application", port_libre(port)))
    for libelle, ok in controles:
        print(("✅ " if ok else "❌ ") + libelle)
    return all(ok for _, ok in controles)

with tempfile.TemporaryDirectory() as dossier:
    modele = Path(dossier) / "modele.joblib"
    modele.write_bytes(b"...")                      # simule le modèle entraîné
    donnees = Path(dossier) / "demo_magasin12.csv"  # oublié : la vérification doit le signaler
    os.environ["DEMO_MODE"] = "1"
    pret = verifier([modele, donnees], {"pip": meta.version("pip"), "paquet-inexistant": "1.0"},
                    ["DEMO_MODE", "CLE_API_METEO"], port=8765)
    print("Prêt pour la démo" if pret else "Corriger les ❌ avant la soutenance")
```

Ce genre de script, lancé une heure avant puis juste avant de passer, transforme une angoisse diffuse en liste de contrôles.

## 2. Répéter et gérer le stress

### Répéter efficacement

- Répéter **à voix haute**, debout, chronomètre en main : relire ses diapositives dans sa tête ne prépare ni le débit ni les transitions.
- Au moins **trois répétitions complètes**, dont une devant quelqu'un (un camarade, un proche) qui pose des questions, et une **enregistrée** pour repérer les tics de langage (« euh », « du coup », « voilà »).
- **Mémoriser les 30 premières secondes** et la conclusion : le début est le moment le plus stressant, et la conclusion celle qu'on risque de bâcler.
- Répéter la **démo dans les conditions réelles** (même ordinateur, même résolution, si possible dans la salle).

### Le trac

Le trac est **normal** et ne disparaît pas complètement ; même les orateurs expérimentés le ressentent. Un niveau d'activation modéré aide à rester concentré : c'est l'idée qu'on rattache souvent à la loi de Yerkes-Dodson (1908), même si la célèbre courbe en « U inversé » en est une généralisation plus tardive. L'objectif est de le **canaliser**, pas de le supprimer.

| Levier | Concrètement |
| --- | --- |
| préparation | la meilleure arme : un contenu maîtrisé et répété réduit l'incertitude |
| respiration | quelques respirations lentes avant de commencer, expiration plus longue que l'inspiration |
| posture | ancré sur les deux pieds, face au jury, mains libres ou une télécommande ; éviter de se cacher derrière l'écran |
| voix | parler un peu plus **lentement** et plus **fort** qu'on ne le croit ; marquer des pauses après les idées importantes |
| regard | regarder les membres du jury, pas l'écran ; jeter un œil à la diapositive puis revenir vers eux |
| interprétation | se dire « je suis enthousiaste » plutôt que « je dois me calmer » : une étude d'Alison Wood Brooks (2014) suggère que requalifier l'anxiété en excitation améliore les performances orales |
| arrivée | arriver en avance, installer et tester le matériel, boire de l'eau |

Un trou de mémoire ? Regarder la diapositive (le titre-assertion sert d'aide-mémoire), marquer une pause, reprendre. Le jury remarque rarement une pause de deux secondes ; il remarque une excuse prolongée.

## 3. Tenir le temps

Dépasser le temps imparti est l'erreur la plus fréquente, et l'une des plus pénalisantes : le jury coupe souvent avant la conclusion et les résultats.

- Utiliser les **repères chronométrés** du module 1 et une montre ou le minuteur du mode présentateur.
- Prévoir des **parties compressibles** (un détail de réalisation, un deuxième exemple) qu'on saute si l'on est en retard, sans le dire.
- Ne **jamais sacrifier** les résultats ni la conclusion : en retard, on résume la partie en cours en une phrase et on passe aux résultats.
- Si le jury interrompt avec une question en cours d'exposé, répondre brièvement et proposer d'y revenir à la fin si la réponse est longue.

## 4. Les questions du jury

La séance de questions est souvent **aussi longue que l'exposé** et pèse beaucoup dans la note : c'est là que le jury vérifie la compréhension et la contribution réelle.

### La méthode

1. **Écouter jusqu'au bout**, sans couper ; noter les mots-clés si la question est multiple.
2. **Reformuler** si la question est ambiguë : *« Si je comprends bien, vous demandez pourquoi nous n'avons pas utilisé un réseau de neurones ? »* Cela gagne quelques secondes et évite de répondre à côté.
3. **Répondre d'abord, justifier ensuite** : une phrase de réponse directe, puis l'argument, éventuellement la diapositive de secours.
4. **Être bref** : 30 secondes à une minute ; le jury relancera s'il veut plus de détails.
5. **Vérifier** si nécessaire : *« Est-ce que cela répond à votre question ? »*

### Les types de questions

| Type | Exemple | Stratégie |
| --- | --- | --- |
| **justification** | « Pourquoi ce modèle ? » | critères de choix, alternatives testées, compromis (voir les annexes) |
| **compréhension** | « Comment fonctionne la validation temporelle ? » | expliquer simplement, avec un exemple |
| **limites** | « Que se passe-t-il si les données changent ? » | reconnaître la limite, montrer qu'on l'a anticipée (suivi, réentraînement) |
| **contribution** | « Qu'avez-vous fait personnellement ? » | « je » précis, exemples concrets, sans dénigrer l'équipe |
| **ouverture** | « Comment passeriez-vous à 100 fois plus de données ? » | raisonner à voix haute, nommer les goulots et les solutions |
| **hors sujet ou piège** | une question sur une technologie jamais utilisée | dire ce qu'on sait, reconnaître le reste, relier à ce qu'on a fait |

### Ne pas savoir

Inventer une réponse est la pire option : le jury s'en aperçoit presque toujours. Mieux vaut **admettre et raisonner** : *« Je ne l'ai pas mesuré. Je pense que l'effet serait…, parce que… Pour le vérifier, je ferais… »* Cela montre une démarche scientifique, ce que le jury évalue.

À éviter aussi : contester la pertinence de la question, se justifier longuement, rejeter la faute sur l'équipe, l'encadrant ou l'entreprise.

### Alternance et confidentialité

Pour un bilan d'alternance, préparer avec le tuteur ce qu'on peut montrer : données **anonymisées** ou synthétiques, chiffres remplacés par des ordres de grandeur ou des pourcentages, captures floutées. Si une question porte sur une information confidentielle : *« Je ne peux pas donner le chiffre exact pour des raisons de confidentialité, mais l'ordre de grandeur est… »*

### En visioconférence

Caméra à hauteur des yeux, regard vers la caméra quand on parle, éclairage de face, micro testé, **partage d'une seule fenêtre** (pas de l'écran entier, pour éviter les notifications), et la vidéo de secours de la démo prête à être partagée si la connexion faiblit.

::: quiz Quiz 2.1 — Démo
Pendant la soutenance, l'application de démo affiche une erreur de connexion à l'API météo. Quelle réaction est la meilleure ?

- [ ] Déboguer en direct devant le jury jusqu'à ce que ça marche
- [ ] S'excuser longuement et passer directement à la conclusion
- [x] Dire en une phrase que le service externe ne répond pas, basculer sur la vidéo ou les captures de secours, et poursuivre le scénario prévu
- [ ] Ignorer l'erreur et décrire ce qui aurait dû s'afficher, sans support
  > Le plan B préparé permet de montrer le résultat sans perdre de temps ni d'assurance. Déboguer en direct consomme le temps de la soutenance ; s'excuser longuement attire l'attention sur l'incident. La leçon pour la prochaine fois : ne pas dépendre d'une API externe pendant la démo.
:::

::: quiz Quiz 2.2 — Temps
À 15 minutes sur 20, tu n'as pas fini la partie réalisation, et il reste les résultats, les limites et la conclusion. Que faire ?

- [ ] Finir la réalisation en détail, puis s'arrêter quand le jury coupe
- [x] Résumer en une phrase la fin de la réalisation, puis passer aux résultats et à la conclusion, quitte à ne citer les limites qu'en une phrase
- [ ] Accélérer fortement le débit pour tout dire
- [ ] Demander au jury s'il préfère les résultats ou la réalisation
  > Les résultats et la conclusion portent le message clé : ce sont les dernières parties à sacrifier. Les parties compressibles prévues à l'avance permettent ce rattrapage sans improvisation.
:::

::: quiz Quiz 2.3 — Questions
Le jury demande : « Avez-vous essayé un modèle de type transformer pour ces séries temporelles ? » Tu ne l'as pas fait. Quelle réponse est la meilleure ?

- [ ] « Oui, mais les résultats étaient moins bons. »
- [ ] « Ce n'était pas demandé dans le sujet. »
- [x] « Non. Nous avons comparé une baseline saisonnière et un gradient boosting, qui atteignait déjà l'objectif avec un coût d'entraînement faible. Un transformer pourrait capter des dépendances longues ; ce serait une piste si nous disposions de plus d'historique. »
- [ ] « Je ne sais pas ce que c'est. »
  > On répond honnêtement d'abord (« non »), on justifie le choix fait et on ouvre une piste argumentée. Mentir est risqué (le jury demandera les chiffres), et contester la question donne une impression de fermeture.
:::

::: exo Exercice 2 — Préparer les questions du jury
Ton projet : une application qui classe automatiquement les tickets de support client en 8 catégories, avec un modèle de langage affiné, une précision de 91 % contre 74 % pour l'ancien système à mots-clés, développée en équipe de trois, déployée en test dans l'entreprise d'alternance d'un des membres. Écris cinq questions probables du jury (une par type : justification, compréhension, limites, contribution, ouverture) et une réponse de 3 à 4 phrases pour chacune.
?? Voir la solution
**1. Justification** : « Pourquoi un modèle de langage affiné plutôt qu'une classification TF-IDF avec régression logistique ? »
→ « Nous avons testé les deux. TF-IDF avec régression logistique atteignait 85 %, le modèle affiné 91 %, surtout grâce aux tickets mal orthographiés ou ambigus. Le coût d'inférence reste acceptable : 40 ms par ticket sur CPU. La diapositive 19 en annexe montre la comparaison complète. »

**2. Compréhension** : « Que signifie précisément vos 91 % ? Sur quel jeu ? »
→ « C'est l'exactitude sur 2 000 tickets des deux derniers mois, jamais vus pendant l'entraînement. Comme les catégories sont déséquilibrées, nous suivons aussi le F1 macro, à 0,87. La catégorie la plus difficile est "facturation contre résiliation", souvent confondues. »

**3. Limites** : « Que se passe-t-il quand un nouveau produit génère de nouveaux types de tickets ? »
→ « Le modèle les classera dans une catégorie existante, probablement à tort. Nous affichons un score de confiance, et sous 0,6 le ticket part en tri manuel. Les tickets corrigés par les agents alimentent un réentraînement mensuel. Détecter automatiquement une nouvelle catégorie reste une piste non traitée. »

**4. Contribution** : « Qu'avez-vous fait personnellement ? »
→ « J'étais responsable des données et de l'évaluation : extraction et anonymisation des tickets, définition du jeu de test temporel, analyse des erreurs par catégorie. L'affinage du modèle a été fait par un camarade, et l'intégration dans l'outil de l'entreprise par le troisième membre. J'ai aussi écrit le script d'évaluation utilisé par toute l'équipe. »

**5. Ouverture** : « Et si l'entreprise voulait traiter 50 000 tickets par jour en 5 langues ? »
→ « 50 000 tickets représentent environ 35 minutes de calcul séquentiel à 40 ms : un traitement par lots ou deux à trois instances suffiraient. Pour les langues, il faudrait un modèle multilingue et un jeu de test par langue, car la performance varie fortement. Je surveillerais aussi le coût et la latence avec les outils d'observabilité. »
:::

::: culture Repères
- **1908** : Robert Yerkes et John Dodson publient leurs expériences sur la relation entre intensité d'une stimulation et apprentissage chez la souris ; la courbe en « U inversé » liant stress et performance en est une interprétation popularisée plus tard.
- **1984** : lors de la présentation du premier Macintosh, Steve Jobs fait « parler » l'ordinateur sur scène ; les démos de lancement de produit deviennent un exercice à part entière, avec leurs échecs célèbres en direct.
- **2014** : Alison Wood Brooks publie *Get Excited*, qui montre en laboratoire l'effet positif de la requalification de l'anxiété en excitation avant une prise de parole.

Ressources : [Brooks (2014), Get Excited (DOI)](https://doi.org/10.1037/a0035325), [Conseils de présentation de conférences scientifiques (Penn State, assertion-evidence)](https://www.assertion-evidence.com/), [Docker : figer un environnement](https://docs.docker.com/get-started/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Démo | un cas d'usage scénarisé ; local, environnement figé, graine fixée, application déjà lancée, zoom ; vérifications automatiques ; vidéo de secours |
| Répétition | à voix haute, chronométrée, devant quelqu'un, enregistrée ; début et conclusion mémorisés ; démo dans les conditions réelles |
| Trac | normal et utile à dose modérée ; préparation, respiration, posture, voix lente, pauses, requalification en enthousiasme |
| Temps | repères, parties compressibles, ne jamais sacrifier résultats et conclusion |
| Questions | écouter, reformuler, répondre puis justifier, court ; admettre et raisonner plutôt qu'inventer ; diapositives de secours |
| Contexte | confidentialité en alternance ; visioconférence : une fenêtre partagée, caméra, micro testé |

## 🔗 Voir aussi

- **Matière** : [[Cours/soutenance/Index Soutenance|Index Soutenance & prise de parole]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/soutenance/md/0-structure-slides|Structurer une présentation et concevoir des slides lisibles]]
- **Liens** : [[Cours/portfolio/Index Portfolio|Portfolio]] · [[Cours/entretiens/Index Entretiens|Préparation aux entretiens]] · [[Cours/anglais-technique/Index Anglais technique|Anglais technique]] · [[Cours/storytelling/Index Storytelling|Storytelling]]
