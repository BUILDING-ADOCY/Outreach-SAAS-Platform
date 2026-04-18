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
exports.PromotionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const promotion_entity_1 = require("./entities/promotion.entity");
let PromotionService = class PromotionService {
    constructor(promotionRepository) {
        this.promotionRepository = promotionRepository;
    }
    async listPromotions(bakeryId) {
        return this.promotionRepository.find({
            where: {
                bakeryId,
            },
            order: {
                createdAt: 'DESC',
            },
        });
    }
    async getPromotionById(bakeryId, promotionId) {
        const promotion = await this.promotionRepository.findOne({
            where: {
                id: promotionId,
                bakeryId,
            },
        });
        if (!promotion) {
            throw new common_1.NotFoundException('Promotion not found');
        }
        return promotion;
    }
    async createPromotion(bakeryId, dto) {
        const normalized = this.normalizePayload(dto);
        await this.ensureCodeAvailable(bakeryId, normalized.code);
        return this.promotionRepository.save(this.promotionRepository.create({
            bakeryId,
            ...normalized,
            usageCount: 0,
        }));
    }
    async updatePromotion(bakeryId, promotionId, dto) {
        const promotion = await this.getPromotionById(bakeryId, promotionId);
        const normalized = this.normalizePayload(dto, promotion);
        if (normalized.code !== promotion.code) {
            await this.ensureCodeAvailable(bakeryId, normalized.code, promotion.id);
        }
        Object.assign(promotion, normalized);
        return this.promotionRepository.save(promotion);
    }
    async removePromotion(bakeryId, promotionId) {
        await this.getPromotionById(bakeryId, promotionId);
        await this.promotionRepository.softDelete({
            id: promotionId,
            bakeryId,
        });
    }
    async ensureCodeAvailable(bakeryId, code, excludePromotionId) {
        const existing = await this.promotionRepository.findOne({
            where: {
                bakeryId,
                code,
            },
            withDeleted: false,
        });
        if (existing && existing.id !== excludePromotionId) {
            throw new common_1.BadRequestException('Promotion code already exists');
        }
    }
    normalizePayload(dto, currentPromotion) {
        const startsAt = dto.startsAt
            ? new Date(dto.startsAt)
            : currentPromotion?.startsAt;
        const endsAt = dto.endsAt ? new Date(dto.endsAt) : currentPromotion?.endsAt;
        if (!startsAt || !endsAt) {
            throw new common_1.BadRequestException('Promotion schedule is required');
        }
        if (startsAt >= endsAt) {
            throw new common_1.BadRequestException('Promotion end date must be after the start date');
        }
        const channels = (dto.channels ?? currentPromotion?.channels ?? [])
            .map((channel) => channel.trim())
            .filter(Boolean);
        if (!channels.length) {
            throw new common_1.BadRequestException('At least one promotion channel is required');
        }
        return {
            name: (dto.name ?? currentPromotion?.name ?? '').trim(),
            code: (dto.code ?? currentPromotion?.code ?? '').trim().toUpperCase(),
            type: dto.type ?? currentPromotion?.type,
            value: dto.value !== undefined
                ? Number(dto.value)
                : Number(currentPromotion?.value ?? 0),
            active: dto.active ?? currentPromotion?.active ?? true,
            startsAt,
            endsAt,
            channels: [...new Set(channels)],
        };
    }
};
exports.PromotionService = PromotionService;
exports.PromotionService = PromotionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(promotion_entity_1.Promotion)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], PromotionService);
