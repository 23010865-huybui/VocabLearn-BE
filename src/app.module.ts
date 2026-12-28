import { Module } from '@nestjs/common';
import { databaseImports } from './database/config';
import { ReviewsModule } from './modules/reviews/reviews.module';
@Module({ imports: [...databaseImports(), ReviewsModule] })
export class AppModule {}
