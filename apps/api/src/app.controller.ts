import { Controller, Get } from '@nestjs/common';
import { Public } from './common/auth';

@Public()
@Controller()
export class AppController {
  @Get()
  accueil() {
    return 'API Trans ByGagoos';
  }

  @Get('health')
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
