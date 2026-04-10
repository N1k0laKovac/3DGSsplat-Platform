import { Controller, Get, Post, Put, Delete, Param, Query, Body, UseGuards, UseInterceptors, UploadedFile, Res, Req } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response, Request } from 'express';
import { AssetsService } from './assets.service';
import { CreateAssetDto } from './dto/create-asset.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import * as path from 'path';

@Controller('assets')
export class AssetsController {
  constructor(private assetsService: AssetsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 500 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (['.ply', '.splat', '.spz', '.ksplat'].includes(ext)) {
        cb(null, true);
      } else {
        cb(new Error('仅支持 .ply, .splat, .spz, .ksplat 格式文件'), false);
      }
    },
  }))
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body() createAssetDto: CreateAssetDto,
    @CurrentUser() user: User,
  ) {
    if (typeof createAssetDto.tags === 'string') {
      createAssetDto.tags = (createAssetDto.tags as string).split(',').map(t => t.trim()).filter(Boolean);
    }
    if (typeof createAssetDto.is_public === 'string') {
      createAssetDto.is_public = createAssetDto.is_public === 'true';
    }
    return this.assetsService.create(file, createAssetDto, user);
  }

  @Get()
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('tag') tag?: string,
    @Query('letter') letter?: string,
    @Query('sort') sort?: string,
  ) {
    return this.assetsService.findAll({ page, limit, search, tag, letter, sort, onlyPublic: false });
  }

  @Get('hot')
  async getHotAssets(@Query('limit') limit?: number) {
    return this.assetsService.getHotAssets(limit || 10);
  }

  @Get('recent')
  async getRecentAssets(@Query('limit') limit?: number) {
    return this.assetsService.getRecentAssets(limit || 10);
  }

  // 浏览历史
  @UseGuards(JwtAuthGuard)
  @Get('history/views')
  async getViewHistory(@CurrentUser() user: User, @Query('page') page?: number) {
    return this.assetsService.getViewHistory(user.id, page || 1);
  }

  // 下载历史
  @UseGuards(JwtAuthGuard)
  @Get('history/downloads')
  async getDownloadHistory(@CurrentUser() user: User, @Query('page') page?: number) {
    return this.assetsService.getDownloadHistory(user.id, page || 1);
  }

  @Get(':id')
  async findOne(@Param('id') id: number, @Req() req: Request) {
    const user = (req as any).user;
    return this.assetsService.findOne(id, user?.id);
  }

  @Get(':id/download')
  async download(@Param('id') id: number, @Res() res: Response, @Req() req: Request) {
    const user = (req as any).user;
    const asset = await this.assetsService.download(id, user?.id);
    res.download(path.resolve(asset.file_path), asset.filename);
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async update(@Param('id') id: number, @Body() updateData: any, @CurrentUser() user: User) {
    return this.assetsService.update(id, updateData, user);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: number, @CurrentUser() user: User) {
    return this.assetsService.remove(id, user);
  }
}
