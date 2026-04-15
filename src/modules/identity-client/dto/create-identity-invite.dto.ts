import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { IdentityRole } from './identity-contract.dto';

export class CreateIdentityInviteDto {
  @ApiProperty({ example: 'staff@oakstreetbakery.test' })
  @IsEmail()
  email: string;

  @ApiProperty({
    enum: [IdentityRole.MERCHANT_ADMIN, IdentityRole.MERCHANT_STAFF],
  })
  @IsEnum(IdentityRole)
  role: IdentityRole;
}
