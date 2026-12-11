---
title: Énergie — gestion d'énergie, chaleur et refroidissement
subtitle: Comment un processeur économise l'énergie à chaque milliseconde, pourquoi tout finit en chaleur, et comment on l'évacue, du radiateur de PC au téléphone sans ventilateur.
domains: DATA, IA
tags: énergie, gestion d'énergie, états P, états C, DVFS, tension, fréquence, puissance dynamique, fuites, veille, S3, Modern Standby, S0ix, hibernation, autonomie, chaleur, TDP, PL1, PL2, throttling, résistance thermique, pâte thermique, caloduc, chambre à vapeur, ventilateur, watercooling, refroidissement passif, centre de données, PUE
niveau: Intermédiaire
duree: 60 min
objectifs: Expliquer les états P et C et la variation dynamique de tension et de fréquence (DVFS) ; calculer l'effet de la tension et de la fréquence sur la puissance ; distinguer veille S3, Modern Standby et hibernation ; comprendre TDP, limites de puissance et throttling ; raisonner avec la résistance thermique ; comparer les solutions de refroidissement, du watercooling au refroidissement passif des téléphones et aux centres de données.
---

::: goal Prérequis
- [[Cours/energie/md/0-alimentation-batteries-charge|Module 1]] : alimentation et batteries.
- [[Cours/processeur/Index Processeur|Processeur]] : fréquence, turbo, throttling.
:::

## 1. Toute l'énergie devient chaleur

Un processeur ne produit ni lumière ni mouvement : la quasi-totalité de l'électricité qu'il consomme devient **chaleur**, qu'il faut évacuer. Sa consommation a deux composantes :

- la puissance **dynamique**, due aux commutations des transistors : \(P_{dyn} \approx \alpha \cdot C \cdot V^2 \cdot f\) (activité, capacité, tension au carré, fréquence) ;
- la puissance **statique** (fuites), qui existe même sans calcul et augmente avec la température.

La tension intervient **au carré** et, pour monter en fréquence, il faut généralement monter en tension : la puissance croît donc à peu près comme le **cube** de la fréquence près des fréquences maximales. Les derniers centaines de mégahertz du turbo coûtent très cher.

```python
def puissance_dynamique(tension_v, freq_ghz, c_alpha=20.0):
    return c_alpha * tension_v**2 * freq_ghz                # watts (ordre de grandeur pour un cœur haut de gamme)

points = [("économie", 0.70, 1.5), ("nominal", 1.00, 3.5), ("turbo", 1.35, 5.5)]
reference = puissance_dynamique(1.00, 3.5)
for nom, v, f in points:
    p = puissance_dynamique(v, f)
    print(f"{nom:9}: {f} GHz sous {v} V → {p:5.0f} W ; perf/W relative = {(f / p) / (3.5 / reference):.2f}")
```

Passer de 3,5 à 5,5 GHz (+57 % de performance au mieux) multiplie ici la puissance par **2,9** : l'efficacité (performance par watt) chute de près de moitié. À l'inverse, le mode économie est **deux fois plus efficace** par opération. C'est tout l'enjeu de la gestion d'énergie, et la raison d'être des cœurs **efficaces** des puces hybrides (voir le cours Processeur).

## 2. États P, états C et DVFS

Le processeur ajuste en permanence son fonctionnement, des centaines de fois par seconde :

| Mécanisme | Principe |
| --- | --- |
| **états P** (*performance states*) et **DVFS** (*Dynamic Voltage and Frequency Scaling*) | quand le cœur travaille, choisir le couple fréquence/tension juste suffisant ; le processeur décide lui-même très vite (Intel Speed Shift, AMD CPPC), guidé par le profil d'énergie de l'OS |
| **états C** (*idle states*) | quand le cœur n'a rien à faire, l'endormir de plus en plus profondément : C1 (horloge arrêtée), C6 et plus (cœur **hors tension**, état sauvegardé) ; plus l'état est profond, plus le réveil est long |
| **power gating** | couper totalement l'alimentation des blocs inutilisés (unités vectorielles, cœurs, GPU intégré) |
| **race to idle** | il est souvent plus économe de finir **vite** une tâche puis de dormir profondément, que de la traîner lentement |

Sur un portable ou un téléphone, l'essentiel du temps se passe en **attente** (lecture, saisie) : la qualité des états C et la discipline des logiciels (pas de réveils inutiles, pas d'onglets qui tournent en arrière-plan) comptent plus que la consommation en pleine charge.

### Les états de veille du système

| État | Ce qui reste alimenté | Réveil | Consommation |
| --- | --- | --- | --- |
| **S0** (allumé) | tout | — | normale |
| **Modern Standby / S0ix** | le système reste « allumé » en très basse consommation, comme un téléphone (réseau possible, notifications) | instantané | faible, mais des logiciels mal conçus peuvent réveiller la machine (portable chaud dans un sac) |
| **S3** (veille classique, *suspend to RAM*) | la RAM seulement | quelques secondes | très faible |
| **S4** (hibernation, *suspend to disk*) | rien : le contenu de la RAM est écrit sur le disque | plus long | nulle |
| **S5** (arrêt) | rien (ou presque : veille de la carte mère) | démarrage complet | nulle |

Beaucoup de portables récents ne proposent plus que le Modern Standby. En cas de batterie vide au réveil ou de sac chaud, on vérifie quel logiciel réveille la machine (`powercfg /sleepstudy` sous Windows), ou on préfère l'hibernation pour les longues périodes.

## 3. TDP, limites de puissance et throttling

Le **TDP** (*Thermal Design Power*) est la puissance que le système de refroidissement doit pouvoir évacuer **en continu**. Les processeurs modernes ont plusieurs limites :

| Limite (terminologie Intel) | Rôle |
| --- | --- |
| **PL1** | puissance soutenue (≈ TDP, « puissance de base ») |
| **PL2** | puissance de pointe, autorisée pendant une durée limitée (de quelques secondes à près d'une minute) |
| limites de courant et de température | au-delà de ≈ 95-105 °C, le processeur baisse sa fréquence : **throttling** |

Un même processeur de portable peut donc être bridé à 15 W dans un ultraportable et poussé à 45 W dans un modèle plus épais : les performances **soutenues** varient du simple au double selon le **refroidissement** et les réglages du fabricant (voir le cours PC portable).

## 4. Évacuer la chaleur

La chaleur doit traverser une chaîne : puce → pâte thermique → couvercle (IHS) → pâte → base du radiateur → ailettes → air. Chaque étape oppose une **résistance thermique** \(R_{th}\) (en °C/W), et les résistances en série s'additionnent :

\[ T_{puce} = T_{air} + P \times \sum R_{th} \]

```python
def temperature_puce(puissance_w, t_air=25, resistances=(0.05, 0.10, 0.15)):
    """Résistances (°C/W) : interface puce-couvercle, pâte + base, radiateur → air."""
    return t_air + puissance_w * sum(resistances)

for nom, r_rad in [("ventirad d'origine", 0.40), ("gros ventirad double tour", 0.15), ("watercooling 360 mm", 0.10)]:
    t = temperature_puce(200, resistances=(0.05, 0.10, r_rad))
    print(f"{nom:26}: {t:5.1f} °C à 200 W {'→ throttling probable' if t > 95 else ''}")
print(f"pâte sèche ou mal appliquée (+0,15 °C/W) : {temperature_puce(200, resistances=(0.05, 0.25, 0.15)):.1f} °C")
```

| Solution | Principe | Usage |
| --- | --- | --- |
| **pâte thermique** | comble les micro-aspérités entre puce et radiateur (l'air est un très mauvais conducteur) ; à remplacer quand elle a séché (plusieurs années) | partout ; pâte à métal liquide pour les configurations extrêmes |
| **radiateur + ventilateur** (ventirad) | grande surface d'ailettes, air pulsé | PC de bureau, la plupart des cas |
| **caloducs** (*heat pipes*) | tubes de cuivre contenant un liquide qui **s'évapore** côté chaud et se **condense** côté froid : transportent beaucoup de chaleur sans pompe | ventirads, portables |
| **chambre à vapeur** | même principe en plaque plate | cartes graphiques, portables fins, téléphones haut de gamme |
| **watercooling** | un liquide caloporteur et une pompe transportent la chaleur vers un radiateur éloigné | PC puissants et silencieux, serveurs d'IA (refroidissement direct des puces) |
| **refroidissement passif** | aucune pièce mobile : la chaleur se diffuse dans le châssis (graphite, cuivre, aluminium) | téléphones, tablettes, certains ultraportables |

Un **flux d'air** cohérent dans le boîtier (entrée à l'avant et en bas, sortie à l'arrière et en haut) et des filtres propres valent mieux qu'un ventilateur de plus. La poussière est l'ennemi : un portable qui chauffe et souffle fort au bout de trois ans a souvent besoin d'un simple **dépoussiérage** et d'une **nouvelle pâte** (voir le cours Diagnostic).

### Le cas du téléphone

Sans ventilateur, un téléphone ne peut évacuer durablement que **quelques watts** par sa surface. Sa puce peut consommer davantage pendant quelques secondes (ouverture d'une application, photo), puis baisse sa fréquence dès que la température de surface devient inconfortable (vers 40-45 °C au toucher). Les tests de performance **soutenue** (boucles de jeu ou de calcul de 20 minutes) montrent souvent une baisse de 20 à 50 % par rapport au pic.

### Et les centres de données

Un centre de données d'IA concentre des baies de 40 à plus de 100 kW : l'air ne suffit plus, et l'on passe au refroidissement **liquide direct** des puces, voire à l'immersion. L'indicateur **PUE** (*Power Usage Effectiveness*) rapporte l'énergie totale du site à celle consommée par l'informatique : 1,0 serait parfait ; les sites les plus efficaces sont autour de 1,1, la moyenne mondiale plutôt autour de 1,5. La chaleur récupérée peut chauffer des bâtiments ou des piscines.

::: quiz Quiz 2.1 — DVFS
Pourquoi baisser à la fois la tension et la fréquence réduit-il fortement la consommation ?

- [ ] Parce que la consommation ne dépend que de la fréquence
- [x] Parce que la puissance dynamique est proportionnelle à \(V^2 \times f\) : réduire la tension a un effet quadratique, qui s'ajoute à la baisse de fréquence
- [ ] Parce que la tension n'a aucun effet
- [ ] Parce que la mémoire est éteinte
  > Baisser la tension de 20 % réduit à elle seule la puissance dynamique de 36 % (\(0{,}8^2 = 0{,}64\)). Comme une fréquence plus basse permet une tension plus basse, les deux se combinent.
:::

::: quiz Quiz 2.2 — Throttling
Un portable fin affiche d'excellents scores sur un test d'une minute, mais un entraînement de modèle de 30 minutes y est 40 % plus lent que prévu. Explication la plus probable ?

- [ ] Le test était truqué
- [x] Après la fenêtre de puissance de pointe (PL2), le processeur redescend à sa puissance soutenue (PL1) et peut en plus être limité par la température : la performance soutenue est bien plus basse que le pic
- [ ] La batterie est neuve
- [ ] La RAM est en double canal
  > Pour des charges longues, c'est la capacité de refroidissement qui fixe la performance. Les tests de performance soutenue sont plus représentatifs que les scores de pointe.
:::

::: quiz Quiz 2.3 — Veille
Un portable en Modern Standby se vide de 30 % pendant la nuit et chauffe dans le sac. Que faire en priorité ?

- [ ] Remplacer la batterie
- [x] Identifier ce qui réveille la machine (rapport `powercfg /sleepstudy`, mises à jour, synchronisations) et utiliser l'hibernation pour les longues périodes de transport
- [ ] Désactiver le Wi-Fi définitivement
- [ ] Augmenter la luminosité de l'écran
  > En Modern Standby, le système reste actif à très basse consommation ; un logiciel qui le réveille sans cesse ruine l'autonomie et fait chauffer la machine dans un espace confiné. L'hibernation (S4) ne consomme rien.
:::

::: exo Exercice 2 — Pourquoi mon PC ralentit l'été ?
Un PC de calcul tourne à 220 W de processeur dans une pièce à 22 °C en hiver et atteint 88 °C. L'été, la pièce monte à 32 °C. Son ventirad a une résistance totale (puce → air) de 0,30 °C/W, et le processeur bride au-delà de 95 °C.

1. Quelle température atteint-il l'été ? Bride-t-il ?
2. Quelle puissance maximale peut-il soutenir l'été sans brider ?
3. Propose trois actions, de la moins chère à la plus chère.
?? Voir la solution
```python
r_totale = 0.30
p = 220
for saison, t_air in [("hiver", 22), ("été", 32)]:
    print(f"{saison} : {t_air + p * r_totale:.0f} °C")
p_max_ete = (95 - 32) / r_totale
print(f"puissance soutenable l'été sans brider : {p_max_ete:.0f} W")
```

1. L'hiver : \(22 + 220 \times 0{,}30 = 88\) °C (conforme à l'observation) ; l'été : \(32 + 66 = 98\) °C, au-dessus de 95 °C : le processeur **bride**.
2. \((95 - 32) / 0{,}30 = 210\) W : il doit renoncer à environ 10 W, ce que fait automatiquement le throttling (légère baisse de fréquence).
3. Actions :
   - **gratuites** : dépoussiérer filtres et radiateur, vérifier le flux d'air du boîtier, éloigner le PC du mur et des sources de chaleur ;
   - **peu chères** : renouveler la pâte thermique (une pâte sèche ajoute facilement 0,05 à 0,1 °C/W), ajouter ou réorienter un ventilateur de boîtier ; réduire légèrement la limite de puissance (PL1) dans l'UEFI : on perd quelques pour cent de performance pour beaucoup moins de chaleur et de bruit (souvent le meilleur compromis) ;
   - **plus chères** : un ventirad plus performant ou un watercooling, ou climatiser la pièce.
:::

::: culture Repères
- **1974** : Robert Dennard décrit la « mise à l'échelle » des transistors, qui maintenait la densité de puissance constante ; elle cesse vers 2005, d'où le plafonnement des fréquences.
- **1996** : la norme **ACPI** définit les états de veille (S0 à S5) et les états du processeur. **2000-2005** : Intel SpeedStep et AMD PowerNow! popularisent le DVFS sur les portables.
- **2006** : The Green Grid définit le **PUE** pour mesurer l'efficacité des centres de données.

Ressources : [Spécification ACPI (UEFI Forum)](https://uefi.org/specifications), [Microsoft : Modern Standby](https://learn.microsoft.com/fr-fr/windows-hardware/design/device-experiences/modern-standby), [The Green Grid : PUE](https://www.thegreengrid.org/), [Uptime Institute : enquête mondiale sur les centres de données](https://uptimeinstitute.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Puissance | dynamique \(\approx \alpha C V^2 f\) + fuites ; près du maximum, la puissance croît comme le cube de la fréquence |
| Gestion | états P et DVFS, états C (cœurs hors tension), power gating, *race to idle* |
| Veille | Modern Standby (S0ix), S3, hibernation S4, arrêt S5 ; `powercfg /sleepstudy` |
| Limites | TDP, PL1 (soutenue), PL2 (pointe), throttling vers 95-105 °C ; performance soutenue selon le refroidissement |
| Thermique | \(T = T_{air} + P \sum R_{th}\) ; pâte, ventirad, caloducs, chambre à vapeur, watercooling, passif |
| Téléphones et datacenters | quelques watts soutenus sans ventilateur ; refroidissement liquide direct ; PUE |

## 🔗 Voir aussi

- **Matière** : [[Cours/energie/Index Énergie|Index Énergie]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/energie/md/0-alimentation-batteries-charge|Alimentation, batteries et charge]]
- **Liens** : [[Cours/processeur/Index Processeur|Processeur]] · [[Cours/pc-portable/Index PC portable|PC portable]] · [[Cours/maintenance/Index Diagnostic & réparation|Diagnostic & réparation]] · [[Cours/gpu/Index GPU|GPU]]
