import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'reset_token_from_email_link',
  })
  @IsString()
  token: string;

  @ApiProperty({
    example: 'StrongPassword123!',
    minLength: 12,
  })
  @IsString()
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{12,}$/, {
    message:
      'password must be at least 12 characters long and include letters and numbers',
  })
  password: string;
}
