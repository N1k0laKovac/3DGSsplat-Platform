import { Controller, Post, Put, Get, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AccessRequestsService } from './access-requests.service';
import { CreateAccessRequestDto, ReviewAccessRequestDto, RevokeAccessDto } from './dto/access-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('access-requests')
@UseGuards(JwtAuthGuard)
export class AccessRequestsController {
  constructor(private accessRequestsService: AccessRequestsService) {}

  // 用户提交申请
  @Post()
  async create(@Body() dto: CreateAccessRequestDto, @CurrentUser() user: User) {
    return this.accessRequestsService.create(dto, user);
  }

  // 发布者审核申请
  @Put(':id/review')
  async review(@Param('id') id: number, @Body() dto: ReviewAccessRequestDto, @CurrentUser() user: User) {
    return this.accessRequestsService.review(id, dto, user);
  }

  // 发布者撤销授权
  @Put(':id/revoke')
  async revoke(@Param('id') id: number, @Body() dto: RevokeAccessDto, @CurrentUser() user: User) {
    return this.accessRequestsService.revoke(id, user, dto.reason);
  }

  // 获取某素材的所有申请
  @Get('asset/:assetId')
  async findByAsset(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    return this.accessRequestsService.findByAsset(assetId, user);
  }

  // 获取当前用户收到的待审核申请（作为发布者）
  @Get('pending')
  async findPending(@CurrentUser() user: User) {
    return this.accessRequestsService.findPendingForOwner(user.id);
  }

  // 获取当前用户已批准的授权列表（可撤销）
  @Get('approved')
  async findApproved(@CurrentUser() user: User) {
    return this.accessRequestsService.findApprovedForOwner(user.id);
  }

  // 获取当前用户提交的所有申请
  @Get('my')
  async findMyRequests(@CurrentUser() user: User) {
    return this.accessRequestsService.findByUser(user.id);
  }

  // 检查用户对某素材的访问权限
  @Get('status/:assetId')
  async getStatus(@Param('assetId') assetId: number, @CurrentUser() user: User) {
    const hasAccess = await this.accessRequestsService.hasAccess(assetId, user.id);
    const requestStatus = await this.accessRequestsService.getRequestStatus(assetId, user.id);
    return { hasAccess, ...requestStatus };
  }

  // 批量检查用户对多个素材的授权状态
  @Post('batch-check')
  async batchCheck(@Body() body: { asset_ids: number[] }, @CurrentUser() user: User) {
    return this.accessRequestsService.batchCheckAccess(body.asset_ids || [], user.id);
  }
}
