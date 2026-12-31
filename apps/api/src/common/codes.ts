import { randomInt } from 'crypto';

// Sans 0/O ni 1/I/L : le code se dicte au téléphone.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Code de suivi impossible à deviner. La lettre indique sa nature : D demande, R réservation, A atelier, C repas, T table. */
export function codeSuivi(prefixe: 'D' | 'R' | 'A' | 'C' | 'T'): string {
  return `${prefixe}-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')}`;
}

/** Compare deux numéros quel que soit leur format (+261 34…, 034…). */
export function memeTelephone(a: string, b: string): boolean {
  const fin = (n: string) => n.replace(/\D/g, '').slice(-9);
  return fin(a).length === 9 && fin(a) === fin(b);
}

export const TELEPHONE = /^\+?[0-9][0-9 .()-]{7,18}[0-9]$/;
