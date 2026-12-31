import { creerPremierAdmin } from '../src/config/premier-admin';

describe('Premier administrateur', () => {
  const initial = { ...process.env };
  afterEach(() => { process.env = { ...initial }; });
  const base = (comptes: number) => ({ user: { count: jest.fn().mockResolvedValue(comptes), create: jest.fn() } }) as any;

  it('est créé sur une base vide, avec un mot de passe haché', async () => {
    Object.assign(process.env, { ADMIN_EMAIL: 'Chef@Exemple.mg', ADMIN_PASSWORD: 'un-mot-de-passe-long' });
    const prisma = base(0);
    expect(await creerPremierAdmin(prisma)).toBe(true);
    const { data } = prisma.user.create.mock.calls[0][0];
    expect(data).toMatchObject({ email: 'chef@exemple.mg', role: 'SUPER_ADMIN' });
    expect(data.password).toMatch(/^\$2/);
  });

  it('n\'est pas créé si la base contient des comptes ou si le mot de passe est trop court', async () => {
    Object.assign(process.env, { ADMIN_EMAIL: 'chef@exemple.mg', ADMIN_PASSWORD: 'court' });
    const vide = base(0), remplie = base(3);
    expect(await creerPremierAdmin(vide)).toBe(false);
    process.env.ADMIN_PASSWORD = 'un-mot-de-passe-long';
    expect(await creerPremierAdmin(remplie)).toBe(false);
    expect(vide.user.create).not.toHaveBeenCalled();
    expect(remplie.user.create).not.toHaveBeenCalled();
  });
});
