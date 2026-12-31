-- AlterTable
ALTER TABLE "Flotte" ADD COLUMN     "description" TEXT,
ADD COLUMN     "ville" TEXT,
ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Cooperative" ADD COLUMN     "description" TEXT,
ADD COLUMN     "ville" TEXT,
ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Demande" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'NOUVELLE',
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "depart" TEXT NOT NULL,
    "arrivee" TEXT,
    "details" TEXT,
    "dateSouhaitee" TIMESTAMP(3),
    "prix" DOUBLE PRECISION,
    "reponse" TEXT,
    "flotteId" TEXT,
    "cooperativeId" TEXT,
    "chauffeurId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Demande_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Depart" (
    "id" TEXT NOT NULL,
    "villeDepart" TEXT NOT NULL,
    "villeArrivee" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "prix" DOUBLE PRECISION NOT NULL,
    "places" INTEGER NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'PUBLIE',
    "note" TEXT,
    "cooperativeId" TEXT NOT NULL,
    "vehiculeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Depart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "places" INTEGER[],
    "statut" TEXT NOT NULL DEFAULT 'EN_ATTENTE',
    "departId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entretien" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "echeance" TIMESTAMP(3),
    "cout" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "kilometrage" INTEGER,
    "prestataire" TEXT,
    "notes" TEXT,
    "motoId" TEXT,
    "vehiculeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Entretien_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientAtelier" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "societe" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "adresse" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientAtelier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommandeAtelier" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'DEVIS',
    "priorite" TEXT NOT NULL DEFAULT 'NORMALE',
    "echeance" TIMESTAMP(3),
    "remise" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "clientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommandeAtelier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArticleAtelier" (
    "id" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "quantite" INTEGER NOT NULL,
    "prixUnitaire" DOUBLE PRECISION NOT NULL,
    "commandeId" TEXT NOT NULL,

    CONSTRAINT "ArticleAtelier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaiementAtelier" (
    "id" TEXT NOT NULL,
    "montant" DOUBLE PRECISION NOT NULL,
    "mode" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "commandeId" TEXT NOT NULL,

    CONSTRAINT "PaiementAtelier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EtapeAtelier" (
    "id" TEXT NOT NULL,
    "statut" TEXT NOT NULL,
    "commentaire" TEXT,
    "commandeId" TEXT NOT NULL,
    "auteurId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EtapeAtelier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Realisation" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "categorie" TEXT,
    "description" TEXT,
    "image" TEXT,
    "photo" BYTEA,
    "publiee" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Realisation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageContact" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'CONTACT',
    "nom" TEXT NOT NULL,
    "telephone" TEXT,
    "email" TEXT,
    "message" TEXT NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'NOUVEAU',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageContact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Demande_code_key" ON "Demande"("code");

-- CreateIndex
CREATE INDEX "Demande_flotteId_statut_idx" ON "Demande"("flotteId", "statut");

-- CreateIndex
CREATE INDEX "Demande_cooperativeId_statut_idx" ON "Demande"("cooperativeId", "statut");

-- CreateIndex
CREATE INDEX "Demande_chauffeurId_idx" ON "Demande"("chauffeurId");

-- CreateIndex
CREATE INDEX "Depart_statut_date_idx" ON "Depart"("statut", "date");

-- CreateIndex
CREATE INDEX "Depart_cooperativeId_idx" ON "Depart"("cooperativeId");

-- CreateIndex
CREATE UNIQUE INDEX "Reservation_code_key" ON "Reservation"("code");

-- CreateIndex
CREATE INDEX "Reservation_departId_idx" ON "Reservation"("departId");

-- CreateIndex
CREATE INDEX "Entretien_motoId_idx" ON "Entretien"("motoId");

-- CreateIndex
CREATE INDEX "Entretien_vehiculeId_idx" ON "Entretien"("vehiculeId");

-- CreateIndex
CREATE UNIQUE INDEX "CommandeAtelier_code_key" ON "CommandeAtelier"("code");

-- CreateIndex
CREATE INDEX "CommandeAtelier_statut_idx" ON "CommandeAtelier"("statut");

-- CreateIndex
CREATE INDEX "CommandeAtelier_clientId_idx" ON "CommandeAtelier"("clientId");

-- CreateIndex
CREATE INDEX "ArticleAtelier_commandeId_idx" ON "ArticleAtelier"("commandeId");

-- CreateIndex
CREATE INDEX "PaiementAtelier_commandeId_idx" ON "PaiementAtelier"("commandeId");

-- CreateIndex
CREATE INDEX "EtapeAtelier_commandeId_idx" ON "EtapeAtelier"("commandeId");

-- CreateIndex
CREATE INDEX "MessageContact_type_statut_idx" ON "MessageContact"("type", "statut");

-- AddForeignKey
ALTER TABLE "Demande" ADD CONSTRAINT "Demande_flotteId_fkey" FOREIGN KEY ("flotteId") REFERENCES "Flotte"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demande" ADD CONSTRAINT "Demande_cooperativeId_fkey" FOREIGN KEY ("cooperativeId") REFERENCES "Cooperative"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Demande" ADD CONSTRAINT "Demande_chauffeurId_fkey" FOREIGN KEY ("chauffeurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Depart" ADD CONSTRAINT "Depart_cooperativeId_fkey" FOREIGN KEY ("cooperativeId") REFERENCES "Cooperative"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Depart" ADD CONSTRAINT "Depart_vehiculeId_fkey" FOREIGN KEY ("vehiculeId") REFERENCES "Vehicule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_departId_fkey" FOREIGN KEY ("departId") REFERENCES "Depart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entretien" ADD CONSTRAINT "Entretien_motoId_fkey" FOREIGN KEY ("motoId") REFERENCES "Moto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entretien" ADD CONSTRAINT "Entretien_vehiculeId_fkey" FOREIGN KEY ("vehiculeId") REFERENCES "Vehicule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommandeAtelier" ADD CONSTRAINT "CommandeAtelier_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientAtelier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticleAtelier" ADD CONSTRAINT "ArticleAtelier_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "CommandeAtelier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaiementAtelier" ADD CONSTRAINT "PaiementAtelier_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "CommandeAtelier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtapeAtelier" ADD CONSTRAINT "EtapeAtelier_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "CommandeAtelier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtapeAtelier" ADD CONSTRAINT "EtapeAtelier_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Créations de l'atelier ByGagoos, modifiables ensuite depuis l'espace Atelier
INSERT INTO "Realisation" ("id", "titre", "categorie", "description", "image", "ordre", "updatedAt") VALUES
  ('creation-lambahoany', 'Lambahoany moderne', 'Motifs', 'Les couleurs vives du lambahoany, recomposées en aplats géométriques.', '/assets/atelier/lambahoany-moderne.webp', 1, CURRENT_TIMESTAMP),
  ('creation-omby', 'Omby zébu', 'Faune', 'Le zébu en une seule couleur, net sur textile clair.', '/assets/atelier/omby-zebu.webp', 2, CURRENT_TIMESTAMP),
  ('creation-baobab', 'Baobab sacré', 'Flore', 'Le baobab de Madagascar en trois couleurs.', '/assets/atelier/baobab-sacre.webp', 3, CURRENT_TIMESTAMP),
  ('creation-charrette', 'Charrette à zébus', 'Vie quotidienne', 'Une scène de campagne en deux couleurs.', '/assets/atelier/charrette-zebus.webp', 4, CURRENT_TIMESTAMP),
  ('creation-baleine', 'Festival de la baleine', 'Événement', 'Visuel d''événement pour Sainte-Marie.', '/assets/atelier/festival-baleine.webp', 5, CURRENT_TIMESTAMP),
  ('creation-tandroy', 'Tissage tandroy', 'Motifs', 'Frise géométrique inspirée des tissages du Sud.', '/assets/atelier/tissage-tandroy.webp', 6, CURRENT_TIMESTAMP),
  ('creation-tropical', 'Summer vibes', 'Événement', 'Coucher de soleil, palmiers et dauphins.', '/assets/atelier/summer-vibes.webp', 7, CURRENT_TIMESTAMP),
  ('creation-ravinala', 'Ravinala', 'Flore', 'L''arbre du voyageur, ton sur ton.', '/assets/atelier/ravinala.webp', 8, CURRENT_TIMESTAMP),
  ('creation-akanjo', 'Akanjo de cérémonie', 'Textile', 'Broderie traditionnelle dessinée pour l''impression.', '/assets/atelier/akanjo-ceremonie.webp', 9, CURRENT_TIMESTAMP);
