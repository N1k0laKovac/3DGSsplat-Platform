import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Asset } from '../entities/asset.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
  ) {}

  async findById(id: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('用户不存在');
    const { password_hash, ...result } = user;
    return result;
  }

  async updateProfile(userId: number, updateData: { bio?: string; avatar?: string; email?: string }) {
    await this.userRepository.update(userId, updateData);
    return this.findById(userId);
  }

  async getUserAssets(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.assetRepository.findAndCount({
      where: { uploader_id: userId, is_public: true },
      relations: ['tags'],
      order: { upload_time: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async getUserStats(userId: number) {
    const assetCount = await this.assetRepository.count({ where: { uploader_id: userId } });
    const totalLikes = await this.assetRepository
      .createQueryBuilder('asset')
      .select('SUM(asset.like_count)', 'total')
      .where('asset.uploader_id = :userId', { userId })
      .getRawOne();
    return {
      asset_count: assetCount,
      total_likes: parseInt(totalLikes?.total || '0'),
    };
  }
}
