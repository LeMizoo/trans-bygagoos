import { Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/** Sur une base vide, crée le premier administrateur à partir de ADMIN_EMAIL et ADMIN_PASSWORD. */
export async function creerPremierAdmin(prisma: PrismaClient): Promise<boolean> {
  if ((await prisma.user.count()) > 0) return false;

  const logger = new Logger('PremierAdmin');
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    logger.warn('Base vide : définissez ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) pour créer le premier administrateur.');
    return false;
  }
  await prisma.user.create({
    data: {
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password: await bcrypt.hash(ADMIN_PASSWORD, 10),
      nom: 'Administrateur',
      role: 'SUPER_ADMIN',
    },
  });
  logger.log('Premier administrateur créé.');
  return true;
}
