import { handleError } from '@/common/error-handlers/error.handler';
import { PaginationProvider } from '@/common/pagination/providers/pagination.provider';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCaseDto } from '../dtos/create-case.dto';
import { CreateTouchpointDto } from '../dtos/create-touchpoint.dto';
import { GetCasesQueryDto } from '../dtos/get-cases-query.dto';
import { UpdateCaseStatusDto } from '../dtos/update-case-status.dto';
import { AuditEvent } from '../entities/audit.entity';
import { Case } from '../entities/case.entity';
import { Touchpoint } from '../entities/touchpoint.entity';
import { AuditEventType } from '../enums/audit-event-type.enum';
import { UpdateCaseStatusProvider } from './update-case-status.provider';

@Injectable()
export class CasesService {
  constructor(
    @InjectRepository(Case)
    private readonly caseRepository: Repository<Case>,
    @InjectRepository(Touchpoint)
    private readonly touchpointRepository: Repository<Touchpoint>,
    @InjectRepository(AuditEvent)
    private readonly auditEventRepository: Repository<AuditEvent>,
    private readonly paginationProvider: PaginationProvider,
    private readonly updateCaseStatusProvider: UpdateCaseStatusProvider,
  ) {}

  async createCase(createCaseDto: CreateCaseDto) {
    try {
      const newCase = this.caseRepository.create(createCaseDto);
      const savedCase = await this.caseRepository.save(newCase);

      await this.auditEventRepository.save(
        this.auditEventRepository.create({
          case: savedCase,
          event_type: AuditEventType.CASE_CREATED,
          meta_data: { ...createCaseDto } as any,
        }),
      );

      return savedCase;
    } catch (err) {
      handleError(err);
    }
  }

  async getCases(query: GetCasesQueryDto) {
    try {
      const qb = this.caseRepository.createQueryBuilder('case');

      if (query.status) {
        qb.andWhere('case.status = :status', { status: query.status });
      }

      if (query.priority) {
        qb.andWhere('case.priority = :priority', { priority: query.priority });
      }

      if (query.target_type) {
        qb.andWhere('case.target_type = :target_type', {
          target_type: query.target_type,
        });
      }

      if (query.search) {
        qb.andWhere('case.resident_name ILIKE :search', {
          search: `%${query.search}%`,
        });
      }

      qb.orderBy('case.updated_at', 'DESC');

      return await this.paginationProvider.paginateQueryBuilder<Case>(
        qb,
        query,
      );
    } catch (err) {
      handleError(err);
    }
  }

  async getCaseById(id: number) {
    try {
      const caseEntity = await this.caseRepository.findOne({
        where: { id },
        relations: ['touchpoints', 'audits'],
      });

      if (!caseEntity) {
        throw new NotFoundException(`Case with id ${id} not found`);
      }

      return caseEntity;
    } catch (err) {
      handleError(err);
    }
  }

  async updateCaseStatus(
    id: number,
    updateCaseStatusDto: UpdateCaseStatusDto,
    changedBy: string,
  ) {
    return await this.updateCaseStatusProvider.execute(
      id,
      updateCaseStatusDto,
      changedBy,
    );
  }

  async createTouchpoint(
    caseId: number,
    createTouchpointDto: CreateTouchpointDto,
  ) {
    try {
      const caseEntity = await this.caseRepository.findOne({
        where: { id: caseId },
      });

      if (!caseEntity) {
        throw new NotFoundException(`Case with id ${caseId} not found`);
      }

      const touchpoint = this.touchpointRepository.create({
        ...createTouchpointDto,
        case: caseEntity,
      });
      const savedTouchpoint =
        await this.touchpointRepository.save(touchpoint);

      await this.auditEventRepository.save(
        this.auditEventRepository.create({
          case: caseEntity,
          event_type: AuditEventType.CASE_TOUCHPOINT_ADDED,
          meta_data: {
            touchpoint_id: savedTouchpoint.id,
            type: savedTouchpoint.type,
          } as any,
        }),
      );

      return savedTouchpoint;
    } catch (err) {
      handleError(err);
    }
  }
}
