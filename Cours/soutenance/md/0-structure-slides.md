---
title: Soutenance — structurer une présentation et concevoir des slides lisibles
subtitle: Une soutenance se prépare comme un projet. Partir du message clé, construire un plan adapté au jury et au temps imparti, puis concevoir des diapositives qui appuient le discours au lieu de le remplacer.
domains: DATA, IA
tags: soutenance, prise de parole, présentation, jury, message clé, plan, structure, budget de temps, slides, diapositives, titre-assertion, assertion-evidence, une idée par diapositive, police, contraste, WCAG, accessibilité, schéma, code à l'écran, graphique, annexes, diapositives de secours, numérotation, PowerPoint, Beamer, Marp, reveal.js, alternance, mémoire
niveau: Débutant à intermédiaire
duree: 60 min
objectifs: Identifier ce que le jury évalue ; formuler le message clé d'une soutenance ; construire un plan et un budget de temps adaptés (projet, alternance, mémoire) ; concevoir des diapositives lisibles (titres-assertions, une idée par diapositive, taille de police, contraste mesuré, schémas, code et graphiques lisibles) ; préparer des diapositives de secours pour les questions.
---

::: goal Prérequis
- Aucun. Utile : [[Cours/storytelling/Index Storytelling|Storytelling]] et [[Cours/vulgarisation/Index Vulgarisation|Vulgarisation]].
:::

## 1. Ce que le jury évalue

Une soutenance (projet annuel, bilan d'alternance, mémoire) n'est pas un résumé exhaustif du travail : c'est une **démonstration** en temps limité. Le jury cherche en général à vérifier quatre choses :

| Critère | Question implicite du jury | Ce qui le prouve |
| --- | --- | --- |
| **compréhension** | « Maîtrise-t-il ce qu'il a fait ? » | justification des choix, réponses aux questions |
| **contribution** | « Qu'a-t-il fait lui-même ? » | « je » distingué de « nous », exemples précis |
| **résultat** | « Est-ce que ça marche, et à quel point ? » | métriques comparées à une baseline, démo |
| **communication** | « Saurait-il le présenter à un client ou à sa direction ? » | clarté, structure, respect du temps |

Lire attentivement la **grille d'évaluation** ou les consignes quand elles existent : durée, attendus, part de démo, présence obligatoire de certaines sections (retour d'expérience, aspects éthiques ou juridiques).

## 2. Partir du message clé

Avant d'ouvrir un logiciel de présentation, écrire **en une ou deux phrases** ce que le jury doit retenir :

> *« Nous avons construit un système qui prévoit les ruptures de stock de 40 magasins une semaine à l'avance, en réduisant les ruptures de 18 % lors d'un test sur 6 semaines ; ma contribution principale est le pipeline de données et la validation temporelle. »*

Toutes les diapositives doivent **servir** ce message. Ce qui ne le sert pas va en annexe ou disparaît, même si cela a demandé beaucoup de travail : c'est la difficulté principale d'une soutenance.

## 3. Construire le plan

### Un plan type pour un projet data / IA

| Partie | Contenu | Part du temps |
| --- | --- | --- |
| **1. Contexte et problème** | pour qui, quel enjeu, pourquoi c'est difficile | ~10 % |
| **2. Objectifs et contraintes** | ce qui était attendu, critères de réussite, contraintes (données, délais, RGPD) | ~5 % |
| **3. Démarche et architecture** | schéma d'ensemble, choix techniques **et leurs raisons** | ~20 % |
| **4. Réalisation** | deux ou trois points saillants, une vraie difficulté et sa solution | ~25 % |
| **5. Résultats** | métriques contre baseline, démo ou captures | ~20 % |
| **6. Limites et perspectives** | ce qui ne marche pas encore, pistes priorisées | ~10 % |
| **7. Conclusion** | rappel du message clé, apprentissages | ~10 % |

Variantes :
- **bilan d'alternance** : ajouter l'entreprise et le poste en introduction, et un **retour d'expérience** (compétences acquises, lien entre école et entreprise) ; respecter la **confidentialité** (données anonymisées, chiffres sensibles remplacés par des ordres de grandeur, accord du tuteur) ;
- **mémoire** : problématique formulée en question, état de l'art, méthodologie, résultats, discussion ; la soutenance met l'accent sur la problématique et les conclusions, pas sur chaque chapitre.

### Le budget de temps

On parle en moyenne **une à deux minutes par diapositive** de contenu : une soutenance de 20 minutes compte souvent 12 à 18 diapositives, sans les annexes. Prévoir une marge de 5 à 10 % : on parle toujours plus longtemps le jour J qu'en répétition (questions, transitions, démo).

```python
PLAN = [  # (partie, poids relatif, nombre de diapositives)
    ("Contexte et problème", 2, 2), ("Objectifs et contraintes", 1, 1),
    ("Démarche et architecture", 4, 3), ("Réalisation", 5, 4),
    ("Résultats et démo", 4, 3), ("Limites et perspectives", 2, 1), ("Conclusion", 2, 1),
]

def budget(duree_min: float, marge: float = 0.08) -> None:
    utile = duree_min * (1 - marge)
    total_poids = sum(p for _, p, _ in PLAN)
    ecoule = 0.0
    print(f"{'Partie':28} {'min':>5} {'diapos':>6} {'min/diapo':>9}   repère")
    for partie, poids, diapos in PLAN:
        minutes = utile * poids / total_poids
        ecoule += minutes
        alerte = "  ⚠ trop dense" if minutes / diapos < 0.75 else ""
        print(f"{partie:28} {minutes:5.1f} {diapos:6} {minutes / diapos:9.1f}   à {ecoule:4.1f} min{alerte}")
    print(f"marge de sécurité : {duree_min * marge:.1f} min ; diapositives : {sum(d for *_, d in PLAN)}")

budget(20)
```

Les **repères** (« vers 6 minutes 30, je dois attaquer la réalisation ; à 11 minutes, les résultats ») permettent de savoir pendant la soutenance si l'on est en retard.

## 4. Des diapositives lisibles

### Les principes

- **Une idée par diapositive**, exprimée dans un **titre-assertion** : une phrase complète qui dit ce qu'il faut retenir (*« La validation aléatoire surestimait le score de 30 % »*) plutôt qu'un titre-sujet (*« Validation »*). C'est l'approche *assertion-evidence* : le titre affirme, le corps (graphique, schéma, capture) prouve.
- **Peu de texte** : le public lit plus vite qu'on ne parle, et ne vous écoute plus pendant qu'il lit. Si une diapositive se comprend sans l'orateur, c'est un document, pas un support.
- **Des caractères grands** : viser au moins 24 points pour le corps, davantage pour les titres ; tester depuis le fond de la salle ou en réduisant la fenêtre.
- **Un contraste suffisant** : les projecteurs délavent les couleurs ; les règles d'accessibilité WCAG (niveau AA) exigent un rapport d'au moins **4,5:1** pour le texte courant et **3:1** pour le gros texte.
- **Des diapositives numérotées** : le jury peut dire « revenons à la diapositive 12 ».
- **Une charte sobre** et constante : deux polices au maximum, une couleur d'accent pour attirer l'œil sur l'essentiel (voir le cours Storytelling).

```python
def luminance(hexa: str) -> float:
    """Luminance relative WCAG 2.2 d'une couleur sRGB « #rrggbb »."""
    canaux = [int(hexa.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lineaires = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in canaux]
    r, g, b = lineaires
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def contraste(texte: str, fond: str) -> float:
    l1, l2 = sorted((luminance(texte), luminance(fond)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)

for texte, fond, usage in [("#000000", "#ffffff", "noir sur blanc"),
                           ("#9ca3af", "#ffffff", "gris clair sur blanc"),
                           ("#1d4ed8", "#ffffff", "bleu foncé sur blanc"),
                           ("#ffff00", "#ffffff", "jaune sur blanc"),
                           ("#e5e7eb", "#1f2937", "gris très clair sur anthracite")]:
    ratio = contraste(texte, fond)
    verdict = "OK texte courant" if ratio >= 4.5 else "OK gros texte seulement" if ratio >= 3 else "illisible"
    print(f"{usage:32} {ratio:5.2f}:1  {verdict}")
```

### Schémas, graphiques et code

| Élément | Bonne pratique |
| --- | --- |
| **architecture** | un schéma simple (boîtes et flèches, cinq à huit éléments), construit progressivement si besoin ; pas une capture illisible du schéma complet |
| **graphique** | un message par graphique, écrit dans le titre ; axes lisibles ; la donnée importante mise en couleur ; pas de tableau de 40 lignes |
| **code** | dix à quinze lignes au maximum, police à chasse fixe grande, la ligne importante surlignée ; le code complet reste dans le dépôt |
| **résultats** | tableau court : baseline, modèle, gain ; l'unité et le jeu d'évaluation précisés |
| **captures d'écran** | recadrées sur la zone utile, avec une flèche ou un encadré |

### Les diapositives de secours

En **annexe**, après la conclusion, préparer des diapositives pour les questions probables : détails de la validation, matrice de confusion, alternatives testées, coûts, schéma de données, choix d'hyperparamètres. Répondre à une question en affichant la diapositive prévue fait forte impression.

### Les outils

PowerPoint, Keynote, Google Slides ou LibreOffice Impress suffisent. Pour les profils techniques, **Beamer** (LaTeX) facilite les formules, et des outils comme **Marp** ou **reveal.js** génèrent des diapositives à partir de Markdown, ce qui permet de les versionner avec Git. Toujours exporter une **copie PDF** : elle s'ouvre partout, même si le logiciel ou les polices manquent sur l'ordinateur de la salle.

::: quiz Quiz 1.1 — Titres
Quel titre de diapositive est le plus efficace pour présenter un résultat ?

- [ ] « Résultats »
- [ ] « Graphique des performances du modèle »
- [x] « Le modèle réduit l'erreur de prévision de 35 % par rapport à la baseline saisonnière »
- [ ] « Partie 5 »
  > Un titre-assertion dit ce qu'il faut retenir ; le graphique en dessous le prouve. Si le jury ne retient que les titres, il a compris la soutenance.
:::

::: quiz Quiz 1.2 — Budget de temps
Tu disposes de 15 minutes. Ton brouillon compte 32 diapositives chargées. Que faire ?

- [ ] Parler plus vite pour tout faire tenir
- [ ] Supprimer les diapositives de résultats, car elles sont longues à commenter
- [x] Repartir du message clé, garder 10 à 14 diapositives qui le servent et déplacer le reste en annexe pour les questions
- [ ] Demander au jury plus de temps au début de la soutenance
  > À une à deux minutes par diapositive, 32 diapositives demanderaient 30 à 60 minutes. Parler vite nuit à la compréhension, et les résultats sont ce que le jury veut le plus voir. Les annexes gardent le travail accessible sans alourdir l'exposé.
:::

::: quiz Quiz 1.3 — Contraste
Un texte gris clair `#9ca3af` sur fond blanc a un rapport de contraste d'environ 2,5:1. Que conclure pour une diapositive projetée ?

- [ ] C'est lisible car le gris est élégant
- [x] C'est sous le seuil de 3:1 exigé même pour le gros texte : le texte sera difficile à lire, surtout sur un projecteur qui délave les couleurs
- [ ] C'est conforme, car le seuil est de 2:1
- [ ] Le contraste n'a pas d'importance si la police est grande
  > Les seuils WCAG AA sont de 4,5:1 pour le texte courant et de 3:1 pour le gros texte. Un projecteur réduit encore le contraste perçu : il faut une marge.
:::

::: exo Exercice 1 — Restructurer une soutenance
Le plan actuel d'une soutenance de 20 minutes sur un projet de détection de fraude est : « 1. Présentation de l'équipe (3 diapositives) ; 2. Historique de la fraude bancaire (4) ; 3. Tous les algorithmes de classification (6) ; 4. Le code (8 captures d'écran) ; 5. Résultats (1 diapositive avec un tableau de 30 lignes) ; 6. Merci. » Identifie les problèmes, puis propose un nouveau plan avec le nombre de diapositives, le temps et un titre-assertion pour chaque partie.
?? Voir la solution
**Problèmes** :
- 22 diapositives sans compter les résultats : trop pour 20 minutes, et mal réparties.
- Le contexte (équipe, historique) occupe 7 diapositives et n'apporte rien au message.
- « Tous les algorithmes » est un cours, pas une démarche : le jury veut savoir **pourquoi** on a choisi le modèle retenu.
- 8 captures de code sont illisibles et ne prouvent rien.
- Les résultats, cœur de la soutenance, tiennent dans un tableau illisible ; il n'y a ni baseline, ni démo, ni limites, ni conclusion (« Merci » n'en est pas une).

**Nouveau plan (20 min, 14 diapositives + annexes)** :

| Partie | Diapos | Temps | Titre-assertion |
| --- | --- | --- | --- |
| Contexte | 2 | 2 min | « 0,2 % de transactions frauduleuses coûtent X € par an à la banque partenaire » |
| Objectif | 1 | 1 min | « Objectif : détecter 80 % des fraudes en bloquant moins de 1 % des clients légitimes » |
| Démarche | 3 | 4 min | « Une validation temporelle pour respecter l'ordre des transactions » ; « Le gradient boosting retenu pour sa précision sur données tabulaires déséquilibrées » |
| Réalisation | 3 | 5 min | « Les variables d'historique client apportent l'essentiel du gain » ; « Le déséquilibre traité par pondération plutôt que suréchantillonnage » |
| Résultats et démo | 3 | 5 min | « Le modèle détecte 82 % des fraudes à 0,8 % de faux positifs, contre 45 % pour les règles actuelles » |
| Limites et suite | 1 | 1,5 min | « Le modèle doit être réentraîné chaque mois face à l'évolution des fraudes » |
| Conclusion | 1 | 1 min | rappel du message clé et des apprentissages |

Annexes : matrice de confusion, courbe précision-rappel, comparaison des modèles testés, importance des variables, architecture détaillée, répartition des tâches dans l'équipe. Les membres de l'équipe sont présentés oralement en 15 secondes sur la première diapositive.
:::

::: culture Repères
- **Antiquité** : la *Rhétorique* d'Aristote distingue trois leviers de persuasion : l'*ethos* (crédibilité de l'orateur), le *pathos* (émotion) et le *logos* (raisonnement).
- **1987** : PowerPoint, créé par Robert Gaskins et Dennis Austin chez Forethought, sort sur Macintosh ; Microsoft rachète la société la même année.
- **2003** : Edward Tufte publie *The Cognitive Style of PowerPoint*, critique des listes à puces hiérarchiques ; la commission d'enquête sur l'accident de la navette Columbia relève la même année qu'une diapositive trop dense a masqué une information cruciale.
- Michael Alley popularise l'approche *assertion-evidence* (titre-phrase et preuve visuelle) pour les présentations scientifiques.

Ressources : [WCAG 2.2 : contraste minimal](https://www.w3.org/TR/WCAG22/#contrast-minimum), [Assertion-Evidence Approach (Penn State)](https://www.assertion-evidence.com/), [Marp](https://marp.app/), [reveal.js](https://revealjs.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Jury | compréhension, contribution personnelle, résultats mesurés, communication ; lire la grille |
| Message clé | une ou deux phrases écrites avant les diapositives ; tout ce qui ne le sert pas va en annexe |
| Plan | contexte, objectifs, démarche, réalisation, résultats, limites, conclusion ; variantes alternance et mémoire |
| Temps | une à deux minutes par diapositive, marge de 5 à 10 %, repères chronométrés |
| Diapositives | titre-assertion, une idée, peu de texte, police ≥ 24 pt, contraste ≥ 4,5:1, numérotées, export PDF |
| Annexes | diapositives de secours pour les questions prévisibles |

## 🔗 Voir aussi

- **Matière** : [[Cours/soutenance/Index Soutenance|Index Soutenance & prise de parole]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/soutenance/md/1-demo-stress-jury|Démo en direct, stress, temps et questions du jury]]
- **Liens** : [[Cours/storytelling/Index Storytelling|Storytelling]] · [[Cours/vulgarisation/Index Vulgarisation|Vulgarisation]] · [[Cours/anglais-technique/Index Anglais technique|Anglais technique]] · [[Cours/portfolio/Index Portfolio|Portfolio]]
