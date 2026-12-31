import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const enProduction = process.env.NODE_ENV === 'production' || !!process.env.RENDER;

async function main() {
  if (enProduction) {
    console.log('Production : aucune donnée de démonstration. Le premier administrateur est créé au démarrage de l\'API.');
    return;
  }
  const dejaRemplie = (await prisma.user.count()) > 0;
  if (dejaRemplie && process.env.SEED_RESET !== 'true') {
    console.log('La base contient déjà des données : rien n\'a été modifié.');
    console.log('Pour tout effacer et recréer les données de démonstration, relancez avec SEED_RESET=true.');
    return;
  }

  console.log('Création des données de démonstration...');

  // Nettoyage
  await prisma.demande.deleteMany();
  await prisma.depart.deleteMany();
  await prisma.entretien.deleteMany();
  await prisma.commandeAtelier.deleteMany();
  await prisma.clientAtelier.deleteMany();
  await prisma.messageContact.deleteMany();
  await prisma.log.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.assistance.deleteMany();
  await prisma.pointage.deleteMany();
  await prisma.depense.deleteMany();
  await prisma.versement.deleteMany();
  await prisma.commande.deleteMany();
  await prisma.course.deleteMany();
  await prisma.vehicule.deleteMany();
  await prisma.moto.deleteMany();
  await prisma.abonnement.deleteMany();
  await prisma.parametre.deleteMany();
  await prisma.user.deleteMany();
  await prisma.commandeRepas.deleteMany();
  await prisma.reservationTable.deleteMany();
  await prisma.tableRestaurant.deleteMany();
  await prisma.articleStock.deleteMany();
  await prisma.plat.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.cooperative.deleteMany();
  await prisma.flotte.deleteMany();

  console.log('Anciennes données effacées');

  const hashedPassword = await bcrypt.hash('Test123!', 10);

  // ========== 6 FLOTTES ==========
  const flottes = await Promise.all([
    prisma.flotte.create({ data: { nom: 'Speed Delivery', code: 'SPEED', adresse: 'Antananarivo Centre', telephone: '+261 20 22 123 45', email: 'contact@speed.mg', statut: 'ACTIF' } }),
    prisma.flotte.create({ data: { nom: 'Express Mada', code: 'EXPRESS', adresse: 'Toamasina Port', telephone: '+261 20 53 678 90', email: 'contact@express-mada.mg', statut: 'ACTIF' } }),
    prisma.flotte.create({ data: { nom: 'Taxi Be', code: 'TAXIBE', adresse: 'Antsirabe Centre', telephone: '+261 20 44 111 00', email: 'contact@taxibe.mg', statut: 'ACTIF' } }),
    prisma.flotte.create({ data: { nom: 'Moto Service Plus', code: 'MSP', adresse: 'Mahajanga Bord Mer', telephone: '+261 20 62 222 00', email: 'info@msp.mg', statut: 'ACTIF' } }),
    prisma.flotte.create({ data: { nom: 'Kely Transport', code: 'KELY', adresse: 'Fianarantsoa Haute Ville', telephone: '+261 20 75 333 00', email: 'kely@transport.mg', statut: 'INACTIF' } }),
    prisma.flotte.create({ data: { nom: 'Allo Moto', code: 'ALLO', adresse: 'Toliara Centre', telephone: '+261 20 94 444 00', email: 'allo@moto.mg', statut: 'ACTIF' } }),
  ]);

  // ========== 6 COOPS ==========
  const coops = await Promise.all([
    prisma.cooperative.create({ data: { nom: 'Coop Mada Livraison', code: 'COOP-MADA', adresse: 'Antsirabe, Madagascar', telephone: '+261 20 44 111 22', email: 'contact@coopmada.mg', statut: 'ACTIF' } }),
    prisma.cooperative.create({ data: { nom: 'Coop Rapide', code: 'COOP-RAPIDE', adresse: 'Mahajanga, Madagascar', telephone: '+261 20 62 333 44', email: 'contact@cooprapide.mg', statut: 'ACTIF' } }),
    prisma.cooperative.create({ data: { nom: 'Livraison Express Coop', code: 'LEC', adresse: 'Antananarivo Ivato', telephone: '+261 20 22 555 00', email: 'lec@coop.mg', statut: 'ACTIF' } }),
    prisma.cooperative.create({ data: { nom: 'Coop Tana Distribution', code: 'CTD', adresse: 'Antananarivo Analakely', telephone: '+261 20 22 666 00', email: 'ctd@distrib.mg', statut: 'ACTIF' } }),
    prisma.cooperative.create({ data: { nom: 'Service Plus Coop', code: 'SPC', adresse: 'Toamasina Centre', telephone: '+261 20 53 777 00', email: 'spc@service.mg', statut: 'INACTIF' } }),
    prisma.cooperative.create({ data: { nom: 'Coop Sud Livraison', code: 'CSL', adresse: 'Toliara Port', telephone: '+261 20 94 888 00', email: 'csl@sud.mg', statut: 'ACTIF' } }),
  ]);

  console.log('6 Flottes + 6 Coops créées');

  // ========== SUPER ADMINS ==========
  await prisma.user.create({ data: { email: 'admin@bygagoos.com', password: hashedPassword, nom: 'Admin', prenom: 'Principal', role: 'SUPER_ADMIN' } });
  await prisma.user.create({ data: { email: 'finances@bygagoos.com', password: hashedPassword, nom: 'Finance', prenom: 'Manager', role: 'SUPER_ADMIN' } });
  await prisma.user.create({ data: { email: 'logistique@bygagoos.com', password: hashedPassword, nom: 'Logistique', prenom: 'Manager', role: 'SUPER_ADMIN' } });
  await prisma.user.create({ data: { email: 'support@bygagoos.com', password: hashedPassword, nom: 'Support', prenom: 'Technique', role: 'SUPPORT' } });

  // ========== GERANTS FLOTTE (1 par flotte) ==========
  const gerantsFlotte = [
    { email: 'abela@me.eu', nom: 'Abela', prenom: 'Manager', flotteId: flottes[0].id },
    { email: 'rabe@email.com', nom: 'Rabe', prenom: 'Manager', flotteId: flottes[1].id },
    { email: 'diego@speed.mg', nom: 'Diego', prenom: 'Gérant', flotteId: flottes[2].id },
    { email: 'lova@msp.mg', nom: 'Lova', prenom: 'Gérant', flotteId: flottes[3].id },
    { email: 'soa@kely.mg', nom: 'Soa', prenom: 'Gérante', flotteId: flottes[4].id },
    { email: 'tiana@allo.mg', nom: 'Tiana', prenom: 'Gérant', flotteId: flottes[5].id },
  ];
  for (const g of gerantsFlotte) {
    await prisma.user.create({ data: { ...g, password: hashedPassword, role: 'GERANT_FLOTTE' } });
  }

  // ========== GERANTS COOP (1 par coop) ==========
  const gerantsCoop = [
    { email: 'rakoto@email.com', nom: 'Rakoto', prenom: 'Gérant', cooperativeId: coops[0].id },
    { email: 'rafilipo@moi.eu', nom: 'Rafilipo', prenom: 'Gérant', cooperativeId: coops[1].id },
    { email: 'noro@lec.mg', nom: 'Noro', prenom: 'Gérante', cooperativeId: coops[2].id },
    { email: 'fidy@ctd.mg', nom: 'Fidy', prenom: 'Gérant', cooperativeId: coops[3].id },
    { email: 'haja@spc.mg', nom: 'Haja', prenom: 'Gérant', cooperativeId: coops[4].id },
    { email: 'lala@csl.mg', nom: 'Lala', prenom: 'Gérant', cooperativeId: coops[5].id },
  ];
  for (const g of gerantsCoop) {
    await prisma.user.create({ data: { ...g, password: hashedPassword, role: 'GERANT_COOP' } });
  }

  // ========== CHAUFFEURS (2 par flotte = 12) ==========
  const chauffeursData = [
    { nom: 'Rakoto', prenom: 'Jean', codeAcces: 'BYG-CH001', pin: '1234', flotteId: flottes[0].id },
    { nom: 'Rabe', prenom: 'Pierre', codeAcces: 'BYG-CH002', pin: '5678', flotteId: flottes[0].id },
    { nom: 'Randria', prenom: 'Michel', codeAcces: 'BYG-CH003', pin: '9012', flotteId: flottes[1].id },
    { nom: 'Andria', prenom: 'David', codeAcces: 'BYG-CH004', pin: '3456', flotteId: flottes[1].id },
    { nom: 'Rasoa', prenom: 'Kevin', codeAcces: 'BYG-CH005', pin: '7890', flotteId: flottes[2].id },
    { nom: 'Rakoto', prenom: 'Freddy', codeAcces: 'BYG-CH006', pin: '1111', flotteId: flottes[2].id },
    { nom: 'Rabe', prenom: 'Nirina', codeAcces: 'BYG-CH007', pin: '2222', flotteId: flottes[3].id },
    { nom: 'Razafy', prenom: 'Tony', codeAcces: 'BYG-CH008', pin: '3333', flotteId: flottes[3].id },
    { nom: 'Randria', prenom: 'Hery', codeAcces: 'BYG-CH009', pin: '4444', flotteId: flottes[4].id },
    { nom: 'Rakoto', prenom: 'Tovo', codeAcces: 'BYG-CH010', pin: '5555', flotteId: flottes[4].id },
    { nom: 'Rabe', prenom: 'Faly', codeAcces: 'BYG-CH011', pin: '6666', flotteId: flottes[5].id },
    { nom: 'Andria', prenom: 'Mamy', codeAcces: 'BYG-CH012', pin: '7777', flotteId: flottes[5].id },
  ];
  for (const c of chauffeursData) {
    await prisma.user.create({ data: { ...c, pin: await bcrypt.hash(c.pin, 10), email: `${c.prenom.toLowerCase()}.${c.nom.toLowerCase()}@email.com`, password: hashedPassword, role: 'CHAUFFEUR' } });
  }

  // ========== LIVREURS (2 par coop = 12) ==========
  const livreursData = [
    { nom: 'Rafilipo', prenom: 'Marc', codeAcces: 'BYG-LV001', pin: '4321', cooperativeId: coops[0].id },
    { nom: 'Rasoanaivo', prenom: 'Luc', codeAcces: 'BYG-LV002', pin: '8765', cooperativeId: coops[0].id },
    { nom: 'Randriamora', prenom: 'Serge', codeAcces: 'BYG-LV003', pin: '2109', cooperativeId: coops[1].id },
    { nom: 'Rakotomalala', prenom: 'Paul', codeAcces: 'BYG-LV004', pin: '6543', cooperativeId: coops[1].id },
    { nom: 'Razafimandimby', prenom: 'Eric', codeAcces: 'BYG-LV005', pin: '9999', cooperativeId: coops[2].id },
    { nom: 'Andrianarivo', prenom: 'Annie', codeAcces: 'BYG-LV006', pin: '8888', cooperativeId: coops[2].id },
    { nom: 'Rabemananjara', prenom: 'Hanta', codeAcces: 'BYG-LV007', pin: '7777', cooperativeId: coops[3].id },
    { nom: 'Rakotonirina', prenom: 'Dina', codeAcces: 'BYG-LV008', pin: '6666', cooperativeId: coops[3].id },
    { nom: 'Randrianasolo', prenom: 'Zo', codeAcces: 'BYG-LV009', pin: '5555', cooperativeId: coops[4].id },
    { nom: 'Razafintsalama', prenom: 'Irina', codeAcces: 'BYG-LV010', pin: '4444', cooperativeId: coops[4].id },
    { nom: 'Andriamahefa', prenom: 'Njaka', codeAcces: 'BYG-LV011', pin: '3333', cooperativeId: coops[5].id },
    { nom: 'Rakotoarisoa', prenom: 'Lanto', codeAcces: 'BYG-LV012', pin: '2222', cooperativeId: coops[5].id },
  ];
  for (const l of livreursData) {
    await prisma.user.create({ data: { ...l, pin: await bcrypt.hash(l.pin, 10), email: `${l.prenom.toLowerCase()}.${l.nom.toLowerCase()}@email.com`, password: hashedPassword, role: 'LIVREUR' } });
  }

  console.log('40 utilisateurs créés');

  // ========== MOTOS (2 par flotte = 12) ==========
  const motosData = [
    { immatriculation: '1234 TAB', marque: 'Yamaha', modele: 'XSR155', annee: 2023, flotteId: flottes[0].id },
    { immatriculation: '5678 TAB', marque: 'Honda', modele: 'CBF190', annee: 2024, flotteId: flottes[0].id },
    { immatriculation: '9012 TAB', marque: 'Bajaj', modele: 'Boxer', annee: 2023, flotteId: flottes[1].id },
    { immatriculation: '3456 TAA', marque: 'Suzuki', modele: 'GSX150', annee: 2024, flotteId: flottes[1].id },
    { immatriculation: '7890 TAC', marque: 'TVS', modele: 'Apache', annee: 2023, flotteId: flottes[2].id },
    { immatriculation: '2345 TAD', marque: 'KTM', modele: 'Duke200', annee: 2024, flotteId: flottes[2].id },
    { immatriculation: '6789 TAE', marque: 'Yamaha', modele: 'MT15', annee: 2023, flotteId: flottes[3].id },
    { immatriculation: '1122 TAF', marque: 'Honda', modele: 'CB150R', annee: 2024, flotteId: flottes[3].id },
    { immatriculation: '3344 TAG', marque: 'Bajaj', modele: 'Pulsar', annee: 2023, flotteId: flottes[4].id },
    { immatriculation: '5566 TAH', marque: 'Suzuki', modele: 'Intruder', annee: 2024, flotteId: flottes[4].id },
    { immatriculation: '7788 TAI', marque: 'TVS', modele: 'Raider', annee: 2023, flotteId: flottes[5].id },
    { immatriculation: '9900 TAJ', marque: 'KTM', modele: 'RC200', annee: 2024, flotteId: flottes[5].id },
  ];
  for (const m of motosData) {
    await prisma.moto.create({ data: m });
  }

  // ========== VEHICULES (2 par coop = 12) ==========
  const vehiculesData = [
    { immatriculation: '1111 TBA', marque: 'Toyota', modele: 'Hiace', annee: 2022, cooperativeId: coops[0].id },
    { immatriculation: '2222 TBB', marque: 'Renault', modele: 'Kangoo', annee: 2023, cooperativeId: coops[0].id },
    { immatriculation: '3333 TBC', marque: 'Peugeot', modele: 'Partner', annee: 2022, cooperativeId: coops[1].id },
    { immatriculation: '4444 TBD', marque: 'Citroen', modele: 'Berlingo', annee: 2023, cooperativeId: coops[1].id },
    { immatriculation: '5555 TBE', marque: 'Toyota', modele: 'Dyna', annee: 2021, cooperativeId: coops[2].id },
    { immatriculation: '6666 TBF', marque: 'Nissan', modele: 'NV350', annee: 2023, cooperativeId: coops[2].id },
    { immatriculation: '7777 TBG', marque: 'Mitsubishi', modele: 'L300', annee: 2022, cooperativeId: coops[3].id },
    { immatriculation: '8888 TBH', marque: 'Hyundai', modele: 'H1', annee: 2023, cooperativeId: coops[3].id },
    { immatriculation: '9999 TBI', marque: 'Kia', modele: 'Bongo', annee: 2022, cooperativeId: coops[4].id },
    { immatriculation: '1212 TBJ', marque: 'Suzuki', modele: 'Carry', annee: 2023, cooperativeId: coops[4].id },
    { immatriculation: '3434 TBK', marque: 'Mazda', modele: 'Bongo', annee: 2022, cooperativeId: coops[5].id },
    { immatriculation: '5656 TBL', marque: 'Ford', modele: 'Transit', annee: 2023, cooperativeId: coops[5].id },
  ];
  for (const v of vehiculesData) {
    await prisma.vehicule.create({ data: v });
  }

  console.log('12 Motos + 12 Véhicules créés');

  // ========== SITE PUBLIC, DEPARTS, DEMANDES ==========
  const villes = ['Antananarivo', 'Toamasina', 'Antsirabe', 'Mahajanga', 'Fianarantsoa', 'Toliara'];
  for (const [i, f] of flottes.entries()) {
    await prisma.flotte.update({ where: { id: f.id }, data: { visible: i < 4, ville: villes[i], description: 'Taxi-motos et voitures, du lundi au samedi.' } });
  }
  for (const [i, c] of coops.entries()) {
    await prisma.cooperative.update({ where: { id: c.id }, data: { visible: i !== 4, ville: villes[(i + 2) % 6], description: 'Départs quotidiens et envoi de colis entre les grandes villes.' } });
  }
  const vehicules = await prisma.vehicule.findMany({ where: { cooperativeId: { in: [coops[0].id, coops[1].id] } } });
  const trajets = [['Antananarivo', 'Toamasina', 45000], ['Antananarivo', 'Antsirabe', 25000], ['Mahajanga', 'Antananarivo', 60000], ['Antananarivo', 'Fianarantsoa', 55000], ['Antsirabe', 'Antananarivo', 25000]] as const;
  for (const [i, [villeDepart, villeArrivee, prix]] of trajets.entries()) {
    const date = new Date(Date.now() + (i + 1) * 20 * 3600_000);
    date.setMinutes(i % 2 ? 30 : 0, 0, 0);
    const vehicule = vehicules[i % vehicules.length];
    await prisma.depart.create({
      data: {
        villeDepart, villeArrivee, prix, date, places: 14, quai: String(i + 1), cooperativeId: vehicule.cooperativeId, vehiculeId: vehicule.id,
        reservations: { create: [{ code: `R-DEMO000${i}`, nom: 'Hanta', telephone: '+261 34 00 000 01', places: [1, 2 + i], statut: i % 2 ? 'EN_ATTENTE' : 'CONFIRMEE' }] },
      },
    });
  }
  await prisma.demande.createMany({
    data: [
      { code: 'D-DEMO0001', type: 'TAXI', nom: 'Fara', telephone: '+261 34 00 000 02', depart: 'Analakely', arrivee: 'Ivato', flotteId: flottes[1].id },
      { code: 'D-DEMO0002', type: 'COLIS', nom: 'Solo', telephone: '+261 34 00 000 03', depart: 'Antsirabe', arrivee: 'Antananarivo', details: 'Un carton, 8 kg', cooperativeId: coops[0].id },
      { code: 'D-DEMO0003', type: 'LONGUE_DISTANCE', nom: 'Lova', telephone: '+261 34 00 000 04', depart: 'Antananarivo', arrivee: 'Morondava' },
    ],
  });
  const moto = await prisma.moto.findFirst({ where: { flotteId: flottes[1].id } });
  await prisma.entretien.createMany({
    data: [
      { type: 'ASSURANCE', date: new Date(Date.now() - 350 * 86400_000), echeance: new Date(Date.now() + 12 * 86400_000), cout: 120000, motoId: moto.id },
      { type: 'VIDANGE', date: new Date(Date.now() - 95 * 86400_000), echeance: new Date(Date.now() - 4 * 86400_000), cout: 35000, kilometrage: 18200, motoId: moto.id },
    ],
  });

  // ========== ATELIER ==========
  await prisma.user.create({ data: { email: 'atelier@bygagoos.com', password: hashedPassword, nom: 'Atelier', prenom: 'Responsable', role: 'GERANT_ATELIER' } });
  const clientAtelier = await prisma.clientAtelier.create({ data: { nom: 'École Avenir', societe: 'École Avenir', telephone: '+261 34 00 000 05' } });
  await prisma.commandeAtelier.create({
    data: {
      code: 'A-DEMO0001', titre: 'Tee-shirts de fin d\'année', statut: 'PRODUCTION', clientId: clientAtelier.id, echeance: new Date(Date.now() + 6 * 86400_000),
      articles: { create: [{ designation: 'Tee-shirt coton, 2 couleurs', quantite: 60, prixUnitaire: 18000 }, { designation: 'Création du visuel', quantite: 1, prixUnitaire: 80000 }] },
      paiements: { create: [{ montant: 500000, mode: 'MVOLA' }] },
      etapes: { create: [{ statut: 'DEVIS' }, { statut: 'VALIDEE' }, { statut: 'PRODUCTION' }] },
    },
  });
  await prisma.messageContact.create({ data: { type: 'DEVIS', nom: 'Tiana', telephone: '+261 34 00 000 06', message: '40 casquettes avec notre logo, pour le mois prochain.' } });

  // ========== RESTAURANT DE LA GARE ==========
  const restaurant = await prisma.restaurant.create({
    data: {
      nom: 'Restaurant de la gare', code: 'RESTO-GARE', visible: true, reservations: true, emplacement: 'Hall principal, à côté du guichet', horaires: 'Tous les jours, 5 h à 21 h',
      telephone: '+261 34 00 000 07', description: 'Plats malgaches servis en quelques minutes, sur place ou à emporter avant le départ.',
      plats: {
        create: [
          { nom: 'Vary amin\'anana', categorie: 'Plats', description: 'Riz aux brèdes, kitoza', prix: 6000 },
          { nom: 'Ravitoto sy henakisoa', categorie: 'Plats', description: 'Feuilles de manioc pilées, porc, riz', prix: 9000 },
          { nom: 'Akoho gasy', categorie: 'Plats', description: 'Poulet fermier, riz, rougail', prix: 10000 },
          { nom: 'Mofo gasy', categorie: 'Petit-déjeuner', prix: 500 },
          { nom: 'Café', categorie: 'Boissons', prix: 1000 },
          { nom: 'Eau, 1,5 L', categorie: 'Boissons', prix: 3000 },
        ],
      },
      users: { create: { email: 'restaurant@bygagoos.com', password: hashedPassword, nom: 'Restaurant', prenom: 'Responsable', role: 'GERANT_RESTAURANT' } },
    },
  });
  await prisma.commandeRepas.create({
    data: {
      code: 'C-DEMO0001', numero: 1, nom: 'Vola', telephone: '+261 34 00 000 08', mode: 'A_EMPORTER', heure: '11:30', total: 21000, restaurantId: restaurant.id,
      lignes: { create: [{ nom: 'Ravitoto sy henakisoa', prix: 9000, quantite: 2 }, { nom: 'Eau, 1,5 L', prix: 3000, quantite: 1 }] },
    },
  });

  const demain = (heure: number) => { const d = new Date(Date.now() + 86400_000); d.setUTCHours(heure - 3, 0, 0, 0); return d; };
  await prisma.tableRestaurant.createMany({
    data: [['T1', 2, 'Salle'], ['T2', 4, 'Salle'], ['T3', 6, 'Salle'], ['T4', 2, 'Terrasse'], ['T5', 4, 'Terrasse']]
      .map(([nom, places, zone]) => ({ nom: String(nom), places: Number(places), zone: String(zone), restaurantId: restaurant.id })),
  });
  await prisma.reservationTable.create({
    data: { code: 'T-DEMO0001', nom: 'Rakoto', telephone: '+261 34 00 000 09', date: demain(12), personnes: 4, note: 'Près de la fenêtre', restaurantId: restaurant.id },
  });
  await prisma.articleStock.createMany({
    data: [
      { nom: 'Riz', categorie: 'Épicerie', unite: 'kg', quantite: 50, seuil: 20, restaurantId: restaurant.id },
      { nom: 'Huile', categorie: 'Épicerie', unite: 'litre', quantite: 4, seuil: 5, restaurantId: restaurant.id },
      { nom: 'Eau, 1,5 L', categorie: 'Boissons', unite: 'bouteille', quantite: 48, seuil: 12, restaurantId: restaurant.id },
    ],
  });

  // ========== PARAMETRES ==========
  await prisma.parametre.createMany({
    data: [
      { cle: 'VERSION', valeur: '2.0.0' },
      { cle: 'DEVISE', valeur: 'MGA' },
      { cle: 'TAUX_COMMISSION', valeur: '15' },
    ]
  });

  console.log('Seed terminé !');
  console.log(`Total: 6 Flottes | 6 Coops | 40 Utilisateurs | 12 Motos | 12 Véhicules`);
  console.log(`Mot de passe de démonstration : Test123! (à ne jamais utiliser en production)`);
}

main()
  .catch((e) => { console.error('Erreur:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
