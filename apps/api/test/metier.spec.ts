import { demarrer, MOT_DE_PASSE } from './setup';

describe('Parcours métier', () => {
  let t: Awaited<ReturnType<typeof demarrer>>;
  beforeAll(async () => { t = await demarrer(); }, 60_000);
  afterAll(() => t?.arreter());

  it('connecte un gérant et renvoie sa flotte', async () => {
    const res = await t.appel('POST', '/auth/login', undefined, { email: 'GERANT1@test.mg', password: MOT_DE_PASSE });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ flotteId: t.f1.id, flotte: { nom: 'Flotte 1' } });
    expect((await t.appel('POST', '/auth/login', undefined, { email: 'gerant1@test.mg', password: 'faux' })).status).toBe(401);
  });

  it('calcule le prix côté serveur et met à jour le tableau de bord', async () => {
    const c = t.jeton(t.u.chauffeur1);
    const res = await t.appel('POST', '/courses', c, { type: 'NORMALE', distance: 10, prix: 1 });
    expect(res.status).toBe(201);
    expect(res.body.prix).toBe(7000);
    expect((await t.appel('POST', '/courses', c, { type: 'LOCATION_JOURNALIERE' })).body.prix).toBe(15000);
    expect((await t.appel('POST', '/courses', c, { type: 'FORFAIT' })).status).toBe(400);
    expect((await t.appel('POST', '/courses', c, { type: 'FORFAIT', prix: -5 })).status).toBe(400);
    expect((await t.appel('POST', '/courses', c, { type: 'NORMALE', distance: 1, motoId: t.moto2.id })).status).toBe(400);
    const dash = (await t.appel('GET', `/chauffeurs/${t.u.chauffeur1.id}/dashboard`, c)).body;
    // Commission de 15 % sur 7 000 Ar, la location en est exonérée.
    expect(dash.aujourdhui).toEqual({ count: 2, prix: 22000, commission: 1050, gainNet: 20950 });
    expect((await t.appel('GET', '/courses/today', t.jeton(t.u.gerant1))).body).toHaveLength(2);
  });

  it('traite un versement une seule fois et prévient le chauffeur', async () => {
    const c = t.jeton(t.u.chauffeur1), g = t.jeton(t.u.gerant1);
    const { body: v } = await t.appel('POST', '/versements', c, { montant: 5000 });
    expect(v.statut).toBe('EN_ATTENTE');
    expect((await t.appel('PUT', `/versements/${v.id}`, c, { statut: 'VALIDE' })).status).toBe(403);
    expect((await t.appel('PUT', `/versements/${v.id}`, t.jeton(t.u.gerant2), { statut: 'VALIDE' })).status).toBe(404);
    expect((await t.appel('PUT', `/versements/${v.id}`, g, { statut: 'VALIDE' })).body.statut).toBe('VALIDE');
    expect((await t.appel('PUT', `/versements/${v.id}`, g, { statut: 'REFUSE' })).status).toBe(409);
    expect((await t.appel('GET', '/notifications', c)).body[0].titre).toBe('Versement accepté');
    expect((await t.appel('GET', `/chauffeurs/${t.u.chauffeur1.id}/dashboard`, c)).body.totalVerse).toBe(5000);
  });

  it('enregistre une dépense saisie dans un formulaire', async () => {
    const g = t.jeton(t.u.gerant1);
    const res = await t.appel('POST', '/depenses', g, { type: 'CARBURANT', montant: '25000', description: '', date: '2026-07-01' });
    expect(res.status).toBe(201);
    expect(res.body.montant).toBe(25000);
    expect((await t.appel('POST', '/depenses', g, { type: 'X', montant: 'abc' })).status).toBe(400);
    expect((await t.appel('DELETE', `/depenses/${res.body.id}`, g)).status).toBe(200);
  });

  it('pointe entrée puis sortie', async () => {
    const c = t.jeton(t.u.chauffeur1);
    expect((await t.appel('POST', '/pointages/sortie', c, {})).status).toBe(400);
    expect((await t.appel('POST', '/pointages/entree', c, {})).status).toBe(201);
    expect((await t.appel('POST', '/pointages/entree', c, {})).status).toBe(400);
    expect((await t.appel('GET', '/pointages/presence', t.jeton(t.u.gerant1))).body).toMatchObject({ presents: 1, absents: 0 });
    expect((await t.appel('GET', '/pointages/stats', c)).body.estPresent).toBe(true);
    expect((await t.appel('POST', '/pointages/sortie', c, {})).status).toBe(201);
  });

  it('gère une commande et le statut par le livreur', async () => {
    const g = t.jeton(t.u.gerantCoop), l = t.jeton(t.u.livreur);
    const { body: cmd, status } = await t.appel('POST', '/commandes', g, { prix: 8000, userId: t.u.livreur.id, description: 'Colis' });
    expect(status).toBe(201);
    expect(cmd.reference).toMatch(/^CMD-/);
    expect((await t.appel('PUT', `/commandes/${cmd.id}`, l, { prix: 1 })).status).toBe(403);
    expect((await t.appel('PUT', `/commandes/${cmd.id}/statut`, l, { statut: 'LIVREE' })).body.statut).toBe('LIVREE');
    expect((await t.appel('GET', `/chauffeurs/${t.u.livreur.id}/dashboard`, l)).body.aujourdhui.prix).toBe(8000);
    expect((await t.appel('POST', '/commandes', g, { prix: 1, userId: t.u.chauffeur1.id })).status).toBe(400);
  });

  it('conserve les paramètres en base', async () => {
    const a = t.jeton(t.u.admin);
    const plans = [{ nom: 'Basic', prix: 1, vehiculesMax: 1, chauffeursMax: 1, actif: true }];
    expect((await t.appel('PUT', '/parametres', a, { plansFlotte: plans, reductionAnnuelleFlotte: 7 })).status).toBe(200);
    expect((await t.appel('GET', '/parametres', a)).body).toMatchObject({ plansFlotte: plans, prixBaseKm: 2000 });
    expect(await t.prisma.parametre.count()).toBe(1);
    expect((await t.appel('PUT', '/parametres', a, { inconnu: 1 })).status).toBe(400);
  });

  it('crée un chauffeur avec ses codes, utilisables aussitôt', async () => {
    const a = t.jeton(t.u.admin);
    const { body } = await t.appel('POST', '/utilisateurs', a, { nom: 'Nouveau', role: 'CHAUFFEUR', flotteId: t.f1.id });
    expect(body.pin).toMatch(/^\d{4}$/);
    expect((await t.appel('POST', '/auth/chauffeur/login', undefined, { codeAcces: body.codeAcces, pin: body.pin })).status).toBe(200);
    // Un compte lié à un historique ne se supprime pas en silence.
    expect((await t.appel('DELETE', `/utilisateurs/${body.id}`, a)).status).toBe(409);
  });

  it("suit une demande d'assistance jusqu'à sa résolution", async () => {
    const c = t.jeton(t.u.chauffeur1), s = t.jeton(t.u.support);
    const { body: ticket } = await t.appel('POST', '/assistance', c, { type: 'PANNE', message: 'Moteur en panne à Analakely' });
    expect((await t.appel('GET', `/assistance/${ticket.id}`, t.jeton(t.u.chauffeur2))).status).toBe(404);
    expect((await t.appel('PUT', `/assistance/${ticket.id}/respond`, s, { reponse: 'Un dépanneur arrive.' })).body.statut).toBe('RESOLU');
    expect((await t.appel('GET', '/assistance/stats', s)).body.traite).toBe(1);
  });

  it('sert les écrans de l\'administration', async () => {
    const s = t.jeton(t.u.support);
    for (const r of ['rapports/dashboard', 'rapports/monthly', 'logs?page=1&pageSize=5', 'logs/recent?limit=10', 'logs/stats', 'logs/logins', 'pointages/today', 'pointages/presence', 'courses/stats', 'abonnements?type=COOP', 'vehicules', 'livreurs/disponibles']) {
      expect([r, (await t.appel('GET', `/${r}`, s)).status]).toEqual([r, 200]);
    }
    expect((await t.appel('GET', '/courses/stats?startDate=nimporte', s)).status).toBe(400);
  });

  it('laisse le livreur avancer sa livraison sans pouvoir l\'annuler ni la rouvrir', async () => {
    const l = t.jeton(t.u.livreur);
    const { body: cmd } = await t.appel('POST', '/commandes', t.jeton(t.u.gerantCoop), { prix: 8000, userId: t.u.livreur.id });
    const statut = async (s: string) => (await t.appel('PUT', `/commandes/${cmd.id}/statut`, l, { statut: s })).status;
    expect(await statut('ANNULEE')).toBe(403);
    expect(await statut('EN_COURS')).toBe(200);
    expect(await statut('LIVREE')).toBe(200);
    expect(await statut('EN_COURS')).toBe(403);
    // Deux livraisons à 8 000 Ar (dont celle d'un test précédent) : commission de 15 %, comme pour les flottes.
    expect((await t.appel('GET', `/chauffeurs/${t.u.livreur.id}/dashboard`, l)).body.aujourdhui).toEqual({ count: 2, prix: 16000, commission: 2400, gainNet: 13600 });
  });

  it('réserve la création de flottes et coopératives aux administrateurs', async () => {
    const corps = { nom: 'Flotte Nouvelle', code: 'FLT-NEW' };
    expect((await t.appel('POST', '/flottes', t.jeton(t.u.gerant1), corps)).status).toBe(403);
    expect((await t.appel('POST', '/coops', t.jeton(t.u.support), corps)).status).toBe(403);
    expect((await t.appel('POST', '/flottes', t.jeton(t.u.admin), corps)).status).toBe(201);
    expect((await t.appel('POST', '/flottes', t.jeton(t.u.admin), corps)).status).toBe(409);
    expect((await t.appel('POST', '/coops', t.jeton(t.u.admin), corps)).status).toBe(201);
  });
});
