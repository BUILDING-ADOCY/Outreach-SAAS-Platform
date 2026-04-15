import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({
    example: 'Sweet Crumbs Bakery',
  })
  @IsString()
  @Length(2, 150)
  bakeryName: string;

  @ApiProperty({
    example: 'Ava Bennett',
  })
  @IsString()
  @Length(2, 120)
  ownerName: string;

  @ApiProperty({
    example: 'owner@sweetcrumbs.test',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'StrongPassword123!',
    minLength: 12,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{12,}$/, {
    message:
      'password must be at least 12 characters long and include letters and numbers',
  })
  password: string;

  @ApiProperty({
    example: '+14085551234',
  })
  @IsString()
  @Length(7, 20)
  phone: string;
}
