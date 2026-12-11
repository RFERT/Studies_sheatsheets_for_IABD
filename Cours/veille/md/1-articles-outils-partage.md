---
title: Veille technologique — lire un article scientifique, outils et partage
subtitle: Lire efficacement un article d'arXiv, automatiser la collecte (RSS, API), organiser ses notes et partager sa veille.
domains: DATA, IA, BIG DATA
tags: veille technologique, article scientifique, arXiv, prépublication, relecture par les pairs, IMRaD, lecture en trois passes, reproductibilité, ablation, RSS, Atom, agrégateur, FreshRSS, Feedly, API arXiv, Zotero, gestion bibliographique, prise de notes, Zettelkasten, Obsidian, revue de veille, partage, assistants IA
niveau: Intermédiaire
duree: 70 min
objectifs: Comprendre le circuit de publication (prépublication, relecture, conférences) ; lire un article en trois passes et en évaluer la solidité (protocole, baselines, ablations, reproductibilité) ; automatiser la collecte avec RSS/Atom et l'API d'arXiv ; organiser références et notes (Zotero, notes reliées) ; partager sa veille sous une forme utile ; utiliser les assistants IA sans perdre l'esprit critique.
---

::: goal Prérequis
- [[Cours/veille/md/0-pourquoi-sources-fiabilite|Module 1]] : objectifs, sources, fiabilité.
- Lire l'anglais technique ; notions de [[Cours/machine-learning/Index Machine Learning|Machine Learning]] pour les exemples.
:::

## 1. Le circuit des publications scientifiques

En IA, la recherche circule surtout par :

| Canal | Principe | Garanties |
| --- | --- | --- |
| **prépublication** (arXiv) | l'auteur dépose son article en ligne, en accès libre ; une modération légère vérifie le sujet et la forme | **aucune relecture par les pairs** : la qualité est très variable |
| **conférences** (NeurIPS, ICML, ICLR, ACL, CVPR, KDD) | soumission relue en double aveugle par 3 à 5 relecteurs ; taux d'acceptation souvent autour de 25 % | relecture par les pairs, mais rapide et imparfaite |
| **revues** (JMLR, TMLR, *Nature Machine Intelligence*) | relecture plus longue, souvent en plusieurs tours | plus approfondie, plus lente |

La plupart des articles importants apparaissent **d'abord** sur arXiv, parfois des mois avant leur publication en conférence. Être « sur arXiv » ne veut donc **pas** dire « validé » : on vérifie si l'article a été accepté quelque part, et surtout s'il a été **reproduit** par d'autres.

Un identifiant arXiv a la forme `2401.12345` (année 2024, mois 01, numéro), avec des **versions** (`v1`, `v2`…) : citer la version lue.

## 2. Lire un article en trois passes

On ne lit pas un article de recherche comme un roman, du début à la fin. La méthode de **S. Keshav** (*How to Read a Paper*, 2007) procède en trois passes, chacune permettant de s'arrêter.

| Passe | Durée | Contenu | Résultat |
| --- | --- | --- | --- |
| **1. Survol** | 5 à 10 min | titre, résumé, introduction, titres des sections, figures, conclusion, références connues | les **5 C** : Catégorie, Contexte, Correction (hypothèses plausibles ?), Contributions, Clarté ; décider si l'on continue |
| **2. Compréhension** | environ 1 h | lecture complète **sans** les preuves ; figures et tableaux examinés en détail ; noter les références à lire | pouvoir résumer l'article à quelqu'un, avec les résultats et leurs preuves |
| **3. Reconstruction** | plusieurs heures | refaire mentalement (ou réellement) le travail ; remettre en cause chaque hypothèse | connaître les forces, les faiblesses, les hypothèses implicites ; idées de travaux |

Pour une veille, la passe 1 suffit souvent ; la passe 2 est réservée aux articles qui touchent un de ses axes **en profondeur** ; la passe 3, à ceux qu'on va **implémenter** ou citer pour une décision.

### La structure IMRaD

La plupart des articles suivent : **I**ntroduction (problème, contributions), **M**éthodes, **R**ésultats, **a**nd **D**iscussion (limites, travaux futurs), précédés d'un **résumé** et suivis d'**annexes** (détails d'implémentation, hyperparamètres, résultats complémentaires).

### Grille critique pour un article de ML

| Question | Pourquoi |
| --- | --- |
| Le problème est-il clairement posé ? Les **contributions** sont-elles listées ? | c'est ce qu'il faut retenir |
| Les **baselines** sont-elles fortes et bien réglées ? | battre une baseline mal réglée ne prouve rien |
| Les jeux de données sont-ils **standards** et adaptés ? Y a-t-il un risque de **fuite** ou de **contamination** ? | les données de test vues à l'entraînement faussent tout |
| Y a-t-il des **ablations** (retirer chaque composant pour mesurer son effet) ? | savoir **ce qui** produit le gain |
| Les résultats ont-ils des **barres d'erreur** (plusieurs graines, intervalles de confiance) ? | un gain de 0,3 point sans variance peut être du bruit |
| Le **coût** (calcul, données, énergie) est-il indiqué ? | une méthode 1 % meilleure mais 100 fois plus chère n'est pas forcément utile |
| Le **code** et les données sont-ils publiés ? D'autres l'ont-ils reproduit ? | la **reproductibilité** est le test ultime |
| Les **limites** sont-elles discutées honnêtement ? | un article sans limites annoncées doit éveiller la méfiance |

::: tip Lire les figures d'abord
Les figures et tableaux concentrent souvent l'essentiel de l'article. Avant de lire le texte, regarder les axes, les unités, les échelles (linéaire ou logarithmique ?), ce qui est comparé à quoi, et les barres d'erreur. Beaucoup d'affirmations spectaculaires du résumé deviennent plus nuancées devant le tableau de résultats.
:::

## 3. Automatiser la collecte

### RSS et Atom

**RSS** et **Atom** sont des formats XML par lesquels un site publie la liste de ses derniers contenus. Un **agrégateur** (Feedly, Inoreader, ou des solutions auto-hébergées comme **FreshRSS** et Miniflux) interroge ces flux et présente tout au même endroit, **sans algorithme** de recommandation ni publicité : c'est l'outil de base de la veille. La plupart des blogs, des notes de version GitHub (`https://github.com/<proprietaire>/<depot>/releases.atom`) et les catégories d'arXiv proposent un flux.

### L'API d'arXiv

arXiv offre une API publique qui renvoie du **Atom** :

```text
http://export.arxiv.org/api/query?search_query=cat:cs.LG+AND+abs:%22concept+drift%22&sortBy=submittedDate&sortOrder=descending&max_results=20
```

(Les conditions d'utilisation demandent de ne pas dépasser une requête toutes les trois secondes.) Le script ci-dessous traite une réponse Atom de ce type : il extrait les entrées, les filtre par mots-clés pondérés et produit un **résumé Markdown** prêt à être relu. Ici, il travaille sur un extrait **local** pour rester reproductible hors connexion ; en vrai, on remplacerait la chaîne par le contenu téléchargé (`urllib.request.urlopen(url).read()`).

```python
import xml.etree.ElementTree as ET

ATOM = """<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>http://arxiv.org/abs/2603.01234v1</id>
    <published>2026-03-12T17:59:01Z</published>
    <title>Detecting Concept Drift in Tabular Models with Conformal Monitoring</title>
    <summary>We propose a drift detector for production tabular models with guaranteed false alarm rate...</summary>
    <author><name>A. Martin</name></author>
    <category term="cs.LG"/>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2603.04567v2</id>
    <published>2026-03-10T09:12:44Z</published>
    <title>A Survey of Diffusion Models for Image Editing</title>
    <summary>This survey reviews diffusion-based image editing methods...</summary>
    <author><name>B. Chen</name></author>
    <category term="cs.CV"/>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2603.07890v1</id>
    <published>2026-03-11T13:30:00Z</published>
    <title>Cheap Retraining Triggers for MLOps Pipelines</title>
    <summary>When should a model be retrained? We compare drift-based and schedule-based triggers on 12 datasets...</summary>
    <author><name>C. Dubois</name></author><author><name>D. Okafor</name></author>
    <category term="cs.LG"/>
  </entry>
</feed>"""

NS = {"a": "http://www.w3.org/2005/Atom"}
MOTS_CLES = {"drift": 3, "mlops": 3, "retrain": 2, "production": 2, "tabular": 1}

def entrees(xml_atom):
    racine = ET.fromstring(xml_atom)
    for e in racine.findall("a:entry", NS):
        yield {
            "id": e.findtext("a:id", namespaces=NS).rsplit("/", 1)[-1],
            "date": e.findtext("a:published", namespaces=NS)[:10],
            "titre": " ".join(e.findtext("a:title", namespaces=NS).split()),
            "resume": " ".join(e.findtext("a:summary", namespaces=NS).split()),
            "auteurs": [a.findtext("a:name", namespaces=NS) for a in e.findall("a:author", NS)],
        }

def score(entree):
    texte = (entree["titre"] + " " + entree["resume"]).lower()
    return sum(poids for mot, poids in MOTS_CLES.items() if mot in texte)

retenues = sorted((e for e in entrees(ATOM) if score(e) >= 3), key=score, reverse=True)
print("## Veille arXiv — sélection de la semaine\n")
for e in retenues:
    print(f"- **{e['titre']}** ({', '.join(e['auteurs'])}, {e['date']}, score {score(e)}) — https://arxiv.org/abs/{e['id']}")
```

Ce petit outil illustre l'idée : la machine **présélectionne**, l'humain **lit et juge**. Un filtrage par mots-clés laisse passer des faux positifs et manque des articles pertinents formulés autrement ; on ajuste les mots-clés et les poids au fil des semaines. Des services font ce travail à plus grande échelle : alertes de Google Scholar, flux de recommandations de Semantic Scholar, Hugging Face Daily Papers, ou les fonctions « suivre un auteur ».

## 4. Organiser ses références et ses notes

| Besoin | Outil | Pourquoi |
| --- | --- | --- |
| collecter et citer des références | **Zotero** (libre) | un clic depuis le navigateur pour enregistrer un article et son PDF ; annotations ; export BibTeX ; bibliographies automatiques dans Word, LibreOffice, LaTeX |
| prendre des notes reliées | **Obsidian**, Logseq, Notion, simples fichiers Markdown dans un dépôt Git | une note par idée, des liens entre notes : on retrouve et on **relie** ce qu'on a lu |
| retenir l'essentiel | fiches de synthèse, répétition espacée (Anki) | lire ne suffit pas à retenir |

La méthode **Zettelkasten** (Niklas Luhmann) inspire beaucoup de praticiens : des notes **atomiques** (une idée par note), écrites **avec ses propres mots**, **reliées** entre elles et à leur source. Une note de lecture utile tient en quelques lignes :

```markdown
# Déclencheurs de réentraînement : dérive contre calendrier (Dubois & Okafor, 2026)
Source : arXiv 2603.07890v1 — lu le 2026-03-15 (passe 2)

- **Question** : quand réentraîner un modèle en production ?
- **Résultat** : sur 12 jeux tabulaires, un déclencheur par dérive (PSI > 0,2) atteint 95 % de la
  performance d'un réentraînement hebdomadaire pour 40 % du coût de calcul.
- **Limites** : uniquement des données tabulaires ; dérive simulée sur 8 des 12 jeux.
- **Pour moi** : tester le seuil PSI sur notre modèle de churn → [[Observabilité — dérive des modèles]].
- **Liens** : [[Concept drift]] · [[Coût du réentraînement]]
```

## 5. Partager sa veille

La veille prend toute sa valeur quand elle est **partagée** : l'équipe gagne du temps, et expliquer est la meilleure façon de comprendre.

| Format | Effort | Effet |
| --- | --- | --- |
| message dans le canal de l'équipe (lien + 2 lignes de « pourquoi c'est utile pour nous ») | faible | immédiat |
| **revue de veille** mensuelle (une page, 5 à 10 éléments, avec un avis) | moyen | régularité, culture commune |
| **présentation éclair** (*lightning talk*, 5 à 10 minutes) lors d'une réunion d'équipe | moyen | discussion, décision |
| démonstration d'un outil testé sur un vrai cas | plus élevé | adoption ou rejet argumenté |
| article de blog, publication professionnelle, meetup | élevé | visibilité, portfolio (voir le cours Portfolio) |

Règle d'or : **toujours dire pourquoi** l'élément est pertinent **pour le public visé**, et donner son **avis** (« à tester », « intéressant mais immature », « inutile pour nous parce que… »). Une liste de liens sans commentaire n'est pas lue.

::: warn Les assistants IA dans la veille
Un assistant conversationnel peut résumer un article, expliquer une notion ou traduire. Mais il peut aussi **inventer** des références, des chiffres ou des citations (« hallucinations »), et ses connaissances s'arrêtent à une date. Règles : lui fournir le **texte source** plutôt que lui demander de s'en souvenir, **vérifier** chaque chiffre et chaque référence dans l'original, ne jamais citer un article qu'on n'a pas au moins survolé soi-même, et respecter la confidentialité (ne pas coller de documents internes dans un service externe sans autorisation).
:::

::: quiz Quiz 2.1 — arXiv
Un article déposé sur arXiv il y a deux jours annonce un nouveau record sur un benchmark connu. Que peut-on en conclure ?

- [ ] Il est validé, puisqu'il est publié sur arXiv
- [x] C'est une prépublication non relue : il faut examiner le protocole, attendre d'éventuelles reproductions et une acceptation en conférence avant de s'appuyer dessus
- [ ] Il est forcément faux
- [ ] Il faut le citer immédiatement dans son mémoire
  > arXiv diffuse vite, sans relecture par les pairs. C'est précieux pour la veille, mais cela impose la prudence : vérifier les baselines, la contamination éventuelle, la variance, le code publié.
:::

::: quiz Quiz 2.2 — Lecture
Quel est l'objectif de la première passe de la méthode de Keshav ?

- [ ] Vérifier toutes les démonstrations mathématiques
- [x] En quelques minutes, saisir la catégorie, le contexte, les contributions et la clarté de l'article pour décider s'il mérite une lecture plus approfondie
- [ ] Réimplémenter la méthode
- [ ] Lire toutes les références citées
  > La passe 1 sert à **trier** : la grande majorité des articles rencontrés en veille n'ont pas besoin de plus. La passe 3, la plus longue, est réservée aux articles qu'on va utiliser ou implémenter.
:::

::: quiz Quiz 2.3 — Ablation
Un article combine trois idées (A, B, C) et gagne 4 points sur la baseline. Que montre une étude d'**ablation** ?

- [ ] Que le modèle est plus rapide
- [x] La contribution de chaque idée, en retirant A, B ou C tour à tour et en mesurant la perte de performance
- [ ] Que les données sont propres
- [ ] Que le code est open source
  > Sans ablation, on ne sait pas si le gain vient des trois idées ou d'une seule (voire d'un réglage annexe). C'est souvent la partie la plus instructive d'un article, et un bon indicateur de rigueur.
:::

::: exo Exercice 2 — Une revue de veille utile
Tu as lu cette semaine : (1) les notes de version d'une nouvelle version majeure de pandas, (2) un article arXiv sur la détection de dérive, (3) un billet d'éditeur annonçant qu'un nouvel outil remplace Airflow, (4) une alerte CERT-FR sur une bibliothèque Python que vous utilisez. Rédige la revue de veille hebdomadaire de ton équipe (une demi-page) : ordre de priorité, avis et action pour chaque élément.
?? Voir la solution
```markdown
# Revue de veille — semaine 11 (équipe data)

1. 🔴 **Sécurité — alerte CERT-FR sur `lib-xyz` (CVE-2026-XXXX, CVSS 8,1)**
   Nous l'utilisons dans l'API de scoring (version 2.3). Correctif disponible en 2.3.4.
   **Action** : PR de mise à jour ouverte aujourd'hui (Dependabot) ; déploiement d'ici jeudi.

2. 🟠 **pandas, nouvelle version majeure — notes de version**
   Dépréciations qui nous touchent : comportement des chaînes par défaut et 2 fonctions utilisées
   dans `features/`. **Action** : lancer nos tests avec la nouvelle version dans une branche ;
   pas de migration avant la fin du sprint.

3. 🟢 **arXiv 2603.07890 — déclencheurs de réentraînement par dérive (prépublication, non relue)**
   Résultat intéressant (95 % de la performance pour 40 % du coût), mais seulement sur des données
   tabulaires, dérive en partie simulée. **Avis** : à tester sur notre modèle de churn avec un seuil
   PSI de 0,2 avant de changer notre calendrier hebdomadaire. Note de lecture dans le wiki.

4. ⚪ **Billet d'éditeur : « l'outil X remplace Airflow »**
   Comparaison faite par l'éditeur, sur un cas favorable ; outil jeune (version 0.x), communauté
   réduite. **Avis** : pas d'action ; à surveiller dans 6 mois (adoption, retours indépendants).
```

Choix importants : la **sécurité** passe en premier (risque immédiat) ; chaque élément dit **pourquoi il nous concerne**, donne un **avis** et une **action** (ou explicitement aucune) ; la nature de la source est signalée (prépublication, billet d'éditeur) pour que le lecteur calibre sa confiance.
:::

::: culture Repères
- **1665** : premières revues scientifiques (*Journal des sçavans* à Paris, *Philosophical Transactions* à Londres) ; la relecture par les pairs se généralise au XXe siècle.
- **1987** : première conférence **NeurIPS** (alors NIPS) ; **2013** : création d'**ICLR**, l'une des premières grandes conférences à relecture ouverte (OpenReview).
- **2007** : S. Keshav publie *How to Read a Paper*. **2006** : lancement de **Zotero** par le Center for History and New Media de l'université George Mason.

Ressources : [S. Keshav, *How to Read a Paper* (PDF)](http://ccr.sigcomm.org/online/files/p83-keshavA.pdf), [API d'arXiv](https://info.arxiv.org/help/api/index.html), [Zotero](https://www.zotero.org/), [FreshRSS](https://freshrss.org/), [OpenReview](https://openreview.net/), [Hugging Face Papers](https://huggingface.co/papers), [Checklist de reproductibilité de NeurIPS](https://neurips.cc/public/guides/PaperChecklist).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Publications | arXiv = prépublication **non relue** ; conférences et revues relues ; versions `v1`, `v2` ; reproduction = test ultime |
| Lecture | trois passes (survol et 5 C, compréhension, reconstruction) ; IMRaD ; figures d'abord |
| Grille critique | baselines fortes, contamination, ablations, barres d'erreur, coût, code publié, limites |
| Collecte | RSS/Atom et agrégateur ; API d'arXiv (une requête toutes les 3 s) ; présélection automatique, jugement humain |
| Notes | Zotero pour les références ; notes atomiques et reliées (Zettelkasten, Obsidian) |
| Partage | pourquoi c'est pertinent + avis + action ; revue mensuelle, lightning talk, blog |
| Assistants IA | fournir la source, tout vérifier, ne citer que ce qu'on a lu, confidentialité |

## 🔗 Voir aussi

- **Matière** : [[Cours/veille/Index Veille|Index Veille technologique]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/veille/md/0-pourquoi-sources-fiabilite|Pourquoi, comment et avec quelles sources]]
- **Liens** : [[Cours/regex/Index Regex|Expressions régulières]] · [[Cours/observabilite/md/1-slo-alertes-incidents|Dérive des modèles]] · [[Cours/documentation/Index Documentation|Documentation technique]]
