import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../entities/favorite.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private favoriteRepository: Repository<Favorite>,
  ) {}

  async toggle(assetId: number, user: User) {
    const existing = await this.favoriteRepository.findOne({
      where: { asset_id: assetId, user_id: user.id },
    });

    if (existing) {
      await this.favoriteRepository.delete(existing.id);
      return { favorited: false };
    } else {
      const fav = this.favoriteRepository.create({ asset_id: assetId, user_id: user.id });
      await this.favoriteRepository.save(fav);
      return { favorited: true };
    }
  }

  async isFavorited(assetId: number, userId: number) {
    const count = await this.favoriteRepository.count({
      where: { asset_id: assetId, user_id: userId },
    });
    return count > 0;
  }

  async getUserFavorites(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.favoriteRepository.findAndCount({
      where: { user_id: userId },
      relations: ['asset', 'asset.uploader', 'asset.tags'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items: items.map(f => f.asset), total, page, limit };
  }
}
