import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { LeadPackageTier } from '../../../common/enums/lead-package-tier.enum';
import { LeadProposalStatus } from '../../../common/enums/lead-proposal-status.enum';

export class UpdateLeadProposalDto {
  @ApiPropertyOptional({ enum: LeadPackageTier })
  @IsOptional()
  @IsEnum(LeadPackageTier)
  packageTier?: LeadPackageTier;

  @ApiPropertyOptional({ enum: LeadProposalStatus })
  @IsOptional()
  @IsEnum(LeadProposalStatus)
  status?: LeadProposalStatus;

  @ApiPropertyOptional({ example: 1499, minimum: 0 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price?: number;

  @ApiPropertyOptional({
    example: 'Starter website, menu import, and brand refresh.',
  })
  @IsOptional()
  @IsString()
  @Length(2, 4000)
  summary?: string;

  @ApiPropertyOptional({ example: '2026-04-06T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  sentAt?: string;

  @ApiPropertyOptional({ example: '2026-04-07T14:15:00.000Z' })
  @IsOptional()
  @IsDateString()
  respondedAt?: string;
}
