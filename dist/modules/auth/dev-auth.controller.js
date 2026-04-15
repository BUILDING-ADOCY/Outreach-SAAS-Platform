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
var DevAuthController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DevAuthController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const crypto_1 = require("crypto");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const login_dto_1 = require("./dto/login.dto");
const register_dto_1 = require("./dto/register.dto");
let DevAuthController = DevAuthController_1 = class DevAuthController {
    constructor(configService, jwtService, bakeryRepository, bakerySettingsRepository) {
        this.configService = configService;
        this.jwtService = jwtService;
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.logger = new common_1.Logger(DevAuthController_1.name);
    }
    async devLogin(dto) {
        const bakery = await this.bakeryRepository.findOne({
            where: { email: dto.email },
            relations: { settings: true },
        });
        if (!bakery) {
            throw new common_1.BadRequestException(`No bakery found for email "${dto.email}". Run \`npm run seed\` first or use the dev signup endpoint.`);
        }
        const token = await this.issueDevToken(bakery, dto.email);
        this.logger.warn(`DEV LOGIN: Issued local JWT for bakery "${bakery.name}" (${bakery.id}). ` +
            'This bypasses the identity service and must NOT be used in production.');
        return {
            message: 'Dev login successful',
            data: {
                access_token: token,
                token_type: 'Bearer',
                user: {
                    id: (0, crypto_1.randomUUID)(),
                    email: dto.email,
                    name: 'Dev User',
                    role: user_role_enum_1.UserRole.OWNER,
                },
                bakery: {
                    id: bakery.id,
                    name: bakery.name,
                    slug: bakery.slug,
                },
                _dev_notice: 'This token bypasses the identity service. Use it as a Bearer token in the Authorize dialog.',
            },
        };
    }
    async devSignup(dto) {
        const existingBakery = await this.bakeryRepository.findOne({
            where: { email: dto.email },
        });
        if (existingBakery) {
            throw new common_1.BadRequestException(`Bakery with email "${dto.email}" already exists. Use the dev login endpoint instead.`);
        }
        const slug = this.slugify(dto.bakeryName);
        const bakery = await this.bakeryRepository.save(this.bakeryRepository.create({
            name: dto.bakeryName,
            slug: await this.ensureUniqueSlug(slug),
            email: dto.email,
            phone: dto.phone,
            identityOrganizationId: `dev-org-${(0, crypto_1.randomUUID)()}`,
            isActive: true,
            isPublished: false,
            acceptedTermsAt: new Date(),
        }));
        await this.bakerySettingsRepository.save(this.bakerySettingsRepository.create({
            bakeryId: bakery.id,
            currency: 'USD',
            timezone: 'UTC',
            orderPrefix: dto.bakeryName
                .replace(/[^a-zA-Z0-9]/g, '')
                .toUpperCase()
                .slice(0, 3)
                .padEnd(3, 'X'),
            allowOnlineOrders: true,
            allowCashOnDelivery: true,
            taxRate: 0,
        }));
        const token = await this.issueDevToken(bakery, dto.email);
        this.logger.warn(`DEV SIGNUP: Created bakery "${bakery.name}" (${bakery.id}) locally. ` +
            'This bypasses the identity service and must NOT be used in production.');
        return {
            message: 'Dev signup successful',
            data: {
                access_token: token,
                token_type: 'Bearer',
                user: {
                    id: (0, crypto_1.randomUUID)(),
                    email: dto.email,
                    name: dto.ownerName,
                    role: user_role_enum_1.UserRole.OWNER,
                },
                bakery: {
                    id: bakery.id,
                    name: bakery.name,
                    slug: bakery.slug,
                },
                _dev_notice: 'Bakery created locally without the identity service. ' +
                    'Use the access_token as a Bearer token in the Authorize dialog.',
            },
        };
    }
    async issueDevToken(bakery, email) {
        const payload = {
            sub: (0, crypto_1.randomUUID)(),
            email,
            bakeryId: bakery.id,
            bakerySlug: bakery.slug,
            identityOrganizationId: bakery.identityOrganizationId ?? `dev-org-${bakery.id}`,
            role: user_role_enum_1.UserRole.OWNER,
            roles: [user_role_enum_1.UserRole.OWNER],
            dev: true,
        };
        return this.jwtService.signAsync(payload, {
            secret: this.configService.get('jwt.secret', 'dev_jwt_secret_replace_in_production_env'),
            expiresIn: '7d',
        });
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
exports.DevAuthController = DevAuthController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: '[DEV ONLY] Login without identity service',
        description: 'Issues a local JWT for the bakery matching the given email. ' +
            'Only available in development mode. Use the returned access_token as ' +
            'a Bearer token to authenticate all protected endpoints.',
    }),
    (0, swagger_1.ApiBody)({ type: login_dto_1.LoginDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Dev login successful — JWT token returned.',
    }),
    (0, common_1.Post)('login'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto]),
    __metadata("design:returntype", Promise)
], DevAuthController.prototype, "devLogin", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: '[DEV ONLY] Signup without identity service',
        description: 'Creates a bakery and bakery settings locally without calling the ' +
            'identity service. Returns a JWT for immediate authenticated access.',
    }),
    (0, swagger_1.ApiBody)({ type: register_dto_1.RegisterDto }),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Dev signup successful — bakery created and JWT returned.',
    }),
    (0, common_1.Post)('signup'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_dto_1.RegisterDto]),
    __metadata("design:returntype", Promise)
], DevAuthController.prototype, "devSignup", null);
exports.DevAuthController = DevAuthController = DevAuthController_1 = __decorate([
    (0, swagger_1.ApiTags)('Auth (Dev Bypass)'),
    (0, common_1.Controller)('auth/dev'),
    __param(2, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(3, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        jwt_1.JwtService,
        typeorm_2.Repository,
        typeorm_2.Repository])
], DevAuthController);
