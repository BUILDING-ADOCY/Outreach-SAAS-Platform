import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NestMiddleware,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import {
  HttpRequestLike,
  HttpResponseLike,
} from '../../common/interfaces/http-transport.interface';
import { REDIS_CLIENT } from '../../config/redis.config';

@Injectable()
export class AuthRateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuthRateLimitMiddleware.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redisClient: Redis,
    private readonly configService: ConfigService,
  ) {}

  async use(
    request: HttpRequestLike,
    response: HttpResponseLike,
    next: () => void,
  ): Promise<void> {
    const limit = this.configService.get<number>('app.authThrottleLimit', 20);
    const ttlSeconds = this.configService.get<number>(
      'app.authThrottleTtlSeconds',
      60,
    );
    const clientIp = this.extractClientIp(request);
    const key = `rate-limit:auth:${request.method}:${request.url.split('?')[0]}:${clientIp}`;

    try {
      await this.ensureConnected();
      const count = await this.redisClient.incr(key);

      if (count === 1) {
        await this.redisClient.expire(key, ttlSeconds);
      }

      const ttl = await this.redisClient.ttl(key);
      response.setHeader('x-ratelimit-limit', String(limit));
      response.setHeader(
        'x-ratelimit-remaining',
        String(Math.max(limit - count, 0)),
      );
      response.setHeader('x-ratelimit-reset', String(Math.max(ttl, 0)));

      if (count > limit) {
        throw new HttpException(
          'Too many authentication requests. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 429) {
        throw error;
      }

      this.logger.warn(
        `Auth rate limit bypassed because Redis is unavailable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }

    next();
  }

  private extractClientIp(request: HttpRequestLike): string {
    const forwardedFor = request.headers['x-forwarded-for'];

    if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
      return forwardedFor.split(',')[0].trim();
    }

    const realIp = request.headers['x-real-ip'];

    if (typeof realIp === 'string' && realIp.trim()) {
      return realIp.trim();
    }

    return request.ip?.trim() || 'unknown';
  }

  private async ensureConnected(): Promise<void> {
    if (this.redisClient.status === 'wait') {
      await this.redisClient.connect();
    }
  }
}
