/** Vrai si la date tombe dans le mois en cours (même mois et même année). */
export function ceMoisCi(date?: string | null): boolean {
  if (!date) return false;
  const d = new Date(date);
  const maintenant = new Date();
  return d.getMonth() === maintenant.getMonth() && d.getFullYear() === maintenant.getFullYear();
}
