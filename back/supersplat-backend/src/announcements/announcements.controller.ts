import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { AnnouncementsService } from './announcements.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('announcements')
export class AnnouncementsController {
  constructor(private announcementsService: AnnouncementsService) {}

  @Get()
  async findAll() {
    return this.announcementsService.findAll(true);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('all')
  async findAllAdmin() {
    return this.announcementsService.findAll(false);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post()
  async create(@Body() body: { title: string; content: string; type?: string; is_pinned?: boolean }, @CurrentUser() user: User) {
    return this.announcementsService.create(body, user.id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Put(':id')
  async update(@Param('id') id: number, @Body() body: any) {
    return this.announcementsService.update(id, body);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(':id')
  async remove(@Param('id') id: number) {
    return this.announcementsService.remove(id);
  }
}
