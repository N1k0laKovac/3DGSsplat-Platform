import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessRequest } from '../entities/access-request.entity';
import { Asset } from '../entities/asset.entity';
import { User } from '../entities/user.entity';
import { CreateAccessRequestDto, ReviewAccessRequestDto } from './dto/access-request.dto';

@Injectable()
export class AccessRequestsService {
  constructor(
    @InjectRepository(AccessRequest)
    private requestRepository: Repository<AccessRequest>,
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
  ) {}

  // 用户申请访问非公开素材
  async create(dto: CreateAccessRequestDto, user: User) {
    const asset = await this.assetRepository.findOne({ where: { id: dto.asset_id }, relations: ['uploader'] });
    if (!asset) throw new NotFoundException('素材不存在');

    if (asset.is_public) throw new ConflictException('该素材是公开的，无需申请');
    if (asset.uploader_id === user.id) throw new ConflictException('不能申请自己的素材');

    // 检查是否已申请过
    const existing = await this.requestRepository.findOne({
      where: { requester_id: user.id, asset_id: dto.asset_id },
    });
    if (existing) {
      if (existing.status === 'pending') throw new ConflictException('已提交过申请，请等待审核');
      if (existing.status === 'approved') throw new ConflictException('已获得授权');
      // 如果之前被拒绝了，可以重新申请
      existing.status = 'pending';
      existing.message = dto.message || null;
      existing.reply = null;
      existing.reviewer_id = null;
      return this.requestRepository.save(existing);
    }

    const request = this.requestRepository.create({
      requester_id: user.id,
      asset_id: dto.asset_id,
      message: dto.message ?? undefined,
      status: 'pending',
    });
    return this.requestRepository.save(request);
  }

  // 发布者审核申请
  async review(requestId: number, dto: ReviewAccessRequestDto, user: User) {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
      relations: ['asset'],
    });
    if (!request) throw new NotFoundException('申请不存在');

    // 只有素材发布者或管理员能审核
    const asset = await this.assetRepository.findOne({ where: { id: request.asset_id } });
    if (!asset) throw new NotFoundException('素材不存在');
    if (asset.uploader_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('无权审核此申请');
    }

    request.status = dto.status;
    request.reply = dto.reply || null;
    request.reviewer_id = user.id;
    return this.requestRepository.save(request);
  }

  // 获取某个素材的所有申请（发布者视角）
  async findByAsset(assetId: number, user: User) {
    const asset = await this.assetRepository.findOne({ where: { id: assetId } });
    if (!asset) throw new NotFoundException('素材不存在');
    if (asset.uploader_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('无权查看此素材的申请列表');
    }

    return this.requestRepository.find({
      where: { asset_id: assetId },
      relations: ['requester'],
      order: { created_at: 'DESC' },
    });
  }

  // 获取用户收到的所有待审核申请（作为发布者）
  async findPendingForOwner(userId: number) {
    return this.requestRepository
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.requester', 'requester')
      .leftJoinAndSelect('req.asset', 'asset')
      .where('asset.uploader_id = :userId', { userId })
      .andWhere('req.status = :status', { status: 'pending' })
      .orderBy('req.created_at', 'DESC')
      .getMany();
  }

  // 获取当前用户提交的所有申请
  async findByUser(userId: number) {
    return this.requestRepository.find({
      where: { requester_id: userId },
      relations: ['asset', 'asset.uploader'],
      order: { created_at: 'DESC' },
    });
  }

  // 检查用户是否有权访问某个素材
  async hasAccess(assetId: number, userId: number): Promise<boolean> {
    const asset = await this.assetRepository.findOne({ where: { id: assetId } });
    if (!asset) return false;
    if (asset.is_public) return true;
    if (asset.uploader_id === userId) return true;

    const approved = await this.requestRepository.findOne({
      where: { asset_id: assetId, requester_id: userId, status: 'approved' },
    });
    return !!approved;
  }

  // 获取用户对某个素材的申请状态
  async getRequestStatus(assetId: number, userId: number) {
    const request = await this.requestRepository.findOne({
      where: { asset_id: assetId, requester_id: userId },
    });
    return {
      hasRequested: !!request,
      status: request?.status || null,
      reply: request?.reply || null,
    };
  }
}
