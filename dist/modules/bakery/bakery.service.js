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
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const business_audit_service_1 = require("../identity-client/business-audit.service");
const identity_contract_dto_1 = require("../identity-client/dto/identity-contract.dto");
const identity_client_service_1 = require("../identity-client/identity-client.service");
const identity_domain_sync_service_1 = require("../identity-client/identity-domain-sync.service");
const bakery_settings_entity_1 = require("./entities/bakery-settings.entity");
const bakery_entity_1 = require("./entities/bakery.entity");
let BakeryService = class BakeryService {
    constructor(bakeryRepository, bakerySettingsRepository, identityClientService, identityDomainSyncService, businessAuditService, configService) {
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.identityClientService = identityClientService;
        this.identityDomainSyncService = identityDomainSyncService;
        this.businessAuditService = businessAuditService;
        this.configService = configService;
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
    async getActiveBakeryBySlug(slug) {
        const bakery = await this.bakeryRepository.findOne({
            where: {
                slug,
                isActive: true,
            },
            relations: {
                settings: true,
            },
        });
        if (!bakery) {
            throw new common_1.NotFoundException('Bakery not found');
        }
        return bakery;
    }
    async updateBakeryProfile(bakeryId, updateDto, identityUserId, correlationId) {
        const bakery = await this.getBakeryProfile(bakeryId);
        const normalizedEmail = updateDto.email !== undefined
            ? updateDto.email.trim().toLowerCase()
            : undefined;
        const normalizedPhone = updateDto.phone !== undefined ? updateDto.phone.trim() : undefined;
        if (normalizedEmail !== undefined &&
            normalizedEmail !== (bakery.email ?? null) &&
            identityUserId) {
            await this.assertRecentStepUp(identityUserId, identity_contract_dto_1.VerificationPurpose.CHANGE_PRIMARY_EMAIL, correlationId, 'Step-up verification required before changing the bakery primary email');
        }
        if (normalizedPhone !== undefined &&
            normalizedPhone !== (bakery.phone ?? null) &&
            identityUserId) {
            await this.assertRecentStepUp(identityUserId, identity_contract_dto_1.VerificationPurpose.CHANGE_PHONE_NUMBER, correlationId, 'Step-up verification required before changing the bakery primary phone');
        }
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
            bakery.email = normalizedEmail ?? null;
        }
        if (updateDto.phone) {
            bakery.phone = normalizedPhone ?? null;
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
        const savedBakery = await this.bakeryRepository.save(bakery);
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        this.businessAuditService.log({
            action: 'bakery.profile.updated',
            correlationId,
            identityUserId,
            identityOrganizationId: savedBakery.identityOrganizationId ?? undefined,
            bakeryId,
        });
        return savedBakery;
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
    async updateBakerySettings(bakeryId, updateDto, identityUserId, correlationId) {
        const settings = await this.getBakerySettings(bakeryId);
        if (identityUserId) {
            await this.assertRecentStepUp(identityUserId, identity_contract_dto_1.VerificationPurpose.RESET_CRITICAL_STORE_SETTINGS, correlationId, 'Step-up verification required before changing critical bakery settings');
        }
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
        if (updateDto.paymentAccountConfiguredAt !== undefined) {
            settings.paymentAccountConfiguredAt = updateDto.paymentAccountConfiguredAt
                ? new Date(updateDto.paymentAccountConfiguredAt)
                : null;
        }
        const savedSettings = await this.bakerySettingsRepository.save(settings);
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        this.businessAuditService.log({
            action: 'bakery.settings.updated',
            correlationId,
            identityUserId,
            bakeryId,
        });
        return savedSettings;
    }
    async updateBillingStatus(bakeryId, dto, identityUserId, correlationId) {
        await this.assertRecentStepUp(identityUserId, identity_contract_dto_1.VerificationPurpose.CONNECT_PAYMENT_ACCOUNT, correlationId, 'Step-up verification required before changing payment account status');
        const settings = await this.getBakerySettings(bakeryId);
        settings.paymentAccountConfiguredAt = dto.configured ? new Date() : null;
        const savedSettings = await this.bakerySettingsRepository.save(settings);
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        this.businessAuditService.log({
            action: 'bakery.billing_configuration.updated',
            correlationId,
            identityUserId,
            bakeryId,
            metadata: {
                configured: dto.configured,
            },
        });
        return savedSettings;
    }
    async acceptTerms(bakeryId, identityUserId, correlationId) {
        const bakery = await this.getBakeryProfile(bakeryId);
        bakery.acceptedTermsAt = bakery.acceptedTermsAt ?? new Date();
        const savedBakery = await this.bakeryRepository.save(bakery);
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        this.businessAuditService.log({
            action: 'bakery.terms.accepted',
            correlationId,
            identityUserId,
            identityOrganizationId: bakery.identityOrganizationId ?? undefined,
            bakeryId,
        });
        return savedBakery;
    }
    async getPublishEligibility(bakeryId, correlationId) {
        const bakery = await this.getBakeryProfile(bakeryId);
        if (!bakery.identityOrganizationId) {
            throw new common_1.NotFoundException('Bakery is not linked to an identity organization');
        }
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        return this.identityClientService.getPublishEligibility(bakery.identityOrganizationId, correlationId);
    }
    async publishBakery(bakeryId, identityUserId, correlationId) {
        const bakery = await this.getBakeryProfile(bakeryId);
        if (!bakery.identityOrganizationId) {
            throw new common_1.NotFoundException('Bakery is not linked to an identity organization');
        }
        await this.identityDomainSyncService.syncBakeryState(bakeryId, correlationId, true);
        if (this.configService.get('identity.requireStepUpForPublish')) {
            await this.assertRecentStepUp(identityUserId, identity_contract_dto_1.VerificationPurpose.RESET_CRITICAL_STORE_SETTINGS, correlationId, 'Step-up verification required before publishing the bakery storefront');
        }
        const eligibility = await this.identityClientService.getPublishEligibility(bakery.identityOrganizationId, correlationId);
        if (!eligibility.canPublish) {
            throw new common_1.BadRequestException({
                message: 'Bakery cannot be published yet',
                errors: eligibility.reasons,
            });
        }
        bakery.isPublished = true;
        const savedBakery = await this.bakeryRepository.save(bakery);
        this.businessAuditService.log({
            action: 'bakery.published',
            correlationId,
            identityUserId,
            identityOrganizationId: bakery.identityOrganizationId,
            bakeryId,
            metadata: {
                checks: eligibility.checks,
            },
        });
        return savedBakery;
    }
    async unpublishBakery(bakeryId, identityUserId, correlationId) {
        const bakery = await this.getBakeryProfile(bakeryId);
        bakery.isPublished = false;
        const savedBakery = await this.bakeryRepository.save(bakery);
        this.businessAuditService.log({
            action: 'bakery.unpublished',
            correlationId,
            identityUserId,
            identityOrganizationId: bakery.identityOrganizationId ?? undefined,
            bakeryId,
        });
        return savedBakery;
    }
    slugify(value) {
        return (value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'bakery');
    }
    async assertRecentStepUp(identityUserId, purpose, correlationId, message) {
        const result = await this.identityClientService.checkStepUp(identityUserId, purpose, correlationId);
        if (!result.satisfied) {
            throw new common_1.ForbiddenException(message);
        }
    }
};
exports.BakeryService = BakeryService;
exports.BakeryService = BakeryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(1, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        identity_client_service_1.IdentityClientService,
        identity_domain_sync_service_1.IdentityDomainSyncService,
        business_audit_service_1.BusinessAuditService,
        config_1.ConfigService])
], BakeryService);
