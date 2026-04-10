import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from '../entities/report.entity';
import { Asset } from '../entities/asset.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private reportRepo: Repository<Report>,
    @InjectRepository(Asset)
    private assetRepo: Repository<Asset>,
  ) {}

  async create(userId: number, assetId: number, reason: string, description?: string) {
    const asset = await this.assetRepo.findOne({ where: { id: assetId } });
    if (!asset) throw new NotFoundException('素材不存在');

    const report = this.reportRepo.create({
      reporter_id: userId,
      asset_id: assetId,
      reason,
      description: description || null,
    });
    return this.reportRepo.save(report);
  }

  async findAll(page = 1, limit = 20, status?: string) {
    const where: any = {};
    if (status) where.status = status;

    const [items, total] = await this.reportRepo.findAndCount({
      where,
      relations: ['reporter', 'asset', 'asset.uploader', 'handler'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findByUser(userId: number) {
    return this.reportRepo.find({
      where: { reporter_id: userId },
      relations: ['asset', 'handler'],
      order: { created_at: 'DESC' },
    });
  }

  async handle(reportId: number, handlerId: number, status: 'resolved' | 'dismissed', adminReply?: string) {
    const report = await this.reportRepo.findOne({ where: { id: reportId } });
    if (!report) throw new NotFoundException('举报不存在');

    report.status = status;
    report.handler_id = handlerId;
    report.admin_reply = adminReply || null;
    return this.reportRepo.save(report);
  }
}
