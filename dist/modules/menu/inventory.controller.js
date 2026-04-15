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
exports.InventoryController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const idempotent_decorator_1 = require("../../common/decorators/idempotent.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const inventory_stock_status_enum_1 = require("../../common/enums/inventory-stock-status.enum");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const adjust_inventory_dto_1 = require("./dto/adjust-inventory.dto");
const query_inventory_movements_dto_1 = require("./dto/query-inventory-movements.dto");
const query_inventory_dto_1 = require("./dto/query-inventory.dto");
const inventory_service_1 = require("./inventory.service");
let InventoryController = class InventoryController {
    constructor(inventoryService) {
        this.inventoryService = inventoryService;
    }
    async getInventorySummary(bakeryId, query) {
        return {
            message: 'Inventory summary fetched successfully',
            data: await this.inventoryService.getInventorySummary(bakeryId, query),
        };
    }
    async getInventoryAlerts(bakeryId) {
        return {
            message: 'Inventory alerts fetched successfully',
            data: await this.inventoryService.getInventoryAlerts(bakeryId),
        };
    }
    async listInventoryMovements(bakeryId, productId, query) {
        return {
            message: 'Inventory movements fetched successfully',
            data: await this.inventoryService.listInventoryMovements(bakeryId, productId, query.limit),
        };
    }
    async adjustProductInventory(bakeryId, performedBy, productId, dto, request) {
        return {
            message: 'Product inventory adjusted successfully',
            data: await this.inventoryService.adjustProductInventory(bakeryId, productId, performedBy, dto, request.correlationId),
        };
    }
    async adjustVariantInventory(bakeryId, performedBy, productId, variantId, dto, request) {
        return {
            message: 'Variant inventory adjusted successfully',
            data: await this.inventoryService.adjustVariantInventory(bakeryId, productId, variantId, performedBy, dto, request.correlationId),
        };
    }
};
exports.InventoryController = InventoryController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get bakery inventory summary',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'categoryId',
        required: false,
        type: String,
        description: 'Filter by category id.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'published',
        required: false,
        type: Boolean,
        description: 'Filter by storefront publication status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'available',
        required: false,
        type: Boolean,
        description: 'Filter by manual availability toggle.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'stockStatus',
        required: false,
        enum: inventory_stock_status_enum_1.InventoryStockStatus,
        description: 'Filter by computed stock status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search products by name, description, or SKU.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Inventory summary fetched successfully.' }),
    (0, common_1.Get)('summary'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_inventory_dto_1.QueryInventoryDto]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getInventorySummary", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get low-stock and out-of-stock alerts',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Inventory alerts fetched successfully.' }),
    (0, common_1.Get)('alerts'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "getInventoryAlerts", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List inventory movements for a product',
    }),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Inventory movements fetched successfully.',
    }),
    (0, common_1.Get)('products/:productId/movements'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('productId')),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, query_inventory_movements_dto_1.QueryInventoryMovementsDto]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "listInventoryMovements", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Adjust stock for a non-variant product',
    }),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: adjust_inventory_dto_1.AdjustInventoryDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Product inventory adjusted successfully.',
    }),
    (0, common_1.Post)('products/:productId/adjust'),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'inventory:product-adjust' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, adjust_inventory_dto_1.AdjustInventoryDto, Object]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "adjustProductInventory", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Adjust stock for a product variant',
    }),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiParam)({
        name: 'variantId',
        description: 'Product variant id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: adjust_inventory_dto_1.AdjustInventoryDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Variant inventory adjusted successfully.',
    }),
    (0, common_1.Post)('products/:productId/variants/:variantId/adjust'),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'inventory:variant-adjust' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __param(3, (0, common_1.Param)('variantId')),
    __param(4, (0, common_1.Body)()),
    __param(5, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, adjust_inventory_dto_1.AdjustInventoryDto, Object]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "adjustVariantInventory", null);
exports.InventoryController = InventoryController = __decorate([
    (0, swagger_1.ApiTags)('Menu Inventory'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('menu/inventory'),
    __metadata("design:paramtypes", [inventory_service_1.InventoryService])
], InventoryController);
