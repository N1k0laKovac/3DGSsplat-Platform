import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { Asset } from '../entities/asset.entity';
import { Tag } from '../entities/tag.entity';
import { ViewHistory } from '../entities/view-history.entity';
import { DownloadHistory } from '../entities/download-history.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Asset, Tag, ViewHistory, DownloadHistory])],
  controllers: [AssetsController],
  providers: [AssetsService],
  exports: [AssetsService],
})
export class AssetsModule {}
