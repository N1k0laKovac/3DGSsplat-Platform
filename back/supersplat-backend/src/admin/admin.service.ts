import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Asset } from '../entities/asset.entity';
import { Comment } from '../entities/comment.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
    @InjectRepository(Comment)
    private commentRepository: Repository<Comment>,
  ) {}

  async getUsers(page = 1, limit = 20) {
    const [items, total] = await this.userRepository.findAndCount({
      select: ['id', 'username', 'email', 'role', 'is_active', 'created_at', 'avatar', 'bio'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async updateUserRole(userId: number, role: string) {
    await this.userRepository.update(userId, { role });
    return this.userRepository.findOne({ where: { id: userId }, select: ['id', 'username', 'role'] });
  }

  async toggleUserActive(userId: number) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) return null;
    user.is_active = !user.is_active;
    return this.userRepository.save(user);
  }

  async getAssets(page = 1, limit = 20) {
    const [items, total] = await this.assetRepository.findAndCount({
      relations: ['uploader', 'tags'],
      order: { upload_time: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async toggleAssetLock(assetId: number) {
    const asset = await this.assetRepository.findOne({ where: { id: assetId } });
    if (!asset) return null;
    asset.is_locked = !asset.is_locked;
    return this.assetRepository.save(asset);
  }

  async toggleAssetPublic(assetId: number) {
    const asset = await this.assetRepository.findOne({ where: { id: assetId } });
    if (!asset) return null;
    asset.is_public = !asset.is_public;
    return this.assetRepository.save(asset);
  }

  async deleteComment(commentId: number) {
    return this.commentRepository.delete(commentId);
  }

  async getStats() {
    const userCount = await this.userRepository.count();
    const assetCount = await this.assetRepository.count();
    const commentCount = await this.commentRepository.count();
    const recentUsers = await this.userRepository.find({
      select: ['id', 'username', 'created_at'],
      order: { created_at: 'DESC' },
      take: 5,
    });
    const recentAssets = await this.assetRepository.find({
      relations: ['uploader'],
      order: { upload_time: 'DESC' },
      take: 5,
    });
    return { userCount, assetCount, commentCount, recentUsers, recentAssets };
  }
}
