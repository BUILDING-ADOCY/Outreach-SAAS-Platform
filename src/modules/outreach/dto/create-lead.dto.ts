import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  Min,
} from 'class-validator';
import { DigitalPresenceStatus } from '../../../common/enums/digital-presence-status.enum';
import { LeadPriority } from '../../../common/enums/lead-priority.enum';
import { LeadSource } from '../../../common/enums/lead-source.enum';
import { LeadStatus } from '../../../common/enums/lead-status.enum';

export class CreateLeadDto {
  @ApiProperty({ example: 'Sunrise Bakery' })
  @IsString()
  @Length(2, 160)
  bakeryName: string;

  @ApiPropertyOptional({ example: 'Ava Bennett' })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  contactName?: string;

  @ApiPropertyOptional({ example: 'hello@sunrisebakery.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+14085551234' })
  @IsOptional()
  @IsString()
  @Length(7, 32)
  phone?: string;

  @ApiPropertyOptional({ example: 'https://sunrisebakery.com' })
  @IsOptional()
  @IsUrl({ require_protocol: true })
  websiteUrl?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: {
      type: 'string',
    },
    example: {
      instagram: 'https://instagram.com/sunrisebakery',
    },
  })
  @IsOptional()
  @IsObject()
  socialLinks?: Record<string, string>;

  @ApiPropertyOptional({ example: 'Austin' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  city?: string;

  @ApiPropertyOptional({ example: 'Texas' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  state?: string;

  @ApiPropertyOptional({ example: 'United States' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  country?: string;

  @ApiPropertyOptional({ enum: DigitalPresenceStatus })
  @IsOptional()
  @IsEnum(DigitalPresenceStatus)
  digitalStatus?: DigitalPresenceStatus;

  @ApiPropertyOptional({ enum: LeadStatus })
  @IsOptional()
  @IsEnum(LeadStatus)
  status?: LeadStatus;

  @ApiPropertyOptional({ enum: LeadSource })
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @ApiPropertyOptional({ enum: LeadPriority })
  @IsOptional()
  @IsEnum(LeadPriority)
  priority?: LeadPriority;

  @ApiPropertyOptional({ example: 'Riley from sales' })
  @IsOptional()
  @IsString()
  @Length(2, 120)
  assignedRep?: string;

  @ApiPropertyOptional({
    example: 'No website, only Instagram highlights and a stale maps listing.',
  })
  @IsOptional()
  @IsString()
  @Length(2, 4000)
  websiteAuditSummary?: string;

  @ApiPropertyOptional({ example: 72, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  opportunityScore?: number;

  @ApiPropertyOptional({
    type: [String],
    example: ['artisan', 'high-footfall'],
  })
  @IsOptional()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ example: '2026-04-10T09:30:00.000Z' })
  @IsOptional()
  @IsDateString()
  nextFollowUpAt?: string;
}
