import { Learning, LearnerController } from '../learning/learning';
import { ManageController } from '../learning/manage';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { randomBytes } from 'node:crypto';
import { AdminController, AdminGuard } from './admin.controller';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DatabaseModule } from '../../database/database.module';
@Module({
  imports: [
    DatabaseModule,
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 10 }]),
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (
          (secret || process.env.NODE_ENV === 'production') &&
          (!secret || secret.length < 32)
        )
          throw new Error('JWT_SECRET must contain at least 32 characters');
        return { secret: secret || randomBytes(32) };
      },
    }),
  ],
  controllers: [
    AuthController,
    AdminController,
    LearnerController,
    ManageController,
  ],
  providers: [AuthService, AdminGuard, Learning],
  exports: [AuthService],
})
export class AuthModule {}
