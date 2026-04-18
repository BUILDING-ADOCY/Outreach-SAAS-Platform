import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { InventoryUploadStatus } from '../../../common/enums/inventory-upload-status.enum';

export class QueryInventoryUploadsDto {
  @ApiPropertyOptional({
    enum: InventoryUploadStatus,
    example: InventoryUploadStatus.VALIDATED,
  })
  @IsOptional()
  @IsEnum(InventoryUploadStatus)
  status?: InventoryUploadStatus;

  @ApiPropertyOptional({
    example: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
