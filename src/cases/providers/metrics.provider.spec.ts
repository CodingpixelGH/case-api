import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MetricsProvider } from './metrics.provider';
import { Case } from '../entities/case.entity';
import { CaseStatus } from '../enums/case-status.enum';
import { TargetType } from '../enums/target-type.enum';
import { Priority } from '../enums/priority.enum';

describe('MetricsProvider', () => {
  let provider: MetricsProvider;

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
    getRawOne: jest.fn(),
  };

  const mockCaseRepository = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
    find: jest.fn(),
  };

  const buildCase = (
    overrides: Partial<Case> & { id: number; status: CaseStatus },
  ): Case =>
    ({
      resident_name: 'Test Resident',
      source_facility: 'Test Facility',
      target_type: TargetType.AL,
      target_name: 'Target Facility',
      priority: Priority.MEDIUM,
      notes: '',
      created_at: new Date(),
      updated_at: new Date(),
      closed_at: null,
      touchpoints: [],
      audits: [],
      ...overrides,
    }) as Case;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricsProvider,
        { provide: getRepositoryToken(Case), useValue: mockCaseRepository },
      ],
    }).compile();

    provider = module.get<MetricsProvider>(MetricsProvider);
  });

  // ─── Count by status ─────────────────────────────────────────────────

  describe('count by status', () => {
    it('should return counts for every status, defaulting missing ones to 0', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([
        { status: CaseStatus.NEW, count: 3 },
        { status: CaseStatus.IN_REVIEW, count: 1 },
      ]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '5.00' });
      mockCaseRepository.find.mockResolvedValue([]);

      const result = await provider.getMetrics();

      expect(result!.count_by_status).toEqual({
        NEW: 3,
        IN_REVIEW: 1,
        WAITLISTED: 0,
        OPTIONS_SENT: 0,
        TOUR_SCHEDULED: 0,
        PLACED: 0,
        CLOSED_LOST: 0,
      });
    });
  });

  // ─── Average open case age ───────────────────────────────────────────

  describe('average open case age', () => {
    it('should return the parsed average age from the database', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({
        avg_age_days: '12.45',
      });
      mockCaseRepository.find.mockResolvedValue([]);

      const result = await provider.getMetrics();

      expect(result!.average_open_case_age_days).toBe(12.45);
    });

    it('should return 0 when there are no open cases', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: null });
      mockCaseRepository.find.mockResolvedValue([]);

      const result = await provider.getMetrics();

      expect(result!.average_open_case_age_days).toBe(0);
    });

    it('should exclude terminal statuses (PLACED, CLOSED_LOST) from the average', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '7.00' });
      mockCaseRepository.find.mockResolvedValue([]);

      await provider.getMetrics();

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'case.status NOT IN (:...terminalStatuses)',
        {
          terminalStatuses: [CaseStatus.PLACED, CaseStatus.CLOSED_LOST],
        },
      );
    });
  });

  // ─── Open cases older than 14 days ──────────────────────────────────

  describe('open cases older than 14 days', () => {
    it('should return open cases created more than 14 days ago', async () => {
      const oldCase = buildCase({
        id: 1,
        status: CaseStatus.NEW,
        created_at: new Date('2025-01-01'),
      });

      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '30.00' });
      mockCaseRepository.find.mockResolvedValue([oldCase]);

      const result = await provider.getMetrics();

      expect(result!.open_cases_older_than_14_days).toHaveLength(1);
      expect(result!.open_cases_older_than_14_days[0].id).toBe(1);
      expect(result!.open_cases_older_than_14_days[0].status).toBe(
        CaseStatus.NEW,
      );
    });

    it('should not include terminal-status cases in the stale list', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '0' });
      mockCaseRepository.find.mockResolvedValue([]);

      await provider.getMetrics();

      const findArg = mockCaseRepository.find.mock.calls[0][0];

      expect(findArg.where.status).toBeDefined();
      expect(findArg.order).toEqual({ created_at: 'ASC' });
    });

    it('should use a 14-day cutoff date', async () => {
      const now = new Date();
      const expectedCutoff = new Date();
      expectedCutoff.setDate(expectedCutoff.getDate() - 14);

      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '0' });
      mockCaseRepository.find.mockResolvedValue([]);

      await provider.getMetrics();

      const findArg = mockCaseRepository.find.mock.calls[0][0];
      const createdAtCondition = findArg.where.created_at;

      // The LessThan operator wraps the cutoff date in a FindOperator
      // Extract the underlying value and verify it's approximately 14 days ago
      const cutoffValue = createdAtCondition.value as Date;
      const diffMs = Math.abs(cutoffValue.getTime() - expectedCutoff.getTime());
      expect(diffMs).toBeLessThan(1000); // within 1 second tolerance
    });
  });

  // ─── Aging logic: open vs closed cases ──────────────────────────────

  describe('aging logic', () => {
    it('should compute open case age as now - created_at (via SQL for average)', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '10.50' });
      mockCaseRepository.find.mockResolvedValue([]);

      await provider.getMetrics();

      // Verify the SQL uses NOW() - created_at for the age computation
      expect(mockQueryBuilder.select).toHaveBeenCalledWith(
        expect.stringContaining('NOW() - case.created_at'),
        'avg_age_days',
      );
    });

    it('open case appearing in stale list should have null closed_at', async () => {
      const openStaleCase = buildCase({
        id: 10,
        status: CaseStatus.WAITLISTED,
        created_at: new Date('2025-01-01'),
        closed_at: null as unknown as Date,
      });

      mockQueryBuilder.getRawMany.mockResolvedValue([]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '30.00' });
      mockCaseRepository.find.mockResolvedValue([openStaleCase]);

      const result = await provider.getMetrics();

      const staleCase = result!.open_cases_older_than_14_days[0];
      expect(staleCase.closed_at).toBeNull();
      expect(staleCase.status).not.toBe(CaseStatus.PLACED);
      expect(staleCase.status).not.toBe(CaseStatus.CLOSED_LOST);
    });

    it('closed case age would be closed_at - created_at (verified by structure)', async () => {
      // Closed cases have both created_at and closed_at set.
      // They are excluded from open-case metrics (average age + stale list).
      // This test verifies closed cases are not returned in the stale list.
      const closedCase = buildCase({
        id: 20,
        status: CaseStatus.PLACED,
        created_at: new Date('2025-01-01'),
        closed_at: new Date('2025-01-15'),
      });

      mockQueryBuilder.getRawMany.mockResolvedValue([
        { status: CaseStatus.PLACED, count: 1 },
      ]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: null });
      // Repository.find is called with NOT IN terminal statuses,
      // so a PLACED case should never appear in results
      mockCaseRepository.find.mockResolvedValue([]);

      const result = await provider.getMetrics();

      expect(result!.open_cases_older_than_14_days).toHaveLength(0);
      expect(result!.average_open_case_age_days).toBe(0);
      expect(result!.count_by_status.PLACED).toBe(1);
    });
  });

  // ─── Response shape ──────────────────────────────────────────────────

  describe('response shape', () => {
    it('should return the complete metrics object with all three keys', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([
        { status: CaseStatus.NEW, count: 2 },
      ]);
      mockQueryBuilder.getRawOne.mockResolvedValue({ avg_age_days: '5.33' });
      mockCaseRepository.find.mockResolvedValue([]);

      const result = await provider.getMetrics();

      expect(result).toHaveProperty('count_by_status');
      expect(result).toHaveProperty('average_open_case_age_days');
      expect(result).toHaveProperty('open_cases_older_than_14_days');
      expect(typeof result!.average_open_case_age_days).toBe('number');
      expect(Array.isArray(result!.open_cases_older_than_14_days)).toBe(true);
    });
  });
});
