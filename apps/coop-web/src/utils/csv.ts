type Valeur = string | number | null | undefined;

function cellule(valeur: Valeur): string {
  let texte = String(valeur ?? '');
  // Un texte commençant par = + - @ serait exécuté comme une formule par Excel.
  if (typeof valeur === 'string' && /^[=+\-@\t\r]/.test(texte)) texte = `'${texte}`;
  return `"${texte.replace(/"/g, '""')}"`;
}

/** Télécharge un tableau au format CSV, lisible directement dans Excel en français. */
export function telechargerCsv(nom: string, entetes: string[], lignes: Valeur[][]) {
  const contenu = [entetes, ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + contenu], { type: 'text/csv;charset=utf-8' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `${nom}_${new Date().toLocaleDateString('fr-CA')}.csv`;
  lien.click();
  URL.revokeObjectURL(url);
}
