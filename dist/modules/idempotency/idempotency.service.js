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
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdempotencyService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const crypto_1 = require("crypto");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const idempotency_key_entity_1 = require("./entities/idempotency-key.entity");
function stableSerialize(value) {
    if (value === null || value === undefined) {
        return 'null';
    }
    if (Array.isArray(value)) {
        return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
    }
    if (typeof value === 'object') {
        const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
        return `{${entries
            .map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableSerialize(nestedValue)}`)
            .join(',')}}`;
    }
    return JSON.stringify(value);
}
let IdempotencyService = class IdempotencyService {
    constructor(idempotencyRepository, configService) {
        this.idempotencyRepository = idempotencyRepository;
        this.configService = configService;
    }
    async begin(input) {
        const requestHash = this.hashRequest(input);
        const existing = await this.idempotencyRepository.findOne({
            where: {
                scope: input.scope,
                idempotencyKey: input.idempotencyKey,
            },
        });
        if (existing) {
            this.assertSameRequest(existing, requestHash);
            if (existing.status === 'COMPLETED' && existing.responseBody) {
                return {
                    state: 'replayed',
                    record: existing,
                };
            }
            if (existing.status === 'IN_PROGRESS') {
                throw new common_1.ConflictException('Another request with the same Idempotency-Key is already in progress');
            }
            existing.status = 'IN_PROGRESS';
            existing.errorBody = null;
            existing.responseBody = null;
            existing.responseStatusCode = null;
            existing.completedAt = null;
            existing.requestMethod = input.requestMethod;
            existing.requestPath = input.requestPath;
            await this.idempotencyRepository.save(existing);
            return {
                state: 'started',
                record: existing,
            };
        }
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() +
            this.configService.get('app.idempotencyTtlHours', 24));
        const record = this.idempotencyRepository.create({
            bakeryId: input.bakeryId ?? null,
            actorIdentityUserId: input.actorIdentityUserId ?? null,
            scope: input.scope,
            idempotencyKey: input.idempotencyKey,
            requestHash,
            requestMethod: input.requestMethod,
            requestPath: input.requestPath,
            status: 'IN_PROGRESS',
            expiresAt,
        });
        try {
            const saved = await this.idempotencyRepository.save(record);
            return {
                state: 'started',
                record: saved,
            };
        }
        catch (error) {
            if (error instanceof typeorm_2.QueryFailedError &&
                error.driverError
                    ?.code === '23505') {
                throw new common_1.ConflictException('A conflicting request with the same Idempotency-Key already exists');
            }
            throw new common_1.InternalServerErrorException('Unable to persist idempotency state');
        }
    }
    async completeSuccess(recordId, responseBody, responseStatusCode = 200) {
        await this.updateRecord(recordId, 'COMPLETED', {
            responseBody,
            responseStatusCode,
            errorBody: null,
        });
    }
    async completeFailure(recordId, errorBody, responseStatusCode = 500) {
        await this.updateRecord(recordId, 'FAILED', {
            errorBody,
            responseStatusCode,
        });
    }
    async updateRecord(recordId, status, values) {
        const record = await this.idempotencyRepository.findOne({
            where: { id: recordId },
        });
        if (!record) {
            return;
        }
        record.status = status;
        record.responseBody = values.responseBody ?? null;
        record.errorBody = values.errorBody ?? null;
        record.responseStatusCode = values.responseStatusCode ?? null;
        record.completedAt = new Date();
        await this.idempotencyRepository.save(record);
    }
    assertSameRequest(record, requestHash) {
        if (record.requestHash !== requestHash) {
            throw new common_1.ConflictException('The supplied Idempotency-Key has already been used for a different request payload');
        }
    }
    hashRequest(input) {
        return (0, crypto_1.createHash)('sha256')
            .update(stableSerialize({
            method: input.requestMethod.toUpperCase(),
            path: input.requestPath,
            body: input.requestBody ?? null,
            query: input.requestQuery ?? null,
            params: input.requestParams ?? null,
        }))
            .digest('hex');
    }
};
exports.IdempotencyService = IdempotencyService;
exports.IdempotencyService = IdempotencyService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(idempotency_key_entity_1.IdempotencyKeyRecord)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService])
], IdempotencyService);
