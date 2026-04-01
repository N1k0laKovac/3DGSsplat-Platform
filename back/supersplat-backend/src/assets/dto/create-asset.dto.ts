import { IsOptional, IsString } from 'class-validator';

export class CreateAssetDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  is_public?: any;  // multipart/form-data 传来的是字符串，在 controller 中手动转换

  @IsOptional()
  is_locked?: any;

  @IsOptional()
  tags?: string[];
}
