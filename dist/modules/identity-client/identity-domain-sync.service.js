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
var IdentityDomainSyncService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityDomainSyncService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const identity_contract_dto_1 = require("./dto/identity-contract.dto");
const bakery_identity_member_entity_1 = require("./entities/bakery-identity-member.entity");
const identity_client_service_1 = require("./identity-client.service");
let IdentityDomainSyncService = IdentityDomainSyncService_1 = class IdentityDomainSyncService {
    constructor(bakeryRepository, bakerySettingsRepository, bakeryIdentityMemberRepository, productRepository, identityClientService) {
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.bakeryIdentityMemberRepository = bakeryIdentityMemberRepository;
        this.productRepository = productRepository;
        this.identityClientService = identityClientService;
        this.logger = new common_1.Logger(IdentityDomainSyncService_1.name);
    }
    async ensureBakeryContext(session, correlationId) {
        if (!session.organization || !session.user) {
            throw new common_1.NotFoundException('Identity session is missing organization context');
        }
        let bakery = await this.bakeryRepository.findOne({
            where: {
                identityOrganizationId: session.organization.id,
            },
            relations: {
                settings: true,
            },
        });
        if (!bakery) {
            const organization = await this.identityClientService.getOrganization(session.organization.id, correlationId);
            bakery = await this.bakeryRepository.save(this.bakeryRepository.create({
                name: organization.name,
                slug: await this.generateUniqueBakerySlug(organization.slug),
                email: organization.primaryEmail,
                phone: organization.primaryPhone,
                identityOrganizationId: organization.id,
                isActive: true,
                isPublished: false,
                acceptedTermsAt: organization.acceptedTermsAt
                    ? new Date(organization.acceptedTermsAt)
                    : null,
            }));
            await this.bakerySettingsRepository.save(this.bakerySettingsRepository.create({
                bakeryId: bakery.id,
                currency: 'USD',
                timezone: 'UTC',
                orderPrefix: this.buildOrderPrefix(organization.name),
                allowOnlineOrders: true,
                allowCashOnDelivery: true,
                taxRate: 0,
            }));
            bakery = await this.bakeryRepository.findOneOrFail({
                where: { id: bakery.id },
                relations: {
                    settings: true,
                },
            });
        }
        await this.syncMemberships(bakery.id, session);
        await this.syncBakeryState(bakery.id, correlationId);
        return {
            bakery,
            primaryRole: this.mapIdentityRoleToUserRole(session.roles[0]),
        };
    }
    async syncAcceptedInvite(params) {
        await this.bakeryIdentityMemberRepository.upsert({
            bakeryId: params.bakeryId,
            identityOrganizationId: params.identityOrganizationId,
            identityUserId: params.identityUserId,
            email: params.email,
            role: params.role,
            invitedByIdentityUserId: null,
            lastSyncedAt: new Date(),
        }, ['bakeryId', 'identityUserId']);
    }
    async findBakeryByIdentityOrganizationId(identityOrganizationId) {
        return this.bakeryRepository.findOne({
            where: {
                identityOrganizationId,
            },
        });
    }
    async syncMemberships(bakeryId, session) {
        if (!session.user) {
            return;
        }
        for (const membership of session.memberships) {
            await this.bakeryIdentityMemberRepository.upsert({
                bakeryId,
                identityOrganizationId: membership.organizationId,
                identityUserId: session.user.id,
                email: session.user.email,
                role: membership.role,
                invitedByIdentityUserId: null,
                lastSyncedAt: new Date(),
            }, ['bakeryId', 'identityUserId']);
        }
    }
    async syncMemberSnapshot(params) {
        await this.bakeryIdentityMemberRepository.upsert({
            bakeryId: params.bakeryId,
            identityOrganizationId: params.identityOrganizationId,
            identityUserId: params.member.user.id,
            email: params.member.user.email,
            role: params.member.role ?? params.member.roleKey ?? 'merchant_staff',
            invitedByIdentityUserId: null,
            lastSyncedAt: new Date(),
        }, ['bakeryId', 'identityUserId']);
    }
    async syncMembersSnapshot(params) {
        for (const member of params.members) {
            await this.syncMemberSnapshot({
                bakeryId: params.bakeryId,
                identityOrganizationId: params.identityOrganizationId,
                member,
            });
        }
    }
    async syncBakeryState(bakeryId, correlationId, strict = false) {
        const bakery = await this.bakeryRepository.findOne({
            where: { id: bakeryId },
            relations: {
                settings: true,
            },
        });
        if (!bakery?.identityOrganizationId || !bakery.settings) {
            return;
        }
        const publishedProductsCount = await this.productRepository.count({
            where: {
                bakeryId,
                isPublished: true,
            },
        });
        const requiredStoreProfileComplete = Boolean(bakery.name &&
            bakery.slug &&
            bakery.email &&
            bakery.phone &&
            bakery.address &&
            bakery.city &&
            bakery.state &&
            bakery.country &&
            bakery.postalCode);
        try {
            await this.identityClientService.syncOrganizationDomainState(bakery.identityOrganizationId, {
                primaryEmail: bakery.email,
                primaryPhone: bakery.phone,
                billingConfiguredAt: bakery.settings.paymentAccountConfiguredAt?.toISOString() ?? null,
                requiredStoreProfileComplete,
                acceptedTermsAt: bakery.acceptedTermsAt?.toISOString() ?? null,
                publishedProductsCount,
            }, correlationId);
        }
        catch (error) {
            if (strict) {
                throw error;
            }
            this.logger.warn(`Identity domain sync failed for bakery ${bakeryId}: ${error instanceof Error ? error.message : 'unknown'}`);
        }
    }
    mapIdentityRoleToUserRole(role) {
        switch (role) {
            case identity_contract_dto_1.IdentityRole.PLATFORM_ADMIN:
                return user_role_enum_1.UserRole.PLATFORM_ADMIN;
            case identity_contract_dto_1.IdentityRole.MERCHANT_OWNER:
                return user_role_enum_1.UserRole.OWNER;
            case identity_contract_dto_1.IdentityRole.MERCHANT_ADMIN:
                return user_role_enum_1.UserRole.ADMIN;
            case identity_contract_dto_1.IdentityRole.MERCHANT_STAFF:
            default:
                return user_role_enum_1.UserRole.STAFF;
        }
    }
    async generateUniqueBakerySlug(baseSlug) {
        let slug = this.slugify(baseSlug);
        let suffix = 1;
        while (await this.bakeryRepository.exists({ where: { slug } })) {
            suffix += 1;
            slug = `${this.slugify(baseSlug)}-${suffix}`;
        }
        return slug;
    }
    slugify(value) {
        return (value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'bakery');
    }
    buildOrderPrefix(name) {
        const letters = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        return (letters.slice(0, 3) || 'ORD').padEnd(3, 'X');
    }
};
exports.IdentityDomainSyncService = IdentityDomainSyncService;
exports.IdentityDomainSyncService = IdentityDomainSyncService = IdentityDomainSyncService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(1, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __param(2, (0, typeorm_1.InjectRepository)(bakery_identity_member_entity_1.BakeryIdentityMember)),
    __param(3, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        identity_client_service_1.IdentityClientService])
], IdentityDomainSyncService);
