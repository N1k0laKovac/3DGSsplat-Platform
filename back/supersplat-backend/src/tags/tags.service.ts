import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from '../entities/tag.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
  ) {}

  async findAll() {
    return this.tagRepository.find({ order: { name: 'ASC' } });
  }

  async findOrCreate(names: string[]): Promise<Tag[]> {
    const tags: Tag[] = [];
    for (const name of names) {
      const trimmed = name.trim().toLowerCase();
      if (!trimmed) continue;
      let tag = await this.tagRepository.findOne({ where: { name: trimmed } });
      if (!tag) {
        tag = this.tagRepository.create({ name: trimmed });
        tag = await this.tagRepository.save(tag);
      }
      tags.push(tag);
    }
    return tags;
  }

  async getPopular(limit = 5) {
    return this.tagRepository
      .createQueryBuilder('tag')
      .leftJoin('tag.assets', 'asset')
      .addSelect('COUNT(asset.id)', 'assetCount')
      .groupBy('tag.id')
      .having('COUNT(asset.id) > 0')
      .orderBy('assetCount', 'DESC')
      .limit(limit)
      .getRawAndEntities()
      .then(result => {
        return result.entities.map((tag, i) => ({
          ...tag,
          asset_count: parseInt(result.raw[i]?.assetCount || '0'),
        }));
      });
  }

  async search(keyword: string) {
    return this.tagRepository
      .createQueryBuilder('tag')
      .where('tag.name LIKE :keyword', { keyword: `%${keyword}%` })
      .orderBy('tag.name', 'ASC')
      .getMany();
  }
}
