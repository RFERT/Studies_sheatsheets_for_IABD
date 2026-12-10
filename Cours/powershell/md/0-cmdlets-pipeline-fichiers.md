---
title: PowerShell — cmdlets, pipeline d'objets, fichiers et encodages
subtitle: Le shell de Windows (et d'ailleurs) qui fait passer des objets, pas du texte, d'une commande à l'autre.
domains: DATA, BIG DATA
tags: PowerShell, Windows, cmdlet, verbe-nom, Get-Help, Get-Command, Get-Member, pipeline, objets, Where-Object, Select-Object, Sort-Object, Group-Object, Measure-Object, ForEach-Object, Import-Csv, ConvertTo-Json, fournisseurs, chemins, Join-Path, encodage, UTF-8, BOM, Windows PowerShell 5.1, PowerShell 7
niveau: Débutant à intermédiaire
duree: 70 min
objectifs: Trouver et comprendre une commande avec Get-Command, Get-Help et Get-Member ; manipuler le pipeline d'objets (filtrer, projeter, trier, grouper, mesurer) ; traiter des CSV et du JSON ; gérer fichiers et chemins de façon portable ; éviter les pièges d'encodage entre Windows PowerShell 5.1 et PowerShell 7 ; comparer avec Bash.
---

::: goal Prérequis
- Savoir ouvrir un terminal ; notions de [[Cours/linux/Index Linux|Linux]] utiles pour la comparaison avec Bash.
- Notions de **CSV** et de **JSON**.
:::

## 1. Deux PowerShell

| | **Windows PowerShell 5.1** | **PowerShell 7+** |
| --- | --- | --- |
| Exécutable | `powershell.exe` | `pwsh` (`pwsh.exe`) |
| Plateformes | Windows seulement | Windows, Linux, macOS |
| Moteur | .NET Framework 4.x | .NET moderne (open source) |
| Évolution | figé (correctifs uniquement), installé d'office | activement développé, à installer (`winget install Microsoft.PowerShell`) |
| Opérateurs | — | `&&`, `\|\|`, `??`, `?.`, opérateur ternaire, `ForEach-Object -Parallel` |
| Encodage par défaut | **incohérent** selon les commandes (voir § 5) | **UTF-8 sans BOM** partout |

Les deux coexistent. Pour un script qui doit tourner sur tous les postes Windows sans installation, on vise la syntaxe 5.1 ; pour un nouveau projet ou l'automatisation multiplateforme, PowerShell 7.

## 2. Cmdlets : trouver et comprendre

Les commandes natives, appelées **cmdlets**, suivent la convention **Verbe-Nom** avec des verbes normalisés (`Get`, `Set`, `New`, `Remove`, `Start`, `Stop`, `Import`, `Export`, `ConvertTo`…). On peut donc **deviner** les noms.

```powershell
Get-Command -Noun Service              # toutes les commandes qui agissent sur des services
Get-Command *csv*                      # recherche par motif
Get-Help Get-ChildItem -Examples       # exemples d'utilisation (Update-Help pour l'aide complète)
Get-Help Get-ChildItem -Parameter Filter
Get-Alias ls, dir, cat, rm             # alias de confort : Get-ChildItem, Get-Content, Remove-Item
```

Les paramètres sont nommés (`-Path`, `-Filter`), insensibles à la casse et abrégeables tant qu'il n'y a pas d'ambiguïté. La touche **Tab** complète commandes, paramètres et chemins. Deux paramètres **communs** à toutes les cmdlets qui modifient le système sont précieux :

- `-WhatIf` : afficher ce qui **serait** fait, sans rien faire ;
- `-Confirm` : demander une confirmation pour chaque élément.

```powershell
Remove-Item .\logs\*.tmp -WhatIf       # « What if: Performing the operation "Remove File" on target … »
```

## 3. Le pipeline d'objets

C'est **la** différence avec Bash. En Bash, `|` transmet du **texte**, qu'il faut découper avec `grep`, `awk` ou `cut`. En PowerShell, `|` transmet des **objets .NET** avec des **propriétés** typées.

```powershell
# Les 5 processus qui consomment le plus de mémoire
Get-Process |
    Sort-Object WorkingSet64 -Descending |
    Select-Object -First 5 Name, Id, @{ Name = 'Mo'; Expression = { [math]::Round($_.WorkingSet64 / 1MB) } }
```

Pas de découpage de colonnes : `WorkingSet64` est un vrai nombre, triable. Dans un bloc de script, **`$_`** (ou `$PSItem`) désigne l'objet courant du pipeline. Pour découvrir les propriétés et méthodes d'un objet : **`Get-Member`**.

```powershell
Get-Item .\rapport.csv | Get-Member -MemberType Property   # Length, LastWriteTime, Extension…
(Get-Item .\rapport.csv).LastWriteTime.DayOfWeek             # accès direct aux propriétés
```

| Cmdlet | Rôle | Équivalent approximatif |
| --- | --- | --- |
| `Where-Object { $_.X -gt 10 }` | filtrer les objets | `grep`, `WHERE` en SQL, `df[df.X > 10]` |
| `Select-Object A, B` / `-First 5` / `-ExpandProperty A` | projeter, limiter, extraire une valeur | `cut`, `head`, `SELECT` |
| `Sort-Object X -Descending` | trier | `sort`, `ORDER BY` |
| `Group-Object X` | regrouper et compter | `uniq -c`, `GROUP BY` |
| `Measure-Object X -Sum -Average -Maximum` | agréger | `SUM`, `AVG` |
| `ForEach-Object { … }` | traiter chaque objet | boucle, `xargs` |

::: warn Les opérateurs de comparaison
En PowerShell, `>` et `<` sont des **redirections** de fichier, pas des comparaisons. On écrit `-eq`, `-ne`, `-gt`, `-ge`, `-lt`, `-le`, `-like` (jokers `*`), `-match` (regex), `-in`, `-contains`. Ils sont **insensibles à la casse** par défaut ; ajouter `c` pour les rendre sensibles : `-ceq`, `-cmatch`. Écrire `if ($x > 5)` crée un fichier nommé `5` !
:::

## 4. CSV, JSON et objets

Comme le pipeline manipule des objets, CSV et JSON deviennent de simples **conversions** :

```powershell
# Données d'exemple
@"
date,produit,quantite,prix
2026-03-01,clavier,3,49.90
2026-03-01,souris,10,19.50
2026-03-02,clavier,1,49.90
2026-03-02,ecran,2,189.00
"@ | Set-Content -Path .\ventes.csv -Encoding UTF8

$ventes = Import-Csv .\ventes.csv                     # une ligne = un objet ; propriétés = colonnes (en TEXTE)
$ventes | ForEach-Object { $_.quantite = [int]$_.quantite; $_.prix = [double]$_.prix }   # typer explicitement

$ventes |
    Group-Object produit |
    ForEach-Object {
        [pscustomobject]@{
            Produit = $_.Name
            CA      = ($_.Group | ForEach-Object { $_.quantite * $_.prix } | Measure-Object -Sum).Sum
        }
    } |
    Sort-Object CA -Descending |
    Export-Csv .\ca_par_produit.csv -NoTypeInformation -Encoding UTF8

$ventes | ConvertTo-Json -Depth 3 | Set-Content .\ventes.json -Encoding UTF8
$api = Get-Content .\ventes.json -Raw | ConvertFrom-Json           # retour vers des objets
$api[0].produit                                                     # clavier
```

`Import-Csv` renvoie toujours du **texte** : sans conversion, `"10" -gt "9"` est **faux**, car la comparaison est lexicographique (« 1 » < « 9 »). `[pscustomobject]@{…}` construit un objet à la volée, l'équivalent d'un `dict` qu'on enverrait dans un DataFrame. Pour les API web, `Invoke-RestMethod` appelle une URL et **convertit directement** la réponse JSON en objets.

Autre piège : sur un poste en français, `Export-Csv` écrit les nombres décimaux selon la **culture** du système (`"199,6"`). Python ou Spark liront alors une chaîne. Pour un fichier destiné à d'autres outils, formater explicitement : `$ca.ToString([cultureinfo]::InvariantCulture)` donne `199.6`.

::: tip ConvertTo-Json et la profondeur
`ConvertTo-Json` ne sérialise par défaut que **2 niveaux** d'imbrication ; au-delà, il écrit le nom du type à la place des données (PowerShell 7 affiche au moins un avertissement). Préciser `-Depth` (jusqu'à 100) dès qu'un objet contient des listes d'objets.
:::

## 5. Fichiers, chemins et encodages

PowerShell expose plusieurs **fournisseurs** sous forme de lecteurs : `C:`, mais aussi `Env:` (variables d'environnement), `HKLM:` (registre), `Cert:` (certificats). Les mêmes cmdlets (`Get-ChildItem`, `Get-Item`, `Set-Location`) s'y appliquent.

```powershell
Get-ChildItem -Path . -Recurse -Filter *.parquet |
    Where-Object Length -gt 100MB |
    Select-Object FullName, @{ n = 'Go'; e = { '{0:N2}' -f ($_.Length / 1GB) } }

$racine = Join-Path $HOME 'projets'                  # jamais de "\" codés en dur : portable sur Linux
$fichier = Join-Path $racine 'data' | Join-Path -ChildPath 'brut.csv'
Test-Path $fichier                                   # True / False
Split-Path $fichier -Leaf                            # brut.csv
$env:PATH -split [IO.Path]::PathSeparator            # « ; » sous Windows, « : » sous Linux
```

| Piège de chemin | Solution |
| --- | --- |
| espaces (`Troisième année`) | toujours entre guillemets : `"C:\Users\moi\Troisième année"` |
| crochets `[ ]` interprétés comme jokers | `-LiteralPath` au lieu de `-Path` |
| guillemets simples vs doubles | `'…'` littéral ; `"…"` développe `$variables` et `$(expressions)` |
| caractère d'échappement | l'**accent grave** `` ` `` (et non `\`) : `` "`n" `` = saut de ligne |
| répertoire courant de .NET ≠ celui de PowerShell | `[IO.File]::ReadAllText(".\a.txt")` peut chercher ailleurs : passer `(Resolve-Path .\a.txt)` ou un chemin absolu |

### Les encodages : LE piège de Windows PowerShell 5.1

| Commande (5.1) | Encodage par défaut à l'écriture |
| --- | --- |
| `Out-File`, redirection `>` | **UTF-16 LE** avec BOM (« Unicode ») |
| `Set-Content`, `Add-Content` | **ANSI** (page de code du système, Windows-1252 en France) |
| `-Encoding UTF8` | UTF-8 **avec** BOM |
| `Export-Csv` | ASCII : les accents deviennent `?` |

À la lecture, sans BOM, `Get-Content` en 5.1 suppose l'**ANSI** : un fichier UTF-8 sans BOM (le standard sous Linux, Git et Python) affiche alors `Ã©` au lieu de `é`. Dans **PowerShell 7**, tout est en **UTF-8 sans BOM** par défaut, et `-Encoding utf8NoBOM` existe.

```powershell
"café" > test.txt                                      # 5.1 : UTF-16 ; Python lira b'\xff\xfec\x00a\x00…'
Get-Content .\test.txt -Encoding UTF8                  # préciser l'encodage à la lecture en 5.1

# Écrire en UTF-8 SANS BOM, de façon identique en 5.1 et en 7 :
$chemin = Join-Path (Get-Location) 'sortie.txt'
[IO.File]::WriteAllText($chemin, "café`n", (New-Object System.Text.UTF8Encoding $false))
```

Le BOM (*Byte Order Mark*, octets `EF BB BF` en UTF-8) en tête de fichier perturbe certains outils : le shebang d'un script Linux, certains parseurs CSV ou JSON, et `pd.read_csv` (la première colonne s'appelle alors `\ufeffdate`, sauf avec `encoding="utf-8-sig"`).

## 6. PowerShell et Bash

| Tâche | Bash | PowerShell |
| --- | --- | --- |
| lister | `ls -la` | `Get-ChildItem -Force` |
| chercher un texte | `grep -rn "ERROR" logs/` | `Select-String -Path logs\* -Pattern 'ERROR'` |
| compter des lignes | `wc -l f.txt` | `(Get-Content f.txt).Count` ou `Get-Content f.txt \| Measure-Object -Line` |
| variable d'environnement | `export API_URL=…` | `$env:API_URL = '…'` |
| enchaîner si succès | `cmd1 && cmd2` | 5.1 : `cmd1; if ($?) { cmd2 }` · 7 : `cmd1 && cmd2` |
| code de retour du dernier programme | `$?` (nombre) | `$LASTEXITCODE` (programme externe), `$?` (booléen) |
| suivre un fichier | `tail -f app.log` | `Get-Content app.log -Wait -Tail 20` |

::: quiz Quiz 1.1 — Pipeline
Que renvoie `Get-ChildItem *.csv | Measure-Object Length -Sum | Select-Object -ExpandProperty Sum` ?

- [ ] La liste des fichiers CSV
- [ ] Un objet avec des propriétés Count, Sum, Average
- [x] Un nombre : la taille totale des fichiers CSV en octets
- [ ] Le nombre de lignes de tous les CSV
  > `Measure-Object` produit un objet de statistiques ; `-ExpandProperty Sum` en extrait la **valeur** brute. Avec `Select-Object Sum` (sans `-ExpandProperty`), on obtiendrait un objet ayant une propriété `Sum`.
:::

::: quiz Quiz 1.2 — Comparaison
Après `$v = Import-Csv ventes.csv`, la ligne `$v | Where-Object { $_.quantite -gt 9 }` ne renvoie pas la ligne où quantite vaut 10. Pourquoi ?

- [ ] `-gt` n'existe pas en PowerShell
- [x] Les valeurs importées sont des chaînes : la comparaison « 10 » contre « 9 » est lexicographique, et « 1 » est avant « 9 »
- [ ] Il faut écrire `$_.quantite > 9`
- [ ] `Where-Object` ignore les nombres
  > `Import-Csv` produit du texte. Quand l'opérande de gauche est une chaîne, PowerShell convertit celui de droite en chaîne. Correctif : `[int]$_.quantite -gt 9`. Et `>` serait une **redirection** vers un fichier nommé `9`.
:::

::: quiz Quiz 1.3 — Encodage
Un script Windows PowerShell 5.1 fait `$resultats | Out-File rapport.csv`, puis `pd.read_csv("rapport.csv")` produit des colonnes illisibles. Quelle est la cause la plus probable ?

- [ ] Le fichier est trop gros
- [x] `Out-File` écrit par défaut en UTF-16 LE en 5.1, alors que pandas attend de l'UTF-8
- [ ] pandas ne lit pas les fichiers créés sous Windows
- [ ] Il manque des guillemets autour des valeurs
  > Corrections : `Export-Csv -Encoding UTF8 -NoTypeInformation` (UTF-8 avec BOM, que pandas lit avec `encoding="utf-8-sig"`), l'écriture .NET sans BOM, ou PowerShell 7. Côté Python, `encoding="utf-16"` permettrait aussi de lire le fichier tel quel.
:::

::: exo Exercice 1 — Inventaire de données
Écris un script PowerShell qui parcourt un dossier `data` récursivement et produit un CSV UTF-8 indiquant, **par extension**, le nombre de fichiers, la taille totale en Mo (2 décimales) et la date de modification la plus récente, trié par taille décroissante.
?? Voir la solution
```powershell
$dossier = 'data'
Get-ChildItem -Path $dossier -Recurse -File |
    Group-Object Extension |
    ForEach-Object {
        $mesure = $_.Group | Measure-Object Length -Sum
        [pscustomobject]@{
            Extension       = if ($_.Name) { $_.Name } else { '(aucune)' }
            Fichiers        = $_.Count
            TailleMo        = [math]::Round($mesure.Sum / 1MB, 2)
            DerniereModif   = ($_.Group | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime.ToString('yyyy-MM-dd HH:mm')
        }
    } |
    Sort-Object TailleMo -Descending |
    Export-Csv -Path .\inventaire.csv -NoTypeInformation -Encoding UTF8

Import-Csv .\inventaire.csv | Format-Table -AutoSize
```

Points clés : `-File` exclut les dossiers ; `Group-Object Extension` fait le travail d'un `GROUP BY` ; `[pscustomobject]` fixe l'ordre et le nom des colonnes ; la date est **formatée** pour un CSV non ambigu ; `-NoTypeInformation` évite la ligne `#TYPE` en 5.1 (c'est le défaut en 7). `Format-Table` ne sert qu'à l'**affichage** : ne jamais le placer avant un `Export-Csv`, car il produit des objets de mise en forme, pas des données.
:::

::: culture Repères
- **2002** : Jeffrey Snover publie le *Monad Manifesto*, qui décrit un shell transmettant des objets. **2006** : sortie de Windows PowerShell 1.0.
- **2016** : Microsoft rend PowerShell open source et multiplateforme (PowerShell Core 6, 2018). **2020** : PowerShell 7 réunifie les deux branches sur .NET moderne.

Ressources : [Documentation PowerShell (Microsoft Learn)](https://learn.microsoft.com/fr-fr/powershell/), [about_Character_Encoding](https://learn.microsoft.com/fr-fr/powershell/module/microsoft.powershell.core/about/about_character_encoding), [Différences entre 5.1 et 7](https://learn.microsoft.com/fr-fr/powershell/scripting/whats-new/differences-from-windows-powershell), [The Monad Manifesto](https://www.jsnover.com/Docs/MonadManifesto.pdf).
:::

## Synthèse

| Thème | À retenir |
| --- | --- |
| Versions | 5.1 (Windows, figé) vs 7+ (`pwsh`, multiplateforme, UTF-8, `&&`) |
| Découverte | Verbe-Nom, `Get-Command`, `Get-Help -Examples`, `Get-Member`, `-WhatIf` |
| Pipeline | des **objets** ; `Where`, `Select` (`-ExpandProperty`), `Sort`, `Group`, `Measure`, `ForEach` ; `$_` |
| Opérateurs | `-eq -gt -like -match` ; `>` est une redirection ; insensible à la casse par défaut |
| Données | `Import-Csv` (texte : typer !), `Export-Csv -NoTypeInformation`, `ConvertTo-Json -Depth`, `Invoke-RestMethod` |
| Fichiers | `Join-Path`, `-LiteralPath`, guillemets, accent grave ; encodages 5.1 incohérents, UTF-8 sans BOM via .NET ou PowerShell 7 |

## 🔗 Voir aussi

- **Matière** : [[Cours/powershell/Index PowerShell|Index Windows & PowerShell]] · [[Cours/Index général|Index général]]
- **Suivant** : [[Cours/powershell/md/1-scripts-taches-wsl|Scripts, modules, tâches planifiées, services et WSL]]
- **Liens** : [[Cours/linux/Index Linux|Linux]] · [[Cours/regex/Index Regex|Expressions régulières]] · [[Cours/api/Index API|APIs REST]]
