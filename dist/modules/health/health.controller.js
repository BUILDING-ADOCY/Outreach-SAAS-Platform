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
exports.HealthController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const ioredis_1 = __importDefault(require("ioredis"));
const typeorm_1 = require("typeorm");
const redis_config_1 = require("../../config/redis.config");
const identity_client_service_1 = require("../identity-client/identity-client.service");
let HealthController = class HealthController {
    constructor(configService, dataSource, identityClientService, redisClient) {
        this.configService = configService;
        this.dataSource = dataSource;
        this.identityClientService = identityClientService;
        this.redisClient = redisClient;
    }
    getLiveness() {
        return {
            message: 'Application is live',
            data: {
                status: 'ok',
                service: this.configService.get('app.name', 'Bakestake Backend'),
                timestamp: new Date().toISOString(),
            },
        };
    }
    async getReadiness() {
        const report = await this.collectDependencyStatus();
        const failures = Object.entries(report.dependencies)
            .filter(([, value]) => value.status === 'error')
            .map(([key]) => key);
        if (failures.length > 0) {
            throw new common_1.ServiceUnavailableException({
                message: 'Readiness check failed',
                errors: failures,
            });
        }
        return {
            message: 'Application is ready',
            data: report,
        };
    }
    async getHealthSummary() {
        return {
            message: 'Application health fetched successfully',
            data: await this.collectDependencyStatus(),
        };
    }
    async collectDependencyStatus() {
        const [database, redis, identity] = await Promise.all([
            this.checkDatabase(),
            this.checkRedis(),
            this.checkIdentity(),
        ]);
        const overallStatus = database.status === 'ok' &&
            redis.status === 'ok' &&
            identity.status === 'ok'
            ? 'ok'
            : 'degraded';
        return {
            status: overallStatus,
            service: this.configService.get('app.name', 'Bakestake Backend'),
            environment: this.configService.get('app.nodeEnv', 'development'),
            timestamp: new Date().toISOString(),
            dependencies: {
                database,
                redis,
                identity,
            },
        };
    }
    async checkDatabase() {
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
        }
        catch (error) {
            return {
                status: 'error',
                message: error instanceof Error
                    ? `Database unreachable: ${error.message}`
                    : 'Database unreachable',
            };
        }
    }
    async checkRedis() {
        try {
            if (this.redisClient.status === 'wait') {
                await this.redisClient.connect();
            }
            await this.redisClient.ping();
            return {
                status: 'ok',
                message: 'Redis reachable',
            };
        }
        catch (error) {
            return {
                status: 'error',
                message: error instanceof Error
                    ? `Redis unreachable: ${error.message}`
                    : 'Redis unreachable',
            };
        }
    }
    async checkIdentity() {
        try {
            const result = await this.identityClientService.getHealth();
            return {
                status: result.status === 'ok' ? 'ok' : 'error',
                message: result.status === 'ok'
                    ? 'Identity service reachable'
                    : 'Identity service reported a non-healthy status',
            };
        }
        catch (error) {
            return {
                status: 'error',
                message: error instanceof Error
                    ? `Identity service unreachable: ${error.message}`
                    : 'Identity service unreachable',
            };
        }
    }
};
exports.HealthController = HealthController;
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Liveness check' }),
    (0, swagger_1.ApiOkResponse)({ description: 'Application process is live.' }),
    (0, common_1.Get)('live'),
    openapi.ApiResponse({ status: 200 }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], HealthController.prototype, "getLiveness", null);
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Readiness check' }),
    (0, swagger_1.ApiOkResponse)({ description: 'All core dependencies are ready.' }),
    (0, swagger_1.ApiServiceUnavailableResponse)({
        description: 'One or more core dependencies are unavailable.',
    }),
    (0, common_1.Get)('ready'),
    openapi.ApiResponse({ status: 200 }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "getReadiness", null);
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Detailed application health summary' }),
    (0, swagger_1.ApiOkResponse)({ description: 'Detailed dependency summary returned.' }),
    (0, common_1.Get)(),
    openapi.ApiResponse({ status: 200 }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "getHealthSummary", null);
exports.HealthController = HealthController = __decorate([
    (0, swagger_1.ApiTags)('Health'),
    (0, common_1.Controller)('health'),
    __param(3, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        typeorm_1.DataSource,
        identity_client_service_1.IdentityClientService,
        ioredis_1.default])
], HealthController);
