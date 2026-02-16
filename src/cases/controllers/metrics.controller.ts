import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { MetricsProvider } from '../providers/metrics.provider';

@ApiTags('Metrics')
@ApiBearerAuth()
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsProvider: MetricsProvider) {}

  @ApiOperation({ summary: 'Get case metrics and aging report' })
  @ApiResponse({ status: 200, description: 'Case metrics' })
  @Get()
  async getMetrics() {
    return await this.metricsProvider.getMetrics();
  }
}
