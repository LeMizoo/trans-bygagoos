#!/bin/bash
# Déploiement Render. Toute erreur interrompt le déploiement : la version en ligne reste active.
# npm run build applique les migrations sans jamais effacer de données.
set -e
npm run build
