import { ArgumentsHost, Catch, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const ERRORS: Record<string, [number, string]> = {
  P2002: [HttpStatus.CONFLICT, 'Cette valeur est déjà utilisée.'],
  P2003: [HttpStatus.CONFLICT, 'Opération impossible : des données sont liées à cet élément.'],
  P2025: [HttpStatus.NOT_FOUND, 'Élément introuvable.'],
};

/** Traduit les erreurs de base de données en réponses claires, sans divulguer de détails internes. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const known = ERRORS[exception.code];
    if (!known) this.logger.error(`${exception.code} ${exception.message}`);
    const [statusCode, message] = known ?? [500, 'Une erreur est survenue. Réessayez dans un instant.'];
    host.switchToHttp().getResponse().status(statusCode).json({ statusCode, message });
  }
}
