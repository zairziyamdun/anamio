import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import type { Env } from '../config/env';
import { type AuthUser, CurrentUser, Public } from './auth.decorators';
import { LoginDto, UserDto } from './auth.dto';
import { AuthService, SESSION_COOKIE, SESSION_TTL_SECONDS } from './auth.service';

@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<Env, true>,
  ) {
    this.cookie = {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.get('NODE_ENV', { infer: true }) === 'production',
      path: '/api',
    };
  }

  @Post('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'login', summary: 'Вход врача или администратора' })
  @ApiOkResponse({ type: UserDto, description: 'Сессия — в httpOnly cookie' })
  @ApiUnauthorizedResponse({ description: 'Неверный email или пароль' })
  @ApiTooManyRequestsResponse({ description: 'Слишком много попыток' })
  async login(
    @Body() { email, password }: LoginDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    const { user, token } = await this.auth.login(email, password, ip);
    response.cookie(SESSION_COOKIE, token, { ...this.cookie, maxAge: SESSION_TTL_SECONDS * 1000 });
    return user;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth()
  @ApiOperation({ operationId: 'logout', summary: 'Выход' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ description: 'Требуется вход' })
  async logout(
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.logout(user.id, ip);
    response.clearCookie(SESSION_COOKIE, this.cookie);
  }

  @Get('me')
  @ApiCookieAuth()
  @ApiOperation({ operationId: 'getMe', summary: 'Текущий пользователь' })
  @ApiOkResponse({ type: UserDto })
  @ApiUnauthorizedResponse({ description: 'Требуется вход' })
  me(@CurrentUser() user: AuthUser): UserDto {
    return user;
  }
}
