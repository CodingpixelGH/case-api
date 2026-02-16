import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CaseStatus } from '../enums/case-status.enum';

export class UpdateCaseStatusDto {
  @ApiProperty({
    description: 'New status for the case',
    enum: CaseStatus,
    example: CaseStatus.IN_REVIEW,
  })
  @IsEnum(CaseStatus)
  @IsNotEmpty()
  status: CaseStatus;

  @ApiPropertyOptional({
    description: 'Reason for the status change',
    example: 'Family requested to move forward with tour.',
  })
  @IsString()
  @IsOptional()
  reason?: string;
}
