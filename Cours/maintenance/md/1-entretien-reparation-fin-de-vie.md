---
title: Entretien, réparation et fin de vie
subtitle: Faire durer ses appareils (dépoussiérage, pâte thermique, batterie), réparer un téléphone sans danger, puis effacer, revendre ou recycler proprement, et comprendre pourquoi la durée de vie compte autant pour l'environnement.
domains: DATA, IA
tags: entretien, dépoussiérage, air comprimé, pâte thermique, batterie, mises à jour, réparation, smartphone, écran, port de charge, outils, iFixit, pièces détachées, appariement des pièces, bonus réparation, effacement sécurisé, NIST SP 800-88, chiffrement, réinitialisation, reconditionnement, revente, recyclage, D3E, empreinte carbone, analyse de cycle de vie
niveau: Débutant à intermédiaire
duree: 55 min
objectifs: Planifier l'entretien d'un PC, d'un portable et d'un téléphone ; connaître les réparations courantes d'un smartphone (batterie, écran, port de charge), leurs risques et les ressources disponibles ; effacer les données de façon sûre avant de se séparer d'un appareil ; choisir entre revente, don, reconditionnement et recyclage ; estimer l'intérêt environnemental de prolonger la durée de vie.
---

::: goal Prérequis
- [[Cours/maintenance/md/0-methode-outils-pannes|Module 1]] : méthode, outils, pannes.
- [[Cours/stockage/Index Stockage|Stockage]] et [[Cours/firmware/md/1-tpm-enclaves-mises-a-jour|chiffrement de disque]].
:::

## 1. L'entretien

| Fréquence | PC de bureau | Portable | Téléphone |
| --- | --- | --- | --- |
| continue | mises à jour du système, des pilotes, du firmware ; sauvegardes 3-2-1 | idem ; charge limitée à 80 % s'il reste branché | mises à jour ; éviter chaleur et charges sous la couette |
| tous les 6 à 12 mois | **dépoussiérage** : filtres, ventilateurs, radiateurs | nettoyage des grilles ; surveiller bruit et températures | nettoyer le port de charge (bois ou plastique, jamais de métal) |
| tous les 3 à 5 ans | **pâte thermique** du processeur (et parfois de la carte graphique) si les températures ont nettement augmenté | pâte thermique (si accessible) ; batterie si la santé < 70-80 % | **batterie** (souvent après 2 à 4 ans d'usage quotidien) |

### Dépoussiérer correctement

- Éteindre et **débrancher** ; travailler à l'extérieur ou dans une pièce aérée.
- Utiliser de l'**air comprimé** (bombe ou soufflette électrique) par courtes rafales, en **bloquant les pales** des ventilateurs avec un doigt ou un bâtonnet : un ventilateur qui tourne trop vite sous l'air comprimé peut produire du courant et abîmer ses roulements.
- Pas d'**aspirateur** ordinaire au contact des composants (électricité statique) ; un pinceau antistatique pour les dépôts tenaces.
- Les **filtres** des boîtiers se rincent à l'eau (bien sécher avant de les remettre).

### Changer la pâte thermique

Nettoyer l'ancienne pâte avec de l'**alcool isopropylique** (90 % ou plus) et un chiffon non pelucheux, appliquer une petite quantité de pâte neuve (un point ou une croix), remonter le radiateur en serrant **en croix**. Sur un portable, l'opération demande plus de démontage et parfois des **pads thermiques** d'épaisseur précise pour la mémoire et les VRM : suivre un guide spécifique au modèle (iFixit, manuel de maintenance du constructeur).

## 2. Réparer un smartphone

Les trois réparations les plus courantes :

| Réparation | Difficulté | Points d'attention |
| --- | --- | --- |
| **batterie** | moyenne | décoller sans **percer** ni plier la batterie (risque d'incendie) : languettes de retrait ou dissolvant adapté ; jamais d'outil métallique pointu ; batterie de qualité équivalente ; recalibration et éventuel message « pièce non authentique » |
| **écran** | moyenne à difficile | chaleur pour ramollir la colle, ventouse, médiators ; nappes fragiles ; transfert éventuel du lecteur d'empreinte ou de capteurs ; le nouvel écran peut être de qualité inférieure (écran « compatible » LCD au lieu d'OLED) |
| **port de charge** | variable | souvent un simple **nettoyage** suffit (poussière, peluches tassées) ; sinon remplacement d'une petite carte fille ou soudure |

Outils typiques : tournevis de précision (pentalobe, tri-point, Phillips 00), ventouse, médiators et spatules en plastique, pince brucelles, pistolet à air chaud ou tapis chauffant, alcool isopropylique, joints adhésifs neufs (l'**étanchéité** d'origine est perdue si l'on ne les remplace pas).

Difficultés propres aux téléphones récents : **colles** puissantes, **pièces appariées** au numéro de série de la carte mère (une pièce d'origine prise sur un autre appareil peut être refusée ou limitée, sauf outils de calibration du constructeur), et pièces détachées plus ou moins disponibles. Ressources : **iFixit** (guides illustrés, notes de réparabilité), programmes de réparation en libre-service de certains constructeurs, et réparateurs labellisés. En France, le **bonus réparation** (label QualiRépar) réduit le prix de nombreuses réparations d'appareils électriques et électroniques, dont les smartphones, chez les réparateurs agréés.

::: warn Sécurité
Une batterie lithium percée ou tordue peut prendre feu en quelques secondes, avec des fumées toxiques. Travailler sur une surface non inflammable, garder un récipient métallique et du sable à proximité, et ne jamais réparer un appareil en charge. Pour les écrans, porter des lunettes (éclats de verre).
:::

## 3. Avant de se séparer d'un appareil

### Sauvegarder et déconnecter

1. **Sauvegarder** (photos, documents, codes d'authentification à deux facteurs : à transférer vers le nouvel appareil **avant** d'effacer l'ancien).
2. **Se déconnecter** des comptes et désactiver la protection antivol (Localiser / verrou d'activation, compte Google), sinon l'acheteur ne pourra pas utiliser l'appareil.
3. Retirer la carte SIM ou supprimer le profil eSIM, et la carte mémoire.

### Effacer les données de façon sûre

Supprimer des fichiers ou « formater rapidement » **ne suffit pas** : les données restent lisibles avec des outils de récupération. La référence est le guide **NIST SP 800-88** (révision 2, septembre 2025), qui distingue *effacer* (clear), *purger* (purge) et *détruire*, et renvoie pour les techniques à la norme **IEEE 2883** :

| Support | Méthode recommandée |
| --- | --- |
| **téléphone** (chiffré par défaut) | **réinitialisation d'usine** : elle détruit les clés de chiffrement, rendant les données irrécupérables (*effacement cryptographique*) |
| **SSD** | commande d'effacement du constructeur (outil du fabricant, `nvme format --ses=1` ou `nvme sanitize` sous Linux, effacement sécurisé de l'UEFI) ; ou, si le disque était **chiffré** (BitLocker, LUKS, FileVault), détruire la clé suffit. Écraser un SSD par des passes de zéros est **peu fiable** (FTL, surprovisionnement : voir le cours Stockage) |
| **disque dur** | une passe d'écrasement complète (`shred`, option « nettoyer le lecteur » de la réinitialisation de Windows) suffit sur les disques modernes |
| **PC complet** | Windows : Réinitialiser ce PC → Tout supprimer → **Nettoyer le lecteur** ; Mac à puce Apple : « Effacer contenu et réglages » |
| support défectueux ou très sensible | destruction physique par un prestataire certifié (broyage), avec certificat |

En entreprise, l'effacement est **tracé** (certificat d'effacement par numéro de série), car un disque mal effacé contenant des données personnelles constitue une violation au sens du RGPD.

## 4. Revendre, donner, reconditionner, recycler

L'ordre de préférence suit la **hiérarchie des déchets** : réutiliser avant de recycler.

1. **Réutiliser** : réattribuer en interne, donner (associations, écoles), revendre entre particuliers.
2. **Reconditionner** : des professionnels testent, réparent, effacent et revendent avec garantie (le marché des smartphones reconditionnés s'est fortement développé en France).
3. **Recycler** : déposer l'appareil dans un **point de collecte D3E** (déchets d'équipements électriques et électroniques) : magasins (reprise obligatoire d'un ancien appareil lors d'un achat équivalent, et des petits appareils sans achat dans les grandes surfaces), déchetteries, éco-organismes (Ecosystem, Ecologic). Les métaux (cuivre, or, cobalt, terres rares) sont en partie récupérés ; les batteries sont traitées dans une filière spécifique. **Jamais** à la poubelle : risque d'incendie (batteries lithium dans les camions-bennes et les centres de tri) et pollution.

## 5. Pourquoi la durée de vie compte

Pour un smartphone ou un portable, l'essentiel de l'empreinte carbone vient de la **fabrication** (extraction des matériaux, fabrication des puces et des écrans, transport), et non de l'électricité consommée pendant l'usage, surtout en France où l'électricité est peu carbonée. Prolonger la durée de vie est donc le levier principal.

```python
def empreinte_annuelle(fabrication_kgco2, usage_kgco2_par_an, annees):
    """Empreinte rapportée à une année d'usage : la fabrication est amortie sur la durée de vie."""
    return fabrication_kgco2 / annees + usage_kgco2_par_an

# Ordres de grandeur indicatifs (varient selon les modèles et les études)
appareils = {"smartphone": (55, 1.0), "ordinateur portable": (250, 5.0)}
for nom, (fabrication, usage) in appareils.items():
    for annees in (2, 4, 6):
        print(f"{nom:20} gardé {annees} ans : {empreinte_annuelle(fabrication, usage, annees):6.1f} kg CO₂e par an")
```

Passer de 2 à 4 ans de durée de vie divise presque par deux l'empreinte annuelle d'un smartphone. Les études de l'ADEME et de l'Arcep sur l'empreinte environnementale du numérique en France arrivent à la même conclusion : allonger la durée d'usage des terminaux (réparation, reconditionnement, mises à jour longues) est le premier levier de réduction, devant les centres de données et les réseaux.

::: quiz Quiz 2.1 — Effacement
Pourquoi écraser un SSD avec des zéros n'est-il pas une méthode d'effacement fiable ?

- [ ] Parce que les SSD n'acceptent pas l'écriture de zéros
- [x] Parce que le contrôleur redirige les écritures vers d'autres cellules (FTL, surprovisionnement) : d'anciennes copies des données peuvent subsister dans des blocs invisibles pour le système
- [ ] Parce que les zéros sont compressés
- [ ] Parce que c'est trop rapide
  > On utilise la commande d'effacement du constructeur (qui efface toutes les cellules ou détruit la clé de chiffrement interne), ou l'effacement cryptographique si le disque était chiffré.
:::

::: quiz Quiz 2.2 — Dépoussiérage
Pourquoi bloquer les pales d'un ventilateur quand on le nettoie à l'air comprimé ?

- [ ] Pour qu'il reste propre plus longtemps
- [x] Parce qu'entraîné trop vite par l'air comprimé, il peut abîmer ses roulements et générer un courant qui remonte vers la carte mère
- [ ] Parce que l'air comprimé est toxique
- [ ] Ce n'est pas nécessaire
  > Un ventilateur est aussi un petit générateur. Quelques secondes de précaution évitent d'endommager le ventilateur ou son connecteur.
:::

::: quiz Quiz 2.3 — Fin de vie
Quelle option a généralement le plus faible impact environnemental pour un portable de 4 ans encore fonctionnel mais lent ?

- [ ] Le jeter à la poubelle et en acheter un neuf
- [ ] Le recycler immédiatement
- [x] Le prolonger (SSD, plus de RAM si possible, système plus léger, batterie neuve) ou le donner/revendre pour qu'il soit réutilisé
- [ ] Le garder dans un tiroir
  > La fabrication concentre l'essentiel de l'empreinte : chaque année d'usage supplémentaire l'amortit. Le recyclage n'intervient qu'en dernier recours, et un appareil oublié dans un tiroir n'est ni réutilisé ni recyclé.
:::

::: exo Exercice 2 — Gérer la fin de vie d'une flotte de portables
Ton entreprise remplace 40 portables de 5 ans, qui ont contenu des données clients (disques SSD chiffrés par BitLocker). Rédige la procédure, de la récupération des machines à leur sortie de l'inventaire, en conciliant sécurité des données, conformité et environnement.
?? Voir la solution
1. **Inventaire** : liste des appareils par numéro de série, utilisateur, date de récupération.
2. **Sauvegarde** et transfert des données utiles vers les nouveaux postes (et des facteurs d'authentification).
3. **Désenrôlement** : retrait de la gestion de flotte (MDM), des comptes, de l'annuaire ; révocation des certificats et des clés.
4. **Effacement** : les disques étant chiffrés, **effacement cryptographique** (destruction des clés BitLocker et du TPM) **puis** effacement sécurisé du SSD par l'outil du constructeur ; contrôle par échantillonnage (tentative de lecture) ; **certificat d'effacement** par numéro de série (traçabilité RGPD). Les disques qui ne répondent plus sont **broyés** par un prestataire certifié.
5. **Diagnostic** de l'état (batterie, écran, clavier) pour orienter chaque machine.
6. **Orientation**, dans l'ordre : réemploi interne (postes de prêt, salles de formation) ; **don** à des associations ou écoles (convention de cession) ; vente à un **reconditionneur** professionnel (avec garanties d'effacement contractuelles) ; et seulement pour les machines hors d'usage, **recyclage** via la filière D3E professionnelle (bordereau de suivi).
7. **Clôture** : sortie de l'inventaire comptable, archivage des certificats et des bordereaux, bilan (nombre d'appareils réemployés, reconditionnés, recyclés) pour le rapport RSE.
:::

::: culture Repères
- **2003** : création d'iFixit (Kyle Wiens et Luke Soules) ; **2015** : en France, la loi crée le délit d'**obsolescence programmée** ; **2021** : indice de réparabilité, puis **fin 2022** : bonus réparation.
- **2006** : le NIST publie la première version du guide SP 800-88 sur l'assainissement des supports (révision 1 en 2014, révision 2 en 2025).
- **2022** et après : l'ADEME et l'Arcep publient des évaluations de l'empreinte environnementale du numérique en France, qui attribuent la majorité des impacts à la fabrication des terminaux.

Ressources : [iFixit](https://fr.ifixit.com/), [NIST SP 800-88 Rev. 2](https://csrc.nist.gov/pubs/sp/800/88/r2/final), [ADEME : numérique et environnement](https://librairie.ademe.fr/), [Que faire de mes déchets ? (ADEME)](https://quefairedemesdechets.ademe.fr/), [Bonus réparation (label QualiRépar)](https://www.label-qualirepar.fr/).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Entretien | mises à jour, sauvegardes, dépoussiérage (air comprimé, pales bloquées), pâte thermique (isopropanol, serrage en croix), batterie |
| Réparation | batterie, écran, port de charge ; outils plastiques, chaleur, joints neufs ; batterie percée = incendie ; pièces appariées ; iFixit, bonus réparation |
| Avant de céder | sauvegarder, transférer la 2FA, se déconnecter, désactiver Localiser/verrou d'activation, retirer SIM/eSIM |
| Effacement | NIST SP 800-88 rév. 2 (effacer, purger, détruire) ; réinitialisation d'usine (téléphone chiffré) ; effacement constructeur ou cryptographique (SSD) ; écrasement (disque dur) ; certificat en entreprise |
| Fin de vie | réutiliser > reconditionner > recycler (D3E, éco-organismes) ; jamais à la poubelle |
| Environnement | la fabrication domine l'empreinte des terminaux ; doubler la durée de vie ≈ diviser par deux l'empreinte annuelle |

## 🔗 Voir aussi

- **Matière** : [[Cours/maintenance/Index Diagnostic & réparation|Index Diagnostic, entretien & réparation]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/maintenance/md/0-methode-outils-pannes|Méthode, outils et pannes typiques]]
- **Liens** : [[Cours/smartphone/Index Smartphone|Smartphone]] · [[Cours/stockage/Index Stockage|Stockage]] · [[Cours/rgpd/Index RGPD|RGPD]] · [[Cours/energie/Index Énergie|Énergie]]
