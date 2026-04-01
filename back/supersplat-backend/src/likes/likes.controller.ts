import { Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { LikesService } from './likes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('likes')
export class LikesController {
  constructor(private likesService: LikesService) {}

  @UseGuards(JwtAuthGuard)
  @Post(':assetId')
  async toggle(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    return this.likesService.toggle(assetId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':assetId/status')
  async isLiked(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    const liked = await this.likesService.isLiked(assetId, user.id);
    return { liked };
  }
}
