import { Prisma } from '@prisma/client';
import { AuthUser, STAFF } from './auth';

/** Champs utilisateur exposables. Le mot de passe et le PIN n'en font jamais partie. */
export const USER_PUBLIC = {
  id: true, email: true, nom: true, prenom: true, role: true, statut: true,
  codeAcces: true, flotteId: true, cooperativeId: true, restaurantId: true, createdAt: true, updatedAt: true,
} satisfies Prisma.UserSelect;

export const USER_WITH_ORG = {
  ...USER_PUBLIC,
  flotte: { select: { id: true, nom: true, code: true } },
  cooperative: { select: { id: true, nom: true, code: true } },
  restaurant: { select: { id: true, nom: true, code: true } },
} satisfies Prisma.UserSelect;

export const USER_BRIEF = {
  id: true, nom: true, prenom: true, codeAcces: true, role: true,
} satisfies Prisma.UserSelect;

/**
 * Utilisateurs visibles par la personne connectée : tous pour l'équipe ByGagoos,
 * les membres de sa structure pour un gérant, elle-même sinon.
 */
export function userScope(user: AuthUser): Prisma.UserWhereInput {
  if (STAFF.includes(user.role)) return {};
  if (user.role === 'GERANT_FLOTTE' && user.flotteId) return { flotteId: user.flotteId };
  if (user.role === 'GERANT_COOP' && user.cooperativeId) return { cooperativeId: user.cooperativeId };
  return { id: user.id };
}
