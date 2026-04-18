import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { PromotionType } from '../../../common/enums/promotion-type.enum';

export class CreatePromotionDto {
  @ApiProperty({ example: 'Morning Pastry Drop' })
  @IsString()
  @Length(2, 160)
  name: string;

  @ApiProperty({ example: 'MORNING12' })
  @IsString()
  @Length(2, 40)
  code: string;

  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type: PromotionType;

  @ApiProperty({ example: 12, minimum: 0 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  value: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: '2025-01-10T06:00:00.000Z' })
  @IsISO8601()
  startsAt: string;

  @ApiProperty({ example: '2025-01-20T12:00:00.000Z' })
  @IsISO8601()
  endsAt: string;

  @ApiProperty({ example: ['WhatsApp', 'Instagram'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  channels: string[];
}
