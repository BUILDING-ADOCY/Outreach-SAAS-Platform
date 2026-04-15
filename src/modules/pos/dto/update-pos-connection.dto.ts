import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { PosConnectionStatus } from '../../../common/enums/pos-connection-status.enum';

export class UpdatePosConnectionDto {
  @ApiPropertyOptional({ example: 'Toast - Main Store' })
  @IsOptional()
  @IsString()
  @Length(2, 160)
  displayName?: string;

  @ApiPropertyOptional({ enum: PosConnectionStatus })
  @IsOptional()
  @IsEnum(PosConnectionStatus)
  status?: PosConnectionStatus;

  @ApiPropertyOptional({ example: 'read:catalog,read:orders' })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  scopes?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  credentials?: Record<string, unknown>;
}
