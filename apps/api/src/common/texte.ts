import { Transform } from 'class-transformer';

/** Texte facultatif : espaces retirés, champ laissé vide enregistré comme absent. */
export const Texte = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value));

/** Texte obligatoire : des espaces seuls ne comptent pas comme une réponse. */
export const TexteRequis = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
