/** Commission sur des courses, selon la même règle que l'API : ni location à la journée, ni course annulée. */
export function commission(courses: any[], taux: number): number {
  const assiette = courses
    .filter((c) => c.type !== 'LOCATION_JOURNALIERE' && !['ANNULEE', 'ANNULE'].includes(c.statut))
    .reduce((s, c) => s + (c.prix || 0), 0);
  return Math.round((assiette * taux) / 100);
}
