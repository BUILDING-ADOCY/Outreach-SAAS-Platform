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
exports.PaymentController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const idempotent_decorator_1 = require("../../common/decorators/idempotent.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_payment_intent_dto_1 = require("./dto/create-payment-intent.dto");
const refund_payment_dto_1 = require("./dto/refund-payment.dto");
const verify_payment_dto_1 = require("./dto/verify-payment.dto");
const payment_service_1 = require("./payment.service");
let PaymentController = class PaymentController {
    constructor(paymentService) {
        this.paymentService = paymentService;
    }
    async createPaymentIntent(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'Payment intent created successfully',
            data: await this.paymentService.createPaymentIntent(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async verifyPayment(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'Payment verified successfully',
            data: await this.paymentService.verifyPayment(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async refundPayment(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'Payment refunded successfully',
            data: await this.paymentService.refundPayment(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async listOrderPayments(bakeryId, orderId) {
        return {
            message: 'Order payments fetched successfully',
            data: await this.paymentService.listOrderPayments(bakeryId, orderId),
        };
    }
};
exports.PaymentController = PaymentController;
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'Create a payment intent',
    }),
    (0, common_1.Post)('intents'),
    (0, swagger_1.ApiBody)({ type: create_payment_intent_dto_1.CreatePaymentIntentDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Payment intent created successfully.',
    }),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'payments:create-intent' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_payment_intent_dto_1.CreatePaymentIntentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "createPaymentIntent", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'Verify a payment result',
    }),
    (0, common_1.Post)('verify'),
    (0, swagger_1.ApiBody)({ type: verify_payment_dto_1.VerifyPaymentDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Payment verified successfully.' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, verify_payment_dto_1.VerifyPaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "verifyPayment", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Refund a captured payment',
    }),
    (0, common_1.Post)('refund'),
    (0, swagger_1.ApiBody)({ type: refund_payment_dto_1.RefundPaymentDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Payment refunded successfully.' }),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'payments:refund' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, refund_payment_dto_1.RefundPaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "refundPayment", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'List payments for an order',
    }),
    (0, common_1.Get)('order/:orderId'),
    (0, swagger_1.ApiParam)({
        name: 'orderId',
        description: 'Order id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Order payments fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PaymentController.prototype, "listOrderPayments", null);
exports.PaymentController = PaymentController = __decorate([
    (0, swagger_1.ApiTags)('Payments'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('payments'),
    __metadata("design:paramtypes", [payment_service_1.PaymentService])
], PaymentController);
