import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Like } from '../entities/like.entity';
import { Asset } from '../entities/asset.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Like)
    private likeRepository: Repository<Like>,
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
  ) {}

  async toggle(assetId: number, user: User) {
    const existing = await this.likeRepository.findOne({
      where: { asset_id: assetId, user_id: user.id },
    });

    if (existing) {
      await this.likeRepository.delete(existing.id);
      await this.assetRepository.decrement({ id: assetId }, 'like_count', 1);
      return { liked: false };
    } else {
      const like = this.likeRepository.create({ asset_id: assetId, user_id: user.id });
      await this.likeRepository.save(like);
      await this.assetRepository.increment({ id: assetId }, 'like_count', 1);
      return { liked: true };
    }
  }

  async isLiked(assetId: number, userId: number) {
    const count = await this.likeRepository.count({
      where: { asset_id: assetId, user_id: userId },
    });
    return count > 0;
  }

  async getLikeCount(assetId: number) {
    return this.likeRepository.count({ where: { asset_id: assetId } });
  }
}
