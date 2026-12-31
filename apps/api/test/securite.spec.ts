import { JwtService } from '@nestjs/jwt';
import { io } from 'socket.io-client';
import { demarrer, MOT_DE_PASSE } from './setup';

describe('Sécurité', () => {
  let t: Awaited<ReturnType<typeof demarrer>>;
  beforeAll(async () => { t = await demarrer(); }, 60_000);
  afterAll(() => t?.arreter());

  it('refuse toute route métier sans connexion', async () => {
    const routes = [
      'utilisateurs', 'flottes', 'coops', 'livreurs', 'vehicules', 'commandes', 'courses', 'depenses', 'versements',
      'abonnements', 'parametres', 'rapports/dashboard', 'logs', 'notifications', 'pointages', 'assistance', 'auth/me',
      `chauffeurs/${t.u.chauffeur1.id}/dashboard`,
    ];
    for (const r of routes) expect([r, (await t.appel('GET', `/${r}`)).status]).toEqual([r, 401]);
    expect((await t.appel('POST', '/utilisateurs', undefined, { nom: 'x', role: 'SUPER_ADMIN' })).status).toBe(401);
    expect((await t.appel('DELETE', `/utilisateurs/${t.u.livreur.id}`)).status).toBe(401);
    expect((await t.appel('GET', '/health')).status).toBe(200);
  });

  it("refuse un jeton forgé avec l'ancien secret public", async () => {
    const faux = new JwtService({ secret: 'secret123' }).sign({ sub: t.u.superadmin.id, role: 'SUPER_ADMIN' });
    expect((await t.appel('GET', '/utilisateurs', faux)).status).toBe(401);
  });

  it("ne permet pas de s'inscrire comme administrateur", async () => {
    const base = { email: 'Nouveau@test.mg', password: 'motdepasse', nom: 'Nouveau' };
    expect((await t.appel('POST', '/auth/register', undefined, { ...base, activite: 'flotte', role: 'SUPER_ADMIN' })).status).toBe(400);
    const res = await t.appel('POST', '/auth/register', undefined, { ...base, activite: 'flotte' });
    expect(res.status).toBe(201);
    expect(res.texte).not.toContain('$2');
    expect(await t.prisma.user.findUnique({ where: { email: 'nouveau@test.mg' } })).toMatchObject({ role: 'GERANT_FLOTTE', statut: 'EN_ATTENTE' });
    expect((await t.appel('POST', '/auth/login', undefined, { email: base.email, password: base.password })).status).toBe(403);
    expect((await t.appel('POST', '/auth/register', undefined, { ...base, activite: 'coop' })).status).toBe(409);
  });

  it('ne renvoie jamais mot de passe ni PIN', async () => {
    const admin = t.jeton(t.u.superadmin);
    await t.prisma.depense.create({ data: { type: 'X', montant: 1, date: new Date(), userId: t.u.chauffeur1.id } });
    await t.prisma.commande.create({ data: { reference: 'R1', prix: 1, userId: t.u.livreur.id } });
    for (const r of ['utilisateurs', 'flottes', 'coops', 'livreurs', 'depenses', 'commandes', 'auth/me']) {
      const res = await t.appel('GET', `/${r}`, admin);
      expect(res.status).toBe(200);
      expect(res.texte).not.toMatch(/"(password|pin)"/);
    }
  });

  it('cloisonne les flottes entre elles', async () => {
    const g1 = t.jeton(t.u.gerant1);
    await t.prisma.course.create({ data: { depart: 'A', arrivee: 'B', prix: 10, dateCourse: new Date(), userId: t.u.chauffeur1.id } });
    const autre = await t.prisma.course.create({ data: { depart: 'C', arrivee: 'D', prix: 20, dateCourse: new Date(), userId: t.u.chauffeur2.id } });
    const autreDepense = await t.prisma.depense.create({ data: { type: 'X', montant: 5, date: new Date(), userId: t.u.chauffeur2.id } });

    expect((await t.appel('GET', '/courses', g1)).body.map((c) => c.prix)).toEqual([10]);
    expect((await t.appel('GET', `/courses?userId=${t.u.chauffeur2.id}`, g1)).body).toEqual([]);
    expect((await t.appel('GET', `/courses/${autre.id}`, g1)).status).toBe(404);
    expect((await t.appel('DELETE', `/depenses/${autreDepense.id}`, g1)).status).toBe(404);
    expect((await t.appel('GET', '/flottes', g1)).body).toHaveLength(1);
    expect((await t.appel('GET', `/flottes/${t.f1.id}`, g1)).status).toBe(200);
    expect((await t.appel('GET', `/flottes/${t.f2.id}`, g1)).status).toBe(404);
    expect((await t.appel('GET', `/chauffeurs/${t.u.chauffeur2.id}/dashboard`, g1)).status).toBe(404);
    expect((await t.appel('POST', `/auth/generate-codes/${t.u.chauffeur2.id}`, g1)).status).toBe(404);
  });

  it('un gérant sans structure ne voit rien', async () => {
    const orphelin = await t.prisma.user.create({ data: { nom: 'o', role: 'GERANT_COOP', email: 'o@test.mg' } });
    const j = t.jeton(orphelin);
    for (const r of ['commandes', 'vehicules', 'livreurs', 'coops', 'depenses']) expect((await t.appel('GET', `/${r}`, j)).body).toEqual([]);
  });

  it('réserve les actions sensibles aux bons rôles', async () => {
    const chauffeur = t.jeton(t.u.chauffeur1), gerant = t.jeton(t.u.gerant1), support = t.jeton(t.u.support), admin = t.jeton(t.u.admin);
    expect((await t.appel('GET', '/utilisateurs', chauffeur)).status).toBe(403);
    expect((await t.appel('GET', '/utilisateurs', gerant)).status).toBe(403);
    expect((await t.appel('GET', '/logs', chauffeur)).status).toBe(403);
    expect((await t.appel('PUT', '/parametres', gerant, { prixBaseKm: 1 })).status).toBe(403);
    expect((await t.appel('POST', '/notifications/broadcast', chauffeur, { titre: 'a', message: 'b', type: 'INFO', role: 'CHAUFFEUR' })).status).toBe(403);
    expect((await t.appel('DELETE', `/utilisateurs/${t.u.livreur.id}`, support)).status).toBe(403);
    // Pas d'auto-promotion.
    expect((await t.appel('POST', '/utilisateurs', admin, { nom: 'x', email: 'x@test.mg', password: MOT_DE_PASSE, role: 'SUPER_ADMIN' })).status).toBe(403);
    expect((await t.appel('PUT', `/utilisateurs/${t.u.admin.id}`, admin, { role: 'SUPER_ADMIN' })).status).toBe(403);
    expect((await t.appel('PUT', `/utilisateurs/${t.u.superadmin.id}`, admin, { password: 'nouveau-mdp' })).status).toBe(403);
    expect((await t.appel('DELETE', `/utilisateurs/${t.u.superadmin.id}`, t.jeton(t.u.superadmin))).status).toBe(403);
  });

  it('une diffusion de gérant reste dans sa flotte', async () => {
    const res = await t.appel('POST', '/notifications/broadcast', t.jeton(t.u.gerant1), { titre: 'a', message: 'b', type: 'INFO', role: 'CHAUFFEUR' });
    expect(res.body.count).toBe(1);
    expect((await t.appel('GET', '/notifications', t.jeton(t.u.chauffeur2))).body).toEqual([]);
  });

  it('coupe immédiatement les droits d\'un compte désactivé', async () => {
    const user = await t.prisma.user.create({ data: { nom: 'z', role: 'SUPPORT', email: 'z@test.mg' } });
    const j = t.jeton(user);
    expect((await t.appel('GET', '/auth/me', j)).status).toBe(200);
    await t.prisma.user.update({ where: { id: user.id }, data: { statut: 'INACTIF' } });
    expect((await t.appel('GET', '/auth/me', j)).status).toBe(401);
  });

  it('chiffre les anciens PIN à la connexion et sépare chauffeurs et livreurs', async () => {
    const corps = { codeAcces: 'BYG-CH001', pin: '1234' };
    expect((await t.appel('POST', '/auth/livreur/login', undefined, corps)).status).toBe(401);
    for (let i = 0; i < 2; i++) {
      const res = await t.appel('POST', '/auth/chauffeur/login', undefined, corps);
      expect(res.status).toBe(200);
      expect(res.body.access_token).toBeTruthy();
      expect(res.texte).not.toMatch(/"(password|pin)"/);
    }
    expect((await t.prisma.user.findUnique({ where: { id: t.u.chauffeur1.id } })).pin).toMatch(/^\$2/);
  });

  it('bloque les essais répétés, même simultanés', async () => {
    const essais = await Promise.all(
      Array.from({ length: 20 }, (_, i) => t.appel('POST', '/auth/chauffeur/login', undefined, { codeAcces: 'BYG-CH002', pin: String(1000 + i) })),
    );
    expect(essais.filter((r) => r.status === 429).length).toBe(12);
    expect((await t.appel('POST', '/auth/chauffeur/login', undefined, { codeAcces: 'BYG-CH002', pin: '5678' })).status).toBe(429);
  });

  it('envoie les en-têtes de protection', async () => {
    const { headers } = await t.appel('GET', '/health');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('x-powered-by')).toBeNull();
  });

  it('exige un jeton pour le temps réel et isole les livreurs', async () => {
    const connexion = (token?: string) => io(`${t.base}/livraisons`, { transports: ['websocket'], auth: { token }, reconnection: false, forceNew: true });
    const anonyme = connexion();
    expect(await new Promise((r) => anonyme.on('disconnect', () => r('coupé')))).toBe('coupé');

    const livreur = connexion(t.jeton(t.u.livreur));
    await new Promise<void>((r) => livreur.on('connect', () => r()));
    await new Promise((r) => setTimeout(r, 300));
    const { SocketGateway } = await import('../src/socket/socket.gateway');
    const gateway = t.app.get(SocketGateway, { strict: false });
    const recus: string[] = [];
    livreur.on('commande:new', (c) => recus.push(c.id));
    gateway.notifierCommande('commande:new', { id: 'autre', userId: 'autre' } as any);
    gateway.notifierCommande('commande:new', { id: 'mienne', userId: t.u.livreur.id } as any);
    await new Promise((r) => setTimeout(r, 300));
    livreur.close();
    expect(recus).toEqual(['mienne']);
  });
});

describe('Secret JWT', () => {
  const { getJwtSecret } = require('../src/config/env');
  const initial = process.env.JWT_SECRET;
  afterEach(() => { process.env.JWT_SECRET = initial; });

  it.each([undefined, '', 'secret123'])('refuse de démarrer avec %p', (valeur) => {
    if (valeur === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = valeur;
    expect(() => getJwtSecret()).toThrow('JWT_SECRET');
  });
});
