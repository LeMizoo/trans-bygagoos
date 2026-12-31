import { demarrer } from './setup';

const DEMAIN = new Date(Date.now() + 24 * 3600_000).toISOString();
const CLIENT = { nom: 'Hery', telephone: '034 12 345 67' };
// Plus petite image PNG valide.
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Site public, départs, demandes et atelier', () => {
  let t: Awaited<ReturnType<typeof demarrer>>;
  let gerantAtelier: string;
  beforeAll(async () => {
    t = await demarrer();
    const u = await t.prisma.user.create({ data: { nom: 'atelier', role: 'GERANT_ATELIER', email: 'atelier@test.mg' } });
    gerantAtelier = t.jeton(u);
  }, 60_000);
  afterAll(() => t?.arreter());

  const creerDepart = async (extra = {}) => (await t.appel('POST', '/departs', t.jeton(t.u.gerantCoop), {
    villeDepart: 'Antananarivo', villeArrivee: 'Toamasina', date: DEMAIN, prix: 40000, places: 14, ...extra,
  })).body;

  it("n'affiche que les structures qui l'ont choisi", async () => {
    await creerDepart();
    expect((await t.appel('GET', '/public/transporteurs')).body).toEqual([]);
    expect((await t.appel('GET', '/public/departs')).body).toEqual([]);
    const g = t.jeton(t.u.gerantCoop);
    expect((await t.appel('PUT', `/coops/${t.c1.id}`, g, { visible: true, ville: 'Antananarivo' })).status).toBe(200);
    expect((await t.appel('PUT', `/flottes/${t.f1.id}`, t.jeton(t.u.gerant1), { visible: true })).status).toBe(200);
    expect((await t.appel('PUT', `/flottes/${t.f2.id}`, t.jeton(t.u.gerant1), { visible: true })).status).toBe(404);
    expect((await t.appel('PUT', `/coops/${t.c1.id}`, g, { statut: 'INACTIF' })).status).toBe(403);
    expect((await t.appel('PUT', `/coops/${t.c1.id}`, g, { code: 'AUTRE' })).status).toBe(400);
    const { body, texte } = await t.appel('GET', '/public/transporteurs');
    expect(body.map((x) => [x.code, x.type, x.departs])).toEqual([['F1', 'FLOTTE', 0], ['C1', 'COOPERATIVE', 1]]);
    expect(texte).not.toMatch(/"(users|email|id)"/);
    expect((await t.appel('GET', '/public/departs')).body).toHaveLength(1);
  });

  it('ne vend jamais deux fois la même place', async () => {
    const depart = await creerDepart({ villeArrivee: 'Fianarantsoa' });
    const essais = await Promise.all(Array.from({ length: 6 }, (_, i) =>
      t.appel('POST', `/public/departs/${depart.id}/reservations`, undefined, { nom: `Client ${i}`, telephone: `+26134000000${i}`, places: [3] })));
    expect(essais.map((e) => e.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
    const ligne = (await t.appel('GET', '/public/departs')).body.find((d) => d.id === depart.id);
    expect(ligne.prises).toEqual([3]);
    expect(JSON.stringify(ligne)).not.toMatch(/Client|34000/);
    const invalides = [{ places: [15] }, { places: [0] }, { places: [4, 4] }, { places: [] }, { places: [4, 5, 6, 7, 8, 9] }, { places: [4], telephone: 'abc' }, { places: [4], nom: '  ' }];
    for (const v of invalides) {
      expect([v, (await t.appel('POST', `/public/departs/${depart.id}/reservations`, undefined, { ...CLIENT, ...v })).status]).toEqual([v, 400]);
    }
  });

  it('suit et annule une réservation avec le bon téléphone', async () => {
    const depart = await creerDepart({ villeArrivee: 'Mahajanga' });
    const url = `/public/departs/${depart.id}/reservations`;
    const { body: r } = await t.appel('POST', url, undefined, { ...CLIENT, places: [1, 2, 3, 4] });
    expect(r.code).toMatch(/^R-[2-9A-Z]{8}$/);
    expect((await t.appel('POST', url, undefined, { ...CLIENT, telephone: '+261341234567', places: [5, 6] })).status).toBe(400);
    const suivi = await t.appel('GET', `/public/suivi/${r.code.toLowerCase()}`);
    expect(suivi.body).toMatchObject({ nature: 'RESERVATION', statut: 'EN_ATTENTE', prix: 160000, annulable: true });
    expect(suivi.texte).not.toMatch(/Hery|345 67/);
    expect((await t.appel('POST', `/public/suivi/${r.code}/annuler`, undefined, { telephone: '0330000000' })).status).toBe(403);
    expect((await t.appel('POST', `/public/suivi/${r.code}/annuler`, undefined, { telephone: '+261 34 12 345 67' })).body.statut).toBe('ANNULEE');
    // Les places libérées peuvent être revendues ; l'ancienne réservation ne peut alors plus être rétablie.
    expect((await t.appel('POST', url, undefined, { nom: 'Autre', telephone: '0321111111', places: [1] })).status).toBe(201);
    const g = t.jeton(t.u.gerantCoop);
    const lignes = (await t.appel('GET', '/departs', g)).body.find((d) => d.id === depart.id).reservations;
    const annulee = lignes.find((x) => x.code === r.code), active = lignes.find((x) => x.code !== r.code);
    expect((await t.appel('PUT', `/departs/reservations/${annulee.id}`, g, { statut: 'CONFIRMEE' })).status).toBe(409);
    expect((await t.appel('PUT', `/departs/reservations/${active.id}`, g, { statut: 'CONFIRMEE' })).body.statut).toBe('CONFIRMEE');
    expect((await t.appel('PUT', `/departs/${depart.id}`, g, { statut: 'ANNULE' })).body.reservations.every((x) => x.statut === 'ANNULEE')).toBe(true);
    expect((await t.appel('POST', url, undefined, { ...CLIENT, places: [9] })).status).toBe(404);
    expect((await t.appel('GET', '/public/suivi/R-AAAAAAAA')).status).toBe(404);
  });

  it('réserve la gestion des départs à la coopérative concernée', async () => {
    const depart = await creerDepart();
    const c2 = await t.prisma.cooperative.create({ data: { nom: 'Coop 2', code: 'C2' } });
    const autre = t.jeton(await t.prisma.user.create({ data: { nom: 'g', role: 'GERANT_COOP', email: 'g2@test.mg', cooperativeId: c2.id } }));
    expect((await t.appel('GET', '/departs', autre)).body).toEqual([]);
    expect((await t.appel('PUT', `/departs/${depart.id}`, autre, { prix: 1 })).status).toBe(404);
    expect((await t.appel('GET', '/departs', t.jeton(t.u.gerant1))).status).toBe(403);
    expect((await t.appel('POST', '/departs', t.jeton(t.u.support), {})).status).toBe(403);
    expect((await t.appel('GET', '/departs')).status).toBe(401);
  });

  it('mène une demande du client au chauffeur, puis dans les recettes', async () => {
    const envoi = await t.appel('POST', '/public/demandes', undefined, { ...CLIENT, type: 'TAXI', depart: 'Analakely', arrivee: 'Ivato', transporteur: 'f1' });
    expect(envoi.status).toBe(201);
    const g = t.jeton(t.u.gerant1), c = t.jeton(t.u.chauffeur1);
    expect((await t.appel('GET', '/notifications', g)).body[0].titre).toBe('Nouvelle demande');
    expect((await t.appel('GET', '/demandes', t.jeton(t.u.gerant2))).body).toEqual([]);
    const [d] = (await t.appel('GET', '/demandes', g)).body;
    expect((await t.appel('PUT', `/demandes/${d.id}`, g, { chauffeurId: t.u.chauffeur2.id })).status).toBe(400);
    expect((await t.appel('GET', '/demandes', c)).body).toEqual([]);
    expect((await t.appel('PUT', `/demandes/${d.id}`, g, { chauffeurId: t.u.chauffeur1.id })).body.statut).toBe('ACCEPTEE');
    expect((await t.appel('PUT', `/demandes/${d.id}`, c, { prix: 1 })).status).toBe(403);
    expect((await t.appel('PUT', `/demandes/${d.id}`, c, { statut: 'TERMINEE' })).status).toBe(400);
    expect((await t.appel('PUT', `/demandes/${d.id}`, g, { prix: 20000 })).status).toBe(200);
    expect((await t.appel('PUT', `/demandes/${d.id}`, c, { statut: 'EN_COURS' })).status).toBe(200);
    expect((await t.appel('POST', `/public/suivi/${d.code}/annuler`, undefined, { telephone: CLIENT.telephone })).status).toBe(400);
    const fins = await Promise.all([1, 2, 3].map(() => t.appel('PUT', `/demandes/${d.id}`, c, { statut: 'TERMINEE' })));
    expect(fins.map((f) => f.status).sort()).toEqual([200, 409, 409]);
    expect((await t.appel('GET', '/courses', c)).body.map((x) => x.prix)).toEqual([20000]);
    expect((await t.appel('GET', `/public/suivi/${d.code}`)).body).toMatchObject({ statut: 'TERMINEE', prix: 20000, transporteur: { nom: 'Flotte 1' } });
  });

  it("laisse l'équipe orienter une demande sans transporteur", async () => {
    const { code } = (await t.appel('POST', '/public/demandes', undefined, { ...CLIENT, type: 'COLIS', depart: 'Tana', arrivee: 'Antsirabe' })).body;
    const g = t.jeton(t.u.gerantCoop), admin = t.jeton(t.u.admin);
    expect((await t.appel('GET', '/demandes', g)).body).toEqual([]);
    const d = (await t.appel('GET', '/demandes', admin)).body.find((x) => x.code === code);
    expect((await t.appel('PUT', `/demandes/${d.id}`, admin, { transporteur: 'C1' })).body.cooperative.code).toBe('C1');
    expect((await t.appel('PUT', `/demandes/${d.id}`, g, { transporteur: 'F1' })).status).toBe(403);
    await t.appel('PUT', `/demandes/${d.id}`, g, { chauffeurId: t.u.livreur.id, prix: 15000 });
    expect((await t.appel('PUT', `/demandes/${d.id}`, t.jeton(t.u.livreur), { statut: 'TERMINEE' })).status).toBe(200);
    expect((await t.appel('GET', '/commandes', g)).body).toMatchObject([{ reference: code, prix: 15000, statut: 'LIVREE' }]);
  });

  it("suit l'entretien des véhicules de sa structure", async () => {
    const moto = await t.prisma.moto.create({ data: { immatriculation: 'T1', flotteId: t.f1.id } });
    const g = t.jeton(t.u.gerant1);
    const corps = { type: 'ASSURANCE', date: '2026-12-01', echeance: '2027-12-01', cout: 90000 };
    expect((await t.appel('POST', '/entretiens', g, { ...corps, motoId: t.moto2.id })).status).toBe(400);
    expect((await t.appel('POST', '/entretiens', g, corps)).status).toBe(400);
    const { body: e } = await t.appel('POST', '/entretiens', g, { ...corps, motoId: moto.id });
    expect((await t.appel('GET', '/entretiens', t.jeton(t.u.gerant2))).body).toEqual([]);
    expect((await t.appel('DELETE', `/entretiens/${e.id}`, t.jeton(t.u.gerant2))).status).toBe(404);
    expect((await t.appel('DELETE', `/entretiens/${e.id}`, g)).status).toBe(200);
  });

  it("gère une commande de l'atelier du devis au paiement", async () => {
    const a = gerantAtelier;
    const { body: client } = await t.appel('POST', '/atelier/clients', a, { nom: 'Association Vola', telephone: '' });
    expect(client.telephone).toBeNull();
    const { body: cmd } = await t.appel('POST', '/atelier/commandes', a, {
      clientId: client.id, titre: 'Polos', remise: 10000, articles: [{ designation: 'Polo brodé', quantite: 10, prixUnitaire: 25000 }],
    });
    expect(cmd).toMatchObject({ total: 240000, paye: 0, reste: 240000, statut: 'DEVIS' });
    expect((await t.appel('POST', `/atelier/commandes/${cmd.id}/etapes`, a, { statut: 'PRODUCTION' })).body.etapes).toHaveLength(2);
    const paiements = await Promise.all([1, 2].map(() => t.appel('POST', `/atelier/commandes/${cmd.id}/paiements`, a, { montant: 200000, mode: 'MVOLA' })));
    expect(paiements.map((p) => p.status).sort()).toEqual([201, 400]);
    expect((await t.appel('GET', '/atelier/resume', a)).body).toMatchObject({ clients: 1, enCours: 1, encaisseMois: 200000, resteAPayer: 40000 });
    expect((await t.appel('DELETE', `/atelier/clients/${client.id}`, a)).status).toBe(409);
    const suivi = await t.appel('GET', `/public/suivi/${cmd.code}`);
    expect(suivi.body).toMatchObject({ nature: 'ATELIER', statut: 'PRODUCTION' });
    expect(suivi.texte).not.toMatch(/Vola|200000|240000/);
  });

  it("cloisonne l'atelier et le reste de la plateforme", async () => {
    for (const r of ['resume', 'clients', 'commandes', 'realisations']) {
      expect((await t.appel('GET', `/atelier/${r}`)).status).toBe(401);
      expect((await t.appel('GET', `/atelier/${r}`, t.jeton(t.u.gerant1))).status).toBe(403);
      expect((await t.appel('GET', `/atelier/${r}`, t.jeton(t.u.support))).status).toBe(200);
    }
    for (const r of ['courses', 'demandes', 'departs', 'utilisateurs', 'flottes', 'versements', 'entretiens']) {
      const res = await t.appel('GET', `/${r}`, gerantAtelier);
      expect([r, res.status === 403 || res.texte === '[]']).toEqual([r, true]);
    }
    expect((await t.appel('POST', '/atelier/clients', t.jeton(t.u.support), { nom: 'x' })).status).toBe(403);
  });

  it('publie les réalisations et refuse un faux fichier image', async () => {
    const initiales = (await t.appel('GET', '/public/realisations')).body;
    expect(initiales).toHaveLength(9);
    const faux = Buffer.from('<script>alert(1)</script>').toString('base64');
    expect((await t.appel('POST', '/atelier/realisations', gerantAtelier, { titre: 'x', photo: faux })).status).toBe(400);
    const { body: r } = await t.appel('POST', '/atelier/realisations', gerantAtelier, { titre: 'Maillot', photo: `data:image/png;base64,${PNG}` });
    const image = await t.appel('GET', `/public/realisations/${r.id}/photo`);
    expect([image.status, image.headers.get('content-type')]).toEqual([200, 'image/png']);
    await t.appel('PUT', `/atelier/realisations/${r.id}`, gerantAtelier, { publiee: false });
    expect((await t.appel('GET', '/public/realisations')).body).toHaveLength(9);
  });

  it('transmet les messages aux bonnes personnes', async () => {
    const message = { ...CLIENT, message: 'Bonjour' };
    expect((await t.appel('POST', '/public/messages', undefined, { ...message, type: 'CONTACT' })).status).toBe(201);
    expect((await t.appel('POST', '/public/messages', undefined, { ...message, type: 'DEVIS' })).status).toBe(201);
    expect((await t.appel('GET', '/messages', gerantAtelier)).body.map((m) => m.type)).toEqual(['DEVIS']);
    const tous = (await t.appel('GET', '/messages', t.jeton(t.u.admin))).body;
    expect(tous).toHaveLength(2);
    const contact = tous.find((m) => m.type === 'CONTACT');
    expect((await t.appel('PUT', `/messages/${contact.id}`, gerantAtelier, { statut: 'TRAITE' })).status).toBe(404);
    expect((await t.appel('GET', '/messages', t.jeton(t.u.gerant1))).status).toBe(403);
  });

  it('freine les envois répétés depuis un même téléphone', async () => {
    const envoyer = () => t.appel('POST', '/public/messages', undefined, { type: 'CONTACT', nom: 'Robot', telephone: '0349999999', message: 'x' });
    const statuts: number[] = [];
    for (let i = 0; i < 9; i++) statuts.push((await envoyer()).status);
    expect(statuts.slice(0, 8).every((s) => s === 201)).toBe(true);
    expect(statuts[8]).toBe(429);
  });
});
