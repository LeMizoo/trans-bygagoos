import { Injectable } from '@nestjs/common';
import { startOfDay, startOfMonth as debutMois, startOfWeek as debutSemaine } from '../common/query';
import { PrismaService } from '../prisma/prisma.service';

/** Une course annulée ne compte ni dans l'activité ni dans les revenus. */
const VALIDES = { statut: { notIn: ['ANNULEE', 'ANNULE'] } };

@Injectable()
export class RapportsService {
  constructor(private prisma: PrismaService) {}

  async getDashboard() {
    const today = startOfDay();
    const startOfMonth = debutMois();
    const startOfWeek = debutSemaine();

    const [
      totalFlottes, totalCoops, totalChauffeurs, totalLivreurs, totalMotos, totalVehicules,
      coursesToday, coursesMonth, coursesWeek,
      commandesToday, commandesMonth,
      depensesToday, depensesMonth,
      versementsToday, versementsMonth,
      pointagesToday,
    ] = await Promise.all([
      this.prisma.flotte.count(),
      this.prisma.cooperative.count(),
      this.prisma.user.count({ where: { role: 'CHAUFFEUR' } }),
      this.prisma.user.count({ where: { role: 'LIVREUR' } }),
      this.prisma.moto.count(),
      this.prisma.vehicule.count(),
      this.prisma.course.findMany({ where: { ...VALIDES, dateCourse: { gte: today } } }),
      this.prisma.course.findMany({ where: { ...VALIDES, dateCourse: { gte: startOfMonth } } }),
      this.prisma.course.findMany({ where: { ...VALIDES, dateCourse: { gte: startOfWeek } } }),
      this.prisma.commande.findMany({ where: { createdAt: { gte: today } } }),
      this.prisma.commande.findMany({ where: { createdAt: { gte: startOfMonth } } }),
      this.prisma.depense.findMany({ where: { date: { gte: today } } }),
      this.prisma.depense.findMany({ where: { date: { gte: startOfMonth } } }),
      this.prisma.versement.findMany({ where: { date: { gte: today } } }),
      this.prisma.versement.findMany({ where: { date: { gte: startOfMonth } } }),
      this.prisma.pointage.count({ where: { date: { gte: today } } }),
    ]);

    const revenusToday = coursesToday.reduce((s, c) => s + (c.prix || 0), 0);
    const revenusMonth = coursesMonth.reduce((s, c) => s + (c.prix || 0), 0);
    const revenusWeek = coursesWeek.reduce((s, c) => s + (c.prix || 0), 0);
    const depensesTodayTotal = depensesToday.reduce((s, d) => s + (d.montant || 0), 0);
    const depensesMonthTotal = depensesMonth.reduce((s, d) => s + (d.montant || 0), 0);
    const versementsTodayTotal = versementsToday.reduce((s, v) => s + (v.montant || 0), 0);
    const versementsMonthTotal = versementsMonth.reduce((s, v) => s + (v.montant || 0), 0);

    return {
      date: today.toLocaleDateString('fr-CA'),
      ressources: {
        flottes: totalFlottes,
        cooperatives: totalCoops,
        chauffeurs: totalChauffeurs,
        livreurs: totalLivreurs,
        motos: totalMotos,
        vehicules: totalVehicules,
        totalActifs: totalChauffeurs + totalLivreurs,
      },
      activite: {
        coursesToday: coursesToday.length,
        coursesWeek: coursesWeek.length,
        coursesMonth: coursesMonth.length,
        commandesToday: commandesToday.length,
        commandesMonth: commandesMonth.length,
        pointagesToday,
      },
      finances: {
        revenusCoursesToday: revenusToday,
        revenusCoursesWeek: revenusWeek,
        revenusCoursesMonth: revenusMonth,
        depensesToday: depensesTodayTotal,
        depensesMonth: depensesMonthTotal,
        versementsToday: versementsTodayTotal,
        versementsMonth: versementsMonthTotal,
        beneficeMonth: revenusMonth - depensesMonthTotal,
      },
      support: {
        ticketsEnAttente: await this.prisma.assistance.count({ where: { statut: 'EN_ATTENTE' } }),
        notificationsNonLues: await this.prisma.notification.count({ where: { lu: false } }),
      },
    };
  }

  async getMonthly() {
    const startOfMonth = debutMois();
    const courses = await this.prisma.course.findMany({ where: { ...VALIDES, dateCourse: { gte: startOfMonth } } });
    return {
      totalCourses: courses.length,
      totalRevenus: courses.reduce((s, c) => s + (c.prix || 0), 0),
    };
  }
}
