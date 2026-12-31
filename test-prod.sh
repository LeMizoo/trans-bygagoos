#!/bin/bash
# Même vérification, sur l'API en ligne. Usage : CODE=... PIN=... ./test-prod.sh
API_URL=https://trans-bygagoos-api.onrender.com/api exec "$(dirname "$0")/test-login.sh"
