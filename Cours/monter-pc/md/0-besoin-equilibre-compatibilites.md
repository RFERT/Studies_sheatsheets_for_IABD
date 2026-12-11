---
title: Monter un PC — définir le besoin, équilibrer et vérifier les compatibilités
subtitle: Partir de l'usage et du budget, éviter les goulots d'étranglement, et vérifier qu'un processeur, une carte mère, de la mémoire, une carte graphique, une alimentation et un boîtier vont réellement ensemble.
domains: DATA, IA
tags: monter un PC, configuration, besoin, budget, bureautique, data science, IA locale, jeu, goulot d'étranglement, équilibre, socket, chipset, génération de mémoire, DDR5, PCIe, M.2, format de carte mère, boîtier, longueur de carte graphique, hauteur de ventirad, alimentation, connecteur 12V-2x6, compatibilité
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Traduire un usage (bureautique, data, IA locale, jeu) en priorités matérielles et en répartition de budget ; repérer et éviter les goulots d'étranglement ; vérifier méthodiquement les compatibilités (socket et chipset, génération de mémoire, emplacements, dimensions, alimentation) ; automatiser cette vérification avec un petit script.
---

::: goal Prérequis
- Les cours matériel précédents, en particulier [[Cours/processeur/Index Processeur|Processeur]], [[Cours/carte-mere/Index Carte mère|Carte mère]], [[Cours/memoire-vive/Index Mémoire vive|Mémoire vive]], [[Cours/gpu/Index GPU|GPU]] et [[Cours/energie/Index Énergie|Énergie]].
:::

## 1. Partir du besoin

On ne choisit pas « le meilleur PC », mais le PC **adapté** à un usage, un budget et des contraintes (bruit, place, consommation, évolutivité).

| Usage | Priorité | Composants clés |
| --- | --- | --- |
| **bureautique**, Web, cours | silence, fiabilité, bas coût | processeur moyen avec graphique intégré, 16 Go, SSD NVMe ; pas de carte graphique |
| **data** (pandas, Polars, SQL, Spark local) | **RAM** et **stockage** rapides, nombreux cœurs | 32 à 64 Go (ou plus), SSD NVMe rapide et spacieux, processeur à nombreux cœurs ; carte graphique facultative |
| **IA locale** (entraînement, LLM) | **VRAM** et bande passante de la carte graphique, écosystème CUDA | carte graphique avec le plus de VRAM possible (16 à 32 Go), 64 Go de RAM, alimentation et refroidissement solides |
| **jeu** | carte graphique, puis processeur rapide sur peu de cœurs | carte graphique adaptée à la définition et à la fréquence de l'écran, 32 Go, processeur avec gros cache |
| **compilation**, virtualisation | cœurs et RAM | processeur à nombreux cœurs, 64 Go, SSD rapide |

### Répartir le budget

Pour un PC polyvalent, une répartition de départ (à ajuster selon l'usage) :

```python
def repartition(budget, usage):
    parts = {   # fractions indicatives du budget (hors écran et périphériques)
        "bureautique": {"processeur": .30, "carte mère": .18, "RAM": .12, "SSD": .12, "GPU": .00, "alimentation": .10, "boîtier + refroidissement": .18},
        "data":        {"processeur": .27, "carte mère": .15, "RAM": .20, "SSD": .15, "GPU": .05, "alimentation": .08, "boîtier + refroidissement": .10},
        "IA locale":   {"processeur": .15, "carte mère": .10, "RAM": .12, "SSD": .08, "GPU": .42, "alimentation": .07, "boîtier + refroidissement": .06},
    }[usage]
    assert abs(sum(parts.values()) - 1) < 1e-9
    return {composant: round(budget * f) for composant, f in parts.items()}

for usage in ("data", "IA locale"):
    print(usage, repartition(1800, usage))
```

## 2. L'équilibre et les goulots d'étranglement

Un **goulot d'étranglement** (*bottleneck*) est le composant qui limite tous les autres. L'objectif est un système **équilibré** pour l'usage visé :

| Déséquilibre | Symptôme |
| --- | --- |
| carte graphique haut de gamme + processeur d'entrée de gamme | en jeu à faible définition, le GPU attend le processeur ; en IA, la préparation des données sur le CPU affame le GPU (voir le cours GPU) |
| processeur à 16 cœurs + 16 Go de RAM | les traitements parallèles manquent de mémoire et utilisent le swap |
| SSD lent, ou disque dur système | démarrages et chargements de jeux de données interminables |
| RAM en un seul canal | débit mémoire divisé par deux (voir le cours Mémoire vive) |
| refroidissement sous-dimensionné | throttling : on paie un processeur qu'on ne peut pas exploiter |

Le bon réflexe : **mesurer** sa charge actuelle (gestionnaire des tâches, `htop`, `nvidia-smi`) pour savoir **quelle** ressource sature (CPU à 100 %, RAM pleine, disque à 100 %, GPU à 100 %) avant de dépenser.

## 3. Vérifier les compatibilités

| Vérification | Règle | Où trouver l'information |
| --- | --- | --- |
| **processeur ↔ carte mère** | même **socket** (AM5, LGA 1851…) **et** chipset compatible ; firmware assez récent pour la génération de processeur | liste de compatibilité processeurs (« CPU support list ») du fabricant de la carte |
| **mémoire** | même **génération** (DDR4 ou DDR5 : jamais les deux) ; format (DIMM ou SO-DIMM) ; capacité maximale ; vitesses validées (« QVL ») | fiche technique de la carte mère |
| **carte graphique** | emplacement PCIe x16 ; **longueur** et **épaisseur** compatibles avec le boîtier ; connecteurs d'alimentation (8 broches, 12V-2x6) | fiches techniques du boîtier et de la carte graphique |
| **SSD** | M.2 NVMe (clé M), longueur 2280 ; emplacements et partage de lignes PCIe | manuel de la carte mère |
| **refroidissement** | ventirad compatible avec le socket (fixations), **hauteur** inférieure au maximum du boîtier ; radiateur de watercooling compatible avec les emplacements du boîtier | fiches techniques |
| **format** | carte mère (ATX, micro-ATX, Mini-ITX) acceptée par le boîtier | fiche du boîtier |
| **alimentation** | puissance avec marge de 30 à 50 % ; connecteurs nécessaires ; format (ATX ou SFX pour les petits boîtiers) | voir le cours Énergie |

Ces vérifications se prêtent bien à l'automatisation (c'est ce que font les sites de configuration comme PCPartPicker) :

```python
config = {
    "processeur": {"socket": "AM5", "tdp_max_w": 162, "memoire": "DDR5"},
    "carte_mere": {"socket": "AM5", "format": "ATX", "memoire": "DDR5", "m2_slots": 3},
    "memoire": {"type": "DDR5", "barrettes": 2, "go": 64},
    "gpu": {"longueur_mm": 336, "conso_w": 320, "connecteur": "12V-2x6"},
    "ventirad": {"hauteur_mm": 165, "sockets": ["AM5", "LGA1851"]},
    "boitier": {"formats": ["ATX", "micro-ATX", "Mini-ITX"], "gpu_max_mm": 360, "ventirad_max_mm": 160},
    "alimentation": {"puissance_w": 850, "connecteurs": ["12V-2x6", "EPS 8 broches x2"]},
    "ssd": [{"interface": "NVMe", "format": "2280"}, {"interface": "NVMe", "format": "2280"}],
}

def verifier(c):
    p, cm, ram, gpu, vr, bt, alim = (c[k] for k in ("processeur", "carte_mere", "memoire", "gpu", "ventirad", "boitier", "alimentation"))
    regles = [
        (p["socket"] == cm["socket"], f"socket processeur {p['socket']} ≠ carte mère {cm['socket']}"),
        (ram["type"] == cm["memoire"] == p["memoire"], "génération de mémoire incompatible"),
        (cm["format"] in bt["formats"], f"carte mère {cm['format']} non acceptée par le boîtier"),
        (gpu["longueur_mm"] <= bt["gpu_max_mm"], f"carte graphique trop longue ({gpu['longueur_mm']} > {bt['gpu_max_mm']} mm)"),
        (p["socket"] in vr["sockets"], "ventirad incompatible avec le socket"),
        (vr["hauteur_mm"] <= bt["ventirad_max_mm"], f"ventirad trop haut ({vr['hauteur_mm']} > {bt['ventirad_max_mm']} mm)"),
        (gpu["connecteur"] in alim["connecteurs"], f"connecteur {gpu['connecteur']} absent de l'alimentation"),
        (len(c["ssd"]) <= cm["m2_slots"], "pas assez d'emplacements M.2"),
    ]
    besoin = (p["tdp_max_w"] + gpu["conso_w"] + 100) * 1.3        # + 100 W pour le reste, marge de 30 %
    regles.append((alim["puissance_w"] >= besoin, f"alimentation juste : {alim['puissance_w']} W pour ≈ {besoin:.0f} W conseillés"))
    return [message for ok, message in regles if not ok] or ["configuration compatible"]

for probleme in verifier(config):
    print("•", probleme)
```

Ici, le ventirad (165 mm) dépasse la hauteur autorisée par le boîtier (160 mm) : une erreur classique, découverte au moment de fermer le panneau latéral. Les dimensions se vérifient **toujours** au millimètre, avec une marge.

::: warn Les pièges fréquents
- **Processeur récent sur carte mère plus ancienne** du même socket : le firmware d'usine peut ne pas le reconnaître ; il faut une mise à jour (éventuellement par *BIOS Flashback*, sans processeur, voir le cours Carte mère).
- **Quatre barrettes DDR5** : souvent instables à haute vitesse ; préférer deux barrettes de plus grande capacité.
- **Processeur sans graphique intégré** (certains modèles « F » chez Intel) : impossible d'afficher quoi que ce soit sans carte graphique.
- **Connecteurs d'alimentation** de carte graphique : utiliser des câbles séparés (pas de « dédoubleur » sur un même câble) et enfoncer complètement le 12V-2x6.
- **Système d'exploitation** et licences, souris, clavier, écran : à budgéter aussi.
:::

::: quiz Quiz 1.1 — Priorités
Pour une station dédiée à l'inférence et à l'affinage de modèles de langage en local, quel composant mérite la plus grande part du budget ?

- [ ] Le processeur
- [ ] Le boîtier
- [x] La carte graphique, et surtout sa quantité de VRAM
- [ ] Le lecteur de cartes mémoire
  > La VRAM détermine les modèles qui tiennent, et sa bande passante la vitesse de génération (voir le cours GPU). Le processeur, la RAM (≥ 64 Go) et le stockage doivent suivre, sans plus.
:::

::: quiz Quiz 1.2 — Compatibilité
Un processeur AM5 est commandé avec une carte mère AM4 et de la DDR5. Que se passe-t-il ?

- [ ] Tout fonctionne avec une mise à jour du firmware
- [x] Rien ne peut fonctionner : le socket est différent (et les cartes AM4 utilisent de la DDR4)
- [ ] Le processeur fonctionne à vitesse réduite
- [ ] Seule la mémoire est incompatible
  > Socket et génération de mémoire sont des incompatibilités **physiques**. Une mise à jour du firmware ne résout que des incompatibilités entre générations de processeurs d'un **même** socket.
:::

::: quiz Quiz 1.3 — Goulot
En entraînant un petit réseau, `nvidia-smi` montre le GPU à 35 % d'utilisation et le processeur à 100 % sur un seul cœur. Quel est le goulot ?

- [ ] La carte graphique est trop puissante
- [x] La préparation des données côté processeur (un seul cœur utilisé) : il faut paralléliser le chargement (`num_workers`), prétraiter à l'avance, ou utiliser un processeur plus rapide
- [ ] La VRAM est pleine
- [ ] L'alimentation est trop faible
  > Avant d'acheter, on mesure : ici, la carte graphique attend les données. Une correction logicielle suffit souvent.
:::

::: exo Exercice 1 — Concevoir une configuration « data et IA » à 2 000 €
Propose une configuration (types de composants, capacités, ordre de grandeur des prix) pour une étudiante qui fait de la data (pandas/Polars sur 20 Go de données), de l'affinage de modèles avec PyTorch et un peu de jeu. Justifie chaque choix et vérifie les compatibilités avec le script de la section 3.
?? Voir la solution
| Composant | Choix | Justification | Prix indicatif |
| --- | --- | --- | --- |
| processeur | 8 à 12 cœurs, socket récent (AM5 ou LGA 1851) | assez de cœurs pour Polars, la compilation et le chargement de données | ≈ 280 € |
| carte mère | chipset milieu de gamme, ATX, 2 ou 3 M.2, Ethernet 2,5 Gbit/s | évolutivité ; VRM suffisants pour le processeur | ≈ 200 € |
| RAM | **64 Go DDR5** (2 × 32 Go) | données de 20 Go qui gonflent en mémoire, plus le système et l'IDE ; deux barrettes pour la stabilité | ≈ 200 € |
| carte graphique | **16 Go de VRAM** au minimum (NVIDIA pour CUDA) | affinage par LoRA/QLoRA, inférence de modèles quantifiés, et jeu | ≈ 750 € |
| SSD | NVMe PCIe 4.0 de 2 To (TLC avec DRAM) | jeux de données, environnements, modèles | ≈ 140 € |
| alimentation | 850 W, 80 PLUS Gold, ATX 3.x, connecteur 12V-2x6 | marge pour les pics de la carte graphique | ≈ 120 € |
| refroidissement | ventirad double tour (hauteur vérifiée) ou watercooling 280-360 mm | performance soutenue silencieuse | ≈ 70 € |
| boîtier | ATX, bon flux d'air, accepte une carte graphique de 340 mm et plus | refroidissement et silence | ≈ 110 € |
| **total** | | | **≈ 1 870 €**, le reste pour une licence ou un second SSD |

On adapte le dictionnaire `config` du script avec les vraies valeurs des fiches techniques (socket, hauteurs, longueurs, connecteurs) et l'on corrige jusqu'à obtenir « configuration compatible ». Si le budget l'impose, on garde la VRAM et la RAM, et l'on économise sur le processeur ou la carte mère.
:::

::: culture Repères
- **1975** : l'Altair 8800 est vendu en kit à monter soi-même ; il lance la micro-informatique amateur (et Microsoft écrit son BASIC). **1981** : l'architecture ouverte de l'IBM PC crée un marché de composants interchangeables.
- **2011** : lancement de PCPartPicker, qui automatise la vérification des compatibilités.
- La communauté du « PC monté » s'est largement développée avec les guides vidéo et les tests de composants en ligne.

Ressources : [PCPartPicker](https://fr.pcpartpicker.com/), [Gamers Nexus (tests indépendants)](https://www.gamersnexus.net/), [Logical Increments (guides de configuration)](https://www.logicalincrements.com/), [Tom's Hardware : hiérarchies de processeurs et de cartes graphiques](https://www.tomshardware.com/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Besoin | usage → priorités : bureautique (silence), data (RAM, SSD, cœurs), IA (VRAM), jeu (GPU), compilation (cœurs, RAM) |
| Budget | répartition selon l'usage ; écran, périphériques et licences en plus |
| Équilibre | éviter les goulots ; mesurer quelle ressource sature avant d'acheter |
| Compatibilités | socket + chipset + firmware, génération et format de mémoire, dimensions (carte graphique, ventirad, format), emplacements M.2, alimentation et connecteurs |
| Pièges | firmware trop ancien, 4 barrettes DDR5, processeur sans graphique intégré, câbles 12V-2x6 |

## 🔗 Voir aussi

- **Matière** : [[Cours/monter-pc/Index Monter un PC|Index Choisir & monter un PC]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/monter-pc/md/1-montage-demarrage-tests|Montage, premier démarrage, réglages et tests de stabilité]]
- **Liens** : [[Cours/carte-mere/Index Carte mère|Carte mère]] · [[Cours/gpu/Index GPU|GPU]] · [[Cours/energie/Index Énergie|Énergie]]
