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
exports.CustomerController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_customer_dto_1 = require("./dto/create-customer.dto");
const search_customers_dto_1 = require("./dto/search-customers.dto");
const update_customer_dto_1 = require("./dto/update-customer.dto");
const customer_service_1 = require("./customer.service");
let CustomerController = class CustomerController {
    constructor(customerService) {
        this.customerService = customerService;
    }
    async createCustomer(bakeryId, dto) {
        return {
            message: 'Customer created successfully',
            data: await this.customerService.createCustomer(bakeryId, dto),
        };
    }
    async listCustomers(bakeryId, query) {
        return {
            message: 'Customers fetched successfully',
            data: await this.customerService.listCustomers(bakeryId, query),
        };
    }
    async getCustomer(bakeryId, customerId) {
        return {
            message: 'Customer fetched successfully',
            data: await this.customerService.getCustomerById(bakeryId, customerId),
        };
    }
    async updateCustomer(bakeryId, customerId, dto) {
        return {
            message: 'Customer updated successfully',
            data: await this.customerService.updateCustomer(bakeryId, customerId, dto),
        };
    }
    async removeCustomer(bakeryId, customerId) {
        await this.customerService.removeCustomer(bakeryId, customerId);
        return {
            message: 'Customer deleted successfully',
            data: null,
        };
    }
    async getCustomerOrderHistory(bakeryId, customerId) {
        return {
            message: 'Customer order history fetched successfully',
            data: await this.customerService.getCustomerOrderHistory(bakeryId, customerId),
        };
    }
};
exports.CustomerController = CustomerController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a customer',
    }),
    (0, swagger_1.ApiBody)({ type: create_customer_dto_1.CreateCustomerDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Customer created successfully.' }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_customer_dto_1.CreateCustomerDto]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "createCustomer", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List customers for the current bakery',
    }),
    (0, common_1.Get)(),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search customers by name, email, or phone.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Customers fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, search_customers_dto_1.SearchCustomersDto]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "listCustomers", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a customer by id',
    }),
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Customer id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Customer fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "getCustomer", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a customer',
    }),
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Customer id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_customer_dto_1.UpdateCustomerDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Customer updated successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_customer_dto_1.UpdateCustomerDto]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "updateCustomer", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a customer',
    }),
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Customer id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Customer deleted successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "removeCustomer", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get customer order history',
    }),
    (0, common_1.Get)(':id/orders'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Customer id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Customer order history fetched successfully.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CustomerController.prototype, "getCustomerOrderHistory", null);
exports.CustomerController = CustomerController = __decorate([
    (0, swagger_1.ApiTags)('Customers'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('customers'),
    __metadata("design:paramtypes", [customer_service_1.CustomerService])
], CustomerController);
