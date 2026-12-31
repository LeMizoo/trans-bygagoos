import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles, STAFF } from '../common/auth';
import { parseDate } from '../common/query';
import { CreateCourseDto } from './courses.dto';
import { CoursesService } from './courses.service';

@Roles(...STAFF, 'GERANT_FLOTTE', 'CHAUFFEUR')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query('userId') userId?: string) {
    return this.coursesService.findAll(user, userId);
  }

  @Get('today')
  getTodayCourses(@CurrentUser() user: AuthUser) {
    return this.coursesService.getTodayCourses(user);
  }

  @Get('stats')
  getStats(@CurrentUser() user: AuthUser, @Query('startDate') start?: string, @Query('endDate') end?: string) {
    return this.coursesService.getStats(user, parseDate(start), parseDate(end));
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.coursesService.findOne(user, id);
  }

  @Roles('CHAUFFEUR')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCourseDto) {
    return this.coursesService.create(user, dto);
  }
}
