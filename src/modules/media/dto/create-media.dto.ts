import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Min,
} from 'class-validator';

export class CreateMediaDto {
  @ApiProperty({ example: 'croissant-hero.jpg' })
  @IsString()
  @Length(1, 255)
  fileName: string;

  @ApiProperty({ example: 'IMG_1042.jpg' })
  @IsString()
  @Length(1, 255)
  originalName: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @Length(1, 100)
  mimeType: string;

  @ApiProperty({ example: 245812, minimum: 1 })
  @IsInt()
  @Min(1)
  size: number;

  @ApiProperty({ example: 'https://cdn.example.com/croissant-hero.jpg' })
  @IsUrl({
    require_protocol: true,
  })
  url: string;

  @ApiPropertyOptional({ example: 'Chocolate croissant on a marble table.' })
  @IsOptional()
  @IsString()
  @Length(1, 255)
  altText?: string;
}
