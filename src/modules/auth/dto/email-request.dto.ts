import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class EmailRequestDto {
  @ApiProperty({
    example: 'owner@sweetcrumbs.test',
  })
  @IsEmail()
  email: string;
}
