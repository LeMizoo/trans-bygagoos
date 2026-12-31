const MIN_SECRET_LENGTH = 32;

/** Charge le fichier .env local s'il existe (les variables déjà définies restent prioritaires). */
export function loadEnv(): void {
  try {
    (process as any).loadEnvFile?.();
  } catch {
    // Pas de fichier .env : la configuration vient de l'hébergeur.
  }
}

/** Refuse de démarrer avec un secret absent ou trop court : il permettrait de forger un jeton administrateur. */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET doit être défini et contenir au moins ${MIN_SECRET_LENGTH} caractères. ` +
        `Pour en générer un : node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`,
    );
  }
  return secret;
}

/** Origines autorisées (CORS_ORIGINS, séparées par des virgules). Vide = toutes. */
export function getCorsOrigins(): string[] {
  return (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
}
