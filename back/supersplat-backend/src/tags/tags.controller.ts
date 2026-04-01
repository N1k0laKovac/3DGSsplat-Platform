import { Controller, Get, Query } from '@nestjs/common';
import { TagsService } from './tags.service';

@Controller('tags')
export class TagsController {
  constructor(private tagsService: TagsService) {}

  @Get()
  async findAll() {
    return this.tagsService.findAll();
  }

  @Get('popular')
  async getPopular(@Query('limit') limit?: number) {
    return this.tagsService.getPopular(limit || 20);
  }

  @Get('search')
  async search(@Query('q') keyword: string) {
    return this.tagsService.search(keyword || '');
  }
}
