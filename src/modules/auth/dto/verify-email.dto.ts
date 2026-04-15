import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({
    example: 'verify_token_from_email_link',
  })
  @IsString()
  token: string;
}
