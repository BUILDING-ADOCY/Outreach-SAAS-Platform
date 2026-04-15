import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VerificationPurpose } from '../../identity-client/dto/identity-contract.dto';

export enum StepUpChannel {
  EMAIL = 'email',
  SMS = 'sms',
  WHATSAPP = 'whatsapp',
}

export class StartStepUpDto {
  @ApiProperty({
    enum: StepUpChannel,
    example: StepUpChannel.EMAIL,
  })
  @IsEnum(StepUpChannel)
  channel: StepUpChannel;

  @ApiProperty({
    enum: VerificationPurpose,
    example: VerificationPurpose.CHANGE_PRIMARY_EMAIL,
  })
  @IsEnum(VerificationPurpose)
  purpose: VerificationPurpose;

  @ApiPropertyOptional({
    example: 'owner@sweetcrumbs.test',
  })
  @IsOptional()
  @IsString()
  target?: string;
}
