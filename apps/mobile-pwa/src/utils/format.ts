// Espace insécable normale : l'espace fine rendrait les milliers illisibles.
const milliers = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
export const ariary = (montant: number | null | undefined) => `${milliers((montant ?? 0))}\u00a0Ar`;

export const nombre = (n: number, singulier: string, pluriel = `${singulier}s`) => `${n.toLocaleString('fr-FR')} ${n > 1 ? pluriel : singulier}`;

export const heure = (d: string) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** « Aujourd'hui », « Hier », puis la date en toutes lettres. */
export function jour(d: string): string {
  const date = new Date(d);
  const hier = new Date();
  hier.setDate(hier.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return "Aujourd'hui";
  if (date.toDateString() === hier.toDateString()) return 'Hier';
  const texte = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}
