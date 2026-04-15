import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { LeadPriority } from '../../../common/enums/lead-priority.enum';
import { LeadSource } from '../../../common/enums/lead-source.enum';
import { LeadStatus } from '../../../common/enums/lead-status.enum';

export class ListLeadsDto {
  @ApiPropertyOptional({ example: 'sunrise' })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  search?: string;

  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ enum: LeadPriority })
  @IsOptional()
  @IsEnum(LeadPriority)
  priority?: LeadPriority;

  @ApiPropertyOptional({ enum: LeadSource })
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  followUpDue?: boolean;
}
