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
exports.CategoryController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_category_dto_1 = require("./dto/create-category.dto");
const update_category_dto_1 = require("./dto/update-category.dto");
const menu_service_1 = require("./menu.service");
let CategoryController = class CategoryController {
    constructor(menuService) {
        this.menuService = menuService;
    }
    async createCategory(bakeryId, dto) {
        return {
            message: 'Category created successfully',
            data: await this.menuService.createCategory(bakeryId, dto),
        };
    }
    async listCategories(bakeryId) {
        return {
            message: 'Categories fetched successfully',
            data: await this.menuService.listCategories(bakeryId),
        };
    }
    async getCategory(bakeryId, categoryId) {
        return {
            message: 'Category fetched successfully',
            data: await this.menuService.getCategoryById(bakeryId, categoryId),
        };
    }
    async updateCategory(bakeryId, categoryId, dto) {
        return {
            message: 'Category updated successfully',
            data: await this.menuService.updateCategory(bakeryId, categoryId, dto),
        };
    }
    async removeCategory(bakeryId, categoryId) {
        await this.menuService.removeCategory(bakeryId, categoryId);
        return {
            message: 'Category deleted successfully',
            data: null,
        };
    }
};
exports.CategoryController = CategoryController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a product category',
    }),
    (0, swagger_1.ApiBody)({ type: create_category_dto_1.CreateCategoryDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Category created successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'The user does not have permission to manage categories.',
    }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_category_dto_1.CreateCategoryDto]),
    __metadata("design:returntype", Promise)
], CategoryController.prototype, "createCategory", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List all bakery categories',
    }),
    (0, common_1.Get)(),
    (0, swagger_1.ApiOkResponse)({ description: 'Categories fetched successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CategoryController.prototype, "listCategories", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a category by id',
    }),
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Category id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Category fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CategoryController.prototype, "getCategory", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a category',
    }),
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Category id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_category_dto_1.UpdateCategoryDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Category updated successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_category_dto_1.UpdateCategoryDto]),
    __metadata("design:returntype", Promise)
], CategoryController.prototype, "updateCategory", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a category',
    }),
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Category id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Category deleted successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CategoryController.prototype, "removeCategory", null);
exports.CategoryController = CategoryController = __decorate([
    (0, swagger_1.ApiTags)('Menu Categories'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('menu/categories'),
    __metadata("design:paramtypes", [menu_service_1.MenuService])
], CategoryController);
