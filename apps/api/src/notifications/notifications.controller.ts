import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, GERANTS, Roles } from '../common/auth';
import { parseLimit } from '../common/query';
import { BroadcastNotificationDto, BulkNotificationDto, CreateNotificationDto } from './notifications.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /** Chacun consulte ses propres notifications. */
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query('onlyUnread') onlyUnread?: string) {
    return this.notificationsService.findAll(user.id, onlyUnread === 'true');
  }

  @Get('count')
  async getUnreadCount(@CurrentUser() user: AuthUser) {
    return { count: await this.notificationsService.getUnreadCount(user.id) };
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationsService.findOne(user, id);
  }

  @Roles(...ADMINS, ...GERANTS)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateNotificationDto) {
    return this.notificationsService.envoyer(user, dto, { ids: [dto.userId] });
  }

  @Roles(...ADMINS, ...GERANTS)
  @Post('bulk')
  sendToMultiple(@CurrentUser() user: AuthUser, @Body() dto: BulkNotificationDto) {
    return this.notificationsService.envoyer(user, dto, { ids: dto.userIds });
  }

  @Roles(...ADMINS, ...GERANTS)
  @Post('broadcast')
  sendToAllByRole(@CurrentUser() user: AuthUser, @Body() dto: BroadcastNotificationDto) {
    return this.notificationsService.envoyer(user, dto, { role: dto.role });
  }

  @Put('read-all')
  markAllAsRead(@CurrentUser() user: AuthUser) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Put(':id/read')
  markAsRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationsService.markAsRead(user.id, id);
  }

  @Roles(...ADMINS)
  @Delete('cleanup')
  deleteOld(@Query('days') days?: string) {
    return this.notificationsService.deleteOld(parseLimit(days, 30, 3650));
  }
}
