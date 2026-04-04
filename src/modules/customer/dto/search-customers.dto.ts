import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class SearchCustomersDto {
  @ApiPropertyOptional({ example: 'emma' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  search?: string;
}
