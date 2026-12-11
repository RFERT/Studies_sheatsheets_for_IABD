---
title: Antisèche Soutenance & prise de parole
subtitle: Ce que le jury évalue, message clé, plan, budget de temps, diapositives lisibles, contraste, annexes, démo robuste, répétitions, trac, gestion du temps et questions du jury — l'essentiel sur une page.
domains: DATA, IA
tags: soutenance, présentation, jury, message clé, plan, budget de temps, repères, slides, titre-assertion, police, contraste, WCAG, annexes, démo, plan B, vidéo de secours, check-list, répétition, trac, respiration, voix, parties compressibles, questions du jury, reformuler, confidentialité, visioconférence
niveau: Révision express
---

Fiche de révision des deux modules : préparer le fond et les diapositives, puis réussir le jour J.

## Ce que le jury évalue

**Compréhension** (justifier ses choix) · **contribution** personnelle (« je » contre « nous ») · **résultats** mesurés (baseline, démo) · **communication** (clarté, temps). Lire la **grille** et les consignes.

## Le message clé d'abord

Une ou deux phrases écrites **avant** les diapositives ; tout ce qui ne le sert pas va en **annexe**.

## Le plan type (projet data/IA)

| Partie | Part du temps |
| --- | --- |
| contexte et problème | ~10 % |
| objectifs et contraintes | ~5 % |
| démarche et architecture | ~20 % |
| réalisation (2-3 points, une difficulté) | ~25 % |
| **résultats** et démo | ~20 % |
| limites et perspectives | ~10 % |
| conclusion | ~10 % |

Bilan d'alternance : + entreprise, poste, **retour d'expérience**, **confidentialité** (données anonymisées, ordres de grandeur, accord du tuteur).

## Le temps

**1 à 2 minutes par diapositive** ; marge de 5-10 % ; **repères** chronométrés (« à 11 min, les résultats ») ; parties **compressibles** prévues ; ne **jamais** sacrifier résultats et conclusion.

```python
duree, marge = 20, 0.08
parts = {"contexte": 2, "objectifs": 1, "démarche": 4, "réalisation": 5, "résultats": 4, "limites": 2, "conclusion": 2}
t, total = 0.0, sum(parts.values())
for partie, poids in parts.items():
    t += duree * (1 - marge) * poids / total
    print(f"{partie:12} → terminé à {t:4.1f} min")
```

## Des diapositives lisibles

- **Titre-assertion** : une phrase qui dit ce qu'il faut retenir ; le corps (graphique, schéma) prouve.
- **Une idée** par diapositive, peu de texte, police **≥ 24 pt**, diapositives **numérotées**.
- **Contraste** ≥ **4,5:1** (texte courant) ou 3:1 (gros texte) selon WCAG ; les projecteurs délavent.
- Schémas simples (5-8 boîtes), graphiques à un message, **code** de 10-15 lignes maximum, résultats en petit tableau.
- **Annexes** pour les questions prévisibles ; export **PDF** de secours.

## La démo

| Risque | Parade |
| --- | --- |
| réseau | tout en **local** |
| environnement | versions figées, Docker, testé sur la machine de la salle |
| imprévu | **scénario écrit**, graine fixée, données figées |
| lenteur | application **déjà lancée**, modèle chargé |
| lisibilité | zoom, thème contrasté, notifications coupées |
| échec | **vidéo de secours** ; basculer sans s'excuser longuement |

Un **script de vérification** (fichiers, versions, variables d'environnement, port libre) lancé avant de passer.

## Répéter et gérer le trac

Au moins **3 répétitions** à voix haute, chronométrées, dont une devant quelqu'un et une **enregistrée** ; **30 premières secondes** et conclusion mémorisées. Le trac est normal : préparation, respiration lente (expiration longue), posture ancrée, voix **plus lente et plus forte**, **pauses**, regard vers le jury ; se dire « je suis enthousiaste ».

## Les questions du jury

1. **Écouter** jusqu'au bout. 2. **Reformuler** si besoin. 3. **Répondre d'abord**, justifier ensuite (diapositive d'annexe). 4. **Court** (30 s à 1 min). 5. Vérifier que ça répond.

Ne pas savoir : **admettre et raisonner** (« je ne l'ai pas mesuré ; je pense que… ; pour vérifier, je ferais… »). Jamais inventer, contester la question ou rejeter la faute. Visioconférence : caméra à hauteur des yeux, **une seule fenêtre partagée**, micro testé.

::: quiz Auto-test — temps
À 15 min sur 20, il reste la fin de la réalisation, les résultats et la conclusion. Que faire ?
- [ ] Finir la réalisation en détail
- [x] Résumer la réalisation en une phrase et passer aux résultats et à la conclusion
- [ ] Parler beaucoup plus vite
> Résultats et conclusion portent le message clé ; les parties compressibles prévues permettent de rattraper.
:::

::: culture Ressources
- [WCAG 2.2 : contraste minimal](https://www.w3.org/TR/WCAG22/#contrast-minimum) · [Assertion-Evidence Approach](https://www.assertion-evidence.com/) · [Marp](https://marp.app/) · [Brooks (2014), Get Excited](https://doi.org/10.1037/a0035325)
:::
