"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var AuthRateLimitMiddleware_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthRateLimitMiddleware = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_config_1 = require("../../config/redis.config");
let AuthRateLimitMiddleware = AuthRateLimitMiddleware_1 = class AuthRateLimitMiddleware {
    constructor(redisClient, configService) {
        this.redisClient = redisClient;
        this.configService = configService;
        this.logger = new common_1.Logger(AuthRateLimitMiddleware_1.name);
    }
    async use(request, response, next) {
        const limit = this.configService.get('app.authThrottleLimit', 20);
        const ttlSeconds = this.configService.get('app.authThrottleTtlSeconds', 60);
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
            response.setHeader('x-ratelimit-remaining', String(Math.max(limit - count, 0)));
            response.setHeader('x-ratelimit-reset', String(Math.max(ttl, 0)));
            if (count > limit) {
                throw new common_1.HttpException('Too many authentication requests. Please try again later.', common_1.HttpStatus.TOO_MANY_REQUESTS);
            }
        }
        catch (error) {
            if (error instanceof common_1.HttpException && error.getStatus() === 429) {
                throw error;
            }
            this.logger.warn(`Auth rate limit bypassed because Redis is unavailable: ${error instanceof Error ? error.message : 'unknown'}`);
        }
        next();
    }
    extractClientIp(request) {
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
    async ensureConnected() {
        if (this.redisClient.status === 'wait') {
            await this.redisClient.connect();
        }
    }
};
exports.AuthRateLimitMiddleware = AuthRateLimitMiddleware;
exports.AuthRateLimitMiddleware = AuthRateLimitMiddleware = AuthRateLimitMiddleware_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [ioredis_1.default,
        config_1.ConfigService])
], AuthRateLimitMiddleware);
