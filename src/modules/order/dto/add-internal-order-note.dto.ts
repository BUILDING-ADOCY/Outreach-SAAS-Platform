import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class AddInternalOrderNoteDto {
  @ApiProperty({
    example: 'Attach launch card and courier NDA envelope.',
  })
  @IsString()
  @Length(2, 2000)
  note: string;
}
