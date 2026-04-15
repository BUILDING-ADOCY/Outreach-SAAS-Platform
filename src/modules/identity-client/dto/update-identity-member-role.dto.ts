import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { IdentityRole } from './identity-contract.dto';

export class UpdateIdentityMemberRoleDto {
  @ApiProperty({
    enum: [IdentityRole.MERCHANT_ADMIN, IdentityRole.MERCHANT_STAFF],
  })
  @IsEnum(IdentityRole)
  role: IdentityRole;
}
