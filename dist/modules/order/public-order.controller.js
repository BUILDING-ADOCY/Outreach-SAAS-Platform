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
exports.PublicOrderController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const bakery_service_1 = require("../bakery/bakery.service");
const idempotent_decorator_1 = require("../../common/decorators/idempotent.decorator");
const create_public_order_dto_1 = require("./dto/create-public-order.dto");
const order_service_1 = require("./order.service");
const order_notes_util_1 = require("./order-notes.util");
let PublicOrderController = class PublicOrderController {
    constructor(bakeryService, orderService) {
        this.bakeryService = bakeryService;
        this.orderService = orderService;
    }
    async createPublicOrder(slug, dto, request) {
        return {
            message: 'Public storefront order created successfully',
            data: await this.orderService.createPublicOrder(slug, dto, request.correlationId),
        };
    }
    async getPublicOrder(slug, orderId) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        const order = await this.orderService.getOrderById(bakery.id, orderId);
        return {
            message: 'Public storefront order fetched successfully',
            data: {
                bakery: {
                    id: bakery.id,
                    name: bakery.name,
                    slug: bakery.slug,
                    logoUrl: bakery.logoUrl,
                    bannerUrl: bakery.bannerUrl,
                    currency: bakery.settings?.currency ?? 'USD',
                    allowCashOnDelivery: bakery.settings?.allowCashOnDelivery ?? false,
                    defaultPaymentProvider: bakery.settings?.defaultPaymentProvider ?? null,
                },
                order: {
                    ...order,
                    notes: (0, order_notes_util_1.sanitizeOrderNotesForPublic)(order.notes),
                },
            },
        };
    }
};
exports.PublicOrderController = PublicOrderController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a public storefront order',
    }),
    (0, swagger_1.ApiParam)({
        name: 'slug',
        description: 'Bakery slug',
        example: 'sweet-crumbs',
    }),
    (0, swagger_1.ApiBody)({ type: create_public_order_dto_1.CreatePublicOrderDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Public storefront order created successfully.',
    }),
    (0, common_1.Post)(),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'storefront:orders:create' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_public_order_dto_1.CreatePublicOrderDto, Object]),
    __metadata("design:returntype", Promise)
], PublicOrderController.prototype, "createPublicOrder", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a public storefront order summary',
    }),
    (0, swagger_1.ApiParam)({
        name: 'slug',
        description: 'Bakery slug',
        example: 'sweet-crumbs',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Order id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Public storefront order fetched successfully.',
    }),
    (0, common_1.Get)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PublicOrderController.prototype, "getPublicOrder", null);
exports.PublicOrderController = PublicOrderController = __decorate([
    (0, swagger_1.ApiTags)('Public Storefront Orders'),
    (0, common_1.Controller)('public/bakeries/:slug/orders'),
    __metadata("design:paramtypes", [bakery_service_1.BakeryService,
        order_service_1.OrderService])
], PublicOrderController);
