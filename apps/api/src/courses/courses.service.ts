import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/auth';
import { startOfDay } from '../common/query';
import { USER_BRIEF, userScope } from '../common/scope';
import { ParametresService } from '../parametres/parametres.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './courses.dto';

const DETAILS = { user: { select: USER_BRIEF }, moto: true };

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService, private readonly parametres: ParametresService) {}

  findAll(actor: AuthUser, userId?: string) {
    return this.prisma.course.findMany({
      where: { user: userScope(actor), ...(userId && { userId }) },
      include: DETAILS,
      orderBy: { dateCourse: 'desc' },
    });
  }

  async findOne(actor: AuthUser, id: string) {
    const course = await this.prisma.course.findFirst({ where: { id, user: userScope(actor) }, include: DETAILS });
    if (!course) throw new NotFoundException('Course introuvable');
    return course;
  }

  async create(actor: AuthUser, dto: CreateCourseDto) {
    const type = dto.type ?? 'NORMALE';
    if (dto.motoId) {
      const moto = await this.prisma.moto.findFirst({
        where: { id: dto.motoId, flotteId: actor.flotteId ?? '' },
        select: { id: true },
      });
      if (!moto) throw new BadRequestException("Cette moto n'appartient pas à votre flotte");
    }

    const course = await this.prisma.course.create({
      data: {
        type,
        depart: dto.depart || 'Non précisé',
        arrivee: dto.arrivee || 'Non précisé',
        distance: dto.distance,
        prix: await this.calculerPrix(type, dto),
        // Le chauffeur enregistre sa course une fois arrivé.
        statut: 'TERMINE',
        dateCourse: new Date(),
        userId: actor.id,
        motoId: dto.motoId,
      },
      include: DETAILS,
    });
    await this.prisma.log.create({
      data: { action: 'COURSE_CREATED', details: `Course de ${course.prix} Ar (${course.depart} → ${course.arrivee})`, userId: actor.id },
    });
    return course;
  }

  getTodayCourses(actor: AuthUser) {
    return this.prisma.course.findMany({
      where: { user: userScope(actor), dateCourse: { gte: startOfDay() } },
      include: DETAILS,
      orderBy: { dateCourse: 'desc' },
    });
  }

  async getStats(actor: AuthUser, start?: Date, end?: Date) {
    const courses = await this.prisma.course.findMany({
      where: { user: userScope(actor), dateCourse: { gte: start, lte: end } },
      select: { prix: true, statut: true },
    });
    const nombre = (...statuts: string[]) => courses.filter((c) => statuts.includes(c.statut)).length;
    return {
      totalCourses: courses.length,
      totalMontant: courses.reduce((s, c) => s + c.prix, 0),
      coursesTerminees: nombre('TERMINE'),
      coursesEnCours: nombre('EN_COURS'),
      coursesAnnulees: nombre('ANNULEE', 'ANNULE'),
    };
  }

  /** Les tarifs viennent des paramètres, jamais du téléphone, dès que le calcul est possible. */
  private async calculerPrix(type: string, dto: CreateCourseDto): Promise<number> {
    const p = await this.parametres.findAll();
    if (type === 'LOCATION_JOURNALIERE') return p.tarifLocationJournaliere;
    if (type === 'NORMALE' && dto.distance) return Math.round(p.prixBaseKm + dto.distance * p.prixParKm);
    if (!dto.prix) throw new BadRequestException('Le montant est obligatoire');
    return dto.prix;
  }
}
