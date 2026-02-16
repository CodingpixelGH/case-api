import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UpdateCaseStatusProvider } from './update-case-status.provider';
import { Case } from '../entities/case.entity';
import { AuditEvent } from '../entities/audit.entity';
import { CaseStatus } from '../enums/case-status.enum';
import { AuditEventType } from '../enums/audit-event-type.enum';
import { TargetType } from '../enums/target-type.enum';
import { Priority } from '../enums/priority.enum';

type MockRepository = Record<string, jest.Mock>;

describe('UpdateCaseStatusProvider', () => {
  let provider: UpdateCaseStatusProvider;
  let caseRepository: MockRepository;
  let auditEventRepository: MockRepository;

  const mockCase = (status: CaseStatus, id = 1): Case =>
    ({
      id,
      resident_name: 'Test Resident',
      source_facility: 'Test Facility',
      target_type: TargetType.AL,
      target_name: 'Target Facility',
      status,
      priority: Priority.MEDIUM,
      touchpoints: [],
      audits: [],
      created_at: new Date('2025-01-01'),
      updated_at: new Date(),
      closed_at: null as unknown as Date,
      notes: '',
    }) satisfies Record<string, unknown> as unknown as Case;

  beforeEach(async () => {
    caseRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    auditEventRepository = {
      create: jest.fn((entity) => entity),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateCaseStatusProvider,
        { provide: getRepositoryToken(Case), useValue: caseRepository },
        {
          provide: getRepositoryToken(AuditEvent),
          useValue: auditEventRepository,
        },
      ],
    }).compile();

    provider = module.get<UpdateCaseStatusProvider>(UpdateCaseStatusProvider);
  });

  // ─── Invalid transition tests ────────────────────────────────────────

  describe('invalid transitions', () => {
    it('should reject NEW → PLACED (skipping intermediate states)', async () => {
      caseRepository.findOne.mockResolvedValue(mockCase(CaseStatus.NEW));

      await expect(
        provider.execute(1, { status: CaseStatus.PLACED }, 'Admin'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject NEW → WAITLISTED (must go through IN_REVIEW first)', async () => {
      caseRepository.findOne.mockResolvedValue(mockCase(CaseStatus.NEW));

      await expect(
        provider.execute(1, { status: CaseStatus.WAITLISTED }, 'Admin'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject transition from terminal state PLACED', async () => {
      caseRepository.findOne.mockResolvedValue(mockCase(CaseStatus.PLACED));

      await expect(
        provider.execute(1, { status: CaseStatus.NEW }, 'Admin'),
      ).rejects.toThrow(BadRequestException);

      await expect(
        provider.execute(1, { status: CaseStatus.NEW }, 'Admin'),
      ).rejects.toThrow(/none \(terminal state\)/);
    });

    it('should reject transition from terminal state CLOSED_LOST', async () => {
      caseRepository.findOne.mockResolvedValue(
        mockCase(CaseStatus.CLOSED_LOST),
      );

      await expect(
        provider.execute(1, { status: CaseStatus.NEW }, 'Admin'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject transitioning to the same status', async () => {
      caseRepository.findOne.mockResolvedValue(
        mockCase(CaseStatus.IN_REVIEW),
      );

      await expect(
        provider.execute(1, { status: CaseStatus.IN_REVIEW }, 'Admin'),
      ).rejects.toThrow('Case is already in IN_REVIEW status');
    });

    it('should include allowed transitions in the error message', async () => {
      caseRepository.findOne.mockResolvedValue(mockCase(CaseStatus.NEW));

      await expect(
        provider.execute(1, { status: CaseStatus.PLACED }, 'Admin'),
      ).rejects.toThrow(/Allowed transitions from NEW: IN_REVIEW/);
    });

    it('should throw NotFoundException when case does not exist', async () => {
      caseRepository.findOne.mockResolvedValue(null);

      await expect(
        provider.execute(999, { status: CaseStatus.IN_REVIEW }, 'Admin'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should not save the case or create an audit event on invalid transition', async () => {
      caseRepository.findOne.mockResolvedValue(mockCase(CaseStatus.NEW));

      await expect(
        provider.execute(1, { status: CaseStatus.PLACED }, 'Admin'),
      ).rejects.toThrow();

      expect(caseRepository.save).not.toHaveBeenCalled();
      expect(auditEventRepository.save).not.toHaveBeenCalled();
    });
  });

  // ─── Valid transition tests ──────────────────────────────────────────

  describe('valid transitions', () => {
    it('should allow NEW → IN_REVIEW', async () => {
      const existingCase = mockCase(CaseStatus.NEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockResolvedValue({
        ...existingCase,
        status: CaseStatus.IN_REVIEW,
      });

      const result = await provider.execute(
        1,
        { status: CaseStatus.IN_REVIEW },
        'Admin',
      );

      expect(result!.status).toBe(CaseStatus.IN_REVIEW);
      expect(caseRepository.save).toHaveBeenCalled();
    });

    it('should allow IN_REVIEW → WAITLISTED', async () => {
      const existingCase = mockCase(CaseStatus.IN_REVIEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockResolvedValue({
        ...existingCase,
        status: CaseStatus.WAITLISTED,
      });

      const result = await provider.execute(
        1,
        { status: CaseStatus.WAITLISTED },
        'Admin',
      );

      expect(result!.status).toBe(CaseStatus.WAITLISTED);
    });

    it('should allow TOUR_SCHEDULED → PLACED and set closed_at', async () => {
      const existingCase = mockCase(CaseStatus.TOUR_SCHEDULED);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      const result = await provider.execute(
        1,
        { status: CaseStatus.PLACED },
        'Admin',
      );

      expect(result!.status).toBe(CaseStatus.PLACED);
      expect(result!.closed_at).toBeInstanceOf(Date);
    });

    it('should set closed_at when transitioning to CLOSED_LOST', async () => {
      const existingCase = mockCase(CaseStatus.IN_REVIEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      const result = await provider.execute(
        1,
        { status: CaseStatus.CLOSED_LOST },
        'Admin',
      );

      expect(result!.closed_at).toBeInstanceOf(Date);
    });

    it('should not set closed_at for non-terminal transitions', async () => {
      const existingCase = mockCase(CaseStatus.NEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      const result = await provider.execute(
        1,
        { status: CaseStatus.IN_REVIEW },
        'Admin',
      );

      expect(result!.closed_at).toBeNull();
    });
  });

  // ─── Audit event metadata tests ─────────────────────────────────────

  describe('audit event metadata', () => {
    it('should create an audit event with from_status, to_status, changed_by, and reason', async () => {
      const existingCase = mockCase(CaseStatus.NEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      await provider.execute(
        1,
        { status: CaseStatus.IN_REVIEW, reason: 'Ready for review' },
        'Jane Doe',
      );

      expect(auditEventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          event_type: AuditEventType.CASE_STATUS_UPDATED,
          meta_data: {
            from_status: CaseStatus.NEW,
            to_status: CaseStatus.IN_REVIEW,
            changed_by: 'Jane Doe',
            reason: 'Ready for review',
          },
        }),
      );

      expect(auditEventRepository.save).toHaveBeenCalled();
    });

    it('should set reason to null when no reason is provided', async () => {
      const existingCase = mockCase(CaseStatus.NEW);
      caseRepository.findOne.mockResolvedValue(existingCase);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      await provider.execute(
        1,
        { status: CaseStatus.IN_REVIEW },
        'Admin',
      );

      expect(auditEventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          meta_data: expect.objectContaining({
            reason: null,
          }),
        }),
      );
    });

    it('should record the correct from and to statuses through a multi-step flow', async () => {
      const caseEntity = mockCase(CaseStatus.OPTIONS_SENT);
      caseRepository.findOne.mockResolvedValue(caseEntity);
      caseRepository.save.mockImplementation(async (entity: unknown) => entity);

      await provider.execute(
        1,
        { status: CaseStatus.TOUR_SCHEDULED, reason: 'Tour booked' },
        'John Smith',
      );

      expect(auditEventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          meta_data: {
            from_status: CaseStatus.OPTIONS_SENT,
            to_status: CaseStatus.TOUR_SCHEDULED,
            changed_by: 'John Smith',
            reason: 'Tour booked',
          },
        }),
      );
    });
  });
});
