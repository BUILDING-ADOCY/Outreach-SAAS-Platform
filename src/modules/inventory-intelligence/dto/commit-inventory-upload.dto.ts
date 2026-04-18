import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class CommitInventoryUploadDto {
  @ApiPropertyOptional({
    example: false,
    description: 'Allow stock to dip below zero. Restricted to owner and admin roles.',
  })
  @IsOptional()
  @IsBoolean()
  allowNegativeOverride?: boolean;
}
