import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { InventoryStockStatus } from '../../../common/enums/inventory-stock-status.enum';

export class QueryInventoryDto {
  @ApiPropertyOptional({
    example: '4d7dd0ef-0d6b-4a36-98b6-1177a7d1db96',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  published?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  available?: boolean;

  @ApiPropertyOptional({
    enum: InventoryStockStatus,
    example: InventoryStockStatus.LOW_STOCK,
  })
  @IsOptional()
  @IsEnum(InventoryStockStatus)
  stockStatus?: InventoryStockStatus;

  @ApiPropertyOptional({ example: 'croissant' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  search?: string;
}
