import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from './auth/auth.module';
import { AssetsModule } from './assets/assets.module';
import { CommentsModule } from './comments/comments.module';
import { LikesModule } from './likes/likes.module';
import { TagsModule } from './tags/tags.module';
import { FavoritesModule } from './favorites/favorites.module';
import { UsersModule } from './users/users.module';
import { AdminModule } from './admin/admin.module';
import { AccessRequestsModule } from './access-requests/access-requests.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FollowsModule } from './follows/follows.module';
import { RatingsModule } from './ratings/ratings.module';
import { ReportsModule } from './reports/reports.module';
import { AnnouncementsModule } from './announcements/announcements.module';
import { User } from './entities/user.entity';
import { Asset } from './entities/asset.entity';
import { Comment } from './entities/comment.entity';
import { Like } from './entities/like.entity';
import { Tag } from './entities/tag.entity';
import { Favorite } from './entities/favorite.entity';
import { AccessRequest } from './entities/access-request.entity';
import { Notification } from './entities/notification.entity';
import { ViewHistory } from './entities/view-history.entity';
import { DownloadHistory } from './entities/download-history.entity';
import { Report } from './entities/report.entity';
import { UserFollow } from './entities/user-follow.entity';
import { AssetRating } from './entities/asset-rating.entity';
import { Announcement } from './entities/announcement.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql' as const,
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        entities: [User, Asset, Comment, Like, Tag, Favorite, AccessRequest, Notification, ViewHistory, DownloadHistory, Report, UserFollow, AssetRating, Announcement],
        synchronize: true,
        autoLoadEntities: true,
      }),
    }),

    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'supersplat-jwt-secret-2026-default-key-please-change',
        signOptions: {
          expiresIn: '7d' as const,
        },
      }),
    }),

    AuthModule,
    AssetsModule,
    CommentsModule,
    LikesModule,
    TagsModule,
    FavoritesModule,
    UsersModule,
    AdminModule,
    AccessRequestsModule,
    NotificationsModule,
    FollowsModule,
    RatingsModule,
    ReportsModule,
    AnnouncementsModule,
  ],
})
export class AppModule {}
