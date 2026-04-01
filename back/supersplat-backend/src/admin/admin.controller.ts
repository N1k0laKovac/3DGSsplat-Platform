import { Controller, Get, Put, Delete, Param, Query, Body, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('stats')
  async getStats() {
    return this.adminService.getStats();
  }

  @Get('users')
  async getUsers(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.adminService.getUsers(page || 1, limit || 20);
  }

  @Put('users/:id/role')
  async updateUserRole(@Param('id') id: number, @Body('role') role: string) {
    return this.adminService.updateUserRole(id, role);
  }

  @Put('users/:id/toggle-active')
  async toggleUserActive(@Param('id') id: number) {
    return this.adminService.toggleUserActive(id);
  }

  @Get('assets')
  async getAssets(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.adminService.getAssets(page || 1, limit || 20);
  }

  @Put('assets/:id/toggle-lock')
  async toggleAssetLock(@Param('id') id: number) {
    return this.adminService.toggleAssetLock(id);
  }

  @Put('assets/:id/toggle-public')
  async toggleAssetPublic(@Param('id') id: number) {
    return this.adminService.toggleAssetPublic(id);
  }

  @Delete('comments/:id')
  async deleteComment(@Param('id') id: number) {
    return this.adminService.deleteComment(id);
  }
}
