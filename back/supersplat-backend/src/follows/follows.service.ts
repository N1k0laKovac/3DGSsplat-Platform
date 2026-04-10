import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserFollow } from '../entities/user-follow.entity';

@Injectable()
export class FollowsService {
  constructor(
    @InjectRepository(UserFollow)
    private followRepo: Repository<UserFollow>,
  ) {}

  async toggle(followerId: number, followingId: number) {
    if (followerId === followingId) throw new BadRequestException('不能关注自己');

    const existing = await this.followRepo.findOne({
      where: { follower_id: followerId, following_id: followingId },
    });

    if (existing) {
      await this.followRepo.remove(existing);
      return { followed: false };
    }

    const follow = this.followRepo.create({ follower_id: followerId, following_id: followingId });
    await this.followRepo.save(follow);
    return { followed: true };
  }

  async isFollowing(followerId: number, followingId: number) {
    const count = await this.followRepo.count({
      where: { follower_id: followerId, following_id: followingId },
    });
    return { following: count > 0 };
  }

  async getFollowers(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.followRepo.findAndCount({
      where: { following_id: userId },
      relations: ['follower'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getFollowing(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.followRepo.findAndCount({
      where: { follower_id: userId },
      relations: ['following'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }

  async getFollowerCount(userId: number) {
    return this.followRepo.count({ where: { following_id: userId } });
  }

  async getFollowingCount(userId: number) {
    return this.followRepo.count({ where: { follower_id: userId } });
  }
}
