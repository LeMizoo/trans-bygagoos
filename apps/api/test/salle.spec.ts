import { demarrer, MOT_DE_PASSE } from './setup';

const HEURE = 3600_000;

describe('Salle et stock du restaurant', () => {
  let t: Awaited<ReturnType<typeof demarrer>>;
  let cda: any, autre: any, gerant: string, admin: string;
  const date = new Date(Date.now() + 26 * HEURE);
  const CLIENT = { nom: 'Rakoto', telephone: '032 12 345 67', date: date.toISOString(), personnes: 4 };
  const g = (methode: string, fin: string, corps?: unknown, jeton = gerant) => t.appel(methode, `/restaurants/${cda.id}${fin}`, jeton, corps);
  const enLigne = (corps = {}, code = 'cda') => t.appel('POST', `/public/restaurants/${code}/reservations`, undefined, { ...CLIENT, ...corps });

  beforeAll(async () => {
    t = await demarrer();
    admin = t.jeton(t.u.admin);
    cda = (await t.appel('GET', '/restaurants', admin)).body.find((r) => r.code === 'CDA');
    autre = (await t.appel('POST', '/restaurants', admin, { nom: 'Autre', code: 'AUTRE', visible: true })).body;
    await t.appel('POST', '/utilisateurs', admin, { nom: 'cda', email: 'cda@test.mg', password: MOT_DE_PASSE, role: 'GERANT_RESTAURANT', restaurantId: cda.id });
    gerant = (await t.appel('POST', '/auth/login', undefined, { email: 'cda@test.mg', password: MOT_DE_PASSE })).body.token;
  }, 60_000);
  afterAll(() => t?.arreter());

  it('livre ByGagoos CDA avec sa carte, masqué', async () => {
    expect(cda).toMatchObject({ nom: 'ByGagoos CDA', visible: false, reservations: true });
    expect((await g('GET', '/plats')).body).toHaveLength(14);
    expect((await enLigne()).status).toBe(404);
    expect((await g('PUT', '', { visible: true })).status).toBe(200);
    expect((await t.appel('GET', '/public/restaurants')).body.find((r) => r.code === 'CDA')).toMatchObject({ reservations: true, image: '/assets/site/cda.webp' });
  });

  it('reçoit, place et suit une réservation', async () => {
    const refus: [object, number][] = [
      [{ telephone: 'abc' }, 400], [{ personnes: 0 }, 400], [{ personnes: 51 }, 400], [{ personnes: 2.5 }, 400], [{ date: 'demain' }, 400],
      [{ date: new Date(Date.now() + 60_000).toISOString() }, 400], [{ date: new Date(Date.now() + 100 * 24 * HEURE).toISOString() }, 400], [{ statut: 'CONFIRMEE' }, 400],
    ];
    for (const [corps, statut] of refus) expect([corps, (await enLigne(corps)).status]).toEqual([corps, statut]);
    expect((await enLigne({}, 'AUTRE')).status).toBe(409);
    const { code } = (await enLigne()).body;
    expect(code).toMatch(/^T-[2-9A-Z]{8}$/);
    const suivi = await t.appel('GET', `/public/suivi/${code}`);
    expect(suivi.body).toMatchObject({ nature: 'TABLE', statut: 'EN_ATTENTE', personnes: 4, annulable: true });
    expect(suivi.texte).not.toMatch(/Rakoto|345 67/);
    expect((await t.appel('GET', '/notifications', gerant)).body.some((n) => n.titre === 'Table demandée')).toBe(true);

    const table = async (nom, places) => (await g('POST', '/tables', { nom, places, zone: 'Salle' })).body;
    const [t2, t4] = [await table('T2', 2), await table('T4', 4)];
    expect((await g('POST', '/tables', { nom: 'T4', places: 4 })).status).toBe(409);
    const r = (await g('GET', '/reservations')).body.find((x) => x.code === code);
    expect((await g('PUT', `/reservations/${r.id}`, { tableId: t2.id })).status).toBe(409);
    expect((await g('PUT', `/reservations/${r.id}`, { statut: 'CONFIRMEE', tableId: t4.id })).body).toMatchObject({ statut: 'CONFIRMEE', table: { nom: 'T4' } });

    // Deux réservations proches se disputent la même table : une seule l'obtient.
    const T3 = (await table('T3', 4)).id;
    const deux = await Promise.all([1, 2].map(async (h) => (await g('POST', '/reservations', { ...CLIENT, date: new Date(+date + h * HEURE).toISOString() })).body));
    expect(deux[0].statut).toBe('CONFIRMEE');
    const places = await Promise.all(deux.map((d) => g('PUT', `/reservations/${d.id}`, { tableId: T3 })));
    expect(places.map((p) => p.status).sort()).toEqual([200, 409]);
    expect((await g('PUT', `/reservations/${deux[0].id}`, { tableId: t4.id })).status).toBe(409);
    expect((await g('PUT', `/reservations/${deux[1].id}`, { tableId: t4.id })).status).toBe(200);

    await g('PUT', `/tables/${t4.id}`, { statut: 'OCCUPEE', occupant: 'Passage' });
    expect((await g('PUT', `/reservations/${r.id}`, { statut: 'ARRIVEE' })).status).toBe(409);
    expect((await g('GET', '/reservations')).body.find((x) => x.id === r.id).statut).toBe('CONFIRMEE');
    expect((await g('PUT', `/tables/${t4.id}`, { statut: 'LIBRE' })).body).toMatchObject({ occupant: null, occupeeLe: null });
    expect((await g('PUT', `/reservations/${r.id}`, { statut: 'ARRIVEE' })).status).toBe(200);
    expect((await g('GET', '/tables')).body.find((x) => x.id === t4.id)).toMatchObject({ statut: 'OCCUPEE', occupant: 'Rakoto' });
    expect((await g('PUT', `/reservations/${r.id}`, { statut: 'ANNULEE' })).status).toBe(409);
    expect((await g('DELETE', `/tables/${t4.id}`)).status).toBe(200);
  });

  it("laisse le client annuler avec son téléphone", async () => {
    const { code } = (await enLigne({ telephone: '+261 33 11 222 33' })).body;
    expect((await t.appel('POST', `/public/suivi/${code}/annuler`, undefined, { telephone: '034 00 000 00' })).status).toBe(403);
    expect((await t.appel('POST', `/public/suivi/${code}/annuler`, undefined, { telephone: '033 11 222 33' })).body).toMatchObject({ statut: 'ANNULEE', annulable: false });
    expect((await t.appel('POST', `/public/suivi/${code}/annuler`, undefined, { telephone: '033 11 222 33' })).status).toBe(400);
  });

  it('tient le stock par mouvements, sans passer sous zéro', async () => {
    expect((await g('POST', '/stock', { nom: 'Riz', unite: 'kg', seuil: 5, quantite: 999 })).status).toBe(400);
    const riz = (await g('POST', '/stock', { nom: 'Riz', unite: 'kg', seuil: 5, peremption: '2027-06-30' })).body;
    expect(riz.quantite).toBe(0);
    const bouger = (motif, quantite) => g('POST', `/stock/${riz.id}/mouvements`, { motif, quantite });
    expect((await bouger('ACHAT', 10.3)).body.quantite).toBe(10.3);
    expect((await bouger('ACHAT', -1)).status).toBe(400);
    expect((await bouger('PERTE', 0)).status).toBe(400);
    expect((await bouger('VOL', 1)).status).toBe(400);
    const sorties = await Promise.all([bouger('CONSOMMATION', 6), bouger('CONSOMMATION', 6)]);
    expect(sorties.map((s) => s.status).sort()).toEqual([201, 409]);
    expect((await bouger('INVENTAIRE', 0)).body.quantite).toBe(0);
    const { body } = await g('GET', '/stock/mouvements');
    expect(body.map((m) => [m.motif, m.avant, m.apres])).toEqual([['INVENTAIRE', 4.3, 0], ['CONSOMMATION', 10.3, 4.3], ['ACHAT', 0, 10.3]]);
    expect(body[0]).toMatchObject({ auteur: 'cda', article: { nom: 'Riz' } });
    expect((await t.appel('GET', '/notifications', gerant)).body.filter((n) => n.titre === 'Stock bas')).toHaveLength(1);
    expect((await g('PUT', `/stock/${riz.id}`, { peremption: '' })).body.peremption).toBeNull();
    await g('DELETE', `/stock/${riz.id}`);
    expect((await g('GET', '/stock')).body).toEqual([]);
    expect((await bouger('ACHAT', 1)).status).toBe(404);
  });

  it('cloisonne la salle et le stock', async () => {
    for (const page of ['tables', 'reservations', 'stock', 'stock/mouvements']) {
      expect([page, (await t.appel('GET', `/restaurants/${autre.id}/${page}`, gerant)).status]).toEqual([page, 404]);
      expect([page, (await g('GET', `/${page}`, undefined, t.jeton(t.u.gerant1))).status]).toEqual([page, 403]);
      expect([page, (await g('GET', `/${page}`, undefined, t.jeton(t.u.support))).status]).toEqual([page, 200]);
      expect([page, (await t.appel('GET', `/restaurants/${cda.id}/${page}`)).status]).toEqual([page, 401]);
    }
    expect((await g('POST', '/tables', { nom: 'X', places: 2 }, t.jeton(t.u.support))).status).toBe(403);
    const ailleurs = (await t.appel('POST', `/restaurants/${autre.id}/tables`, admin, { nom: 'T1', places: 4 })).body;
    const r = (await g('POST', '/reservations', CLIENT)).body;
    expect((await g('PUT', `/reservations/${r.id}`, { tableId: ailleurs.id })).status).toBe(404);
    expect((await g('PUT', `/tables/${ailleurs.id}`, { places: 1 })).status).toBe(404);
  });
});
