import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Asset } from '../entities/asset.entity';
import { User } from '../entities/user.entity';
import { Tag } from '../entities/tag.entity';
import { ViewHistory } from '../entities/view-history.entity';
import { DownloadHistory } from '../entities/download-history.entity';
import { CreateAssetDto } from './dto/create-asset.dto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AssetsService {
  constructor(
    @InjectRepository(Asset)
    private assetRepository: Repository<Asset>,
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
    @InjectRepository(ViewHistory)
    private viewHistoryRepo: Repository<ViewHistory>,
    @InjectRepository(DownloadHistory)
    private downloadHistoryRepo: Repository<DownloadHistory>,
  ) {}

  async create(file: Express.Multer.File, createAssetDto: CreateAssetDto, user: User) {
    const uploadDir = process.env.UPLOAD_DIR || './public/assets';
    const thumbnailDir = process.env.THUMBNAIL_DIR || './public/thumbnails';

    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    if (!fs.existsSync(thumbnailDir)) fs.mkdirSync(thumbnailDir, { recursive: true });

    const filename = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(uploadDir, filename);

    fs.writeFileSync(filePath, file.buffer);

    // 生成 SVG 占位缩略图
    const svgThumbnailFilename = `${Date.now()}-thumb.svg`;
    const svgThumbnailPath = path.join(thumbnailDir, svgThumbnailFilename);
    const hue = Math.abs(createAssetDto.name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:hsl(${hue},70%,20%)"/>
      <stop offset="100%" style="stop-color:hsl(${(hue + 60) % 360},60%,35%)"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="45%" r="35%">
      <stop offset="0%" style="stop-color:hsl(${hue},80%,65%);stop-opacity:0.6"/>
      <stop offset="100%" style="stop-color:hsl(${hue},80%,65%);stop-opacity:0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <ellipse cx="256" cy="230" rx="120" ry="120" fill="url(#glow)"/>
  <g transform="translate(256,230)" fill="none" stroke="hsl(${hue},80%,75%)" stroke-width="1.5" opacity="0.5">
    ${Array.from({length: 40}, () => {
      const angle = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 100;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r * 0.8;
      const size = 1 + Math.random() * 3;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="hsl(${(hue + Math.random() * 40) % 360},70%,70%)" stroke="none" opacity="${(0.3 + Math.random() * 0.7).toFixed(2)}"/>`;
    }).join('\n    ')}
  </g>
  <text x="256" y="400" text-anchor="middle" fill="hsl(${hue},60%,80%)" font-family="system-ui,sans-serif" font-size="28" font-weight="600" opacity="0.9">3DGS</text>
  <text x="256" y="440" text-anchor="middle" fill="hsl(${hue},40%,65%)" font-family="system-ui,sans-serif" font-size="16" opacity="0.7">${file.originalname.length > 25 ? file.originalname.slice(0, 22) + '...' : file.originalname}</text>
</svg>`;
    fs.writeFileSync(svgThumbnailPath, svg);

    // 处理标签
    let tags: Tag[] = [];
    if (createAssetDto.tags && createAssetDto.tags.length > 0) {
      for (const tagName of createAssetDto.tags) {
        const trimmed = tagName.trim().toLowerCase();
        if (!trimmed) continue;
        let tag = await this.tagRepository.findOne({ where: { name: trimmed } });
        if (!tag) {
          tag = this.tagRepository.create({ name: trimmed });
          tag = await this.tagRepository.save(tag);
        }
        tags.push(tag);
      }
    }

    const asset = this.assetRepository.create({
      name: createAssetDto.name,
      filename,
      file_path: filePath,
      thumbnail_path: `/public/thumbnails/${svgThumbnailFilename}`,
      description: createAssetDto.description,
      is_public: createAssetDto.is_public ?? true,
      is_locked: false,
      uploader_id: user.id,
      file_size: file.size,
      tags,
    });

    return this.assetRepository.save(asset);
  }

  async findAll(options: {
    page?: number;
    limit?: number;
    search?: string;
    tag?: string;
    letter?: string;
    sort?: string;
    userId?: number;
    onlyPublic?: boolean;
  }) {
    const { page = 1, limit = 20, search, tag, letter, sort = 'newest', userId, onlyPublic = false } = options;

    const query = this.assetRepository.createQueryBuilder('asset')
      .leftJoinAndSelect('asset.uploader', 'uploader')
      .leftJoinAndSelect('asset.tags', 'tag');

    if (onlyPublic) {
      query.andWhere('asset.is_public = :isPublic', { isPublic: true });
    }

    if (search) {
      query.andWhere('(asset.name LIKE :search OR asset.description LIKE :search)', {
        search: `%${search}%`,
      });
    }

    if (tag) {
      query.andWhere('tag.name = :tagName', { tagName: tag });
    }

    if (letter) {
      query.andWhere('asset.name LIKE :letter', { letter: `${letter}%` });
    }

    if (userId) {
      query.andWhere('asset.uploader_id = :userId', { userId });
    }

    switch (sort) {
      case 'popular':
        query.orderBy('asset.like_count', 'DESC');
        break;
      case 'most_viewed':
        query.orderBy('asset.view_count', 'DESC');
        break;
      case 'most_downloaded':
        query.orderBy('asset.download_count', 'DESC');
        break;
      case 'oldest':
        query.orderBy('asset.upload_time', 'ASC');
        break;
      case 'name_asc':
        query.orderBy('asset.name', 'ASC');
        break;
      case 'name_desc':
        query.orderBy('asset.name', 'DESC');
        break;
      default:
        query.orderBy('asset.upload_time', 'DESC');
    }

    const [items, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number, userId?: number) {
    const asset = await this.assetRepository.findOne({
      where: { id },
      relations: ['uploader', 'tags'],
    });
    if (!asset) throw new NotFoundException('素材不存在');

    // 增加浏览量
    await this.assetRepository.increment({ id }, 'view_count', 1);
    asset.view_count += 1;

    // 记录浏览历史
    if (userId) {
      this.viewHistoryRepo.save(this.viewHistoryRepo.create({
        user_id: userId,
        asset_id: id,
      })).catch(() => {});
    }

    return asset;
  }

  async remove(id: number, user: User) {
    const asset = await this.assetRepository.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('素材不存在');

    if (user.role !== 'admin' && asset.uploader_id !== user.id) {
      throw new ForbiddenException('无权删除此素材');
    }

    if (fs.existsSync(asset.file_path)) fs.unlinkSync(asset.file_path);

    return this.assetRepository.delete(id);
  }

  async update(id: number, updateData: Partial<Asset>, user: User) {
    const asset = await this.assetRepository.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('素材不存在');

    if (user.role !== 'admin' && asset.uploader_id !== user.id) {
      throw new ForbiddenException('无权修改此素材');
    }

    await this.assetRepository.update(id, updateData);
    return this.assetRepository.findOne({ where: { id }, relations: ['uploader', 'tags'] });
  }

  async download(id: number, userId?: number) {
    const asset = await this.assetRepository.findOne({ where: { id } });
    if (!asset) throw new NotFoundException('素材不存在');

    await this.assetRepository.increment({ id }, 'download_count', 1);

    // 记录下载历史
    this.downloadHistoryRepo.save(this.downloadHistoryRepo.create({
      user_id: userId || null,
      asset_id: id,
    })).catch(() => {});

    return asset;
  }

  async getHotAssets(limit = 10) {
    return this.assetRepository.find({
      relations: ['uploader', 'tags'],
      order: { like_count: 'DESC' },
      take: limit,
    });
  }

  async getRecentAssets(limit = 10) {
    return this.assetRepository.find({
      relations: ['uploader', 'tags'],
      order: { upload_time: 'DESC' },
      take: limit,
    });
  }

  // 用户浏览历史
  async getViewHistory(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.viewHistoryRepo.findAndCount({
      where: { user_id: userId },
      relations: ['asset', 'asset.uploader', 'asset.tags'],
      order: { viewed_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }

  // 用户下载历史
  async getDownloadHistory(userId: number, page = 1, limit = 20) {
    const [items, total] = await this.downloadHistoryRepo.findAndCount({
      where: { user_id: userId },
      relations: ['asset', 'asset.uploader', 'asset.tags'],
      order: { downloaded_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, totalPages: Math.ceil(total / limit) };
  }
}
