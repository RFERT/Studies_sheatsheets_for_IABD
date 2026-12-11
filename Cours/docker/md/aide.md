---
title: Antisèche Docker & conteneurs
subtitle: Conteneurs, images, Dockerfile, volumes, réseaux, Compose et images de production — l'essentiel sur une page.
domains: DATA, BIG DATA, IA
tags: Docker, conteneur, image, couche, Dockerfile, cache de build, volume, bind mount, réseau, DNS, Compose, healthcheck, multi-stage, non-root, OCI
niveau: Révision express
---

Fiche de révision des deux modules : construire une image, puis assembler une stack.

## Conteneur ou VM ?

| | Conteneur | Machine virtuelle |
| --- | --- | --- |
| isole | un **processus** (namespaces + cgroups) | un OS complet sur matériel virtualisé |
| noyau | **partagé** avec l'hôte | le sien |
| démarrage | secondes ou moins | dizaines de secondes |
| taille | Mo à centaines de Mo | Go |

Image = **couches en lecture seule** ; conteneur = image + couche inscriptible **éphémère** (perdue au `rm`).

## Commandes essentielles

```bash
docker build -t app:1.0 .                    # construire depuis le Dockerfile du dossier
docker run -d -p 8000:80 --name web app:1.0  # -p hôte:conteneur
docker ps -a ; docker logs -f web            # lister ; suivre les journaux
docker exec -it web sh                       # shell dans un conteneur qui tourne
docker stop web ; docker rm web              # arrêter ; supprimer
docker images ; docker image prune           # images ; nettoyage
docker push registre/app:1.0                 # partager via un registre
```

## Un bon Dockerfile

```dockerfile
FROM python:3.12-slim                         # base légère, version épinglée
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt   # dépendances AVANT le code (cache)
COPY . .
RUN useradd -m app
USER app                                      # jamais root en production
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]   # forme JSON
```

::: tip
Chaque instruction = une couche mise en cache ; dès qu'une couche change, toutes les suivantes sont reconstruites. Les fichiers qui changent souvent vont **à la fin**. Un `.dockerignore` exclut `.git`, `.venv`, données.
:::

## Persister et communiquer

- **Volume nommé** (`-v donnees:/var/lib/postgresql/data`) : persistant, géré par Docker.
- **Bind mount** (`-v ./src:/app/src`) : dossier de l'hôte, pratique en développement.
- Réseau défini par l'utilisateur ou Compose : **DNS par nom de service** (`postgres://db:5432`).
- Dans un conteneur, `localhost` = **le conteneur lui-même**, pas l'hôte.
- Configuration par **variables d'environnement** ; secrets jamais dans l'image (ni `ENV`, ni `COPY .env`).

## Docker Compose

```yaml
services:
  api:
    build: .
    ports: ["8000:8000"]
    environment:
      DATABASE_URL: postgresql://app:${DB_PASSWORD}@db:5432/app
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
volumes:
  pgdata:
```

`docker compose up -d --build` · `logs -f api` · `exec db psql -U app` · `down` (volumes gardés) · `down -v` (volumes **supprimés**).

## Images de production

- **Multi-stage** : une étape de build (compilateurs, outils), une étape finale minimale qui copie seulement le résultat.
- Base `-slim` ou distroless, utilisateur non root, **un processus** par conteneur.
- Tags précis (pas `latest`), scan de vulnérabilités, images au format **OCI**.

::: warn
`docker compose down -v` efface les volumes, donc la base de données. Et un utilisateur du groupe `docker` est **quasi root** sur l'hôte.
:::

::: quiz Auto-test — réseau
Dans Compose, l'API doit joindre la base du service `db`. Quelle URL ?
- [ ] `postgresql://localhost:5432`
- [x] `postgresql://db:5432`
- [ ] `postgresql://127.0.0.1:5432`
> Le DNS interne résout le nom du service ; `localhost` désigne le conteneur de l'API lui-même.
:::

::: culture Ressources
- [Documentation Docker](https://docs.docker.com/) · [Bonnes pratiques Dockerfile](https://docs.docker.com/build/building/best-practices/) · [Référence Compose](https://docs.docker.com/reference/compose-file/) · [Open Container Initiative](https://opencontainers.org/)
:::
