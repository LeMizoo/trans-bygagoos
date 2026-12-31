import { Module } from '@nestjs/common';
import { DepartsController } from './departs.controller';
import { DepartsService } from './departs.service';

@Module({ controllers: [DepartsController], providers: [DepartsService], exports: [DepartsService] })
export class DepartsModule {}
