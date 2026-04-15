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
exports.LocationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const audit_service_1 = require("../audit/audit.service");
const location_entity_1 = require("./entities/location.entity");
let LocationService = class LocationService {
    constructor(locationRepository, auditService) {
        this.locationRepository = locationRepository;
        this.auditService = auditService;
    }
    async listLocations(bakeryId) {
        return this.locationRepository.find({
            where: {
                bakeryId,
            },
            order: {
                isDefault: 'DESC',
                createdAt: 'ASC',
            },
        });
    }
    async getLocationById(bakeryId, locationId) {
        const location = await this.locationRepository.findOne({
            where: {
                id: locationId,
                bakeryId,
            },
        });
        if (!location) {
            throw new common_1.NotFoundException('Location not found');
        }
        return location;
    }
    async getDefaultLocation(bakeryId) {
        const location = await this.locationRepository.findOne({
            where: {
                bakeryId,
                isDefault: true,
            },
        });
        if (!location) {
            throw new common_1.NotFoundException('Default location not found');
        }
        return location;
    }
    async createLocation(bakeryId, dto, actorIdentityUserId, correlationId) {
        if (dto.isDefault) {
            await this.clearDefaultLocation(bakeryId);
        }
        const location = await this.locationRepository.save(this.locationRepository.create({
            bakeryId,
            name: dto.name.trim(),
            slug: dto.slug.trim(),
            addressLine1: dto.addressLine1?.trim() ?? null,
            addressLine2: dto.addressLine2?.trim() ?? null,
            city: dto.city?.trim() ?? null,
            state: dto.state?.trim() ?? null,
            country: dto.country?.trim() ?? null,
            postalCode: dto.postalCode?.trim() ?? null,
            phone: dto.phone?.trim() ?? null,
            timezone: dto.timezone?.trim() ?? null,
            isDefault: dto.isDefault ?? false,
            isActive: dto.isActive ?? true,
        }));
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'location.created',
            entityType: 'location',
            entityId: location.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
                name: location.name,
                slug: location.slug,
                isDefault: location.isDefault,
            },
        });
        return location;
    }
    async updateLocation(bakeryId, locationId, dto, actorIdentityUserId, correlationId) {
        const location = await this.getLocationById(bakeryId, locationId);
        if (dto.isDefault) {
            await this.clearDefaultLocation(bakeryId);
            location.isDefault = true;
        }
        else if (dto.isDefault === false) {
            location.isDefault = false;
        }
        if (dto.name !== undefined) {
            location.name = dto.name.trim();
        }
        if (dto.slug !== undefined) {
            location.slug = dto.slug.trim();
        }
        if (dto.addressLine1 !== undefined) {
            location.addressLine1 = dto.addressLine1?.trim() ?? null;
        }
        if (dto.addressLine2 !== undefined) {
            location.addressLine2 = dto.addressLine2?.trim() ?? null;
        }
        if (dto.city !== undefined) {
            location.city = dto.city?.trim() ?? null;
        }
        if (dto.state !== undefined) {
            location.state = dto.state?.trim() ?? null;
        }
        if (dto.country !== undefined) {
            location.country = dto.country?.trim() ?? null;
        }
        if (dto.postalCode !== undefined) {
            location.postalCode = dto.postalCode?.trim() ?? null;
        }
        if (dto.phone !== undefined) {
            location.phone = dto.phone?.trim() ?? null;
        }
        if (dto.timezone !== undefined) {
            location.timezone = dto.timezone?.trim() ?? null;
        }
        if (dto.isActive !== undefined) {
            location.isActive = dto.isActive;
        }
        const saved = await this.locationRepository.save(location);
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'location.updated',
            entityType: 'location',
            entityId: saved.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
                name: saved.name,
                slug: saved.slug,
                isDefault: saved.isDefault,
                isActive: saved.isActive,
            },
        });
        return saved;
    }
    async removeLocation(bakeryId, locationId, actorIdentityUserId, correlationId) {
        const location = await this.getLocationById(bakeryId, locationId);
        await this.locationRepository.softDelete({
            id: location.id,
            bakeryId,
        });
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'location.deleted',
            entityType: 'location',
            entityId: location.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
                name: location.name,
                slug: location.slug,
            },
        });
    }
    async clearDefaultLocation(bakeryId) {
        await this.locationRepository.update({
            bakeryId,
            isDefault: true,
        }, {
            isDefault: false,
        });
    }
};
exports.LocationService = LocationService;
exports.LocationService = LocationService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        audit_service_1.AuditService])
], LocationService);
