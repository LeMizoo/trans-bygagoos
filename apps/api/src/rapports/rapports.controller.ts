import { Controller, Get } from '@nestjs/common';
import { Roles, STAFF } from '../common/auth';
import { RapportsService } from './rapports.service';

@Roles(...STAFF)
@Controller('rapports')
export class RapportsController {
  constructor(private readonly service: RapportsService) {}

  @Get('dashboard')
  getDashboard() {
    return this.service.getDashboard();
  }

  @Get('monthly')
  getMonthly() {
    return this.service.getMonthly();
  }
}
