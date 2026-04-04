import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateMediaDto {
  @ApiPropertyOptional({ example: 'Chocolate croissant on a marble table.' })
  @IsOptional()
  @IsString()
  @Length(1, 255)
  altText?: string;
}
