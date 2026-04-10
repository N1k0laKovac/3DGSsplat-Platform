import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from '../entities/announcement.entity';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private announcementRepo: Repository<Announcement>,
  ) {}

  async findAll(onlyActive = true) {
    const where: any = {};
    if (onlyActive) where.is_active = true;
    return this.announcementRepo.find({
      where,
      relations: ['author'],
      order: { is_pinned: 'DESC', created_at: 'DESC' },
    });
  }

  async create(data: { title: string; content: string; type?: string; is_pinned?: boolean }, authorId: number) {
    const announcement = this.announcementRepo.create({ ...data, author_id: authorId });
    return this.announcementRepo.save(announcement);
  }

  async update(id: number, data: Partial<Announcement>) {
    await this.announcementRepo.update(id, data);
    return this.announcementRepo.findOne({ where: { id }, relations: ['author'] });
  }

  async remove(id: number) {
    return this.announcementRepo.delete(id);
  }
}
