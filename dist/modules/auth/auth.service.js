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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const bcrypt = __importStar(require("bcrypt"));
const typeorm_2 = require("typeorm");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const payment_provider_enum_1 = require("../../common/enums/payment-provider.enum");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const notification_service_1 = require("../notification/notification.service");
const user_entity_1 = require("./entities/user.entity");
let AuthService = class AuthService {
    constructor(userRepository, bakeryRepository, bakerySettingsRepository, jwtService, notificationService) {
        this.userRepository = userRepository;
        this.bakeryRepository = bakeryRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.jwtService = jwtService;
        this.notificationService = notificationService;
    }
    async register(registerDto) {
        const email = registerDto.email.trim().toLowerCase();
        const existingUser = await this.userRepository.exists({
            where: { email },
        });
        if (existingUser) {
            throw new common_1.ConflictException('Email is already registered');
        }
        const bakery = await this.bakeryRepository.save(this.bakeryRepository.create({
            name: registerDto.bakeryName.trim(),
            slug: await this.generateUniqueBakerySlug(registerDto.bakeryName),
            email,
            phone: registerDto.phone.trim(),
            isActive: true,
        }));
        await this.bakerySettingsRepository.save(this.bakerySettingsRepository.create({
            bakeryId: bakery.id,
            currency: 'USD',
            timezone: 'UTC',
            orderPrefix: this.buildOrderPrefix(registerDto.bakeryName),
            allowOnlineOrders: true,
            allowCashOnDelivery: true,
            defaultPaymentProvider: payment_provider_enum_1.PaymentProvider.STRIPE,
            taxRate: 0,
        }));
        const passwordHash = await bcrypt.hash(registerDto.password, 12);
        await this.userRepository.save(this.userRepository.create({
            bakeryId: bakery.id,
            name: registerDto.ownerName.trim(),
            email,
            passwordHash,
            role: user_role_enum_1.UserRole.OWNER,
            isActive: true,
        }));
        const payload = await this.getAuthenticatedProfileByEmail(email);
        const response = await this.buildAuthResponse(payload);
        await this.notificationService.sendBakeryWelcomeEmail({
            to: email,
            ownerName: registerDto.ownerName.trim(),
            bakeryName: bakery.name,
        });
        return response;
    }
    async login(loginDto) {
        const user = await this.validateUser(loginDto.email, loginDto.password);
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        return this.buildAuthResponse(user);
    }
    async loginWithUser(user) {
        return this.buildAuthResponse(user);
    }
    async getAuthenticatedProfile(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: {
                bakery: {
                    settings: true,
                },
            },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('User not found');
        }
        return {
            user: this.serializeUser(user),
            bakery: user.bakery,
            settings: user.bakery.settings,
        };
    }
    async validateUser(email, password) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.bakery', 'bakery')
            .addSelect('user.passwordHash')
            .where('LOWER(user.email) = LOWER(:email)', { email: email.trim() })
            .andWhere('user.deletedAt IS NULL')
            .getOne();
        if (!user || !user.isActive || !user.bakery?.isActive) {
            return null;
        }
        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
            return null;
        }
        return this.serializeUser(user);
    }
    async validateJwtPayload(payload) {
        const user = await this.userRepository.findOne({
            where: {
                id: payload.sub,
                bakeryId: payload.bakeryId,
            },
            relations: {
                bakery: true,
            },
        });
        if (!user || !user.isActive || !user.bakery?.isActive) {
            return null;
        }
        return this.serializeUser(user);
    }
    async buildAuthResponse(user) {
        const bakery = await this.bakeryRepository.findOne({
            where: { id: user.bakeryId },
            relations: {
                settings: true,
            },
        });
        if (!bakery || !bakery.settings) {
            throw new common_1.UnauthorizedException('Bakery account is incomplete');
        }
        const payload = {
            sub: user.id,
            bakeryId: user.bakeryId,
            email: user.email,
            role: user.role,
        };
        return {
            accessToken: await this.jwtService.signAsync(payload),
            user,
            bakery,
            settings: bakery.settings,
        };
    }
    async getAuthenticatedProfileByEmail(email) {
        const user = await this.userRepository.findOne({
            where: { email: email.trim().toLowerCase() },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Registered user not found');
        }
        return this.serializeUser(user);
    }
    serializeUser(user) {
        return {
            id: user.id,
            bakeryId: user.bakeryId,
            email: user.email,
            name: user.name,
            role: user.role,
        };
    }
    async generateUniqueBakerySlug(name) {
        const baseSlug = this.slugify(name);
        let slug = baseSlug;
        let suffix = 1;
        while (await this.bakeryRepository.exists({
            where: { slug },
        })) {
            suffix += 1;
            slug = `${baseSlug}-${suffix}`;
        }
        return slug;
    }
    buildOrderPrefix(name) {
        const letters = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        return (letters.slice(0, 3) || 'ORD').padEnd(3, 'X');
    }
    slugify(name) {
        return (name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'bakery');
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(bakery_entity_1.Bakery)),
    __param(2, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        notification_service_1.NotificationService])
], AuthService);
