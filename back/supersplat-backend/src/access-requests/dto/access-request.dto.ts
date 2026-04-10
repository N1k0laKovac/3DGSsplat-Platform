import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateAccessRequestDto {
  @IsNotEmpty()
  @IsNumber()
  asset_id: number;

  @IsOptional()
  @IsString()
  message?: string;
}

export class ReviewAccessRequestDto {
  @IsNotEmpty()
  @IsString()
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  reply?: string;
}

export class RevokeAccessDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
