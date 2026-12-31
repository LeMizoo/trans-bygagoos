import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { loadEnv } from '../src/config/env';

loadEnv();

process.env.JWT_SECRET = 'secret-reserve-aux-tests-automatises-0123456789';
export const MOT_DE_PASSE = 'MotDePasse-Test1';

/** Démarre la vraie API sur un schéma PostgreSQL jetable, construit à partir des migrations du projet. */
export async function demarrer() {
  const adresse = process.env.TEST_DATABASE_URL;
  if (!adresse) throw new Error('Définissez TEST_DATABASE_URL (base PostgreSQL réservée aux tests, voir .env.example).');
  const schema = `test_${randomUUID().replace(/-/g, '')}`;
  const cible = new URL(adresse);
  cible.searchParams.set('schema', schema);
  const url = cible.toString();
  const prisma = new PrismaClient({ datasources: { db: { url } } });

  await prisma.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  const migrations = join(__dirname, '../prisma/migrations');
  for (const nom of readdirSync(migrations).sort()) {
    if (nom.endsWith('.toml')) continue;
    const sql = readFileSync(join(migrations, nom, 'migration.sql'), 'utf8').replace(/^\s*--.*$/gm, '');
    for (const requete of sql.split(';').map((r) => r.trim()).filter(Boolean)) await prisma.$executeRawUnsafe(requete);
  }

  const password = await bcrypt.hash(MOT_DE_PASSE, 4);
  const f1 = await prisma.flotte.create({ data: { nom: 'Flotte 1', code: 'F1' } });
  const f2 = await prisma.flotte.create({ data: { nom: 'Flotte 2', code: 'F2' } });
  const c1 = await prisma.cooperative.create({ data: { nom: 'Coop 1', code: 'C1' } });
  const compte = (nom: string, role: string, extra = {}) =>
    prisma.user.create({ data: { nom, role, email: `${nom}@test.mg`, password, ...extra } });
  const u = {
    superadmin: await compte('superadmin', 'SUPER_ADMIN'),
    admin: await compte('admin', 'ADMIN'),
    support: await compte('support', 'SUPPORT'),
    gerant1: await compte('gerant1', 'GERANT_FLOTTE', { flotteId: f1.id }),
    gerant2: await compte('gerant2', 'GERANT_FLOTTE', { flotteId: f2.id }),
    gerantCoop: await compte('gerantcoop', 'GERANT_COOP', { cooperativeId: c1.id }),
    chauffeur1: await compte('chauffeur1', 'CHAUFFEUR', { flotteId: f1.id, codeAcces: 'BYG-CH001', pin: '1234' }),
    chauffeur2: await compte('chauffeur2', 'CHAUFFEUR', { flotteId: f2.id, codeAcces: 'BYG-CH002', pin: '5678' }),
    livreur: await compte('livreur', 'LIVREUR', { cooperativeId: c1.id, codeAcces: 'BYG-LV001', pin: '4321' }),
  };
  const moto2 = await prisma.moto.create({ data: { immatriculation: 'T2', flotteId: f2.id } });

  // Chargés ici pour que JWT_SECRET soit déjà défini.
  const { AppModule } = await import('../src/app.module');
  const { PrismaService } = await import('../src/prisma/prisma.service');
  const { configureApp } = await import('../src/main');
  const { JwtService } = await import('@nestjs/jwt');
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();
  const app = module.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const base = `http://127.0.0.1:${(app.getHttpServer().address() as any).port}`;

  const appel = async (methode: string, chemin: string, token?: string, corps?: unknown) => {
    const res = await fetch(`${base}/api${chemin}`, {
      method: methode,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
    const texte = await res.text();
    let body: any = texte;
    try { body = JSON.parse(texte); } catch { /* réponse en texte simple */ }
    return { status: res.status, body, texte, headers: res.headers };
  };

  const jwt = module.get(JwtService, { strict: false });
  const jeton = (user: { id: string }) => jwt.sign({ sub: user.id });

  return {
    app, base, prisma, appel, jeton, u, f1, f2, c1, moto2,
    arreter: async () => {
      await app.close();
      await prisma.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
      await prisma.$disconnect();
    },
  };
}
