import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, GERANTS, MOBILES, Roles, STAFF } from '../common/auth';
import { parseDate } from '../common/query';
import { PointageDto } from './pointages.dto';
import { PointagesService } from './pointages.service';

@Controller('pointages')
export class PointagesController {
  constructor(private readonly pointagesService: PointagesService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('userId') userId?: string,
    @Query('startDate') start?: string,
    @Query('endDate') end?: string,
  ) {
    return this.pointagesService.findAll(user, userId, parseDate(start), parseDate(end));
  }

  @Get('today')
  findToday(@CurrentUser() user: AuthUser) {
    return this.pointagesService.findToday(user);
  }

  @Roles(...STAFF, ...GERANTS)
  @Get('presence')
  getPresenceToday(@CurrentUser() user: AuthUser) {
    return this.pointagesService.getPresenceToday(user);
  }

  @Get('stats')
  getStats(
    @CurrentUser() user: AuthUser,
    @Query('userId') userId?: string,
    @Query('startDate') start?: string,
    @Query('endDate') end?: string,
  ) {
    return this.pointagesService.getStats(user, userId || user.id, parseDate(start), parseDate(end));
  }

  @Roles(...MOBILES)
  @Post('entree')
  pointerEntree(@CurrentUser() user: AuthUser, @Body() dto: PointageDto) {
    return this.pointagesService.pointer(user.id, 'ENTREE', dto.localisation);
  }

  @Roles(...MOBILES)
  @Post('sortie')
  pointerSortie(@CurrentUser() user: AuthUser, @Body() dto: PointageDto) {
    return this.pointagesService.pointer(user.id, 'SORTIE', dto.localisation);
  }
}
