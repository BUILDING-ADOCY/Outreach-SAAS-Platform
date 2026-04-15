"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var JwtAuthGuard_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const core_1 = require("@nestjs/core");
const typeorm_1 = require("typeorm");
const user_role_enum_1 = require("../enums/user-role.enum");
const bakery_entity_1 = require("../../modules/bakery/entities/bakery.entity");
const identity_cache_service_1 = require("../../modules/identity-client/identity-cache.service");
const identity_client_service_1 = require("../../modules/identity-client/identity-client.service");
const identity_domain_sync_service_1 = require("../../modules/identity-client/identity-domain-sync.service");
const identity_contract_dto_1 = require("../../modules/identity-client/dto/identity-contract.dto");
const identity_client_error_1 = require("../../modules/identity-client/errors/identity-client.error");
let JwtAuthGuard = JwtAuthGuard_1 = class JwtAuthGuard {
    constructor(identityClientService, identityCacheService, identityDomainSyncService, configService, moduleRef) {
        this.identityClientService = identityClientService;
        this.identityCacheService = identityCacheService;
        this.identityDomainSyncService = identityDomainSyncService;
        this.configService = configService;
        this.moduleRef = moduleRef;
        this.logger = new common_1.Logger(JwtAuthGuard_1.name);
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const sessionToken = this.extractSessionToken(request);
        if (!sessionToken) {
            throw new common_1.UnauthorizedException('Authentication required');
        }
        const cached = await this.identityCacheService.getSession(sessionToken);
        try {
            const session = cached ??
                (await this.identityClientService.validateSession(sessionToken, request.correlationId));
            if (!session.valid || !session.user || !session.organization) {
                await this.identityCacheService.deleteSession(sessionToken);
                throw new common_1.UnauthorizedException('Authentication required');
            }
            if (!cached) {
                await this.identityCacheService.setSession(sessionToken, session);
            }
            await this.hydrateRequest(request, session, request.correlationId);
            return true;
        }
        catch (error) {
            if (error instanceof common_1.UnauthorizedException) {
                throw error;
            }
            if (cached?.valid && cached.user && cached.organization) {
                await this.hydrateRequest(request, cached, request.correlationId);
                return true;
            }
            if (this.isDevMode()) {
                const devResult = await this.tryDevTokenFallback(request, sessionToken);
                if (devResult) {
                    return true;
                }
            }
            if (error instanceof identity_client_error_1.IdentityClientError) {
                if (error.statusCode >= 500) {
                    throw new common_1.ServiceUnavailableException('Identity service unavailable');
                }
                throw new common_1.UnauthorizedException('Authentication required');
            }
            throw new common_1.ServiceUnavailableException('Identity service unavailable');
        }
    }
    async hydrateRequest(request, session, correlationId) {
        const { bakery, primaryRole } = await this.identityDomainSyncService.ensureBakeryContext(session, correlationId);
        request.user = {
            id: session.user.id,
            identityUserId: session.user.id,
            identityOrganizationId: session.organization.id,
            sessionId: session.session?.id ?? '',
            bakeryId: bakery.id,
            email: session.user.email,
            firstName: session.user.firstName,
            lastName: session.user.lastName,
            name: `${session.user.firstName ?? ''} ${session.user.lastName ?? ''}`.trim() ||
                session.user.email,
            role: primaryRole,
            roles: session.roles.map((role) => this.mapIdentityRole(role)),
            restricted: session.session?.restricted ?? false,
        };
    }
    async tryDevTokenFallback(request, token) {
        try {
            const secret = this.configService.get('jwt.secret', 'dev_jwt_secret_replace_in_production_env');
            const jwt = await Promise.resolve().then(() => __importStar(require('jsonwebtoken')));
            const payload = jwt.verify(token, secret);
            if (!payload.dev || !payload.bakeryId) {
                return false;
            }
            const dataSource = this.moduleRef.get(typeorm_1.DataSource, { strict: false });
            const bakeryRepository = dataSource.getRepository(bakery_entity_1.Bakery);
            const bakery = await bakeryRepository.findOne({
                where: { id: payload.bakeryId },
            });
            if (!bakery) {
                return false;
            }
            request.user = {
                id: payload.sub,
                identityUserId: payload.sub,
                identityOrganizationId: payload.identityOrganizationId ?? `dev-org-${bakery.id}`,
                sessionId: `dev-session-${payload.sub}`,
                bakeryId: bakery.id,
                email: payload.email,
                firstName: 'Dev',
                lastName: 'User',
                name: 'Dev User',
                role: payload.role ?? user_role_enum_1.UserRole.OWNER,
                roles: payload.roles ?? [user_role_enum_1.UserRole.OWNER],
                restricted: false,
            };
            this.logger.debug(`DEV AUTH: Accepted local JWT for bakery "${bakery.name}" (${bakery.id})`);
            return true;
        }
        catch {
            return false;
        }
    }
    isDevMode() {
        return (this.configService.get('app.nodeEnv', 'production') ===
            'development');
    }
    extractSessionToken(request) {
        const sessionCookieName = this.configService.get('identity.sessionCookieName', 'bk_session');
        const cookieHeader = request.headers.cookie;
        const normalizedCookieHeader = Array.isArray(cookieHeader)
            ? cookieHeader.join(';')
            : cookieHeader;
        if (normalizedCookieHeader) {
            const cookies = normalizedCookieHeader
                .split(';')
                .map((part) => part.trim());
            const match = cookies.find((cookie) => cookie.startsWith(`${sessionCookieName}=`));
            if (match) {
                return match.split('=').slice(1).join('=');
            }
        }
        const authorization = request.headers.authorization;
        const normalizedAuthorization = Array.isArray(authorization)
            ? authorization[0]
            : authorization;
        if (normalizedAuthorization?.startsWith('Bearer ')) {
            return normalizedAuthorization.replace(/^Bearer\s+/i, '').trim();
        }
        return undefined;
    }
    mapIdentityRole(role) {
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
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = JwtAuthGuard_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [identity_client_service_1.IdentityClientService,
        identity_cache_service_1.IdentityCacheService,
        identity_domain_sync_service_1.IdentityDomainSyncService,
        config_1.ConfigService,
        core_1.ModuleRef])
], JwtAuthGuard);
