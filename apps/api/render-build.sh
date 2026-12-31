#!/bin/bash
# Déploiement Render. Toute erreur interrompt le déploiement : la version en ligne reste active.
set -e
npx prisma generate
# Sans --accept-data-loss : Prisma s'arrête plutôt que de supprimer des données.
npx prisma db push --skip-generate
# Crée le premier administrateur si la base est vide, sinon ne touche à rien.
npx prisma db seed
npx nest build
