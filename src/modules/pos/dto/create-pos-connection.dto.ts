import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';
import { PosProvider } from '../../../common/enums/pos-provider.enum';

export class CreatePosConnectionDto {
  @ApiProperty({ enum: PosProvider })
  @IsEnum(PosProvider)
  provider: PosProvider;

  @ApiProperty({ example: 'Toast - Main Store' })
  @IsString()
  @Length(2, 160)
  displayName: string;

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
