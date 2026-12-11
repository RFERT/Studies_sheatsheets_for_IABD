---
title: Antisèche PowerShell
subtitle: Versions, découverte des cmdlets, pipeline d'objets, CSV et JSON, fichiers et encodages, scripts, fonctions avancées, erreurs, modules, tâches planifiées et WSL — l'essentiel sur une page.
domains: DATA
tags: PowerShell, pwsh, Windows PowerShell 5.1, cmdlet, Verbe-Nom, Get-Help, Get-Member, pipeline, objets, Where-Object, Select-Object, Import-Csv, ConvertTo-Json, Invoke-RestMethod, encodage, UTF-8, BOM, script, ExecutionPolicy, CmdletBinding, try catch, ErrorAction, Pester, tâche planifiée, WSL
niveau: Révision express
---

Fiche de révision des deux modules : le shell à objets, puis scripts, automatisation et WSL.

## Deux PowerShell

| | Windows PowerShell **5.1** | PowerShell **7+** (`pwsh`) |
| --- | --- | --- |
| plateforme | Windows uniquement, figé | Windows, Linux, macOS |
| encodage par défaut | **incohérent** (UTF-16, ANSI, UTF-8 avec BOM selon la cmdlet) | **UTF-8 sans BOM** |
| `&&`, `\|\|`, `??` | non | oui |

## Découvrir

```powershell
Get-Command *csv*                     # trouver une cmdlet (Verbe-Nom)
Get-Help Import-Csv -Examples         # exemples
Get-Process | Get-Member              # propriétés et méthodes des objets
Remove-Item .\tmp -Recurse -WhatIf    # simuler avant d'agir
```

## Le pipeline d'objets

Le pipeline transporte des **objets**, pas du texte : pas besoin de découper des colonnes.

```powershell
Get-Process | Where-Object CPU -gt 100 | Sort-Object CPU -Descending |
    Select-Object -First 5 Name, Id, CPU
Get-ChildItem -Recurse -File | Group-Object Extension |
    Sort-Object Count -Descending | Select-Object -First 3 Name, Count
(Get-ChildItem *.log | Measure-Object Length -Sum).Sum / 1MB
```

`$_` = objet courant ; opérateurs `-eq -ne -gt -lt -like -match` (**insensibles à la casse** par défaut, `-ceq` sinon). `>` est une **redirection**, pas « supérieur à ».

## Données

```powershell
$ventes = Import-Csv .\ventes.csv                 # tout est TEXTE : typer !
$ventes | Where-Object { [double]$_.montant -gt 100 } |
    Export-Csv .\grosses.csv -NoTypeInformation -Encoding utf8
$cfg = Get-Content .\config.json -Raw | ConvertFrom-Json
$cfg | ConvertTo-Json -Depth 5                     # -Depth : 2 par défaut, sinon troncature
Invoke-RestMethod https://api.github.com/repos/python/cpython | Select-Object stargazers_count
```

## Fichiers et chemins

`Join-Path`, `Test-Path`, `-LiteralPath` pour les noms avec `[ ]`, guillemets autour des chemins avec espaces ; l'**accent grave** `` ` `` est le caractère d'échappement. En 5.1, écrire de l'UTF-8 sans BOM : `[IO.File]::WriteAllText($chemin, $texte, [Text.UTF8Encoding]::new($false))` avec un **chemin absolu**.

## Scripts et fonctions avancées

```powershell
function Copier-Sauvegarde {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [Parameter(Mandatory, ValueFromPipeline)] [string] $Chemin,
        [ValidateRange(1, 365)] [int] $Jours = 30
    )
    process {
        if ($PSCmdlet.ShouldProcess($Chemin, "Sauvegarder")) {
            [pscustomobject]@{ Fichier = $Chemin; Date = Get-Date }   # renvoyer des OBJETS
        }
    }
}
```

Stratégie d'exécution (`Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`) : un garde-fou, **pas une barrière de sécurité** ; lire un script avant de l'exécuter.

## Erreurs

Erreurs **non terminantes** (la cmdlet continue) contre **terminantes**. `-ErrorAction Stop` pour pouvoir les attraper dans `try { } catch { } finally { }` ; `Set-StrictMode -Version Latest` ; après un programme externe, tester `$LASTEXITCODE`.

## Modules, tests, planification

- Module `.psm1` + manifeste `.psd1` ; PowerShell Gallery (`Install-Module`).
- Tests **Pester** (`Describe`, `It`, `Should -Be`), dossier temporaire `$TestDrive`.
- `Register-ScheduledTask` : chemins **absolus**, `-NoProfile`, journaliser dans un fichier.

## WSL

WSL2 = vrai **noyau Linux** dans une VM légère. Garder les projets dans le système de fichiers Linux (`~`) pour la performance, attention aux fins de ligne **CRLF**, réglages dans `.wslconfig`, CUDA via le pilote Windows.

::: quiz Auto-test — 5.1
En Windows PowerShell 5.1, `"si" && "non"` provoque…
- [ ] l'affichage des deux chaînes
- [x] une erreur d'analyse : `&&` n'existe qu'à partir de PowerShell 7
- [ ] l'affichage de « non »
> En 5.1, enchaîner avec `;` et tester `$?` ou `$LASTEXITCODE`.
:::

::: culture Ressources
- [Documentation PowerShell](https://learn.microsoft.com/fr-fr/powershell/) · [Différences 5.1 / 7](https://learn.microsoft.com/en-us/powershell/scripting/whats-new/differences-from-windows-powershell) · [Pester](https://pester.dev/) · [WSL](https://learn.microsoft.com/fr-fr/windows/wsl/)
:::
