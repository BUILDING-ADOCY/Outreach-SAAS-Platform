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
exports.BakeryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bakery_settings_entity_1 = require("./entities/bakery-settings.entity");
const bakery_entity_1 = require("./entities/bakery.entity");
let BakeryService = class BakeryService {
    constructor(bakeryRepository, bakerySettingsRepository) {
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
    }
    async getBakeryProfile(bakeryId) {
        const bakery = await this.bakeryRepository.findOne({
            where: { id: bakeryId },
        });
        if (!bakery) {
            throw new common_1.NotFoundException('Bakery not found');
        }
        return bakery;
    }
    async updateBakeryProfile(bakeryId, updateDto) {
        const bakery = await this.getBakeryProfile(bakeryId);
        if (updateDto.slug && updateDto.slug !== bakery.slug) {
            const normalizedSlug = this.slugify(updateDto.slug);
            const slugExists = await this.bakeryRepository.exists({
                where: { slug: normalizedSlug },
            });
            if (slugExists) {
                throw new common_1.ConflictException('Bakery slug is already in use');
            }
            bakery.slug = normalizedSlug;
        }
        if (updateDto.name) {
            bakery.name = updateDto.name.trim();
        }
        if (updateDto.email) {
            bakery.email = updateDto.email.trim().toLowerCase();
        }
        if (updateDto.phone) {
            bakery.phone = updateDto.phone.trim();
        }
        if (updateDto.address !== undefined) {
            bakery.address = updateDto.address.trim();
        }
        if (updateDto.city !== undefined) {
            bakery.city = updateDto.city.trim();
        }
        if (updateDto.state !== undefined) {
            bakery.state = updateDto.state.trim();
        }
        if (updateDto.country !== undefined) {
            bakery.country = updateDto.country.trim();
        }
        if (updateDto.postalCode !== undefined) {
            bakery.postalCode = updateDto.postalCode.trim();
        }
        if (updateDto.logoUrl !== undefined) {
            bakery.logoUrl = updateDto.logoUrl;
        }
        if (updateDto.bannerUrl !== undefined) {
            bakery.bannerUrl = updateDto.bannerUrl;
        }
        if (updateDto.isActive !== undefined) {
            bakery.isActive = updateDto.isActive;
        }
        return this.bakeryRepository.save(bakery);
    }
    async getBakerySettings(bakeryId) {
        const settings = await this.bakerySettingsRepository.findOne({
            where: { bakeryId },
        });
        if (!settings) {
            throw new common_1.NotFoundException('Bakery settings not found');
        }
        return settings;
    }
    async updateBakerySettings(bakeryId, updateDto) {
        const settings = await this.getBakerySettings(bakeryId);
        if (updateDto.currency !== undefined) {
            settings.currency = updateDto.currency.trim().toUpperCase();
        }
        if (updateDto.timezone !== undefined) {
            settings.timezone = updateDto.timezone.trim();
        }
        if (updateDto.orderPrefix !== undefined) {
            settings.orderPrefix = updateDto.orderPrefix.trim().toUpperCase();
        }
        if (updateDto.allowOnlineOrders !== undefined) {
            settings.allowOnlineOrders = updateDto.allowOnlineOrders;
        }
        if (updateDto.allowCashOnDelivery !== undefined) {
            settings.allowCashOnDelivery = updateDto.allowCashOnDelivery;
        }
        if (updateDto.defaultPaymentProvider !== undefined) {
            settings.defaultPaymentProvider = updateDto.defaultPaymentProvider;
        }
        if (updateDto.taxRate !== undefined) {
            settings.taxRate = updateDto.taxRate;
        }
        return this.bakerySettingsRepository.save(settings);
    }
    slugify(value) {
        return (value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'bakery');
    }
};
exports.BakeryService = BakeryService;
exports.BakeryService = BakeryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(1, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], BakeryService);
