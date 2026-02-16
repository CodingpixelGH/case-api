import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { TouchpointType } from '../enums/touchpoint-type.enum';

export class CreateTouchpointDto {
  @ApiProperty({
    description: 'Type of touchpoint',
    enum: TouchpointType,
    example: TouchpointType.CALL,
  })
  @IsEnum(TouchpointType)
  @IsNotEmpty()
  type: TouchpointType;

  @ApiPropertyOptional({
    description: 'Summary of the touchpoint',
    example: 'Discussed care options with the family.',
  })
  @IsString()
  @IsOptional()
  summary?: string;
}
