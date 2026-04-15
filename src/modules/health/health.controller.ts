import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import Redis from 'ioredis';
import { DataSource } from 'typeorm';
import { REDIS_CLIENT } from '../../config/redis.config';
import { IdentityClientService } from '../identity-client/identity-client.service';

type DependencyStatus = {
  status: 'ok' | 'error';
  message: string;
};

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    private readonly identityClientService: IdentityClientService,
    @Inject(REDIS_CLIENT) private readonly redisClient: Redis,
  ) {}

  @ApiOperation({ summary: 'Liveness check' })
  @ApiOkResponse({ description: 'Application process is live.' })
  @Get('live')
  getLiveness() {
    return {
      message: 'Application is live',
      data: {
        status: 'ok',
        service: this.configService.get<string>(
          'app.name',
          'Bakestake Backend',
        ),
        timestamp: new Date().toISOString(),
      },
    };
  }

  @ApiOperation({ summary: 'Readiness check' })
  @ApiOkResponse({ description: 'All core dependencies are ready.' })
  @ApiServiceUnavailableResponse({
    description: 'One or more core dependencies are unavailable.',
  })
  @Get('ready')
  async getReadiness() {
    const report = await this.collectDependencyStatus();
    const failures = Object.entries(report.dependencies)
      .filter(([, value]) => value.status === 'error')
      .map(([key]) => key);

    if (failures.length > 0) {
      throw new ServiceUnavailableException({
        message: 'Readiness check failed',
        errors: failures,
      });
    }

    return {
      message: 'Application is ready',
      data: report,
    };
  }

  @ApiOperation({ summary: 'Detailed application health summary' })
  @ApiOkResponse({ description: 'Detailed dependency summary returned.' })
  @Get()
  async getHealthSummary() {
    return {
      message: 'Application health fetched successfully',
      data: await this.collectDependencyStatus(),
    };
  }

  private async collectDependencyStatus() {
    const [database, redis, identity] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkIdentity(),
    ]);

    const overallStatus =
      database.status === 'ok' &&
      redis.status === 'ok' &&
      identity.status === 'ok'
        ? 'ok'
        : 'degraded';

    return {
      status: overallStatus,
      service: this.configService.get<string>('app.name', 'Bakestake Backend'),
      environment: this.configService.get<string>('app.nodeEnv', 'development'),
      timestamp: new Date().toISOString(),
      dependencies: {
        database,
        redis,
        identity,
      },
    };
  }

  private async checkDatabase(): Promise<DependencyStatus> {
    try {
      if (!this.dataSource.isInitialized) {
        return {
          status: 'error',
          message: 'Database connection has not been initialized',
        };
      }

      await this.dataSource.query('SELECT 1');

      return {
        status: 'ok',
        message: 'Database reachable',
      };
    } catch (error) {
      return {
        status: 'error',
        message:
          error instanceof Error
            ? `Database unreachable: ${error.message}`
            : 'Database unreachable',
      };
    }
  }

  private async checkRedis(): Promise<DependencyStatus> {
    try {
      if (this.redisClient.status === 'wait') {
        await this.redisClient.connect();
      }

      await this.redisClient.ping();

      return {
        status: 'ok',
        message: 'Redis reachable',
      };
    } catch (error) {
      return {
        status: 'error',
        message:
          error instanceof Error
            ? `Redis unreachable: ${error.message}`
            : 'Redis unreachable',
      };
    }
  }

  private async checkIdentity(): Promise<DependencyStatus> {
    try {
      const result = await this.identityClientService.getHealth();

      return {
        status: result.status === 'ok' ? 'ok' : 'error',
        message:
          result.status === 'ok'
            ? 'Identity service reachable'
            : 'Identity service reported a non-healthy status',
      };
    } catch (error) {
      return {
        status: 'error',
        message:
          error instanceof Error
            ? `Identity service unreachable: ${error.message}`
            : 'Identity service unreachable',
      };
    }
  }
}
