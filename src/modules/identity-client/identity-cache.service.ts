import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { createHash } from 'crypto';
import { REDIS_CLIENT } from '../../config/redis.config';
import { IdentitySessionValidationResponse } from './dto/identity-contract.dto';

@Injectable()
export class IdentityCacheService {
  private readonly logger = new Logger(IdentityCacheService.name);
  private readonly ttlSeconds: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly client: Redis,
    private readonly configService: ConfigService,
  ) {
    this.ttlSeconds = this.configService.get<number>(
      'identity.cacheTtlSeconds',
      15,
    );
  }

  async getSession(
    sessionToken: string,
  ): Promise<IdentitySessionValidationResponse | null> {
    try {
      await this.ensureConnected();
      const value = await this.client.get(this.keyForSession(sessionToken));
      return value
        ? (JSON.parse(value) as IdentitySessionValidationResponse)
        : null;
    } catch (error) {
      this.logger.warn(
        `Identity cache read failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      return null;
    }
  }

  async setSession(
    sessionToken: string,
    payload: IdentitySessionValidationResponse,
  ): Promise<void> {
    try {
      await this.ensureConnected();
      await this.client.setex(
        this.keyForSession(sessionToken),
        this.ttlSeconds,
        JSON.stringify(payload),
      );
    } catch (error) {
      this.logger.warn(
        `Identity cache write failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async deleteSession(sessionToken: string): Promise<void> {
    try {
      await this.ensureConnected();
      await this.client.del(this.keyForSession(sessionToken));
    } catch (error) {
      this.logger.warn(
        `Identity cache delete failed: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  private keyForSession(sessionToken: string): string {
    return `identity:session:${createHash('sha256').update(sessionToken).digest('hex')}`;
  }

  private async ensureConnected(): Promise<void> {
    if (this.client.status === 'wait') {
      await this.client.connect();
    }
  }
}
