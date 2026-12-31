#!/bin/bash
# Vérifie la connexion mobile.
# Usage : CODE=BYG-CH001 PIN=xxxx [PROFIL=livreur] [API_URL=...] ./test-login.sh
set -euo pipefail
: "${CODE:?Indiquez CODE}" "${PIN:?Indiquez PIN}"
API_URL="${API_URL:-http://localhost:3000/api}"

statut=$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$API_URL/auth/${PROFIL:-chauffeur}/login" \
  -H 'Content-Type: application/json' -d "{\"codeAcces\":\"$CODE\",\"pin\":\"$PIN\"}")

case "$statut" in
  200|201) echo "Connexion réussie" ;;
  *) echo "Échec de la connexion (HTTP $statut)"; exit 1 ;;
esac
