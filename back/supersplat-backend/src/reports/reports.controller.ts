import { Controller, Post, Get, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() body: { asset_id: number; reason: string; description?: string }, @CurrentUser() user: User) {
    return this.reportsService.create(user.id, body.asset_id, body.reason, body.description);
  }

  // 用户查看自己的举报
  @UseGuards(JwtAuthGuard)
  @Get('my')
  async findMyReports(@CurrentUser() user: User) {
    return this.reportsService.findByUser(user.id);
  }

  // 管理员查看所有举报
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get()
  async findAll(@Query('page') page?: number, @Query('status') status?: string) {
    return this.reportsService.findAll(page || 1, 20, status);
  }

  // 管理员处理举报
  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put(':id/handle')
  async handle(@Param('id') id: number, @Body() body: { status: 'resolved' | 'dismissed'; admin_reply?: string }, @CurrentUser() user: User) {
    return this.reportsService.handle(id, user.id, body.status, body.admin_reply);
  }
}
