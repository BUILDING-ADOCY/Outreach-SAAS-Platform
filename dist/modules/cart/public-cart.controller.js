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
exports.PublicCartController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const bakery_service_1 = require("../bakery/bakery.service");
const add_cart_item_dto_1 = require("./dto/add-cart-item.dto");
const create_cart_dto_1 = require("./dto/create-cart.dto");
const create_checkout_session_dto_1 = require("./dto/create-checkout-session.dto");
const update_cart_item_dto_1 = require("./dto/update-cart-item.dto");
const cart_service_1 = require("./cart.service");
const checkout_service_1 = require("./checkout.service");
let PublicCartController = class PublicCartController {
    constructor(bakeryService, cartService, checkoutService) {
        this.bakeryService = bakeryService;
        this.cartService = cartService;
        this.checkoutService = checkoutService;
    }
    async createCart(slug, dto, request) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public cart created successfully',
            data: await this.cartService.createCart(bakery.id, dto, {
                publicCart: true,
                correlationId: request.correlationId,
            }),
        };
    }
    async getCart(slug, cartId) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public cart fetched successfully',
            data: await this.cartService.getCartById(bakery.id, cartId),
        };
    }
    async addItem(slug, cartId, dto) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public cart item added successfully',
            data: await this.cartService.addItem(bakery.id, cartId, dto, {
                publicCart: true,
            }),
        };
    }
    async updateItem(slug, cartId, itemId, dto) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public cart item updated successfully',
            data: await this.cartService.updateItem(bakery.id, cartId, itemId, dto),
        };
    }
    async removeItem(slug, cartId, itemId) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public cart item removed successfully',
            data: await this.cartService.removeItem(bakery.id, cartId, itemId),
        };
    }
    async createCheckout(slug, cartId, dto, request) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        if (dto.cartId !== cartId) {
            dto.cartId = cartId;
        }
        return {
            message: 'Checkout session created successfully',
            data: await this.checkoutService.createCheckoutSession(bakery.id, dto, {
                publicCheckout: true,
                correlationId: request.correlationId,
            }),
        };
    }
    async confirmCheckout(slug, sessionId, request) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Checkout session confirmed successfully',
            data: await this.checkoutService.confirmCheckoutSession(bakery.id, sessionId, request.correlationId),
        };
    }
};
exports.PublicCartController = PublicCartController;
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'Public cart created successfully.' }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_cart_dto_1.CreateCartDto, Object]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "createCart", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Public cart fetched successfully.' }),
    (0, common_1.Get)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "getCart", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Public cart item added successfully.' }),
    (0, common_1.Post)(':id/items'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, add_cart_item_dto_1.AddCartItemDto]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "addItem", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Public cart item updated successfully.' }),
    (0, common_1.Patch)(':id/items/:itemId'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Param)('itemId')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, update_cart_item_dto_1.UpdateCartItemDto]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "updateItem", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Public cart item removed successfully.' }),
    (0, common_1.Patch)(':id/items/:itemId/remove'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Param)('itemId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "removeItem", null);
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'Checkout session created successfully.' }),
    (0, common_1.Post)(':id/checkout'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_checkout_session_dto_1.CreateCheckoutSessionDto, Object]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "createCheckout", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Checkout session confirmed successfully.' }),
    (0, common_1.Post)(':id/checkout/:sessionId/confirm'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Param)('sessionId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], PublicCartController.prototype, "confirmCheckout", null);
exports.PublicCartController = PublicCartController = __decorate([
    (0, swagger_1.ApiTags)('Public Storefront Carts'),
    (0, common_1.Controller)('public/bakeries/:slug/carts'),
    __metadata("design:paramtypes", [bakery_service_1.BakeryService,
        cart_service_1.CartService,
        checkout_service_1.CheckoutService])
], PublicCartController);
