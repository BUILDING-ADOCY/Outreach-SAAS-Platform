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
exports.AuthController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const login_dto_1 = require("./dto/login.dto");
const email_request_dto_1 = require("./dto/email-request.dto");
const register_dto_1 = require("./dto/register.dto");
const reset_password_dto_1 = require("./dto/reset-password.dto");
const start_step_up_dto_1 = require("./dto/start-step-up.dto");
const verify_email_dto_1 = require("./dto/verify-email.dto");
const verify_step_up_dto_1 = require("./dto/verify-step-up.dto");
const auth_service_1 = require("./auth.service");
let AuthController = class AuthController {
    constructor(authService, configService) {
        this.authService = authService;
        this.configService = configService;
    }
    async register(registerDto, request) {
        const result = await this.authService.register(registerDto, request.correlationId);
        return {
            message: 'Signup request accepted',
            data: result.data,
        };
    }
    async login(loginDto, request, response) {
        const result = await this.authService.login(loginDto, request.correlationId);
        if (result.cookies.length > 0) {
            response.append('set-cookie', result.cookies);
        }
        return {
            message: 'Login successful',
            data: result.data,
        };
    }
    async logout(request, response) {
        const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
        const result = await this.authService.logout(sessionToken, csrfToken, request.correlationId);
        if (result.cookies.length > 0) {
            response.append('set-cookie', result.cookies);
        }
        return {
            message: 'Logout successful',
        };
    }
    async logoutAll(request, response) {
        const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
        const result = await this.authService.logoutAll(sessionToken, csrfToken, request.correlationId);
        if (result.cookies.length > 0) {
            response.append('set-cookie', result.cookies);
        }
        return {
            message: 'Logged out from all sessions',
        };
    }
    me(user) {
        return {
            message: 'Authenticated user fetched successfully',
            data: this.authService.getAuthenticatedProfile(user),
        };
    }
    async requestEmailVerification(body, request) {
        return {
            message: 'Verification request accepted',
            data: (await this.authService.requestEmailVerification(body.email, request.correlationId)).data,
        };
    }
    async confirmEmailVerification(body, request) {
        return {
            message: 'Email verification completed',
            data: (await this.authService.confirmEmailVerification(body.token, request.correlationId)).data,
        };
    }
    async forgotPassword(body, request) {
        return {
            message: 'Password reset request accepted',
            data: (await this.authService.forgotPassword(body.email, request.correlationId)).data,
        };
    }
    async resetPassword(body, request) {
        return {
            message: 'Password reset completed',
            data: (await this.authService.resetPassword(body.token, body.password, request.correlationId)).data,
        };
    }
    async startStepUp(body, request) {
        const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
        return {
            message: 'Step-up challenge started',
            data: await this.authService.startStepUp(body, sessionToken, csrfToken, request.correlationId),
        };
    }
    async verifyStepUp(body, request) {
        const { sessionToken, csrfToken } = this.extractIdentityTokens(request);
        return {
            message: 'Step-up challenge verified',
            data: await this.authService.verifyStepUp(body, sessionToken, csrfToken, request.correlationId),
        };
    }
    extractIdentityTokens(request) {
        const sessionCookieName = this.configService.get('identity.sessionCookieName', 'bk_session');
        const cookieHeader = request.headers.cookie;
        const normalizedCookieHeader = Array.isArray(cookieHeader)
            ? cookieHeader.join(';')
            : (cookieHeader ?? '');
        const cookies = new Map(normalizedCookieHeader
            .split(';')
            .map((entry) => entry.trim())
            .filter(Boolean)
            .map((entry) => {
            const [name, ...rest] = entry.split('=');
            return [name, rest.join('=')];
        }));
        const csrfHeader = request.headers['x-csrf-token'];
        return {
            sessionToken: cookies.get(sessionCookieName) ?? '',
            csrfToken: typeof csrfHeader === 'string'
                ? csrfHeader
                : Array.isArray(csrfHeader)
                    ? csrfHeader[0]
                    : undefined,
        };
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create an identity account via bakestake-identity',
    }),
    (0, swagger_1.ApiBody)({ type: register_dto_1.RegisterDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Signup request accepted.' }),
    (0, common_1.Post)('signup'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_dto_1.RegisterDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "register", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Proxy login to bakestake-identity',
    }),
    (0, swagger_1.ApiBody)({ type: login_dto_1.LoginDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Login completed through identity service.' }),
    (0, common_1.Post)('login'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('logout'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('logout-all'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logoutAll", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Get)('me'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
__decorate([
    (0, common_1.Post)('verify-email/request'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [email_request_dto_1.EmailRequestDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "requestEmailVerification", null);
__decorate([
    (0, common_1.Post)('verify-email/confirm'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [verify_email_dto_1.VerifyEmailDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "confirmEmailVerification", null);
__decorate([
    (0, common_1.Post)('password/forgot'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [email_request_dto_1.EmailRequestDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "forgotPassword", null);
__decorate([
    (0, common_1.Post)('password/reset'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [reset_password_dto_1.ResetPasswordDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "resetPassword", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('step-up/start'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [start_step_up_dto_1.StartStepUpDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "startStepUp", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Post)('step-up/verify'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [verify_step_up_dto_1.VerifyStepUpDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verifyStepUp", null);
exports.AuthController = AuthController = __decorate([
    (0, swagger_1.ApiTags)('Auth'),
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService,
        config_1.ConfigService])
], AuthController);
