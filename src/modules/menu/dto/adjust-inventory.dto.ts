import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  NotEquals,
} from 'class-validator';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';

export class AdjustInventoryDto {
  @ApiPropertyOptional({
    example: '4d7dd0ef-0d6b-4a36-98b6-1177a7d1db96',
  })
  @IsOptional()
  @IsUUID()
  locationId?: string;

  @ApiProperty({
    enum: InventoryMovementType,
    example: InventoryMovementType.RESTOCK,
  })
  @IsEnum(InventoryMovementType)
  type: InventoryMovementType;

  @ApiProperty({
    example: 12,
    description:
      'Positive numbers add stock and negative numbers deduct stock.',
  })
  @Type(() => Number)
  @IsInt()
  @NotEquals(0)
  quantityChange: number;

  @ApiPropertyOptional({ example: 3.25, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost?: number;

  @ApiPropertyOptional({ example: 'Weekly production batch restock.' })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  reason?: string;

  @ApiPropertyOptional({ example: 'PO-1042' })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  reference?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    example: {
      source: 'inventory-console',
    },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
