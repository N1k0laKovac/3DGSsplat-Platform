import { Controller, Post, Get, Param, Body, Query, UseGuards } from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('ratings')
export class RatingsController {
  constructor(private ratingsService: RatingsService) {}

  @UseGuards(JwtAuthGuard)
  @Post(':assetId')
  async rate(@Param('assetId') assetId: number, @Body() body: { score: number; review?: string }, @CurrentUser() user: User) {
    return this.ratingsService.rate(user.id, assetId, body.score, body.review);
  }

  @Get(':assetId/average')
  async getAverage(@Param('assetId') assetId: number) {
    return this.ratingsService.getAssetRating(assetId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':assetId/my')
  async getMyRating(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    return this.ratingsService.getUserRating(user.id, assetId);
  }

  @Get(':assetId/reviews')
  async getReviews(@Param('assetId') assetId: number, @Query('page') page?: number) {
    return this.ratingsService.getAssetReviews(assetId, page || 1);
  }
}
