import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { InventoryUploadType } from '../../../common/enums/inventory-upload-type.enum';

export class UploadInventoryFileDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
  })
  file: unknown;

  @ApiPropertyOptional({
    enum: InventoryUploadType,
    example: InventoryUploadType.STOCK_INWARD,
  })
  @IsOptional()
  @IsEnum(InventoryUploadType)
  uploadType?: InventoryUploadType;

  @ApiPropertyOptional({
    example: true,
    description: 'Infer upload type from headers when an explicit type is not supplied.',
  })
  @IsOptional()
  @IsBoolean()
  autoDetectType?: boolean;

  @ApiPropertyOptional({
    example: 'Morning GRN from commissary supplier',
  })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  note?: string;
}
