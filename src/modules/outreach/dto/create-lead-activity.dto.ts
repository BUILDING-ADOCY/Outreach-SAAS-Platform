import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { LeadActivityType } from '../../../common/enums/lead-activity-type.enum';

export class CreateLeadActivityDto {
  @ApiProperty({ enum: LeadActivityType })
  @IsEnum(LeadActivityType)
  type: LeadActivityType;

  @ApiProperty({ example: 'Called and left a voicemail.' })
  @IsString()
  @Length(2, 180)
  summary: string;

  @ApiPropertyOptional({ example: 'Owner said to call back after lunch.' })
  @IsOptional()
  @IsString()
  @Length(2, 4000)
  details?: string;

  @ApiPropertyOptional({ example: '2026-04-05T15:30:00.000Z' })
  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}
