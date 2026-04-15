import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateBillingStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  configured: boolean;
}
