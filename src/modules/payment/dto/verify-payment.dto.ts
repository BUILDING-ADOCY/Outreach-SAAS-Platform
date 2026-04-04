import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class VerifyPaymentDto {
  @ApiProperty({
    example: 'fbb5cb40-9f72-4d63-b86c-a4fd8a6e4b57',
  })
  @IsUUID()
  paymentId: string;

  @ApiPropertyOptional({ example: 'pi_3Pr12345' })
  @IsOptional()
  @IsString()
  providerPaymentId?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  successful?: boolean;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    example: { gatewayStatus: 'succeeded' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
