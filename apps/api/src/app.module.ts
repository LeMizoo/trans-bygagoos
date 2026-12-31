import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AbonnementsModule } from './abonnements/abonnements.module';
import { AppController } from './app.controller';
import { AssistanceModule } from './assistance/assistance.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { ChauffeursModule } from './chauffeurs/chauffeurs.module';
import { CommandesModule } from './commandes/commandes.module';
import { RolesGuard } from './common/auth';
import { CoopModule } from './coop/coop.module';
import { CoursesModule } from './courses/courses.module';
import { DepensesModule } from './depenses/depenses.module';
import { LivreursModule } from './livreurs/livreurs.module';
import { LogsModule } from './logs/logs.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ParametresModule } from './parametres/parametres.module';
import { PointagesModule } from './pointages/pointages.module';
import { PrismaModule } from './prisma/prisma.module';
import { RapportsModule } from './rapports/rapports.module';
import { SocketModule } from './socket/socket.module';
import { UtilisateursModule } from './utilisateurs/utilisateurs.module';
import { VehiculesModule } from './vehicules/vehicules.module';
import { VersementsModule } from './versements/versements.module';

@Module({
  imports: [
    PrismaModule, AuthModule, CoopModule, ChauffeursModule,
    CommandesModule, LivreursModule, ParametresModule,
    AbonnementsModule, VersementsModule, DepensesModule,
    RapportsModule, UtilisateursModule, VehiculesModule,
    CoursesModule, PointagesModule, LogsModule,
    NotificationsModule, AssistanceModule, SocketModule,
  ],
  controllers: [AppController],
  // L'ordre compte : identification d'abord, vérification du rôle ensuite.
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
