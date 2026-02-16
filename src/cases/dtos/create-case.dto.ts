import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Priority } from '../enums/priority.enum';
import { TargetType } from '../enums/target-type.enum';

export class CreateCaseDto {
  @ApiProperty({
    description: 'Name of the resident',
    example: 'John Doe',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  resident_name: string;

  @ApiPropertyOptional({
    description: 'Name of the source facility',
    example: 'Sunrise Senior Living',
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  source_facility?: string;

  @ApiPropertyOptional({
    description: 'Target type (AL or IL)',
    enum: TargetType,
    example: TargetType.AL,
  })
  @IsEnum(TargetType)
  @IsOptional()
  target_type?: TargetType;

  @ApiPropertyOptional({
    description: 'Name of the target facility',
    example: 'Oakwood Assisted Living',
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  target_name?: string;

  @ApiProperty({
    description: 'Priority level',
    enum: Priority,
    example: Priority.MEDIUM,
  })
  @IsEnum(Priority)
  @IsNotEmpty()
  priority: Priority;

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Family prefers a facility near downtown.',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}
