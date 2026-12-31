import { Controller, Delete, Get, Query } from '@nestjs/common';
import { Roles, STAFF } from '../common/auth';
import { parseDate, parseLimit } from '../common/query';
import { LogsService } from './logs.service';

@Roles(...STAFF)
@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  async findAll(
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const take = parseLimit(pageSize, 50, 200);
    const skip = (parseLimit(page, 1, 100_000) - 1) * take;

    return this.logsService.findAll({
      skip,
      take,
      userId,
      action,
      startDate: parseDate(startDate),
      endDate: parseDate(endDate),
    });
  }

  @Get('stats')
  async getStats(@Query('action') action?: string) {
    return this.logsService.getStats(action);
  }

  @Get('recent')
  async getRecentActivities(@Query('limit') limit?: number) {
    return this.logsService.getRecentActivities(parseLimit(limit, 10, 200));
  }

  @Get('logins')
  async getLoginsByDay(@Query('days') days?: number) {
    return this.logsService.getLoginsByDay(parseLimit(days, 30, 365));
  }

  @Roles('SUPER_ADMIN')
  @Delete('cleanup')
  async deleteOldLogs(@Query('days') days?: number) {
    return this.logsService.deleteOldLogs(Math.max(30, parseLimit(days, 90, 3650)));
  }
}
