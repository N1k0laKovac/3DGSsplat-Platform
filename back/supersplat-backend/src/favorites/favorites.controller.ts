import { Controller, Post, Get, Param, Query, UseGuards } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('favorites')
export class FavoritesController {
  constructor(private favoritesService: FavoritesService) {}

  @UseGuards(JwtAuthGuard)
  @Post(':assetId')
  async toggle(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    return this.favoritesService.toggle(assetId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':assetId/status')
  async isFavorited(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    const favorited = await this.favoritesService.isFavorited(assetId, user.id);
    return { favorited };
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getUserFavorites(@CurrentUser() user: User, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.favoritesService.getUserFavorites(user.id, page || 1, limit || 20);
  }
}
