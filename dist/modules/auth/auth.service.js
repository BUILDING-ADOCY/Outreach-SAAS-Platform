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
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const crypto_1 = require("crypto");
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const identity_client_service_1 = require("../identity-client/identity-client.service");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const location_entity_1 = require("../location/entities/location.entity");
const identity_client_error_1 = require("../identity-client/errors/identity-client.error");
let AuthService = AuthService_1 = class AuthService {
    constructor(identityClientService, configService, jwtService, bakeryRepository, bakerySettingsRepository, locationRepository) {
        this.identityClientService = identityClientService;
        this.configService = configService;
        this.jwtService = jwtService;
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.locationRepository = locationRepository;
        this.logger = new common_1.Logger(AuthService_1.name);
    }
    async register(registerDto, correlationId) {
        const [firstName, ...rest] = registerDto.ownerName.trim().split(/\s+/);
        return this.identityClientService.proxyPublicAuthRequest('/auth/signup', {
            email: registerDto.email,
            password: registerDto.password,
            organizationName: registerDto.bakeryName,
            firstName,
            lastName: rest.join(' ') || undefined,
            phone: registerDto.phone,
        }, correlationId);
    }
    async login(loginDto, correlationId) {
        try {
            return await this.identityClientService.proxyPublicAuthRequest('/auth/login', { ...loginDto }, correlationId);
        }
        catch (error) {
            if (this.isDevMode() &&
                (error instanceof identity_client_error_1.IdentityServiceUnavailableError ||
                    (error instanceof Error && error.message?.includes('unavailable')))) {
                this.logger.warn('Identity service unavailable — using dev-mode local login fallback');
                return this.devLoginFallback(loginDto);
            }
            throw error;
        }
    }
    async devLoginFallback(loginDto) {
        const { bakery, provisioned } = await this.findOrProvisionDevBakery(loginDto.email);
        const userId = (0, crypto_1.randomUUID)();
        const token = await this.jwtService.signAsync({
            sub: userId,
            email: loginDto.email,
            bakeryId: bakery.id,
            bakerySlug: bakery.slug,
            identityOrganizationId: bakery.identityOrganizationId ?? `dev-org-${bakery.id}`,
            role: user_role_enum_1.UserRole.OWNER,
            roles: [user_role_enum_1.UserRole.OWNER],
            dev: true,
        }, {
            secret: this.configService.get('jwt.secret', 'dev_jwt_secret_replace_in_production_env'),
            expiresIn: '7d',
        });
        this.logger.warn(`DEV LOGIN FALLBACK: Issued local JWT for bakery "${bakery.name}" (${bakery.id}). ` +
            'This bypasses the identity service and must NOT be used in production.');
        return {
            data: {
                access_token: token,
                token_type: 'Bearer',
                user: {
                    id: userId,
                    email: loginDto.email,
                    name: 'Dev User',
                    role: user_role_enum_1.UserRole.OWNER,
                },
                bakery: {
                    id: bakery.id,
                    name: bakery.name,
                    slug: bakery.slug,
                },
                _dev_notice: `Identity service was unreachable. This token was issued locally and bypasses the identity service.${provisioned ? ' A local bakery workspace was created automatically for this email.' : ''}`,
            },
            cookies: this.buildDevCookies(token),
        };
    }
    isDevMode() {
        return ((this.configService.get('app.nodeEnv') ??
            process.env.NODE_ENV ??
            'development') === 'development');
    }
    async logout(sessionToken, csrfToken, correlationId) {
        try {
            return await this.identityClientService.proxySessionRequest('/auth/logout', 'POST', sessionToken, csrfToken, correlationId);
        }
        catch (error) {
            if (this.isDevMode() &&
                (error instanceof identity_client_error_1.IdentityServiceUnavailableError ||
                    (error instanceof Error && error.message?.includes('unavailable')))) {
                return {
                    data: null,
                    cookies: this.buildExpiredDevCookies(),
                };
            }
            throw error;
        }
    }
    async logoutAll(sessionToken, csrfToken, correlationId) {
        try {
            return await this.identityClientService.proxySessionRequest('/auth/logout-all', 'POST', sessionToken, csrfToken, correlationId);
        }
        catch (error) {
            if (this.isDevMode() &&
                (error instanceof identity_client_error_1.IdentityServiceUnavailableError ||
                    (error instanceof Error && error.message?.includes('unavailable')))) {
                return {
                    data: null,
                    cookies: this.buildExpiredDevCookies(),
                };
            }
            throw error;
        }
    }
    getAuthenticatedProfile(user) {
        return {
            user,
        };
    }
    async requestEmailVerification(email, correlationId) {
        return this.identityClientService.proxyPublicAuthRequest('/auth/verify-email/request', { email }, correlationId);
    }
    async confirmEmailVerification(token, correlationId) {
        return this.identityClientService.proxyPublicAuthRequest('/auth/verify-email/confirm', { token }, correlationId);
    }
    async forgotPassword(email, correlationId) {
        return this.identityClientService.proxyPublicAuthRequest('/auth/password/forgot', { email }, correlationId);
    }
    async resetPassword(token, password, correlationId) {
        return this.identityClientService.proxyPublicAuthRequest('/auth/password/reset', { token, password }, correlationId);
    }
    async startStepUp(payload, sessionToken, csrfToken, correlationId) {
        return this.identityClientService.startStepUp(payload, sessionToken, csrfToken, correlationId);
    }
    async verifyStepUp(payload, sessionToken, csrfToken, correlationId) {
        return this.identityClientService.verifyStepUp(payload, sessionToken, csrfToken, correlationId);
    }
    async findOrProvisionDevBakery(email) {
        const existingBakery = await this.bakeryRepository.findOne({
            where: { email },
            relations: { settings: true },
        });
        if (existingBakery) {
            return {
                bakery: existingBakery,
                provisioned: false,
            };
        }
        const bakeryName = this.buildDevBakeryName(email);
        const slug = await this.ensureUniqueSlug(this.slugify(bakeryName));
        const bakery = await this.bakeryRepository.save(this.bakeryRepository.create({
            name: bakeryName,
            slug,
            email,
            phone: '+14085550123',
            city: 'Austin',
            state: 'Texas',
            country: 'USA',
            postalCode: '78701',
            identityOrganizationId: `dev-org-${(0, crypto_1.randomUUID)()}`,
            isActive: true,
            isPublished: false,
            acceptedTermsAt: new Date(),
        }));
        await this.bakerySettingsRepository.save(this.bakerySettingsRepository.create({
            bakeryId: bakery.id,
            currency: 'USD',
            timezone: 'America/Chicago',
            orderPrefix: this.buildOrderPrefix(bakeryName),
            allowOnlineOrders: true,
            allowCashOnDelivery: true,
            defaultPaymentProvider: payment_provider_enum_1.PaymentProvider.STRIPE,
            taxRate: 8.25,
        }));
        await this.locationRepository.save(this.locationRepository.create({
            bakeryId: bakery.id,
            name: `${bakeryName} Main Store`,
            slug: 'main-store',
            city: 'Austin',
            state: 'Texas',
            country: 'USA',
            postalCode: '78701',
            phone: '+14085550123',
            timezone: 'America/Chicago',
            isDefault: true,
            isActive: true,
        }));
        this.logger.warn(`DEV LOGIN FALLBACK: Auto-provisioned bakery "${bakery.name}" (${bakery.id}) for ${email}.`);
        return {
            bakery,
            provisioned: true,
        };
    }
    buildDevCookies(token) {
        const maxAgeSeconds = 7 * 24 * 60 * 60;
        const secure = this.shouldUseSecureCookies();
        const sessionCookieName = this.configService.get('identity.sessionCookieName', 'bk_session');
        const csrfCookieName = this.configService.get('identity.csrfCookieName', 'bk_csrf');
        const csrfToken = (0, crypto_1.randomUUID)();
        return [
            this.serializeCookie(sessionCookieName, token, {
                httpOnly: true,
                maxAgeSeconds,
                secure,
            }),
            this.serializeCookie(csrfCookieName, csrfToken, {
                httpOnly: false,
                maxAgeSeconds,
                secure,
            }),
        ];
    }
    buildExpiredDevCookies() {
        const secure = this.shouldUseSecureCookies();
        const sessionCookieName = this.configService.get('identity.sessionCookieName', 'bk_session');
        const csrfCookieName = this.configService.get('identity.csrfCookieName', 'bk_csrf');
        return [
            this.serializeCookie(sessionCookieName, '', {
                httpOnly: true,
                maxAgeSeconds: 0,
                secure,
            }),
            this.serializeCookie(csrfCookieName, '', {
                httpOnly: false,
                maxAgeSeconds: 0,
                secure,
            }),
        ];
    }
    serializeCookie(name, value, options) {
        const parts = [
            `${name}=${encodeURIComponent(value)}`,
            'Path=/',
            'SameSite=Lax',
            `Max-Age=${options.maxAgeSeconds}`,
        ];
        if (options.httpOnly) {
            parts.push('HttpOnly');
        }
        if (options.secure) {
            parts.push('Secure');
        }
        return parts.join('; ');
    }
    shouldUseSecureCookies() {
        const publicAppUrl = this.configService.get('app.publicAppUrl', null);
        return Boolean(publicAppUrl?.startsWith('https://'));
    }
    buildDevBakeryName(email) {
        const localPart = email.split('@')[0] ?? 'bakestack';
        const ownerBase = localPart
            .split(/[^a-zA-Z0-9]+/)
            .filter(Boolean)
            .map((part) => part[0]?.toUpperCase() + part.slice(1).toLowerCase())
            .join(' ') || 'Bakestack';
        return `${ownerBase} Bakery`;
    }
    buildOrderPrefix(name) {
        return name
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase()
            .slice(0, 3)
            .padEnd(3, 'X');
    }
    slugify(value) {
        return (value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'bakery');
    }
    async ensureUniqueSlug(base) {
        let slug = base;
        let suffix = 1;
        while (await this.bakeryRepository.exists({ where: { slug } })) {
            suffix += 1;
            slug = `${base}-${suffix}`;
        }
        return slug;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(4, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __param(5, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __metadata("design:paramtypes", [identity_client_service_1.IdentityClientService,
        config_1.ConfigService,
        jwt_1.JwtService,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], AuthService);
