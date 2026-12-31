import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../common/auth';
import { getJwtSecret } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getJwtSecret(),
      algorithms: ['HS256'],
    });
  }

  /** Le rôle et la structure viennent de la base : un compte désactivé ou modifié perd ses droits aussitôt. */
  async validate(payload: { sub: string }): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, nom: true, prenom: true, role: true, statut: true, flotteId: true, cooperativeId: true, restaurantId: true },
    });
    if (!user || user.statut !== 'ACTIF') throw new UnauthorizedException('Votre session a expiré. Reconnectez-vous.');
    const { statut, ...rest } = user;
    return { ...rest, sub: user.id };
  }
}
