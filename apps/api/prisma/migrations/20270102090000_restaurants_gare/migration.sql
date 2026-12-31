-- AlterTable
ALTER TABLE "Depart" ADD COLUMN     "quai" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "restaurantId" TEXT;

-- CreateTable
CREATE TABLE "Restaurant" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "emplacement" TEXT,
    "horaires" TEXT,
    "telephone" TEXT,
    "description" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT false,
    "ouvert" BOOLEAN NOT NULL DEFAULT true,
    "statut" TEXT NOT NULL DEFAULT 'ACTIF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Restaurant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Plat" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "categorie" TEXT,
    "description" TEXT,
    "prix" DOUBLE PRECISION NOT NULL,
    "disponible" BOOLEAN NOT NULL DEFAULT true,
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommandeRepas" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT,
    "mode" TEXT NOT NULL,
    "heure" TEXT,
    "note" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'NOUVELLE',
    "total" DOUBLE PRECISION NOT NULL,
    "payeLe" TIMESTAMP(3),
    "modePaiement" TEXT,
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommandeRepas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LigneRepas" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prix" DOUBLE PRECISION NOT NULL,
    "quantite" INTEGER NOT NULL,
    "platId" TEXT,
    "commandeId" TEXT NOT NULL,

    CONSTRAINT "LigneRepas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Restaurant_code_key" ON "Restaurant"("code");

-- CreateIndex
CREATE INDEX "Plat_restaurantId_idx" ON "Plat"("restaurantId");

-- CreateIndex
CREATE UNIQUE INDEX "CommandeRepas_code_key" ON "CommandeRepas"("code");

-- CreateIndex
CREATE INDEX "CommandeRepas_restaurantId_statut_idx" ON "CommandeRepas"("restaurantId", "statut");

-- CreateIndex
CREATE INDEX "CommandeRepas_restaurantId_createdAt_idx" ON "CommandeRepas"("restaurantId", "createdAt");

-- CreateIndex
CREATE INDEX "LigneRepas_commandeId_idx" ON "LigneRepas"("commandeId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Plat" ADD CONSTRAINT "Plat_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommandeRepas" ADD CONSTRAINT "CommandeRepas_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LigneRepas" ADD CONSTRAINT "LigneRepas_platId_fkey" FOREIGN KEY ("platId") REFERENCES "Plat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LigneRepas" ADD CONSTRAINT "LigneRepas_commandeId_fkey" FOREIGN KEY ("commandeId") REFERENCES "CommandeRepas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

