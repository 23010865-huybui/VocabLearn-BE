import { Module } from '@nestjs/common';
import { ProgressStore } from '../../database/progress.store';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
@Module({
  controllers: [ReviewsController],
  providers: [ReviewsService, ProgressStore],
})
export class ReviewsModule {}
