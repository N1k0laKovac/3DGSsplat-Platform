import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { User } from '../entities/user.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private commentRepository: Repository<Comment>,
  ) {}

  async create(createCommentDto: CreateCommentDto, user: User) {
    const comment = this.commentRepository.create({
      content: createCommentDto.content,
      asset_id: createCommentDto.asset_id,
      user_id: user.id,
      parent_id: createCommentDto.parent_id ?? undefined,
    });
    return this.commentRepository.save(comment);
  }

  async findByAsset(assetId: number) {
    return this.commentRepository.find({
      where: { asset_id: assetId },
      relations: ['user'],
      order: { created_at: 'DESC' },
    });
  }

  async remove(id: number, user: User) {
    const comment = await this.commentRepository.findOne({ where: { id } });
    if (!comment) throw new NotFoundException('评论不存在');
    if (comment.user_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('无权删除此评论');
    }
    return this.commentRepository.delete(id);
  }

  async countByAsset(assetId: number) {
    return this.commentRepository.count({ where: { asset_id: assetId } });
  }
}
