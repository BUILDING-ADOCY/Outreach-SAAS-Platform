import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { ExternalMappingEntity } from '../../../common/enums/external-mapping-entity.enum';

export class CreateExternalMappingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  connectionId: string;

  @ApiProperty({ enum: ExternalMappingEntity })
  @IsEnum(ExternalMappingEntity)
  entityType: ExternalMappingEntity;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  entityId: string;

  @ApiProperty({ example: 'external_123' })
  @IsString()
  @Length(1, 160)
  externalId: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
