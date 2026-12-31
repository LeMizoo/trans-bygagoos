import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_KEYS = 10_000;

/**
 * Limite les essais de connexion. Un PIN à 4 chiffres n'a que 10 000 combinaisons :
 * sans cette limite, il se devine en quelques minutes.
 * Compteurs en mémoire : à déplacer vers Redis si l'API tourne sur plusieurs instances.
 */
@Injectable()
export class LoginThrottleService {
  private readonly attempts = new Map<string, { count: number; resetAt: number }>();

  /** Compte l'essai avant toute vérification, pour que des requêtes simultanées soient toutes comptées. */
  hit(key: string, max: number): void {
    const now = Date.now();
    let entry = this.attempts.get(key);
    if (!entry || entry.resetAt <= now) {
      if (this.attempts.size >= MAX_KEYS) this.purge(now);
      entry = { count: 0, resetAt: now + WINDOW_MS };
      this.attempts.set(key, entry);
    }
    if (entry.count >= max) {
      const minutes = Math.ceil((entry.resetAt - now) / 60_000);
      throw new HttpException(
        `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    entry.count++;
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private purge(now: number): void {
    for (const [key, entry] of this.attempts) if (entry.resetAt <= now) this.attempts.delete(key);
    // Toujours plein : on retire les plus anciens plutôt que de laisser grossir la mémoire.
    for (const key of this.attempts.keys()) {
      if (this.attempts.size < MAX_KEYS) break;
      this.attempts.delete(key);
    }
  }
}
