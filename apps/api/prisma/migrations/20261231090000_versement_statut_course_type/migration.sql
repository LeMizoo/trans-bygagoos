-- Ajouts uniquement : aucune donnée existante n'est modifiée ni supprimée.
ALTER TABLE "Course" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'NORMALE';
ALTER TABLE "Course" ADD COLUMN "distance" REAL;

ALTER TABLE "Versement" ADD COLUMN "statut" TEXT NOT NULL DEFAULT 'EN_ATTENTE';
ALTER TABLE "Versement" ADD COLUMN "commentaire" TEXT;
