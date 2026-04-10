import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationRepo: Repository<Notification>,
  ) {}

  async create(data: {
    user_id: number;
    type: string;
    title: string;
    content?: string;
    related_id?: number;
    related_type?: string;
    sender_id?: number;
  }) {
    const notification = this.notificationRepo.create(data);
    return this.notificationRepo.save(notification);
  }

  async findByUser(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.notificationRepo.findAndCount({
      where: { user_id: userId },
      relations: ['sender'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getUnreadCount(userId: number) {
    return this.notificationRepo.count({ where: { user_id: userId, is_read: false } });
  }

  async markAsRead(id: number, userId: number) {
    await this.notificationRepo.update({ id, user_id: userId }, { is_read: true });
    return { success: true };
  }

  async markAllAsRead(userId: number) {
    await this.notificationRepo.update({ user_id: userId, is_read: false }, { is_read: true });
    return { success: true };
  }

  async delete(id: number, userId: number) {
    await this.notificationRepo.delete({ id, user_id: userId });
    return { success: true };
  }
}
