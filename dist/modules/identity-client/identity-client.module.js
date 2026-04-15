"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityClientModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const redis_module_1 = require("../../infrastructure/redis/redis.module");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const bakery_identity_member_entity_1 = require("./entities/bakery-identity-member.entity");
const business_audit_service_1 = require("./business-audit.service");
const identity_cache_service_1 = require("./identity-cache.service");
const identity_admin_controller_1 = require("./identity-admin.controller");
const identity_admin_service_1 = require("./identity-admin.service");
const identity_client_service_1 = require("./identity-client.service");
const identity_domain_sync_service_1 = require("./identity-domain-sync.service");
const identity_health_controller_1 = require("./identity-health.controller");
const identity_http_service_1 = require("./identity-http.service");
const identity_public_controller_1 = require("./identity-public.controller");
let IdentityClientModule = class IdentityClientModule {
};
exports.IdentityClientModule = IdentityClientModule;
exports.IdentityClientModule = IdentityClientModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        imports: [
            redis_module_1.RedisModule,
            typeorm_1.TypeOrmModule.forFeature([
                bakery_entity_1.Bakery,
                bakery_settings_entity_1.BakerySettings,
                bakery_identity_member_entity_1.BakeryIdentityMember,
                product_entity_1.Product,
            ]),
        ],
        controllers: [
            identity_admin_controller_1.IdentityAdminController,
            identity_health_controller_1.IdentityHealthController,
            identity_public_controller_1.IdentityPublicController,
        ],
        providers: [
            identity_http_service_1.IdentityHttpService,
            identity_client_service_1.IdentityClientService,
            identity_cache_service_1.IdentityCacheService,
            identity_domain_sync_service_1.IdentityDomainSyncService,
            business_audit_service_1.BusinessAuditService,
            identity_admin_service_1.IdentityAdminService,
        ],
        exports: [
            identity_http_service_1.IdentityHttpService,
            identity_client_service_1.IdentityClientService,
            identity_cache_service_1.IdentityCacheService,
            identity_domain_sync_service_1.IdentityDomainSyncService,
            business_audit_service_1.BusinessAuditService,
            identity_admin_service_1.IdentityAdminService,
            typeorm_1.TypeOrmModule,
        ],
    })
], IdentityClientModule);
