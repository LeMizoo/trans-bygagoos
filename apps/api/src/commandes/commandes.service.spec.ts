import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { CommandesService } from './commandes.service';

const gerant = { id: 'g1', role: 'GERANT_COOP', cooperativeId: 'coop1' } as AuthUser;

describe('CommandesService', () => {
  const prisma: any = {
    commande: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    user: { findFirst: jest.fn() },
    vehicule: { findFirst: jest.fn() },
  };
  const service = new CommandesService(prisma);
  beforeEach(() => jest.resetAllMocks());

  it('limite la liste à la coopérative du gérant', async () => {
    await service.findAll(gerant);
    expect(prisma.commande.findMany.mock.calls[0][0].where).toEqual({ user: { cooperativeId: 'coop1' } });
  });

  it('refuse une commande hors périmètre', async () => {
    prisma.commande.findFirst.mockResolvedValue(null);
    await expect(service.update(gerant, 'x', { statut: 'EN_COURS' })).rejects.toThrow(NotFoundException);
    expect(prisma.commande.update).not.toHaveBeenCalled();
  });

  it("refuse un livreur d'une autre structure", async () => {
    prisma.user.findFirst.mockResolvedValue(null);
    await expect(service.create(gerant, { prix: 100, userId: 'autre' })).rejects.toThrow(BadRequestException);
  });

  it('met à jour le statut', async () => {
    prisma.commande.findFirst.mockResolvedValue({ id: '1' });
    prisma.commande.update.mockResolvedValue({ id: '1', statut: 'EN_COURS' });
    expect((await service.update(gerant, '1', { statut: 'EN_COURS' })).statut).toBe('EN_COURS');
  });
});
