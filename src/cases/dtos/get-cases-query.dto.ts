import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '@/common/pagination/dtos/pagination-query.dto';
import { CaseStatus } from '../enums/case-status.enum';
import { Priority } from '../enums/priority.enum';
import { TargetType } from '../enums/target-type.enum';

export class GetCasesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by case status',
    enum: CaseStatus,
  })
  @IsEnum(CaseStatus)
  @IsOptional()
  status?: CaseStatus;

  @ApiPropertyOptional({
    description: 'Filter by priority',
    enum: Priority,
  })
  @IsEnum(Priority)
  @IsOptional()
  priority?: Priority;

  @ApiPropertyOptional({
    description: 'Filter by target type',
    enum: TargetType,
  })
  @IsEnum(TargetType)
  @IsOptional()
  target_type?: TargetType;
}
