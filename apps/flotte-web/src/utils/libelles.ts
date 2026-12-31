/** Traduit les codes de l'API en mots lisibles. */
const LIBELLES: Record<string, string> = {
  TERMINE: 'Terminée', TERMINEE: 'Terminée', EN_COURS: 'En cours', ANNULE: 'Annulée', ANNULEE: 'Annulée',
  NORMALE: 'Course normale', ADY_VAROTRA: 'Ady varotra', LOCATION_JOURNALIERE: 'Location journalière', TOUR: 'Tour', FORFAIT: 'Forfait',
  EN_ATTENTE: 'En attente', ASSIGNEE: 'Assignée', LIVREE: 'Livrée', VALIDE: 'Validé', REFUSE: 'Refusé', RESOLU: 'Résolu', FERME: 'Fermé',
  ESPECES: 'Espèces', MVOLA: 'MVola', ORANGE_MONEY: 'Orange Money', AIRTEL_MONEY: 'Airtel Money',
  ACTIF: 'Actif', INACTIF: 'Inactif', MAINTENANCE: 'En maintenance',
  CARBURANT: 'Carburant', ENTRETIEN: 'Entretien', PIECE: 'Pièces', ASSURANCE: 'Assurance', PNEU: 'Pneu', REPARATION: 'Réparation', DIVERS: 'Divers',
  PANNE: 'Panne', ACCIDENT: 'Accident', QUESTION: 'Question', AUTRE: 'Autre demande',
  LOGIN_WEB: 'Connexion au site', LOGIN_MOBILE: "Connexion à l'application mobile", CODES_GENERES: 'Nouveaux codes d\'accès',
  COURSE_CREATED: 'Course enregistrée', ASSISTANCE_CREATED: "Demande d'assistance", ASSISTANCE_TRAITE: "Demande d'assistance traitée",
  POINTAGE_ENTREE: 'Début de service', POINTAGE_SORTIE: 'Fin de service', VERSEMENT_VALIDE: 'Versement validé', VERSEMENT_REFUSE: 'Versement refusé',
};

export function libelle(code?: string | null): string {
  if (!code) return '';
  if (LIBELLES[code]) return LIBELLES[code];
  const texte = code.replace(/_/g, ' ').toLowerCase();
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export const nomComplet = (u?: { prenom?: string | null; nom?: string | null } | null): string =>
  [u?.prenom, u?.nom].filter(Boolean).join(' ');

// Espace insécable normale : l'espace fine rendrait les milliers illisibles.
const milliers = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');
export const ariary = (montant?: number | null): string => `${milliers((montant || 0))}\u00a0Ar`;

export const nombre = (n: number, singulier: string, pluriel = `${singulier}s`): string =>
  `${n.toLocaleString('fr-FR')} ${n > 1 ? pluriel : singulier}`;
