import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RapportsController } from './rapports.controller';
import { RapportsService } from './rapports.service';

@Module({
  imports: [PrismaModule],
  controllers: [RapportsController],
  providers: [RapportsService],
})
export class RapportsModule {}
