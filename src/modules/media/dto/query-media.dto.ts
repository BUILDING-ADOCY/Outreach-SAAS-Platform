import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class QueryMediaDto {
  @ApiPropertyOptional({ example: 'croissant' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  search?: string;
}
