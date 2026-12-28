import { AuthService } from '../auth/auth.service';
import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Headers,
  Res,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import type { Response } from 'express';
import { ReviewsService } from './reviews.service';
function guest(cookie = '') {
  return /(?:^|;\s*)vocab_guest=([a-f0-9]{64})(?:;|$)/.exec(cookie)?.[1];
}
function key(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
@Controller('api/cards')
export class ReviewsController {
  constructor(
    private readonly service: ReviewsService,
    private readonly auth: AuthService,
  ) {}
  @Get() async deck(
    @Headers('cookie') cookie: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.set('Cache-Control', 'no-store');
    const user = await this.auth.current(cookie);
    if (user) return this.service.deck('user:' + user.id);
    let id = guest(cookie);
    if (!id) {
      id = randomBytes(32).toString('hex');
      res.cookie('vocab_guest', id, {
        httpOnly: true,
        sameSite: 'strict',
        maxAge: 31536000000,
      });
    }
    res.set('Cache-Control', 'no-store');
    return this.service.deck(key(id));
  }
  @Post(':word') async review(
    @Headers('cookie') cookie: string,
    @Param('word') word: string,
    @Body('correct') correct: boolean,
    @Body('revision') revision: number,
  ) {
    if (
      typeof correct !== 'boolean' ||
      !Number.isSafeInteger(revision) ||
      revision < 0
    )
      throw new BadRequestException();
    const user = await this.auth.current(cookie);
    if (user)
      return this.service.review('user:' + user.id, word, correct, revision);
    const id = guest(cookie);
    if (!id) throw new ConflictException();
    return this.service.review(key(id), word, correct, revision);
  }
}
