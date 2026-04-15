import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ObservabilityService } from './observability.service';

@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
  constructor(private readonly observabilityService: ObservabilityService) {}

  @Get()
  async getMetrics(
    @Res()
    response: {
      setHeader(name: string, value: string): void;
      send(body: string): void;
    },
  ): Promise<void> {
    if (!this.observabilityService.isMetricsEnabled()) {
      throw new NotFoundException('Metrics endpoint is disabled');
    }

    response.setHeader(
      'Content-Type',
      this.observabilityService.registry.contentType,
    );
    response.send(await this.observabilityService.metrics());
  }
}
