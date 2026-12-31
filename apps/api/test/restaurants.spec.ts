import { debutDuJour } from '../src/restaurants/restaurants.service';
import { demarrer, MOT_DE_PASSE } from './setup';

const CLIENT = { nom: 'Hery', telephone: '034 12 345 67', mode: 'A_EMPORTER' };

describe('Restaurants de la gare', () => {
  let t: Awaited<ReturnType<typeof demarrer>>;
  let r1: any, r2: any, gerant: string, admin: string, riz: any, cafe: any, cache: any;
  beforeAll(async () => {
    t = await demarrer();
    admin = t.jeton(t.u.admin);
    // ByGagoos CDA, livré par la migration, a ses propres tests.
    await t.prisma.plat.deleteMany();
    await t.prisma.restaurant.deleteMany();
    r1 = (await t.appel('POST', '/restaurants', admin, { nom: 'CDA', code: 'CDA' })).body;
    r2 = (await t.appel('POST', '/restaurants', admin, { nom: 'Autre', code: 'AUTRE', visible: true })).body;
    const cree = await t.appel('POST', '/utilisateurs', admin, { nom: 'resto', email: 'resto@test.mg', password: MOT_DE_PASSE, role: 'GERANT_RESTAURANT', restaurantId: r1.id });
    expect(cree.status).toBe(201);
    gerant = (await t.appel('POST', '/auth/login', undefined, { email: 'resto@test.mg', password: MOT_DE_PASSE })).body.token;
    const plat = async (corps) => (await t.appel('POST', `/restaurants/${r1.id}/plats`, gerant, corps)).body;
    riz = await plat({ nom: 'Riz et brèdes', prix: 6000, categorie: 'Plats' });
    cafe = await plat({ nom: 'Café', prix: 1000 });
    cache = await plat({ nom: 'Épuisé', prix: 100, disponible: false });
  }, 60_000);
  afterAll(() => t?.arreter());

  const enLigne = (corps = {}, code = 'cda') =>
    t.appel('POST', `/public/restaurants/${code}/commandes`, undefined, { ...CLIENT, lignes: [{ platId: riz.id, quantite: 2 }, { platId: cafe.id, quantite: 1 }], ...corps });
  const chemin = (fin = '') => `/restaurants/${r1.id}/commandes${fin}`;

  it("reste invisible tant que le restaurant ne l'a pas choisi", async () => {
    expect((await t.appel('GET', '/public/restaurants')).body.map((r) => r.code)).toEqual(['AUTRE']);
    expect((await enLigne()).status).toBe(404);
    expect((await t.appel('PUT', `/restaurants/${r1.id}`, gerant, { visible: true })).status).toBe(200);
    const { body, texte } = await t.appel('GET', '/public/restaurants');
    expect(body.find((r) => r.code === 'CDA').plats.map((p) => p.nom).sort()).toEqual(['Café', 'Riz et brèdes']);
    expect(texte).not.toMatch(/email|users|telephone":"0/);
  });

  it('calcule le total avec les prix de la carte et numérote sans doublon', async () => {
    const essais = await Promise.all(Array.from({ length: 5 }, (_, i) => enLigne({ telephone: `+26134000000${i}` })));
    expect(essais.map((e) => e.status)).toEqual([201, 201, 201, 201, 201]);
    expect(essais.map((e) => e.body.numero).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(essais[0].body).toMatchObject({ total: 13000 });
    expect(essais[0].body.code).toMatch(/^C-[2-9A-Z]{8}$/);
    const l = [{ platId: riz.id, quantite: 1 }];
    const refus: [object, number][] = [
      [{ telephone: undefined }, 400], [{ telephone: 'abc' }, 400], [{ nom: ' ' }, 400], [{ mode: 'LIVRAISON' }, 400], [{ heure: '25:00' }, 400],
      [{ lignes: [] }, 400], [{ lignes: [{ platId: riz.id, quantite: 0 }] }, 400], [{ lignes: [{ platId: riz.id, quantite: -2 }] }, 400],
      [{ lignes: l, total: 1 }, 400], [{ lignes: [{ ...l[0], prix: 1 }] }, 400], [{ lignes: [{ platId: cache.id, quantite: 1 }] }, 409],
    ];
    for (const [corps, statut] of refus) expect([corps, (await enLigne(corps)).status]).toEqual([corps, statut]);
    expect((await enLigne({}, 'AUTRE')).status).toBe(409);
    expect((await t.appel('GET', '/notifications', gerant)).body.filter((n) => n.titre === 'Nouvelle commande')).toHaveLength(5);
    await t.appel('PUT', `/restaurants/${r1.id}`, gerant, { ouvert: false });
    expect((await enLigne()).status).toBe(409);
    expect((await t.appel('POST', chemin(), gerant, { nom: 'Comptoir', mode: 'SUR_PLACE', lignes: l })).body).toMatchObject({ numero: 6, statut: 'EN_PREPARATION', total: 6000 });
    await t.appel('PUT', `/restaurants/${r1.id}`, gerant, { ouvert: true });
  });

  it('prépare, encaisse et clôt une commande', async () => {
    const { code } = (await enLigne()).body;
    const c = (await t.appel('GET', chemin(), gerant)).body.find((x) => x.code === code);
    const statut = (s) => t.appel('PUT', chemin(`/${c.id}`), gerant, { statut: s });
    const payer = (mode) => t.appel('PUT', chemin(`/${c.id}/paiement`), gerant, { mode });
    await statut('PRETE');
    // Une hausse de prix ne touche pas une commande déjà passée.
    await t.appel('PUT', `/restaurants/${r1.id}/plats/${riz.id}`, gerant, { prix: 7000 });
    expect((await t.appel('GET', `/public/suivi/${code}`)).body).toMatchObject({ nature: 'REPAS', statut: 'PRETE', prix: 13000, paye: false, annulable: false });
    const paiements = await Promise.all([payer('ESPECES'), payer('MVOLA')]);
    expect(paiements.map((p) => p.status).sort()).toEqual([200, 409]);
    expect((await statut('ANNULEE')).status).toBe(409);
    expect((await t.appel('GET', `/restaurants/${r1.id}/resume`, gerant)).body).toMatchObject({ encaisse: 13000 });
    expect((await statut('SERVIE')).body.statut).toBe('SERVIE');
    expect((await statut('PRETE')).status).toBe(409);
    expect((await payer(null)).status).toBe(200);
    expect((await t.appel('GET', `/restaurants/${r1.id}/resume`, gerant)).body.encaisse).toBe(0);
    expect((await t.appel('DELETE', `/restaurants/${r1.id}/plats/${riz.id}`, gerant)).status).toBe(200);
    expect((await t.appel('GET', chemin(), gerant)).body.find((x) => x.id === c.id).lignes.map((l) => l.nom).sort()).toEqual(['Café', 'Riz et brèdes']);
  });

  it('laisse le client annuler avant la préparation, avec son téléphone', async () => {
    const lignes = [{ platId: cafe.id, quantite: 1 }];
    const { code } = (await enLigne({ lignes })).body;
    expect((await t.appel('GET', `/public/suivi/${code}`)).texte).not.toMatch(/Hery|345 67/);
    expect((await t.appel('POST', `/public/suivi/${code}/annuler`, undefined, { telephone: '0330000000' })).status).toBe(403);
    expect((await t.appel('POST', `/public/suivi/${code}/annuler`, undefined, { telephone: '+261341234567' })).body.statut).toBe('ANNULEE');
    const autre = (await enLigne({ lignes })).body.code;
    const c = (await t.appel('GET', chemin(), gerant)).body.find((x) => x.code === autre);
    await t.appel('PUT', chemin(`/${c.id}`), gerant, { statut: 'EN_PREPARATION' });
    expect((await t.appel('POST', `/public/suivi/${autre}/annuler`, undefined, { telephone: '0341234567' })).status).toBe(400);
  });

  it('cloisonne les restaurants et les rôles', async () => {
    expect((await t.appel('GET', '/restaurants', gerant)).body.map((r) => r.id)).toEqual([r1.id]);
    for (const fin of ['/commandes', '/plats', '/resume']) expect((await t.appel('GET', `/restaurants/${r2.id}${fin}`, gerant)).status).toBe(404);
    expect((await t.appel('PUT', `/restaurants/${r2.id}`, gerant, { nom: 'x' })).status).toBe(404);
    expect((await t.appel('PUT', `/restaurants/${r2.id}/plats/${cafe.id}`, admin, { prix: 1 })).status).toBe(404);
    expect((await t.appel('PUT', `/restaurants/${r1.id}`, gerant, { statut: 'INACTIF' })).status).toBe(403);
    expect((await t.appel('POST', '/restaurants', gerant, { nom: 'x', code: 'XX' })).status).toBe(403);
    expect((await t.appel('POST', '/restaurants', admin, { nom: 'x', code: 'CDA' })).status).toBe(409);
    expect((await t.appel('POST', '/restaurants', admin, { code: 'YY' })).status).toBe(400);
    for (const u of [t.u.gerant1, t.u.gerantCoop, t.u.chauffeur1]) expect((await t.appel('GET', '/restaurants', t.jeton(u))).status).toBe(403);
    expect((await t.appel('GET', '/restaurants', t.jeton(t.u.support))).body).toHaveLength(2);
    expect((await t.appel('PUT', `/restaurants/${r1.id}`, t.jeton(t.u.support), { nom: 'x' })).status).toBe(403);
    expect((await t.appel('GET', '/restaurants')).status).toBe(401);
    for (const route of ['/utilisateurs', '/departs', '/atelier/resume', '/demandes']) expect([route, (await t.appel('GET', route, gerant)).status]).toEqual([route, 403]);
  });

  it('commence la journée à minuit, heure de Madagascar', () => {
    expect(debutDuJour(Date.parse('2026-12-31T20:59:00Z')).toISOString()).toBe('2026-12-30T21:00:00.000Z');
    expect(debutDuJour(Date.parse('2026-12-31T21:01:00Z')).toISOString()).toBe('2026-12-31T21:00:00.000Z');
  });
});
