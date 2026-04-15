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
var IdentityCacheService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityCacheService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const ioredis_1 = __importDefault(require("ioredis"));
const crypto_1 = require("crypto");
const redis_config_1 = require("../../config/redis.config");
let IdentityCacheService = IdentityCacheService_1 = class IdentityCacheService {
    constructor(client, configService) {
        this.client = client;
        this.configService = configService;
        this.logger = new common_1.Logger(IdentityCacheService_1.name);
        this.ttlSeconds = this.configService.get('identity.cacheTtlSeconds', 15);
    }
    async getSession(sessionToken) {
        try {
            await this.ensureConnected();
            const value = await this.client.get(this.keyForSession(sessionToken));
            return value
                ? JSON.parse(value)
                : null;
        }
        catch (error) {
            this.logger.warn(`Identity cache read failed: ${error instanceof Error ? error.message : 'unknown'}`);
            return null;
        }
    }
    async setSession(sessionToken, payload) {
        try {
            await this.ensureConnected();
            await this.client.setex(this.keyForSession(sessionToken), this.ttlSeconds, JSON.stringify(payload));
        }
        catch (error) {
            this.logger.warn(`Identity cache write failed: ${error instanceof Error ? error.message : 'unknown'}`);
        }
    }
    async deleteSession(sessionToken) {
        try {
            await this.ensureConnected();
            await this.client.del(this.keyForSession(sessionToken));
        }
        catch (error) {
            this.logger.warn(`Identity cache delete failed: ${error instanceof Error ? error.message : 'unknown'}`);
        }
    }
    keyForSession(sessionToken) {
        return `identity:session:${(0, crypto_1.createHash)('sha256').update(sessionToken).digest('hex')}`;
    }
    async ensureConnected() {
        if (this.client.status === 'wait') {
            await this.client.connect();
        }
    }
};
exports.IdentityCacheService = IdentityCacheService;
exports.IdentityCacheService = IdentityCacheService = IdentityCacheService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [ioredis_1.default,
        config_1.ConfigService])
], IdentityCacheService);
