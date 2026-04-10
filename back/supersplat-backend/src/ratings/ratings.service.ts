import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssetRating } from '../entities/asset-rating.entity';
import { Asset } from '../entities/asset.entity';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(AssetRating)
    private ratingRepo: Repository<AssetRating>,
    @InjectRepository(Asset)
    private assetRepo: Repository<Asset>,
  ) {}

  async rate(userId: number, assetId: number, score: number, review?: string) {
    if (score < 1 || score > 5) throw new BadRequestException('评分范围为1-5');

    const asset = await this.assetRepo.findOne({ where: { id: assetId } });
    if (!asset) throw new NotFoundException('素材不存在');

    let rating = await this.ratingRepo.findOne({ where: { user_id: userId, asset_id: assetId } });
    if (rating) {
      rating.score = score;
      rating.review = review || null;
    } else {
      rating = this.ratingRepo.create({ user_id: userId, asset_id: assetId, score, review: review || null });
    }
    return this.ratingRepo.save(rating);
  }

  async getAssetRating(assetId: number) {
    const result = await this.ratingRepo
      .createQueryBuilder('r')
      .select('AVG(r.score)', 'avg')
      .addSelect('COUNT(r.id)', 'count')
      .where('r.asset_id = :assetId', { assetId })
      .getRawOne();
    return { average: parseFloat(result.avg) || 0, count: parseInt(result.count) || 0 };
  }

  async getUserRating(userId: number, assetId: number) {
    const rating = await this.ratingRepo.findOne({ where: { user_id: userId, asset_id: assetId } });
    return { rating: rating || null };
  }

  async getAssetReviews(assetId: number, page = 1, limit = 10) {
    const [items, total] = await this.ratingRepo.findAndCount({
      where: { asset_id: assetId },
      relations: ['user'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }
}
