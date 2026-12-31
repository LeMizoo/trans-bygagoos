import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, GERANTS, Roles, STAFF } from '../common/auth';
import { CreateTicketDto, RespondTicketDto, StatutTicketDto } from './assistance.dto';
import { AssistanceService } from './assistance.service';

@Controller('assistance')
export class AssistanceController {
  constructor(private readonly assistanceService: AssistanceService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query('statut') statut?: string, @Query('type') type?: string) {
    return this.assistanceService.findAll(user, { statut, type });
  }

  @Roles(...STAFF, ...GERANTS)
  @Get('stats')
  getStats(@CurrentUser() user: AuthUser) {
    return this.assistanceService.getStats(user);
  }

  @Get('my-tickets')
  getMyTickets(@CurrentUser() user: AuthUser) {
    return this.assistanceService.getTicketsByUser(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.assistanceService.findOne(user, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    return this.assistanceService.create({ type: dto.type, message: dto.message, userId: user.id });
  }

  @Roles(...STAFF, ...GERANTS)
  @Put(':id/respond')
  respond(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RespondTicketDto) {
    return this.assistanceService.respond(user, id, dto.reponse);
  }

  @Roles(...STAFF, ...GERANTS)
  @Put(':id/status')
  updateStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: StatutTicketDto) {
    return this.assistanceService.updateStatus(user, id, dto.statut);
  }
}
