import { Module } from '@nestjs/common';
import { CasesController } from './controllers/cases.controller';
import { CasesService } from './providers/cases.service';
import { UpdateCaseStatusProvider } from './providers/update-case-status.provider';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Case } from './entities/case.entity';
import { Touchpoint } from './entities/touchpoint.entity';
import { AuditEvent } from './entities/audit.entity';
import { MetricsController } from './controllers/metrics.controller';
import { MetricsProvider } from './providers/metrics.provider';

@Module({
  controllers: [CasesController, MetricsController],
  providers: [CasesService, UpdateCaseStatusProvider, MetricsProvider],
  imports: [TypeOrmModule.forFeature([Case, Touchpoint, AuditEvent])],
  exports: [CasesService],
})
export class CaseModule {}
