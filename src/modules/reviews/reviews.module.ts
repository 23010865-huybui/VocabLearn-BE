import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../../database/database.module';
import { Module } from '@nestjs/common';
import { ProgressStore } from '../../database/progress.store';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ReviewsController],
  providers: [ReviewsService, ProgressStore],
})
export class ReviewsModule {}
