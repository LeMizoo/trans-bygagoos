import { Body, Controller, Get, HttpCode, Ip, Param, Post } from '@nestjs/common';
import { ADMINS, AuthUser, CurrentUser, GERANTS, Public, Roles } from '../common/auth';
import { AuthService } from './auth.service';
import { LoginByCodeDto } from './dto/login-by-code.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @HttpCode(200)
  @Post('login')
  login(@Body() dto: LoginDto, @Ip() ip: string) {
    return this.authService.login(dto.email, dto.password, ip);
  }

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto, @Ip() ip: string) {
    return this.authService.register(dto, ip);
  }

  @Public()
  @HttpCode(200)
  @Post('chauffeur/login')
  chauffeurLogin(@Body() dto: LoginByCodeDto, @Ip() ip: string) {
    return this.authService.loginByCode(dto, 'CHAUFFEUR', ip);
  }

  @Public()
  @HttpCode(200)
  @Post('livreur/login')
  livreurLogin(@Body() dto: LoginByCodeDto, @Ip() ip: string) {
    return this.authService.loginByCode(dto, 'LIVREUR', ip);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user.id);
  }

  @Roles(...ADMINS, ...GERANTS)
  @Post('generate-codes/:userId')
  generateAccessCodes(@CurrentUser() user: AuthUser, @Param('userId') userId: string) {
    return this.authService.generateAccessCodes(user, userId);
  }
}
