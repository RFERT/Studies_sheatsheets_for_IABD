---
title: Antisèche Linux & ligne de commande
subtitle: Arborescence, fichiers, permissions, pipes, processus, services, scripts bash et SSH — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: Linux, bash, terminal, arborescence, permissions, chmod, sudo, pipe, redirection, grep, awk, sed, processus, systemctl, journalctl, cron, SSH, ed25519, tmux
niveau: Révision express
---

Fiche de révision des deux modules : se déplacer et gérer les droits, puis enchaîner, automatiser et travailler à distance.

## Arborescence

| Chemin | Contenu |
| --- | --- |
| `/` | racine unique |
| `~` = `/home/<user>` | dossier personnel |
| `/etc` | configuration |
| `/var/log` | journaux |
| `/tmp` | temporaire |
| `/usr/bin`, `/usr/local/bin` | programmes |

Absolu `/etc/hosts` · relatif `../data` · `.` ici · `..` parent · `Tab` complète · `Ctrl+R` cherche dans l'historique.

## Fichiers

```bash
ls -la ; cd ~/projet ; pwd
mkdir -p data/raw ; cp -r src/ backup/ ; mv a.csv data/ ; rm -r tmp/   # rm est définitif
find . -name "*.csv" -size +10M        # rechercher des fichiers
grep -rn "TODO" src/                    # rechercher du texte (récursif, numéros de ligne)
less gros.log ; tail -f app.log         # lire ; suivre en direct
du -sh * ; df -h                        # taille des dossiers ; espace disque
```

## Permissions

`-rwxr-x---` = type · **u**tilisateur · **g**roupe · **o**thers. Octal : r = 4, w = 2, x = 1.

| Code | Usage |
| --- | --- |
| `644` | fichiers ordinaires |
| `755` | scripts, dossiers |
| `600` | secrets, clé SSH privée |

Sur un **dossier** : `r` lister, `w` créer/supprimer, `x` traverser. `chmod 755 script.sh` · `chmod +x` · `chown user:groupe f`.

::: warn
Jamais `chmod 777`. `sudo` ponctuellement, droits minimaux. Être dans le groupe `docker` revient presque à être root.
:::

## Flux, pipes et filtres

`stdin` (0), `stdout` (1), `stderr` (2) · `>` écrase · `>>` ajoute · `2>&1` fusionne · `|` enchaîne.

```bash
# les 10 IP les plus fréquentes d'un journal
cut -d' ' -f1 access.log | sort | uniq -c | sort -rn | head
sed 's/ancien/nouveau/g' f.txt          # remplacer
awk -F',' '{s += $3} END {print s}' v.csv   # somme de la 3e colonne
```

## Processus et services

- `ps aux`, `top` / `htop`, `kill PID` (SIGTERM) puis `kill -9` en dernier recours.
- Tâche longue : `nohup cmd &` ou **tmux** (`tmux new -s job`, détacher `Ctrl+B d`, `tmux attach -t job`).
- Services : `systemctl status|start|stop|enable nginx` ; journaux `journalctl -u nginx -f`.
- Paquets (Debian/Ubuntu) : `sudo apt update` puis `sudo apt upgrade`.
- cron : `crontab -e`, `0 6 * * 1 /chemin/absolu/script.sh` (minute heure jour mois jour-semaine).

## Script bash robuste

```bash
#!/usr/bin/env bash
set -euo pipefail                        # stop sur erreur, variable non définie, erreur dans un pipe
fichier="${1:?usage: $0 fichier}"        # argument obligatoire
if [[ ! -f "$fichier" ]]; then echo "absent : $fichier" >&2; exit 1; fi
for f in data/*.csv; do wc -l "$f"; done # variables TOUJOURS entre guillemets
```

## SSH

```bash
ssh-keygen -t ed25519                     # paire de clés ; la privée ne quitte jamais le poste
ssh-copy-id user@serveur ; ssh user@serveur
rsync -avz data/ user@serveur:/srv/data/  # synchroniser
ssh -L 8888:localhost:8888 user@serveur   # tunnel (ex. Jupyter distant)
```

`~/.ssh/config` : `Host gpu` / `HostName 10.0.0.5` / `User ada` → `ssh gpu`.

::: quiz Auto-test — permissions
Quel mode pour une clé SSH privée ?
- [ ] `644`
- [ ] `755`
- [x] `600`
> Lecture et écriture pour le seul propriétaire ; SSH refuse une clé lisible par d'autres.
:::

::: culture Ressources
- [The Linux Command Line (W. Shotts)](https://linuxcommand.org/tlcl.php) · [explainshell](https://explainshell.com/) · [ShellCheck](https://www.shellcheck.net/) · [Bash manual](https://www.gnu.org/software/bash/manual/)
:::
