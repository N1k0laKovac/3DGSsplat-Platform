import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessRequest } from '../entities/access-request.entity';
import { Asset } from '../entities/asset.entity';
import { User } from '../entities/user.entity';
import { CreateAccessRequestDto, ReviewAccessRequestDto } from './dto/access-request.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AccessRequestsService {
  constructor(
    @InjectRepository(AccessRequest)
    private requestRepository: Repository<AccessRequest>,
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
    private notificationsService: NotificationsService,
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
      // 如果之前被拒绝或撤销了，可以重新申请
      existing.status = 'pending';
      existing.message = dto.message || null;
      existing.reply = null;
      existing.reviewer_id = null;
      const saved = await this.requestRepository.save(existing);

      // 通知素材发布者
      await this.notificationsService.create({
        user_id: asset.uploader_id,
        type: 'access_requested',
        title: '新的访问申请',
        content: `用户 ${user.username} 重新申请访问您的素材「${asset.name}」`,
        related_id: asset.id,
        related_type: 'asset',
        sender_id: user.id,
      });

      return saved;
    }

    const request = this.requestRepository.create({
      requester_id: user.id,
      asset_id: dto.asset_id,
      message: dto.message ?? undefined,
      status: 'pending',
    });
    const saved = await this.requestRepository.save(request);

    // 通知素材发布者
    await this.notificationsService.create({
      user_id: asset.uploader_id,
      type: 'access_requested',
      title: '新的访问申请',
      content: `用户 ${user.username} 申请访问您的素材「${asset.name}」`,
      related_id: asset.id,
      related_type: 'asset',
      sender_id: user.id,
    });

    return saved;
  }

  // 发布者审核申请
  async review(requestId: number, dto: ReviewAccessRequestDto, user: User) {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
      relations: ['asset'],
    });
    if (!request) throw new NotFoundException('申请不存在');

    const asset = await this.assetRepository.findOne({ where: { id: request.asset_id } });
    if (!asset) throw new NotFoundException('素材不存在');
    if (asset.uploader_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('无权审核此申请');
    }

    request.status = dto.status;
    request.reply = dto.reply || null;
    request.reviewer_id = user.id;
    const saved = await this.requestRepository.save(request);

    // 通知申请者
    const notifType = dto.status === 'approved' ? 'access_approved' : 'access_rejected';
    const notifTitle = dto.status === 'approved' ? '访问申请已通过' : '访问申请被拒绝';
    const notifContent = dto.status === 'approved'
      ? `您对素材「${asset.name}」的访问申请已被批准`
      : `您对素材「${asset.name}」的访问申请已被拒绝${dto.reply ? '，原因：' + dto.reply : ''}`;

    await this.notificationsService.create({
      user_id: request.requester_id,
      type: notifType,
      title: notifTitle,
      content: notifContent,
      related_id: asset.id,
      related_type: 'asset',
      sender_id: user.id,
    });

    return saved;
  }

  // 发布者撤销已批准的授权
  async revoke(requestId: number, user: User, reason?: string) {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
      relations: ['asset'],
    });
    if (!request) throw new NotFoundException('申请不存在');

    const asset = await this.assetRepository.findOne({ where: { id: request.asset_id } });
    if (!asset) throw new NotFoundException('素材不存在');
    if (asset.uploader_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('无权撤销此授权');
    }

    if (request.status !== 'approved') {
      throw new ConflictException('只能撤销已批准的授权');
    }

    request.status = 'revoked';
    request.reply = reason || '授权已被撤销';
    request.reviewer_id = user.id;
    const saved = await this.requestRepository.save(request);

    // 通知被撤销者
    await this.notificationsService.create({
      user_id: request.requester_id,
      type: 'access_revoked',
      title: '授权已被撤销',
      content: `您对素材「${asset.name}」的访问授权已被撤销${reason ? '，原因：' + reason : ''}`,
      related_id: asset.id,
      related_type: 'asset',
      sender_id: user.id,
    });

    return saved;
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

  // 获取发布者已批准的授权列表（用于管理和撤销）
  async findApprovedForOwner(userId: number) {
    return this.requestRepository
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.requester', 'requester')
      .leftJoinAndSelect('req.asset', 'asset')
      .where('asset.uploader_id = :userId', { userId })
      .andWhere('req.status = :status', { status: 'approved' })
      .orderBy('req.updated_at', 'DESC')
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
    const asset = await this.assetRepository.findOne({ where: { id: assetId } });
    const isOwner = asset ? asset.uploader_id === userId : false;

    const request = await this.requestRepository.findOne({
      where: { asset_id: assetId, requester_id: userId },
    });
    return {
      isOwner,
      hasRequested: !!request,
      status: request?.status || null,
      reply: request?.reply || null,
    };
  }

  // 批量检查用户对多个素材的授权状态
  async batchCheckAccess(assetIds: number[], userId: number): Promise<Record<number, string>> {
    if (!assetIds.length || !userId) return {};

    const assets = await this.assetRepository.findByIds(assetIds);
    const requests = await this.requestRepository
      .createQueryBuilder('req')
      .where('req.requester_id = :userId', { userId })
      .andWhere('req.asset_id IN (:...assetIds)', { assetIds })
      .getMany();

    const requestMap = new Map(requests.map(r => [r.asset_id, r.status]));
    const result: Record<number, string> = {};

    for (const asset of assets) {
      if (asset.is_public) {
        result[asset.id] = 'public';
      } else if (asset.uploader_id === userId) {
        result[asset.id] = 'owner';
      } else if (requestMap.get(asset.id) === 'approved') {
        result[asset.id] = 'approved';
      } else if (requestMap.get(asset.id) === 'pending') {
        result[asset.id] = 'pending';
      } else if (requestMap.get(asset.id) === 'revoked') {
        result[asset.id] = 'revoked';
      } else {
        result[asset.id] = 'none';
      }
    }
    return result;
  }
}
