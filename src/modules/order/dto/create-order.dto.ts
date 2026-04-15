import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';

export class CreateOrderItemDto {
  @ApiProperty({
    example: 'f4ebf2c8-d937-4f9b-b74a-537cd6e32201',
  })
  @IsUUID()
  productId: string;

  @ApiPropertyOptional({
    example: '25cf0141-e8c8-4d42-a584-b94d871bb36d',
  })
  @IsOptional()
  @IsUUID()
  productVariantId?: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @ApiPropertyOptional({
    example: 'd0f33721-9f65-4cfe-b0d6-568adce1f33d',
  })
  @IsOptional()
  @IsUUID()
  customerId?: string;

  @ApiPropertyOptional({
    example: 'e0f33721-9f65-4cfe-b0d6-568adce1f33d',
  })
  @IsOptional()
  @IsUUID()
  locationId?: string;

  @ApiProperty({
    type: () => CreateOrderItemDto,
    isArray: true,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @ApiPropertyOptional({
    example: 'Leave the order at the front counter.',
  })
  @IsOptional()
  @IsString()
  @Length(2, 2000)
  notes?: string;

  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiPropertyOptional({ example: 5, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  deliveryFee?: number;

  @ApiPropertyOptional({ example: 3.5, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountAmount?: number;
}
