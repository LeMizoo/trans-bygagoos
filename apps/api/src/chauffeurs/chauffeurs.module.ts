import { Module } from '@nestjs/common';
import { ParametresModule } from '../parametres/parametres.module';
import { ChauffeursController } from './chauffeurs.controller';
import { ChauffeursService } from './chauffeurs.service';

@Module({
  imports: [ParametresModule],
  controllers: [ChauffeursController],
  providers: [ChauffeursService],
})
export class ChauffeursModule {}
