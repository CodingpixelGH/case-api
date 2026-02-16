import { handleError } from '@/common/error-handlers/error.handler';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, In, LessThan, Repository } from 'typeorm';
import { Case } from '../entities/case.entity';
import { CaseStatus } from '../enums/case-status.enum';

const TERMINAL_STATUSES = [CaseStatus.PLACED, CaseStatus.CLOSED_LOST];

@Injectable()
export class MetricsProvider {
  constructor(
    @InjectRepository(Case)
    private readonly caseRepository: Repository<Case>,
  ) {}

  async getMetrics() {
    try {
      const [countByStatus, averageOpenAge, staleCases] = await Promise.all([
        this.getCountByStatus(),
        this.getAverageOpenCaseAge(),
        this.getOpenCasesOlderThan(14),
      ]);

      return {
        count_by_status: countByStatus,
        average_open_case_age_days: averageOpenAge,
        open_cases_older_than_14_days: staleCases,
      };
    } catch (err) {
      handleError(err);
    }
  }

  private async getCountByStatus(): Promise<Record<string, number>> {
    const results = await this.caseRepository
      .createQueryBuilder('case')
      .select('case.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('case.status')
      .getRawMany<{ status: string; count: number }>();

    const counts: Record<string, number> = {};
    for (const value of Object.values(CaseStatus)) {
      counts[value] = 0;
    }
    for (const row of results) {
      counts[row.status] = row.count;
    }

    return counts;
  }

  private async getAverageOpenCaseAge(): Promise<number> {
    const result = await this.caseRepository
      .createQueryBuilder('case')
      .select(
        'ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - case.created_at)) / 86400), 2)',
        'avg_age_days',
      )
      .where('case.status NOT IN (:...terminalStatuses)', {
        terminalStatuses: TERMINAL_STATUSES,
      })
      .getRawOne<{ avg_age_days: string }>();

    return result?.avg_age_days ? parseFloat(result.avg_age_days) : 0;
  }

  private async getOpenCasesOlderThan(days: number): Promise<Case[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    return await this.caseRepository.find({
      where: {
        status: Not(In(TERMINAL_STATUSES)),
        created_at: LessThan(cutoff),
      },
      order: { created_at: 'ASC' },
    });
  }
}
