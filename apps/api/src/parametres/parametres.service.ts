import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateParametresDto } from './parametres.dto';

const CLE = 'CONFIGURATION';
const DEFAUTS = {
  prixBaseKm: 2000,
  prixParKm: 500,
  tarifLocationJournaliere: 15000,
  commissionFlotte: 15,
  commissionCoop: 15,
  delaiPaiement: 7,
  monnaie: 'Ar',
  langue: 'fr',
  notificationsActives: true,
  maintenanceMode: false,
};

/** Paramètres de la plateforme, enregistrés en base pour survivre aux redémarrages. */
@Injectable()
export class ParametresService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<typeof DEFAUTS & UpdateParametresDto> {
    const ligne = await this.prisma.parametre.findUnique({ where: { cle: CLE } });
    return { ...DEFAUTS, ...(ligne ? JSON.parse(ligne.valeur) : {}) };
  }

  async update(dto: UpdateParametresDto) {
    // Les champs absents de la requête valent undefined : on les retire pour ne pas écraser l'existant.
    const changements = JSON.parse(JSON.stringify(dto));
    const parametres = { ...(await this.findAll()), ...changements };
    const valeur = JSON.stringify(parametres);
    await this.prisma.parametre.upsert({ where: { cle: CLE }, create: { cle: CLE, valeur }, update: { valeur } });
    return parametres;
  }
}
