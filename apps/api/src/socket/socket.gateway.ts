import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { STAFF } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Suivi des livraisons en direct. Le jeton est transmis via `auth: { token }`.
 * Chaque client rejoint uniquement les canaux de son compte : il ne choisit pas ce qu'il écoute.
 */
@WebSocketGateway({ cors: { origin: true }, namespace: '/livraisons' })
export class SocketGateway implements OnGatewayConnection {
  private readonly logger = new Logger(SocketGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly jwt: JwtService, private readonly prisma: PrismaService) {}

  async handleConnection(client: Socket) {
    try {
      const { sub } = await this.jwt.verifyAsync(client.handshake.auth?.token);
      const user = await this.prisma.user.findUnique({
        where: { id: sub },
        select: { id: true, role: true, statut: true, cooperativeId: true },
      });
      if (user?.statut !== 'ACTIF') throw new Error('compte inactif');

      if (STAFF.includes(user.role)) await client.join('equipe');
      else if (user.role === 'GERANT_COOP' && user.cooperativeId) await client.join(`coop:${user.cooperativeId}`);
      else if (user.role === 'LIVREUR') await client.join(`livreur:${user.id}`);
    } catch {
      this.logger.debug('Connexion temps réel refusée');
      client.disconnect(true);
    }
  }

  notifierCommande(event: 'commande:new' | 'commande:updated', commande: { userId: string }, cooperativeId?: string) {
    const canaux = ['equipe', `livreur:${commande.userId}`];
    if (cooperativeId) canaux.push(`coop:${cooperativeId}`);
    this.server.to(canaux).emit(event, commande);
  }

  notifierLivreur(livreurId: string, event: string, data: unknown) {
    this.server.to(`livreur:${livreurId}`).emit(event, data);
  }
}
