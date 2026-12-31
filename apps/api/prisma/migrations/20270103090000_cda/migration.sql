-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "image" TEXT,
ADD COLUMN     "reservations" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "TableRestaurant" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "places" INTEGER NOT NULL,
    "zone" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'LIBRE',
    "occupant" TEXT,
    "occupeeLe" TIMESTAMP(3),
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TableRestaurant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReservationTable" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "personnes" INTEGER NOT NULL,
    "note" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'EN_ATTENTE',
    "tableId" TEXT,
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReservationTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArticleStock" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "categorie" TEXT,
    "unite" TEXT NOT NULL,
    "quantite" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "seuil" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "fournisseur" TEXT,
    "peremption" TIMESTAMP(3),
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArticleStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MouvementStock" (
    "id" TEXT NOT NULL,
    "motif" TEXT NOT NULL,
    "avant" DOUBLE PRECISION NOT NULL,
    "apres" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "auteur" TEXT,
    "articleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MouvementStock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TableRestaurant_restaurantId_nom_key" ON "TableRestaurant"("restaurantId", "nom");

-- CreateIndex
CREATE UNIQUE INDEX "ReservationTable_code_key" ON "ReservationTable"("code");

-- CreateIndex
CREATE INDEX "ReservationTable_restaurantId_date_idx" ON "ReservationTable"("restaurantId", "date");

-- CreateIndex
CREATE INDEX "ReservationTable_tableId_date_idx" ON "ReservationTable"("tableId", "date");

-- CreateIndex
CREATE INDEX "ArticleStock_restaurantId_idx" ON "ArticleStock"("restaurantId");

-- CreateIndex
CREATE INDEX "MouvementStock_articleId_createdAt_idx" ON "MouvementStock"("articleId", "createdAt");

-- AddForeignKey
ALTER TABLE "TableRestaurant" ADD CONSTRAINT "TableRestaurant_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservationTable" ADD CONSTRAINT "ReservationTable_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "TableRestaurant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservationTable" ADD CONSTRAINT "ReservationTable_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticleStock" ADD CONSTRAINT "ArticleStock_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MouvementStock" ADD CONSTRAINT "MouvementStock_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "ArticleStock"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ByGagoos CDA et sa carte, repris de l'ancien site. Masqué : l'équipe vérifie les prix avant de l'afficher.
INSERT INTO "Restaurant" ("id", "nom", "code", "horaires", "telephone", "description", "image", "reservations", "updatedAt")
VALUES ('bygagoos-cda', 'ByGagoos CDA', 'CDA',
  'Mardi à jeudi 11 h à 21 h, vendredi et samedi 11 h à 22 h, dimanche 11 h à 20 h, fermé le lundi', '+261 34 43 359 30',
  'Cuisine, dégustation, accueil : une cuisine malgache et internationale. Chaque vendredi à 14 h, « Chef d''un jour » : préparez votre plat avec le chef, 8 places, à réserver 48 h avant.',
  '/assets/site/cda.webp', true, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "Plat" ("id", "nom", "categorie", "description", "prix", "restaurantId", "updatedAt")
SELECT 'cda-' || p.n, p.nom, p.categorie, p.description, p.prix, r."id", CURRENT_TIMESTAMP
FROM (VALUES
  (1, 'Samoussas', 'Entrées', '3 pièces, garniture bœuf ou poulet', 5000),
  (2, 'Salade de zébu', 'Entrées', 'Salade fraîche avec zébu grillé', 8000),
  (3, 'Rouleaux de printemps', 'Entrées', 'Frais ou frits, sauce nuoc-mâm', 6000),
  (4, 'Zébu grillé', 'Plats', 'Pavé de zébu, frites maison, salade', 15000),
  (5, 'Riz cantonais', 'Plats', 'Riz sauté aux légumes, poulet, œuf', 12000),
  (6, 'Poisson au citron', 'Plats', 'Filet de poisson, sauce citron, riz', 14000),
  (7, 'Ravitoto', 'Plats', 'Feuilles de manioc pilées, viande de porc', 10000),
  (8, 'Fondant au chocolat', 'Desserts', 'Cœur coulant, glace vanille', 5000),
  (9, 'Fruits de saison', 'Desserts', 'Assortiment de fruits frais', 4000),
  (10, 'Glace artisanale', 'Desserts', 'Parfum au choix', 3000),
  (11, 'Jus naturel', 'Boissons', 'Ananas, mangue, citron, goyave', 3000),
  (12, 'Cocktail', 'Boissons', 'Mojito, punch', 8000),
  (13, 'Bière locale', 'Boissons', 'THB', 4000),
  (14, 'Vin', 'Boissons', 'Rouge, blanc, rosé', 12000)
) AS p(n, nom, categorie, description, prix)
JOIN "Restaurant" r ON r."id" = 'bygagoos-cda';
