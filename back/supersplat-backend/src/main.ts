import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 全局验证管道
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }));

  // 开启 CORS - 允许前端和编辑器访问
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
    methods: 'GET,POST,PUT,DELETE,PATCH,OPTIONS',
    allowedHeaders: 'Content-Type, Authorization',
    credentials: true,
  });

  // SplatVerse 编辑器静态文件 — 直接指向 supersplat 构建产物，免去手动复制
  app.useStaticAssets(join(__dirname, '..', '..', '..', 'supersplat', 'dist'), { prefix: '/editor/' });

  // 静态文件服务 - 缩略图和上传文件
  app.useStaticAssets(join(__dirname, '..', 'public'), { prefix: '/public/' });

  await app.listen(3000);
  console.log('SplatVerse 后端已启动：http://localhost:3000');
}

bootstrap();
