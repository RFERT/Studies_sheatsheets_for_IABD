---
title: Antisèche Énergie & refroidissement
subtitle: Alimentation de PC, rendement 80 PLUS, protections, batteries lithium-ion, vieillissement, BMS, USB PD, puissance dynamique, états P et C, veille, TDP et throttling, chaîne thermique — l'essentiel sur une page.
domains: DATA, BIG DATA
tags: énergie, alimentation, PSU, alimentation à découpage, PFC, 12 V, ATX 3.1, 12V-2x6, 80 PLUS, rendement, OCP, OVP, batterie, lithium-ion, Wh, mAh, LFP, cycles, vieillissement, BMS, CC/CV, USB Power Delivery, Qi2, DVFS, états P, états C, Modern Standby, TDP, PL1, PL2, throttling, résistance thermique, caloduc, PUE
niveau: Révision express
---

Fiche de révision des deux modules : alimenter et stocker l'énergie, puis la consommer et évacuer la chaleur.

## L'alimentation d'un PC

**Alimentation à découpage** : alternatif → redressé → découpé à haute fréquence → transformé → continu ; **PFC** (correction du facteur de puissance). Le **12 V** fournit l'essentiel (CPU, GPU) ; ATX 3.x et connecteur **12V-2x6** encaissent les **pics** des cartes graphiques.

| 80 PLUS (230 V EU interne) | Rendement à 50 % de charge |
| --- | --- |
| Bronze | 88 % |
| Gold | 92 % |
| Platinum | 94 % |
| Titanium | 96 % |

Rendement **optimal vers 50 %** de charge. Protections : **OCP** (surintensité), **OVP** (surtension), OPP (surpuissance), **SCP** (court-circuit), OTP (surchauffe). Dimensionner avec **30 à 50 %** de marge.

```python
cpu, gpu, reste = 125, 320, 75
charge = cpu + gpu + reste
print(f"consommation ≈ {charge} W → alimentation de {int(charge * 1.4 // 50 * 50 + 50)} W ; "
      f"à 90 % de rendement, {charge / 0.9:.0f} W tirés au mur")
```

## Batteries lithium-ion

Des ions lithium font la navette entre **anode** (graphite) et **cathode** ; énergie en **Wh = Ah × V** (4 000 mAh à 3,85 V ≈ 15,4 Wh). Chimies : NMC (densité), LCO (téléphones), **LFP** (durée de vie, sécurité).

Vieillissement accéléré par : **chaleur**, rester longtemps à **100 %**, descendre à **0 %**, charges très rapides. Recharge **optimisée** (plafond à 80 %). Batterie **gonflée** = danger : ne plus l'utiliser, ne pas la percer.

## Charger

**BMS** : sécurité, équilibrage des cellules, état de charge. Profil **CC/CV** (courant constant, puis tension constante). **USB Power Delivery** : jusqu'à 100 W, **240 W** en EPR ; PPS (tension ajustable finement). Sans fil : Qi, **Qi2** (aimants). USB-C **imposé** comme port de charge commun dans l'UE.

## Puissance dynamique

\[ P_{\text{dyn}} \approx \alpha\, C\, V^2 f \]

Plus les fuites (statique). Près du maximum, monter \(f\) exige de monter \(V\) : la puissance croît **comme le cube** de la fréquence.

## Gérer l'énergie

- **États P** / **DVFS** : baisser fréquence et tension quand la charge baisse.
- **États C** : cœurs à l'arrêt, *power gating* (couper l'alimentation de blocs).
- *Race to idle* : finir vite pour dormir profondément.
- Veille système : **Modern Standby (S0ix)**, S3 (veille classique), **S4** (hibernation), S5 (arrêt). Diagnostic Windows : `powercfg /sleepstudy`, `powercfg /batteryreport`.

## Limites et throttling

**TDP** (enveloppe thermique), **PL1** (puissance soutenue), **PL2** (pointe de courte durée). Au-delà de ≈ 95-105 °C, le processeur **bride** sa fréquence (*throttling*). La performance **soutenue** dépend du refroidissement.

## La chaîne thermique

\[ T_{\text{puce}} = T_{\text{air}} + P \sum R_{\text{th}} \]

Pâte thermique, ventirad, **caloducs**, **chambre à vapeur**, watercooling, refroidissement passif. Téléphones : quelques watts soutenus sans ventilateur. Datacenters : refroidissement liquide direct ; efficacité mesurée par le **PUE** (énergie totale / énergie informatique, idéal = 1).

::: quiz Auto-test — puissance
Un processeur passe de 4 à 5 GHz en augmentant sa tension de 1,0 à 1,25 V. Puissance dynamique ?
- [ ] × 1,25
- [ ] × 1,56
- [x] × 1,95 environ
> \(1{,}25 \times 1{,}25^2 \approx 1{,}95\) : 25 % de fréquence en plus pour presque deux fois la puissance.
:::

::: culture Ressources
- [CLEAResult : 80 PLUS](https://www.clearesult.com/80plus/) · [USB-IF : Power Delivery](https://www.usb.org/usb-charger-pd) · [Battery University](https://batteryuniversity.com/) · [Uptime Institute : PUE](https://uptimeinstitute.com/)
:::
