import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';

export class UpdateCustomerDto {
  @ApiPropertyOptional({ example: 'Emma Carter' })
  @IsOptional()
  @IsString()
  @Length(2, 150)
  name?: string;

  @ApiPropertyOptional({ example: 'emma@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+14085550001' })
  @IsOptional()
  @IsString()
  @Length(7, 32)
  phone?: string;

  @ApiPropertyOptional({ example: '45 Baker Street' })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  addressLine1?: string;

  @ApiPropertyOptional({ example: 'Apartment 3B' })
  @IsOptional()
  @IsString()
  @Length(2, 255)
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'San Jose' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  city?: string;

  @ApiPropertyOptional({ example: 'California' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  state?: string;

  @ApiPropertyOptional({ example: 'United States' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  country?: string;

  @ApiPropertyOptional({ example: '95112' })
  @IsOptional()
  @IsString()
  @Length(2, 20)
  postalCode?: string;

  @ApiPropertyOptional({ example: 'Prefers pickup after 5pm.' })
  @IsOptional()
  @IsString()
  @Length(2, 2000)
  notes?: string;
}
