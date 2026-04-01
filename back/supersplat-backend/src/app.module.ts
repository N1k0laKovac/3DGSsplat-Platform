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
import { User } from './entities/user.entity';
import { Asset } from './entities/asset.entity';
import { Comment } from './entities/comment.entity';
import { Like } from './entities/like.entity';
import { Tag } from './entities/tag.entity';
import { Favorite } from './entities/favorite.entity';
import { AccessRequest } from './entities/access-request.entity';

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
        entities: [User, Asset, Comment, Like, Tag, Favorite, AccessRequest],
        synchronize: true,
        autoLoadEntities: true,
      }),
    }),

    // 全局 JWT 模块 - 使用 registerAsync 确保 .env 已加载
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
  ],
})
export class AppModule {}
