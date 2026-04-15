import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class VerifyStepUpDto {
  @ApiProperty({
    example: 'challenge_123',
  })
  @IsString()
  challengeId: string;

  @ApiProperty({
    example: '123456',
  })
  @IsString()
  code: string;
}
