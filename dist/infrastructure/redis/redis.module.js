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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
const redis_config_1 = require("../../config/redis.config");
let RedisLifecycleService = class RedisLifecycleService {
    constructor(redisClient) {
        this.redisClient = redisClient;
    }
    async onApplicationShutdown() {
        if (this.redisClient.status === 'wait') {
            this.redisClient.disconnect();
            return;
        }
        if (this.redisClient.status !== 'end') {
            await this.redisClient.quit();
        }
    }
};
RedisLifecycleService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [ioredis_1.default])
], RedisLifecycleService);
let RedisModule = class RedisModule {
};
exports.RedisModule = RedisModule;
exports.RedisModule = RedisModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [
            {
                provide: redis_config_1.REDIS_CLIENT,
                inject: [config_1.ConfigService],
                useFactory: (configService) => new ioredis_1.default({
                    host: configService.get('redis.host', 'localhost'),
                    port: configService.get('redis.port', 6379),
                    password: configService.get('redis.password') || undefined,
                    db: configService.get('redis.db', 0),
                    tls: configService.get('redis.tls', false) ? {} : undefined,
                    lazyConnect: true,
                    maxRetriesPerRequest: 1,
                    enableReadyCheck: false,
                }),
            },
            RedisLifecycleService,
        ],
        exports: [redis_config_1.REDIS_CLIENT],
    })
], RedisModule);
