import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LivreursService } from './livreurs.service';
import { LivreursController } from './livreurs.controller';

@Module({
  imports: [AuthModule],
  controllers: [LivreursController],
  providers: [LivreursService],
  exports: [LivreursService],
})
export class LivreursModule {}
