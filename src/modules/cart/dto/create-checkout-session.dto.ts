import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { DeliveryType } from '../../../common/enums/delivery-type.enum';

export class CheckoutCustomerDto {
  @ApiProperty({ example: 'Emma Carter' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiPropertyOptional({ example: 'emma@example.com' })
  @IsOptional()
  @IsString()
  @Length(5, 160)
  email?: string;

  @ApiPropertyOptional({ example: '+14085550001' })
  @IsOptional()
  @IsString()
  @Length(7, 32)
  phone?: string;
}

export class CreateCheckoutSessionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  cartId: string;

  @ApiPropertyOptional({ type: () => CheckoutCustomerDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer?: CheckoutCustomerDto;

  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiPropertyOptional({ example: 'Leave at front desk.' })
  @IsOptional()
  @IsString()
  @Length(2, 2000)
  notes?: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  deliveryFee?: number;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountAmount?: number;
}
