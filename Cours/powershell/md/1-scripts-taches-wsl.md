---
title: PowerShell — scripts, fonctions, erreurs, tâches planifiées, services et WSL
subtitle: Écrire des scripts robustes et réutilisables, les planifier, piloter les services Windows et faire cohabiter Linux grâce à WSL.
domains: DATA, BIG DATA
tags: PowerShell, script, ps1, stratégie d'exécution, fonction avancée, CmdletBinding, param, validation, SupportsShouldProcess, gestion d'erreurs, try catch, ErrorAction, LASTEXITCODE, module, psm1, PSGallery, Pester, tâche planifiée, Register-ScheduledTask, services, Get-WinEvent, WSL, WSL2, wslconfig
niveau: Intermédiaire
duree: 80 min
objectifs: Écrire un script paramétré avec une fonction avancée (validation, -WhatIf, entrée par pipeline) ; gérer correctement les erreurs terminantes et non terminantes et les codes de retour des programmes externes ; organiser le code en module et le tester avec Pester ; planifier une tâche et piloter des services ; utiliser WSL2 efficacement (fichiers, réseau, ressources, GPU).
---

::: goal Prérequis
- [[Cours/powershell/md/0-cmdlets-pipeline-fichiers|Module 1]] : cmdlets, pipeline, fichiers et encodages.
- Notions de [[Cours/linux/Index Linux|Linux]] pour la partie WSL.
:::

## 1. Exécuter un script

Un script est un fichier `.ps1`. Pour des raisons de sécurité, Windows bloque par défaut l'exécution des scripts sur les postes clients : c'est la **stratégie d'exécution** (*execution policy*).

```powershell
Get-ExecutionPolicy -List                               # stratégie par portée
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned     # scripts locaux autorisés ; ceux téléchargés doivent être signés
.\nettoyer.ps1 -Dossier .\logs -Jours 30                 # le préfixe .\ est obligatoire
Unblock-File .\script_telecharge.ps1                    # retirer la marque « provient d'Internet » après relecture
```

::: warn La stratégie d'exécution n'est pas une barrière de sécurité
Microsoft le dit explicitement : elle évite les exécutions **accidentelles**, mais se contourne trivialement (`powershell -ExecutionPolicy Bypass -File …`). La vraie protection, c'est de **lire** un script avant de l'exécuter, de ne pas lancer de session administrateur sans nécessité, et, en entreprise, des solutions comme AppLocker ou WDAC avec la journalisation des blocs de script.
:::

## 2. Fonctions avancées

`[CmdletBinding()]` transforme une fonction en vraie cmdlet : paramètres communs (`-Verbose`, `-ErrorAction`, `-WhatIf`…), validation déclarative et entrée par pipeline.

```powershell
function Remove-VieuxFichier {
    [CmdletBinding(SupportsShouldProcess)]                # active -WhatIf et -Confirm
    param(
        [Parameter(Mandatory, ValueFromPipeline)]
        [ValidateScript({ Test-Path $_ -PathType Container })]
        [string] $Dossier,

        [ValidateRange(1, 3650)]
        [int] $Jours = 30,

        [ValidateSet('*.log', '*.tmp', '*.csv')]
        [string] $Motif = '*.log'
    )
    process {                                             # exécuté pour CHAQUE objet reçu par le pipeline
        $limite = (Get-Date).AddDays(-$Jours)
        Write-Verbose "Recherche de $Motif antérieurs au $($limite.ToString('yyyy-MM-dd')) dans $Dossier"
        Get-ChildItem -LiteralPath $Dossier -Filter $Motif -File |
            Where-Object LastWriteTime -lt $limite |
            ForEach-Object {
                if ($PSCmdlet.ShouldProcess($_.FullName, 'Supprimer')) {
                    Remove-Item -LiteralPath $_.FullName
                    [pscustomobject]@{ Fichier = $_.Name; Taille = $_.Length }   # renvoyer des OBJETS
                }
            }
    }
}

# Utilisation
Remove-VieuxFichier -Dossier .\logs -Jours 7 -WhatIf -Verbose
'.\logs', '.\tmp' | Remove-VieuxFichier -Motif '*.tmp'
```

| Élément | Rôle |
| --- | --- |
| `Mandatory` | PowerShell demande la valeur si elle manque |
| `ValidateSet`, `ValidateRange`, `ValidatePattern`, `ValidateScript` | refuser une entrée invalide **avant** d'exécuter quoi que ce soit, avec un message clair |
| `ValueFromPipeline` + bloc `process` | traiter des objets un par un en flux ; `begin` et `end` s'exécutent une fois |
| `SupportsShouldProcess` + `$PSCmdlet.ShouldProcess` | `-WhatIf` et `-Confirm` gratuits pour toute action destructrice |
| `Write-Verbose`, `Write-Warning`, `Write-Error` | flux séparés de la **sortie** ; ne pas utiliser `Write-Host` pour renvoyer des données |

::: tip Une fonction renvoie TOUT ce qui n'est pas capturé
En PowerShell, toute valeur non affectée ni redirigée part dans la sortie de la fonction, pas seulement ce qui suit `return`. Une ligne `$liste.Add($x)` sur une `ArrayList` renvoie l'index ajouté, qui pollue le résultat. Neutraliser avec `$null = …` ou `[void](…)`.
:::

## 3. Gérer les erreurs

PowerShell distingue deux sortes d'erreurs :

- **non terminantes** : la cmdlet signale l'erreur et **continue** (un fichier illisible parmi mille). Par défaut, `try/catch` ne les intercepte **pas** ;
- **terminantes** : l'exécution s'arrête (exception .NET, `throw`, paramètre invalide).

```powershell
try {
    Get-Content -Path .\absent.csv -ErrorAction Stop       # rend l'erreur terminante : le catch la reçoit
}
catch [System.Management.Automation.ItemNotFoundException] {
    Write-Warning "Fichier introuvable : $($_.Exception.Message)"
}
catch {
    Write-Error "Erreur inattendue : $_"
    throw                                                   # relancer : ne pas masquer
}
finally {
    Write-Verbose 'Nettoyage (connexions, fichiers temporaires)'
}
```

En tête d'un script d'automatisation, on rend généralement le comportement **strict** :

```powershell
Set-StrictMode -Version Latest          # erreur si on lit une variable inexistante (fautes de frappe)
$ErrorActionPreference = 'Stop'         # toute erreur de cmdlet devient terminante
```

Les **programmes externes** (`python`, `git`, `docker`) ne lèvent pas d'exception PowerShell : ils renvoient un **code de sortie**, lu dans `$LASTEXITCODE`.

```powershell
python .\entrainer.py --epochs 10
if ($LASTEXITCODE -ne 0) {
    throw "L'entraînement a échoué (code $LASTEXITCODE)"
}
```

PowerShell 7.4 et versions ultérieures proposent `$PSNativeCommandUseErrorActionPreference = $true` pour qu'un code non nul déclenche une erreur automatiquement.

## 4. Modules et tests

Quand les fonctions s'accumulent, on les regroupe dans un **module** : un fichier `.psm1` (le code), éventuellement accompagné d'un manifeste `.psd1` (version, auteur, dépendances, fonctions exportées).

```text
OutilsData/
├── OutilsData.psd1        # New-ModuleManifest -Path .\OutilsData.psd1 -RootModule OutilsData.psm1 …
├── OutilsData.psm1        # function Remove-VieuxFichier {…}  ;  Export-ModuleMember -Function Remove-VieuxFichier
└── tests/
    └── OutilsData.Tests.ps1
```

```powershell
Import-Module .\OutilsData -Force       # -Force recharge après modification
Get-Command -Module OutilsData

Find-Module -Name ImportExcel            # la PowerShell Gallery : dépôt public de modules
Install-Module ImportExcel -Scope CurrentUser    # (PowerShell 7.4+ : Install-PSResource)
```

**Pester** est le framework de test de PowerShell (préinstallé en ancienne version 3.4 dans Windows ; installer la version 5 avec `Install-Module Pester -Force -SkipPublisherCheck`) :

```powershell
# tests/OutilsData.Tests.ps1
BeforeAll { Import-Module "$PSScriptRoot/../OutilsData" -Force }

Describe 'Remove-VieuxFichier' {
    BeforeEach {
        $d = Join-Path $TestDrive 'logs'
        New-Item -ItemType Directory $d | Out-Null
        $vieux = New-Item (Join-Path $d 'ancien.log') -Value 'x'
        $vieux.LastWriteTime = (Get-Date).AddDays(-40)
        New-Item (Join-Path $d 'recent.log') -Value 'y' | Out-Null
    }
    It 'supprime uniquement les fichiers trop anciens' {
        Remove-VieuxFichier -Dossier $d -Jours 30 -Confirm:$false
        (Get-ChildItem $d).Name | Should -Be 'recent.log'
    }
    It "ne supprime rien avec -WhatIf" {
        Remove-VieuxFichier -Dossier $d -Jours 30 -WhatIf
        (Get-ChildItem $d).Count | Should -Be 2
    }
}
```

`$TestDrive` est un dossier temporaire créé et détruit par Pester : les tests ne touchent jamais aux vrais fichiers.

## 5. Tâches planifiées et services

Le **Planificateur de tâches** est l'équivalent Windows de `cron`.

```powershell
$action  = New-ScheduledTaskAction -Execute 'pwsh.exe' `
           -Argument '-NoProfile -File "C:\scripts\export_nocturne.ps1"' -WorkingDirectory 'C:\scripts'
$trigger = New-ScheduledTaskTrigger -Daily -At '02:30'
$reglages = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2)
Register-ScheduledTask -TaskName 'ExportNocturne' -Action $action -Trigger $trigger -Settings $reglages `
                       -Description 'Export des ventes vers le data lake'

Get-ScheduledTask -TaskName 'ExportNocturne' | Get-ScheduledTaskInfo   # dernière exécution, dernier résultat
Start-ScheduledTask -TaskName 'ExportNocturne'                         # lancer à la demande pour tester
```

| Piège | Explication |
| --- | --- |
| chemins relatifs | une tâche ne démarre pas dans le dossier du script : utiliser des chemins absolus ou `$PSScriptRoot` |
| utilisateur | « exécuter même si l'utilisateur n'est pas connecté » demande un compte avec mot de passe enregistré, ou un compte de service |
| silence | une tâche n'a pas de console : journaliser dans un fichier (`Start-Transcript`) et vérifier `LastTaskResult` (0 = succès) |
| profil | `-NoProfile` pour ne pas dépendre de la configuration personnelle |

Pour des pipelines de données plus riches (dépendances entre tâches, reprises, historique), on passe à un orchestrateur comme [[Cours/airflow/Index Airflow|Airflow]].

Les **services** sont des programmes d'arrière-plan gérés par le système (bases de données, agents) :

```powershell
Get-Service | Where-Object Status -eq 'Running' | Sort-Object DisplayName
Get-Service -Name 'postgresql*' | Restart-Service -WhatIf
Set-Service -Name 'MonAgent' -StartupType Automatic        # nécessite une session administrateur
Get-CimInstance Win32_Service -Filter "Name='Spooler'" | Select-Object Name, StartMode, StartName, PathName

# Journaux d'événements : les 20 dernières erreurs du journal Système sur 24 h
Get-WinEvent -FilterHashtable @{ LogName = 'System'; Level = 2; StartTime = (Get-Date).AddDays(-1) } -MaxEvents 20
```

## 6. WSL : Linux dans Windows

**WSL2** (*Windows Subsystem for Linux*) exécute un vrai **noyau Linux** dans une VM légère gérée par Hyper-V (voir [[Cours/virtualisation/Index Virtualisation|Virtualisation]]). On obtient Bash, apt, Docker et les outils data Linux, intégrés à Windows.

```powershell
wsl --install                     # installe WSL et Ubuntu par défaut (redémarrage requis)
wsl --list --online               # distributions disponibles
wsl -l -v                         # distributions installées, état et version (1 ou 2)
wsl -d Ubuntu -- python3 --version    # exécuter une commande Linux depuis PowerShell
wsl --shutdown                    # arrêter la VM (après modification de .wslconfig)
wsl --update                      # mettre à jour WSL (distribué par le Microsoft Store)
```

| Sujet | À savoir |
| --- | --- |
| **Fichiers** | Linux voit `C:` sous `/mnt/c` ; Windows voit Linux via `\\wsl.localhost\Ubuntu`. Traverser la frontière est **lent** : garder le projet **dans** le système de fichiers Linux (`~/projets`) quand on travaille sous Linux |
| **Fins de ligne** | Windows utilise CRLF, Linux LF : un script Bash en CRLF échoue avec `/bin/bash^M: bad interpreter`. Régler Git (`core.autocrlf`) et l'éditeur |
| **Ressources** | `%UserProfile%\.wslconfig` borne la VM (`[wsl2]` puis `memory=8GB`, `processors=4`) ; par défaut, elle peut prendre jusqu'à la moitié de la RAM |
| **Réseau** | un service lancé dans WSL sur `localhost:8000` est accessible depuis Windows ; le mode `networkingMode=mirrored` améliore la compatibilité (VPN, IPv6) |
| **GPU** | CUDA fonctionne dans WSL2 avec le pilote NVIDIA **Windows** (ne pas installer de pilote Linux dans la distribution) |
| **Interopérabilité** | `explorer.exe .` ouvre le dossier courant dans Windows ; `code .` ouvre VS Code connecté à WSL |

::: quiz Quiz 2.1 — try/catch
Pourquoi le `catch` ne s'exécute-t-il pas dans `try { Get-Content .\absent.csv } catch { 'erreur' }` sous les réglages par défaut ?

- [ ] Parce que `Get-Content` ne produit jamais d'erreur
- [x] Parce que l'erreur « fichier introuvable » est non terminante : il faut `-ErrorAction Stop` (ou `$ErrorActionPreference = 'Stop'`)
- [ ] Parce qu'il faut écrire `catch [Exception]`
- [ ] Parce que `try/catch` n'existe qu'en PowerShell 7
  > Les cmdlets signalent la plupart des problèmes comme des erreurs **non terminantes** : un message rouge, puis la suite du script. `try/catch` n'attrape que les erreurs **terminantes**. Le paramètre commun `-ErrorAction Stop` convertit l'une en l'autre.
:::

::: quiz Quiz 2.2 — Programme externe
Dans un script, `python train.py` échoue avec le code 1, mais le script continue et affiche « Terminé ». Que faut-il ajouter ?

- [ ] `-ErrorAction Stop` après la commande python
- [x] Un test de `$LASTEXITCODE` après l'appel, qui lève une erreur s'il est non nul
- [ ] Un `try/catch` autour de l'appel suffit toujours
- [ ] Rien : PowerShell s'arrête automatiquement
  > `python` n'est pas une cmdlet : il ne participe pas au mécanisme d'erreurs de PowerShell. Son code de retour est dans `$LASTEXITCODE`. En PowerShell 7.4+, `$PSNativeCommandUseErrorActionPreference = $true`, combiné à `$ErrorActionPreference = 'Stop'`, automatise ce contrôle.
:::

::: quiz Quiz 2.3 — WSL
Un `pip install` puis l'exécution d'un projet Python **sous WSL** sont très lents, alors que le projet est dans `/mnt/c/Users/moi/projet`. Quelle est la meilleure correction ?

- [ ] Désactiver l'antivirus
- [ ] Passer en WSL1
- [x] Déplacer le projet dans le système de fichiers Linux (`~/projet`) et l'ouvrir depuis WSL (`code .`)
- [ ] Augmenter la RAM de la VM
  > Les accès à `/mnt/c` traversent un protocole de partage de fichiers entre la VM et Windows : chaque opération sur un petit fichier est coûteuse, et un projet Python en manipule des milliers. Dans `~`, on est sur le disque ext4 natif de la VM.
:::

::: exo Exercice 2 — Sauvegarde nocturne robuste
Écris une fonction avancée `Backup-Dossier` qui :

1. prend un `-Source` (dossier existant, obligatoire) et une `-Destination` ;
2. crée une archive `nom_AAAA-MM-JJ.zip` dans la destination, et prend en charge `-WhatIf` ;
3. supprime les archives de plus de `-Retention` jours (de 1 à 365, 14 par défaut) ;
4. renvoie un objet bilan et échoue franchement en cas d'erreur.

Donne ensuite la commande qui la planifie chaque jour à 1 h.
?? Voir la solution
```powershell
function Backup-Dossier {
    [CmdletBinding(SupportsShouldProcess)]
    param(
        [Parameter(Mandatory)]
        [ValidateScript({ Test-Path -LiteralPath $_ -PathType Container })]
        [string] $Source,

        [Parameter(Mandatory)]
        [string] $Destination,

        [ValidateRange(1, 365)]
        [int] $Retention = 14
    )
    $ErrorActionPreference = 'Stop'
    if (-not (Test-Path -LiteralPath $Destination)) {
        New-Item -ItemType Directory -Path $Destination | Out-Null
    }
    $nom = '{0}_{1:yyyy-MM-dd}.zip' -f (Split-Path $Source -Leaf), (Get-Date)
    $archive = Join-Path $Destination $nom

    if ($PSCmdlet.ShouldProcess($archive, "Compresser $Source")) {
        Compress-Archive -Path (Join-Path $Source '*') -DestinationPath $archive -Force
    }

    $limite = (Get-Date).AddDays(-$Retention)
    $supprimees = @(Get-ChildItem -LiteralPath $Destination -Filter '*.zip' -File |
        Where-Object LastWriteTime -lt $limite |
        ForEach-Object {
            if ($PSCmdlet.ShouldProcess($_.FullName, 'Supprimer (rétention)')) {
                Remove-Item -LiteralPath $_.FullName
                $_.Name
            }
        })

    [pscustomobject]@{
        Archive    = $archive
        TailleMo   = if (Test-Path -LiteralPath $archive) { [math]::Round((Get-Item -LiteralPath $archive).Length / 1MB, 2) } else { 0 }
        Supprimees = $supprimees.Count
    }
}
```

Planification (le script `C:\scripts\sauvegarde.ps1` importe la fonction et l'appelle, avec `Start-Transcript` pour garder une trace) :

```powershell
$action  = New-ScheduledTaskAction -Execute 'powershell.exe' `
           -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\scripts\sauvegarde.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At '01:00'
Register-ScheduledTask -TaskName 'SauvegardeProjets' -Action $action -Trigger $trigger
```

Points clés : validation des paramètres en amont, `-LiteralPath` pour les noms à crochets, `ShouldProcess` sur **chaque** action destructrice (compression qui écrase, suppression), `@(...)` pour obtenir un tableau même avec 0 ou 1 élément (sinon `.Count` peut surprendre en 5.1), un objet bilan exploitable (journalisation, alerte), et `$ErrorActionPreference = 'Stop'` pour que la tâche planifiée échoue franchement (`LastTaskResult` non nul) au lieu de produire des archives incomplètes. N'oublie pas qu'une archive sur le même disque n'est pas une vraie sauvegarde : règle 3-2-1 (voir [[Cours/virtualisation/md/1-gerer-vm-reseau-stockage|Virtualisation]]).
:::

::: culture Repères
- **2016** : Microsoft annonce le *Windows Subsystem for Linux* (WSL1, traduction des appels système Linux) ; **2019** : WSL2, avec un vrai noyau Linux dans une VM légère ; **2025** : Microsoft rend le code de WSL open source.
- **Pester** naît en 2011 (Scott Muc), puis devient le framework de test de référence ; il est livré avec Windows depuis Windows 10.

Ressources : [about_Functions_Advanced](https://learn.microsoft.com/fr-fr/powershell/module/microsoft.powershell.core/about/about_functions_advanced), [about_Try_Catch_Finally](https://learn.microsoft.com/fr-fr/powershell/module/microsoft.powershell.core/about/about_try_catch_finally), [about_Execution_Policies](https://learn.microsoft.com/fr-fr/powershell/module/microsoft.powershell.core/about/about_execution_policies), [Pester](https://pester.dev/), [Documentation WSL](https://learn.microsoft.com/fr-fr/windows/wsl/), [Configuration .wslconfig](https://learn.microsoft.com/fr-fr/windows/wsl/wsl-config).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Scripts | `.ps1`, stratégie d'exécution (`RemoteSigned`), qui n'est pas une barrière de sécurité ; lire avant d'exécuter |
| Fonctions avancées | `[CmdletBinding(SupportsShouldProcess)]`, validations, `ValueFromPipeline` + `process`, renvoyer des objets |
| Erreurs | non terminantes vs terminantes ; `-ErrorAction Stop`, `try/catch/finally`, `Set-StrictMode`, `$LASTEXITCODE` |
| Modules et tests | `.psm1`/`.psd1`, PowerShell Gallery, Pester avec `$TestDrive` |
| Planification | `Register-ScheduledTask` (chemins absolus, `-NoProfile`, journalisation) ; services et journaux d'événements |
| WSL2 | vrai noyau Linux ; projets dans `~`, attention à CRLF, `.wslconfig`, CUDA via le pilote Windows |

## 🔗 Voir aussi

- **Matière** : [[Cours/powershell/Index PowerShell|Index Windows & PowerShell]] · [[Cours/Index général|Index général]]
- **Précédent** : [[Cours/powershell/md/0-cmdlets-pipeline-fichiers|Cmdlets, pipeline d'objets, fichiers et encodages]]
- **Liens** : [[Cours/airflow/Index Airflow|Airflow]] · [[Cours/virtualisation/Index Virtualisation|Virtualisation]] · [[Cours/tests/Index Tests|Tests]] · [[Cours/linux/Index Linux|Linux]]
