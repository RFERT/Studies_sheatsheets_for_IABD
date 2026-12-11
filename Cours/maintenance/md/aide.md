---
title: Antisèche Diagnostic & réparation
subtitle: Méthode de diagnostic, outils, pannes typiques, journaux de capteurs, entretien, réparation de smartphone, préparation avant cession, effacement sûr et fin de vie — l'essentiel sur une page.
domains: DATA
tags: diagnostic, méthode, hypothèses, isolement, HWiNFO, smartctl, CrystalDiskInfo, MemTest86, Observateur d'événements, Kernel-Power 41, journalctl, dmesg, surchauffe, SMART, batterie gonflée, entretien, dépoussiérage, pâte thermique, réparation, iFixit, bonus réparation, effacement, NIST SP 800-88, reconditionnement, D3E, recyclage
niveau: Révision express
---

Fiche de révision des deux modules : diagnostiquer, puis entretenir, réparer et se séparer proprement d'un appareil.

## La méthode

1. **Sauvegarder d'abord** si les données sont en jeu.
2. Décrire le **symptôme précis** (quand, combien de fois, depuis quand).
3. « **Qu'est-ce qui a changé ?** » (mise à jour, nouveau matériel, chute, chaleur).
4. Classer les hypothèses par **probabilité** et **coût du test**.
5. **Un seul changement à la fois**, isoler (configuration minimale, autre câble, autre prise).
6. **Vérifier** que la panne a disparu.

## Les outils

| Besoin | Windows | Linux |
| --- | --- | --- |
| capteurs (températures, fréquences) | **HWiNFO** | `sensors`, nvtop |
| santé disque | CrystalDiskInfo | `smartctl -a` |
| mémoire | **MemTest86** (amorçable) | idem |
| journaux | **Observateur d'événements**, Moniteur de fiabilité | `journalctl -b -1`, `dmesg` |

Écran bleu : noter le **code d'arrêt** (ex. `MEMORY_MANAGEMENT`).

## Pannes typiques

| Symptôme | Piste |
| --- | --- |
| ralentissements, arrêts sous charge | **surchauffe** (poussière, pâte, ventilateur) |
| écrans bleus aléatoires | mémoire (désactiver **XMP**, MemTest86) |
| lenteurs, fichiers corrompus | disque (**SMART** : secteurs réalloués) |
| extinctions brutales, événement **Kernel-Power 41** | alimentation, surchauffe |
| écran noir | isoler : autre câble, autre écran, autre sortie |
| batterie **gonflée** | **danger** : ne plus charger, ne pas percer, faire remplacer |

## Lire un journal de capteurs

```python
import pandas as pd
journal = pd.DataFrame({
    "t": pd.date_range("2026-03-01 14:00", periods=8, freq="30s"),
    "cpu_c": [62, 78, 96, 99, 98, 71, 95, 97],
    "freq_ghz": [4.8, 4.7, 3.1, 2.9, 3.0, 4.6, 3.2, 3.0],
})
journal["throttling"] = (journal.cpu_c >= 95) & (journal.freq_ghz < 3.5)
episode = (journal.throttling != journal.throttling.shift()).cumsum()
print(journal[journal.throttling].groupby(episode).agg(debut=("t", "min"), fin=("t", "max"), max_c=("cpu_c", "max")))
```

Enregistrer les capteurs pendant le problème, **détecter les épisodes** (seuils, regroupement), relier la lenteur à sa cause.

## Entretien

Mises à jour et sauvegardes ; **dépoussiérage** à l'air comprimé en **bloquant les pales** (sinon le ventilateur agit en dynamo) ; changer la **pâte thermique** (nettoyer à l'isopropanol, serrage **en croix**) ; ménager la batterie.

## Réparer un smartphone

Interventions courantes : **batterie**, écran, port de charge. Outils en **plastique**, chaleur pour décoller, **joints neufs** (étanchéité) ; une batterie **percée** peut prendre feu. Pièces parfois **appariées** au numéro de série. Ressources : iFixit ; **bonus réparation** (France) chez un réparateur labellisé.

## Avant de céder un appareil

Sauvegarder · **transférer la double authentification** · se déconnecter des comptes · désactiver **Localiser / verrou d'activation** · retirer SIM et eSIM · puis effacer.

## Effacer de façon sûre

**NIST SP 800-88 rév. 2** (septembre 2025) : *effacer* (clear), *purger* (purge), *détruire* (destroy).

| Support | Méthode |
| --- | --- |
| téléphone (chiffré) | réinitialisation d'usine (efface la clé) |
| **SSD** | effacement **constructeur** (Secure Erase / Sanitize) ou **cryptographique** ; l'écrasement ne suffit pas (surprovisionnement) |
| disque dur | écrasement complet |
| entreprise | **certificat** d'effacement |

## Fin de vie

**Réutiliser > reconditionner > recycler** (filière **D3E**, éco-organismes, points de collecte) ; jamais à la poubelle. La **fabrication** domine l'empreinte carbone des terminaux : doubler la durée de vie divise environ par deux l'empreinte annuelle.

::: quiz Auto-test — SSD
Pourquoi écraser un SSD avec des zéros ne garantit-il pas l'effacement de toutes les données ?
- [ ] Les zéros sont compressés
- [x] Le contrôleur écrit ailleurs (FTL, répartition d'usure, surprovisionnement) : d'anciennes cellules gardent les données
- [ ] Les SSD ne peuvent pas écrire de zéros
> Il faut la commande d'effacement du constructeur (Sanitize) ou l'effacement cryptographique de la clé.
:::

::: culture Ressources
- [NIST SP 800-88 Rev. 2](https://csrc.nist.gov/pubs/sp/800/88/r2/final) · [iFixit](https://fr.ifixit.com/) · [HWiNFO](https://www.hwinfo.com/) · [ADEME : Longue vie aux objets](https://longuevieauxobjets.ademe.fr/)
:::
