import { Body, Controller, Get, Put } from '@nestjs/common';
import { ADMINS, Roles } from '../common/auth';
import { UpdateParametresDto } from './parametres.dto';
import { ParametresService } from './parametres.service';

@Controller('parametres')
export class ParametresController {
  constructor(private readonly parametresService: ParametresService) {}

  @Get()
  findAll() {
    return this.parametresService.findAll();
  }

  @Roles(...ADMINS)
  @Put()
  update(@Body() dto: UpdateParametresDto) {
    return this.parametresService.update(dto);
  }
}
