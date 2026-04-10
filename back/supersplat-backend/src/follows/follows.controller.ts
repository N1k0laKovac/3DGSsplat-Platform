import { Controller, Post, Get, Param, Query, UseGuards } from '@nestjs/common';
import { FollowsService } from './follows.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('follows')
export class FollowsController {
  constructor(private followsService: FollowsService) {}

  @UseGuards(JwtAuthGuard)
  @Post(':userId')
  async toggle(@Param('userId') userId: number, @CurrentUser() user: User) {
    return this.followsService.toggle(user.id, userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':userId/status')
  async isFollowing(@Param('userId') userId: number, @CurrentUser() user: User) {
    return this.followsService.isFollowing(user.id, userId);
  }

  @Get(':userId/followers')
  async getFollowers(@Param('userId') userId: number, @Query('page') page?: number) {
    return this.followsService.getFollowers(userId, page || 1);
  }

  @Get(':userId/following')
  async getFollowing(@Param('userId') userId: number, @Query('page') page?: number) {
    return this.followsService.getFollowing(userId, page || 1);
  }

  @Get(':userId/counts')
  async getCounts(@Param('userId') userId: number) {
    const [followers, following] = await Promise.all([
      this.followsService.getFollowerCount(userId),
      this.followsService.getFollowingCount(userId),
    ]);
    return { followers, following };
  }
}
