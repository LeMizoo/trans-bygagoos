#!/bin/bash
set -e

echo "Installation dépendances..."
npm install

# Le build met le schéma à jour et s'arrête si une donnée risque d'être perdue.
echo "Build API..."
cd apps/api
npm run build

echo "Build terminé"
