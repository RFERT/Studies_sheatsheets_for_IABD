---
title: Antisèche Veille technologique
subtitle: Pourquoi et comment organiser sa veille, sources, fiabilité, publications scientifiques, lecture en trois passes, RSS et API arXiv, notes et partage — l'essentiel sur une page.
domains: DATA, IA
tags: veille, axes de veille, routine, sources primaires, sources secondaires, fiabilité, SIFT, benchmark, contamination, hype, arXiv, prépublication, peer review, IMRaD, lecture en trois passes, grille critique, RSS, Atom, API arXiv, Zotero, Zettelkasten, Obsidian, partage, assistants IA
niveau: Révision express
---

Fiche de révision des deux modules : organiser et évaluer, puis lire, automatiser et partager.

## Pourquoi et comment

Employabilité, décisions éclairées, anticipation, apprentissage continu. Organisation :

1. **3 à 5 axes** (ex. MLOps, LLM appliqués, data engineering).
2. **Niveaux** : approfondir (1 axe), survoler (2-3), simples alertes.
3. Une **routine limitée** dans l'agenda (ex. 2 × 30 min par semaine).
4. **Produire** régulièrement (note, partage) : sans production, la veille s'évapore.

## Les sources

| Primaires | Secondaires |
| --- | --- |
| articles de recherche, documentation, notes de version, textes officiels, dépôts de code | blogs, newsletters, podcasts, vidéos, réseaux sociaux |

Diversifier (académique, industriel, communautaire, francophone/anglophone) et **remonter à l'original**.

## Évaluer la fiabilité

**Qui** écrit (et quel intérêt) ? **D'où** viennent les chiffres ? **Quand** ? **Quelles preuves** ? **Généralisable** à mon cas ? Méthode **SIFT** : *Stop*, *Investigate the source*, *Find better coverage*, *Trace claims to the original*.

Recul : benchmarks **contaminés** (données de test vues à l'entraînement) ou choisis, comparaisons d'éditeurs, démos sélectionnées ; courbe du **hype** ; toujours **tester sur ses données**.

## Publications scientifiques

**arXiv** = prépublication **non relue** (versions `v1`, `v2`…) ; conférences (NeurIPS, ICML, ICLR, ACL, CVPR) et revues **relues par les pairs** ; la **reproduction** reste le test ultime.

Plan **IMRaD** : Introduction, Méthodes, Résultats, Discussion (+ résumé, travaux liés, limites).

## Lire en trois passes

1. **Survol** (5-10 min) : titre, résumé, intro, titres, figures, conclusion → les 5 C (catégorie, contexte, correction, contributions, clarté).
2. **Compréhension** (≈ 1 h) : tout lire sauf les preuves, figures et tableaux en détail.
3. **Reconstruction** : refaire le raisonnement, réimplémenter.

**Grille critique ML** : baselines fortes et bien réglées ? contamination ? **ablations** ? barres d'erreur, plusieurs graines ? coût de calcul ? code publié ? limites discutées ?

## Automatiser la collecte

```python
import xml.etree.ElementTree as ET
ATOM = "{http://www.w3.org/2005/Atom}"
flux = """<feed xmlns="http://www.w3.org/2005/Atom">
  <entry><title>Efficient LoRA for tabular data</title><published>2026-03-02T10:00:00Z</published></entry>
  <entry><title>A survey of graph transformers</title><published>2026-03-01T09:00:00Z</published></entry>
</feed>"""                     # réponse type de l'API : export.arxiv.org/api/query?search_query=...
MOTS = {"lora", "tabular", "mlops"}
for e in ET.fromstring(flux).iter(f"{ATOM}entry"):
    titre = e.find(f"{ATOM}title").text
    score = len(MOTS & set(titre.lower().split()))
    print(f"{score} | {e.find(f'{ATOM}published').text[:10]} | {titre}")
```

Flux **RSS/Atom** + agrégateur ; **API d'arXiv** (respecter une requête toutes les **3 secondes**) ; présélection automatique, **jugement humain**.

## Notes et références

**Zotero** pour les références (et les citations) ; notes **atomiques** et **reliées** (Zettelkasten, Obsidian) : une idée par note, des liens entre notes.

## Partager

Format court : **pourquoi c'est pertinent** + **mon avis** + **une action** (« à tester sur notre pipeline »). Revue mensuelle d'équipe, *lightning talk*, billet de blog.

::: warn
Avec un assistant IA : lui fournir la source, **tout vérifier**, ne citer que ce qu'on a **lu**, ne pas y coller de documents confidentiels.
:::

::: quiz Auto-test — arXiv
Un article arXiv annonce +10 points sur un benchmark. Première vérification ?
- [ ] Le nombre d'étoiles du dépôt GitHub
- [x] Les baselines (sont-elles fortes et bien réglées ?), la contamination possible et l'existence d'ablations
- [ ] La longueur de l'article
> arXiv n'est pas relu : la qualité de la comparaison et des preuves expérimentales fait la valeur du résultat.
:::

::: culture Ressources
- [arXiv](https://arxiv.org/) · [Documentation de l'API arXiv](https://info.arxiv.org/help/api/index.html) · [Zotero](https://www.zotero.org/) · [Hugging Face Papers](https://huggingface.co/papers) · [SIFT (M. Caulfield)](https://hapgood.us/2019/06/19/sift-the-four-moves/)
:::
