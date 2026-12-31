import { CanActivate, createParamDecorator, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export interface AuthUser {
  id: string;
  sub: string;
  email: string | null;
  nom: string | null;
  prenom: string | null;
  role: string;
  flotteId: string | null;
  cooperativeId: string | null;
  restaurantId: string | null;
}

export const ROLES = [
  'SUPER_ADMIN', 'ADMIN', 'SUPPORT', 'GERANT_FLOTTE', 'GERANT_COOP', 'GERANT_ATELIER', 'GERANT_RESTAURANT', 'CHAUFFEUR', 'LIVREUR',
] as const;
export const ADMINS = ['SUPER_ADMIN', 'ADMIN'];
/** Équipe ByGagoos : accès en lecture à toute la plateforme. */
export const STAFF = [...ADMINS, 'SUPPORT'];
export const GERANTS = ['GERANT_FLOTTE', 'GERANT_COOP'];
export const MOBILES = ['CHAUFFEUR', 'LIVREUR'];

export const IS_PUBLIC = 'isPublic';
export const ROLES_KEY = 'roles';

/** Route accessible sans connexion. Toutes les autres exigent un jeton valide. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, targets);
    if (!roles) return true;
    return roles.includes(ctx.switchToHttp().getRequest().user?.role);
  }
}
