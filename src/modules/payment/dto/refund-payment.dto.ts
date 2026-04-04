import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

export class RefundPaymentDto {
  @ApiProperty({
    example: 'fbb5cb40-9f72-4d63-b86c-a4fd8a6e4b57',
  })
  @IsUUID()
  paymentId: string;

  @ApiPropertyOptional({ example: 10, minimum: 0.01 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount?: number;

  @ApiPropertyOptional({ example: 'Customer returned damaged order.' })
  @IsOptional()
  @IsString()
  @Length(2, 200)
  reason?: string;
}
