import { Controller, Get, Put, Param, Body, UseGuards, Query } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() user: User) {
    return this.usersService.findById(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Put('me')
  async updateMe(@CurrentUser() user: User, @Body() updateData: { bio?: string; avatar?: string; email?: string }) {
    return this.usersService.updateProfile(user.id, updateData);
  }

  @Get(':id')
  async getUser(@Param('id') id: number) {
    return this.usersService.findById(id);
  }

  @Get(':id/assets')
  async getUserAssets(@Param('id') id: number, @Query('page') page?: number, @Query('limit') limit?: number) {
    return this.usersService.getUserAssets(id, page || 1, limit || 20);
  }

  @Get(':id/stats')
  async getUserStats(@Param('id') id: number) {
    return this.usersService.getUserStats(id);
  }
}
