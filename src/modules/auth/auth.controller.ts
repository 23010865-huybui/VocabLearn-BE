import {
  Controller,
  Post,
  Patch,
  Redirect,
  Get,
  Body,
  Res,
  Headers,
  ForbiddenException,
  UnauthorizedException,
  UseGuards,
  HttpCode,
  Header,
} from '@nestjs/common';
import type { Response } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { resetFrontend } from './reset-mail';
@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @UseGuards(ThrottlerGuard)
  @Post('register')
  register(
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.register(body, res);
  }
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(200)
  login(
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.login(body, res);
  }
  @UseGuards(ThrottlerGuard)
  @Post('change-password')
  @HttpCode(204)
  async changePassword(
    @Headers('cookie') raw: string,
    @Body() b: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.changePassword(raw, b?.current, b?.password);
    await this.auth.logout(raw, res);
  }
  @UseGuards(ThrottlerGuard)
  @Post('forgot-password')
  @HttpCode(202)
  forgot(@Body() body: Record<string, unknown>) {
    return this.auth.forgot(body?.email);
  }
  // The browser carries the fragment through the redirect. GET never consumes it.
  @Get('reset-password')
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @Redirect()
  resetForm() {
    return { url: resetFrontend() + '/', statusCode: 302 };
  }
  @UseGuards(ThrottlerGuard)
  @Post('reset-password')
  @HttpCode(204)
  reset(@Body() body: Record<string, unknown>) {
    return this.auth.reset(body?.token, body?.password);
  }
  @Post('logout') @HttpCode(204) logout(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.logout(cookie, res);
  }
  @Post('refresh') @HttpCode(200) refresh(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.auth.refresh(cookie, res);
  }
  @Get('me') @Header('Cache-Control', 'no-store') async me(
    @Headers('cookie') cookie: string,
  ) {
    return { user: await this.auth.myProfile(cookie) };
  }
  @Patch('me')
  @Header('Cache-Control', 'no-store')
  updateProfile(
    @Headers('cookie') cookie: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.auth.updateProfile(cookie, body);
  }
  @Get('admin/summary') @Header('Cache-Control', 'no-store') async summary(
    @Headers('cookie') cookie: string,
  ) {
    const user = await this.auth.current(cookie);
    if (!user) throw new UnauthorizedException();
    if (user.role !== 'admin') throw new ForbiddenException();
    return this.auth.summary();
  }
}
