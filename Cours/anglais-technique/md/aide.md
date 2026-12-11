---
title: Antisèche Anglais technique
subtitle: Vocabulaire et abréviations, lire une documentation et un article, RFC 2119, écrire une issue, une PR, un commit et un e-mail, présenter, nombres, réunions, prononciation et faux-amis — l'essentiel sur une page.
domains: DATA, IA
tags: anglais, vocabulaire technique, ship, deploy, deprecate, edge case, trade-off, LGTM, nit, PTAL, e.g., i.e., Diátaxis, RFC 2119, MUST, SHOULD, MAY, article, ablation, issue, pull request, commit, impératif, e-mail, signposting, graphique, percentage point, stand-up, prononciation, faux-amis, actually, eventually, indénombrables
niveau: Révision express
---

Fiche de révision des deux modules : lire et écrire, puis parler et éviter les pièges.

## Vocabulaire du quotidien

| Verbe | Sens | Nom | Sens |
| --- | --- | --- | --- |
| to ship | livrer en prod | bottleneck | goulot |
| to roll back | revenir en arrière | edge case | cas limite |
| to bump | monter de version | workaround | contournement |
| to deprecate | déclarer obsolète | flaky test | test instable |
| to scale out | ajouter des machines | breaking change | rupture de compatibilité |
| to spin up / tear down | démarrer / détruire | trade-off | compromis |

Abréviations : **LGTM** (j'approuve), **nit** (détail non bloquant), **PTAL** (relis à nouveau), **WIP**, **TL;DR**, **FYI**, **AFAIK**, **IMO**, **ETA**, **TBD**. **e.g.** = par exemple ; **i.e.** = c'est-à-dire.

## Lire

- Documentation : **tutorial**, **how-to**, **reference**, **explanation** (Diátaxis) ; vérifier la **version** ; *deprecated*, *Warning*.
- **RFC 2119** : *MUST* (obligatoire), *MUST NOT* (interdit), *SHOULD* (recommandé), *MAY* (optionnel) — en **majuscules** seulement (RFC 8174).
- Article : abstract, introduction, related work, method, experiments (*baselines*, **ablation**), conclusion ; lecture en **trois passes**.

## Écrire

**Issue** : titre précis (fonction + symptôme + version) · *To reproduce* · *Expected* / *Actual* · *Environment*.

**PR** : *What* · *Why* · *How* · *Testing* · `Closes #42`.

**Commit** : impératif, ≈ 50 caractères, sans point (« If applied, this commit will… »).

```python
import re
def verifier_commit(titre):
    problemes = []
    if len(titre) > 72: problemes.append("trop long")
    if re.match(r"^(Added|Fixed|Updated|Removed)\b", titre): problemes.append("passé → impératif (Add, Fix…)")
    if titre.endswith("."): problemes.append("pas de point final")
    if titre.lower() in {"fix", "update", "wip", "changes"}: problemes.append("trop vague")
    return problemes or ["OK"]
for t in ["Fixed crash on empty CSV.", "Fix crash when the input CSV is empty", "update"]:
    print(f"{t!r:42} → {', '.join(verifier_commit(t))}")
```

**E-mail** : objet explicite · *Could you…?* / *Would it be possible to…?* · *Just following up on…* · *Please find attached…* · *Best regards*.

## Présenter

*Today I'd like to present…* · *First… Then… Finally…* · *Moving on to…* · *As you can see on this slide…* · *The key point is…* · *To sum up…* · *I'm happy to take any questions.*

Graphiques : *rise sharply*, *drop*, *peak at*, *level off*, *fluctuate*, *outlier*.

## Nombres

| Français | Anglais |
| --- | --- |
| 3,5 | 3.5 (*three point five*) |
| 12 500 | 12,500 |
| 2,3 millions | 2.3 million |
| 1 milliard | 1 **billion** |

De 10 % à 13 % = **+3 percentage points** = **+30 %** relatif.

## Réunions

*Yesterday I… Today I'll… I'm blocked by…* · *Could you clarify…?* · *Just to make sure I understand…* · *I see your point, but I'm worried that…* · *Have we considered…?*

## Prononciation

*cache* = « cash » · *queue* = « kiou » · *suite* = « swiit » · *width* · **AL**-gorithm · de-**VE**-lop · *nginx* = « engine-x » · *PyPI* = « pie-pee-eye ».

## Faux-amis et erreurs

| Piège | Correct |
| --- | --- |
| *actually* (= en fait) | actuellement → *currently* |
| *eventually* (= finalement) | éventuellement → *possibly* |
| *library* | librairie → *bookshop* |
| *sensible* (= raisonnable) | sensible → *sensitive* |
| *to precise*, *performant* | *to specify*, *efficient* |
| *informations*, *advices*, *a software* | *information*, *advice*, *a piece of software* |
| *since 3 years* | ***for** 3 years* |
| *depend of*, *explain me*, *I am agree* | *depend **on***, *explain **to** me*, *I agree* |

::: quiz Auto-test — faux-ami
« Nous ajouterons éventuellement un cache » se traduit par…
- [ ] *We will eventually add a cache.*
- [x] *We may add a cache.*
- [ ] *We will actually add a cache.*
> *eventually* signifie « à terme, finalement » : la première phrase affirme qu'on l'ajoutera de toute façon.
:::

::: culture Ressources
- [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [How to Write a Git Commit Message](https://cbea.ms/git-commit/) · [Cambridge Dictionary](https://dictionary.cambridge.org/) · [Google developer documentation style guide](https://developers.google.com/style)
:::
