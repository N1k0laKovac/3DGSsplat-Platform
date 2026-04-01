import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LikesController } from './likes.controller';
import { LikesService } from './likes.service';
import { Like } from '../entities/like.entity';
import { Asset } from '../entities/asset.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Like, Asset])],
  controllers: [LikesController],
  providers: [LikesService],
  exports: [LikesService],
})
export class LikesModule {}
