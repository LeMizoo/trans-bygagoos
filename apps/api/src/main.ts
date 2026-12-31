import { Logger, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { PrismaExceptionFilter } from './common/prisma-exception.filter';
import { getCorsOrigins, loadEnv } from './config/env';
import { creerPremierAdmin } from './config/premier-admin';
import { PrismaService } from './prisma/prisma.service';

export function configureApp(app: NestExpressApplication) {
  app.disable('x-powered-by');
  // Un seul relais (Render) devant l'API : nécessaire pour connaître la vraie adresse IP du client.
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  // Une photo de réalisation, réduite par le navigateur, dépasse la limite habituelle de 100 Ko.
  app.useBodyParser('json', { limit: '800kb' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter));

  const origins = getCorsOrigins();
  app.enableCors({ origin: origins.length ? origins : true });
  if (!origins.length) new Logger('CORS').warn('CORS_ORIGINS non défini : toutes les origines sont acceptées.');

  app.setGlobalPrefix('api');
}

async function bootstrap() {
  loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  app.enableShutdownHooks();
  await creerPremierAdmin(app.get(PrismaService));
  const port = process.env.PORT || 3000;
  await app.listen(port);
  new Logger('Bootstrap').log(`API démarrée sur le port ${port}`);
}

if (require.main === module) {
  bootstrap().catch((error) => {
    new Logger('Bootstrap').error(error.message);
    process.exit(1);
  });
}
