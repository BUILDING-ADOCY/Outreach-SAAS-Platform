import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { PaymentProvider } from '../../../common/enums/payment-provider.enum';

export class UpdateBakerySettingsDto {
  @ApiPropertyOptional({ example: 'USD' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @ApiPropertyOptional({ example: 'America/Los_Angeles' })
  @IsOptional()
  @IsString()
  @Length(2, 64)
  timezone?: string;

  @ApiPropertyOptional({ example: 'SCB' })
  @IsOptional()
  @IsString()
  @Length(2, 10)
  orderPrefix?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  allowOnlineOrders?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  allowCashOnDelivery?: boolean;

  @ApiPropertyOptional({ enum: PaymentProvider })
  @IsOptional()
  @IsEnum(PaymentProvider)
  defaultPaymentProvider?: PaymentProvider;

  @ApiPropertyOptional({ example: 8.5, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate?: number;

  @ApiPropertyOptional({
    example: '2025-04-07T12:00:00.000Z',
    description:
      'Timestamp recorded when the bakery connected its payment account.',
  })
  @IsOptional()
  @IsString()
  paymentAccountConfiguredAt?: string;
}
