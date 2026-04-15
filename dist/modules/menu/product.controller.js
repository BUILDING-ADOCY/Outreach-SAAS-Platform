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
exports.ProductController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_product_dto_1 = require("./dto/create-product.dto");
const create_product_variant_dto_1 = require("./dto/create-product-variant.dto");
const query_products_dto_1 = require("./dto/query-products.dto");
const update_product_dto_1 = require("./dto/update-product.dto");
const update_product_variant_dto_1 = require("./dto/update-product-variant.dto");
const menu_service_1 = require("./menu.service");
let ProductController = class ProductController {
    constructor(menuService) {
        this.menuService = menuService;
    }
    async getPublicMenu(slug, query) {
        return {
            message: 'Public menu fetched successfully',
            data: await this.menuService.getPublicMenu(slug, query),
        };
    }
    async getAdminMenu(bakeryId, query) {
        return {
            message: 'Bakery menu fetched successfully',
            data: await this.menuService.getAdminMenu(bakeryId, query),
        };
    }
    async createProduct(bakeryId, performedBy, dto) {
        return {
            message: 'Product created successfully',
            data: await this.menuService.createProduct(bakeryId, dto, performedBy),
        };
    }
    async listProducts(bakeryId, query) {
        return {
            message: 'Products fetched successfully',
            data: await this.menuService.listProducts(bakeryId, query),
        };
    }
    async getProduct(bakeryId, productId) {
        return {
            message: 'Product fetched successfully',
            data: await this.menuService.getProductById(bakeryId, productId),
        };
    }
    async updateProduct(bakeryId, performedBy, productId, dto) {
        return {
            message: 'Product updated successfully',
            data: await this.menuService.updateProduct(bakeryId, productId, dto, performedBy),
        };
    }
    async removeProduct(bakeryId, productId) {
        await this.menuService.removeProduct(bakeryId, productId);
        return {
            message: 'Product deleted successfully',
            data: null,
        };
    }
    async createVariant(bakeryId, performedBy, productId, dto) {
        return {
            message: 'Product variant created successfully',
            data: await this.menuService.createVariant(bakeryId, productId, dto, performedBy),
        };
    }
    async updateVariant(bakeryId, performedBy, productId, variantId, dto) {
        return {
            message: 'Product variant updated successfully',
            data: await this.menuService.updateVariant(bakeryId, productId, variantId, dto, performedBy),
        };
    }
    async removeVariant(bakeryId, productId, variantId) {
        await this.menuService.removeVariant(bakeryId, productId, variantId);
        return {
            message: 'Product variant deleted successfully',
            data: null,
        };
    }
};
exports.ProductController = ProductController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a public menu by bakery slug',
        description: 'Returns menu products for storefront use without authentication.',
    }),
    (0, common_1.Get)('public/:slug'),
    (0, swagger_1.ApiParam)({
        name: 'slug',
        description: 'Bakery slug',
        example: 'sweet-crumbs-bakery',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'categoryId',
        required: false,
        type: String,
        description: 'Filter by category id.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'featured',
        required: false,
        type: Boolean,
        description: 'Filter only featured products.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'available',
        required: false,
        type: Boolean,
        description: 'Filter only orderable products for storefront sale.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search products by name or SKU.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Public menu fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_products_dto_1.QueryProductsDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "getPublicMenu", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Get the authenticated bakery menu',
    }),
    (0, common_1.Get)('admin/menu'),
    (0, swagger_1.ApiQuery)({
        name: 'categoryId',
        required: false,
        type: String,
        description: 'Filter by category id.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'featured',
        required: false,
        type: Boolean,
        description: 'Filter only featured products.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'available',
        required: false,
        type: Boolean,
        description: 'Filter by manual availability status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'published',
        required: false,
        type: Boolean,
        description: 'Filter by storefront publication status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search products by name or SKU.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery menu fetched successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'The user does not have access to this bakery menu.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_products_dto_1.QueryProductsDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "getAdminMenu", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Create a product',
    }),
    (0, common_1.Post)(),
    (0, swagger_1.ApiBody)({ type: create_product_dto_1.CreateProductDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Product created successfully.' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_product_dto_1.CreateProductDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "createProduct", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'List products for the authenticated bakery',
    }),
    (0, common_1.Get)(),
    (0, swagger_1.ApiQuery)({
        name: 'categoryId',
        required: false,
        type: String,
        description: 'Filter by category id.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'featured',
        required: false,
        type: Boolean,
        description: 'Filter only featured products.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'available',
        required: false,
        type: Boolean,
        description: 'Filter by manual availability status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'published',
        required: false,
        type: Boolean,
        description: 'Filter by storefront publication status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search products by name or SKU.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Products fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_products_dto_1.QueryProductsDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "listProducts", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Get a product by id',
    }),
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Product fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "getProduct", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Update a product',
    }),
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_product_dto_1.UpdateProductDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Product updated successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, update_product_dto_1.UpdateProductDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "updateProduct", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a product',
    }),
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Product deleted successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "removeProduct", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Create a product variant',
    }),
    (0, common_1.Post)(':productId/variants'),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Parent product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: create_product_variant_dto_1.CreateProductVariantDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Product variant created successfully.',
    }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __param(3, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, create_product_variant_dto_1.CreateProductVariantDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "createVariant", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Update a product variant',
    }),
    (0, common_1.Patch)(':productId/variants/:variantId'),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Parent product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiParam)({
        name: 'variantId',
        description: 'Product variant id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_product_variant_dto_1.UpdateProductVariantDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Product variant updated successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __param(3, (0, common_1.Param)('variantId')),
    __param(4, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, update_product_variant_dto_1.UpdateProductVariantDto]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "updateVariant", null);
__decorate([
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a product variant',
    }),
    (0, common_1.Delete)(':productId/variants/:variantId'),
    (0, swagger_1.ApiParam)({
        name: 'productId',
        description: 'Parent product id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiParam)({
        name: 'variantId',
        description: 'Product variant id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Product variant deleted successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('productId')),
    __param(2, (0, common_1.Param)('variantId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], ProductController.prototype, "removeVariant", null);
exports.ProductController = ProductController = __decorate([
    (0, swagger_1.ApiTags)('Menu Products'),
    (0, common_1.Controller)('menu/products'),
    __metadata("design:paramtypes", [menu_service_1.MenuService])
], ProductController);
