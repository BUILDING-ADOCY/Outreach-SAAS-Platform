import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsObject, IsOptional, IsUUID } from 'class-validator';
import { PaymentProvider } from '../../../common/enums/payment-provider.enum';

export class CreatePaymentIntentDto {
  @ApiProperty({
    example: '8eff1b29-eb0a-43b3-b1ee-c15e37d13c0d',
  })
  @IsUUID()
  orderId: string;

  @ApiProperty({ enum: PaymentProvider })
  @IsEnum(PaymentProvider)
  provider: PaymentProvider;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    example: { source: 'admin-panel' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
