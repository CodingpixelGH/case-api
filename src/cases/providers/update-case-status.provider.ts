import { handleError } from '@/common/error-handlers/error.handler';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateCaseStatusDto } from '../dtos/update-case-status.dto';
import { AuditEvent } from '../entities/audit.entity';
import { Case } from '../entities/case.entity';
import { AuditEventType } from '../enums/audit-event-type.enum';
import { CaseStatus } from '../enums/case-status.enum';

const ALLOWED_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  [CaseStatus.NEW]: [CaseStatus.IN_REVIEW],
  [CaseStatus.IN_REVIEW]: [
    CaseStatus.WAITLISTED,
    CaseStatus.OPTIONS_SENT,
    CaseStatus.CLOSED_LOST,
  ],
  [CaseStatus.WAITLISTED]: [CaseStatus.OPTIONS_SENT, CaseStatus.CLOSED_LOST],
  [CaseStatus.OPTIONS_SENT]: [
    CaseStatus.TOUR_SCHEDULED,
    CaseStatus.CLOSED_LOST,
  ],
  [CaseStatus.TOUR_SCHEDULED]: [CaseStatus.PLACED, CaseStatus.CLOSED_LOST],
  [CaseStatus.PLACED]: [],
  [CaseStatus.CLOSED_LOST]: [],
};

@Injectable()
export class UpdateCaseStatusProvider {
  constructor(
    @InjectRepository(Case)
    private readonly caseRepository: Repository<Case>,
    @InjectRepository(AuditEvent)
    private readonly auditEventRepository: Repository<AuditEvent>,
  ) {}

  async execute(
    id: number,
    updateCaseStatusDto: UpdateCaseStatusDto,
    changedBy: string,
  ) {
    try {
      const caseEntity = await this.caseRepository.findOne({
        where: { id },
      });

      if (!caseEntity) {
        throw new NotFoundException(`Case not found`);
      }

      const fromStatus = caseEntity.status;
      const toStatus = updateCaseStatusDto.status;

      if (fromStatus === toStatus) {
        throw new BadRequestException(
          `Case is already in ${fromStatus} status`,
        );
      }

      const allowed = ALLOWED_TRANSITIONS[fromStatus];
      if (!allowed.includes(toStatus)) {
        throw new BadRequestException(
          `Invalid status transition: ${fromStatus} → ${toStatus}. ` +
            `Allowed transitions from ${fromStatus}: ${allowed.length ? allowed.join(', ') : 'none (terminal state)'}`,
        );
      }

      caseEntity.status = toStatus;

      if (
        toStatus === CaseStatus.CLOSED_LOST ||
        toStatus === CaseStatus.PLACED
      ) {
        caseEntity.closed_at = new Date();
      }

      const updatedCase = await this.caseRepository.save(caseEntity);

      await this.auditEventRepository.save(
        this.auditEventRepository.create({
          case: updatedCase,
          event_type: AuditEventType.CASE_STATUS_UPDATED,
          meta_data: {
            from_status: fromStatus,
            to_status: toStatus,
            changed_by: changedBy,
            reason: updateCaseStatusDto.reason ?? null,
          } as any,
        }),
      );

      return updatedCase;
    } catch (err) {
      handleError(err);
    }
  }
}
