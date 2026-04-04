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
exports.OrderController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const order_status_enum_1 = require("../../common/enums/order-status.enum");
const payment_status_enum_1 = require("../../common/enums/payment-status.enum");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const cancel_order_dto_1 = require("./dto/cancel-order.dto");
const create_order_dto_1 = require("./dto/create-order.dto");
const list_orders_dto_1 = require("./dto/list-orders.dto");
const update_order_status_dto_1 = require("./dto/update-order-status.dto");
const order_service_1 = require("./order.service");
let OrderController = class OrderController {
    constructor(orderService) {
        this.orderService = orderService;
    }
    async createOrder(bakeryId, dto) {
        return {
            message: 'Order created successfully',
            data: await this.orderService.createOrder(bakeryId, dto),
        };
    }
    async listOrders(bakeryId, query) {
        return {
            message: 'Orders fetched successfully',
            data: await this.orderService.listOrders(bakeryId, query),
        };
    }
    async getOrder(bakeryId, orderId) {
        return {
            message: 'Order fetched successfully',
            data: await this.orderService.getOrderById(bakeryId, orderId),
        };
    }
    async updateOrderStatus(bakeryId, orderId, dto) {
        return {
            message: 'Order status updated successfully',
            data: await this.orderService.updateOrderStatus(bakeryId, orderId, dto),
        };
    }
    async cancelOrder(bakeryId, orderId, dto) {
        return {
            message: 'Order cancelled successfully',
            data: await this.orderService.cancelOrder(bakeryId, orderId, dto),
        };
    }
};
exports.OrderController = OrderController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create an order',
        description: 'Creates a bakery-scoped order and calculates all totals server-side.',
    }),
    (0, swagger_1.ApiBody)({ type: create_order_dto_1.CreateOrderDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Order created successfully.' }),
    (0, common_1.Post)(),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_order_dto_1.CreateOrderDto]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "createOrder", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List bakery orders',
    }),
    (0, common_1.Get)(),
    (0, swagger_1.ApiQuery)({
        name: 'status',
        required: false,
        enum: order_status_enum_1.OrderStatus,
        description: 'Filter by order status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'paymentStatus',
        required: false,
        enum: payment_status_enum_1.PaymentStatus,
        description: 'Filter by payment status.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'customerId',
        required: false,
        type: String,
        description: 'Filter by customer id.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'orderNumber',
        required: false,
        type: String,
        description: 'Filter by order number.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'dateFrom',
        required: false,
        type: String,
        description: 'ISO date lower bound.',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'dateTo',
        required: false,
        type: String,
        description: 'ISO date upper bound.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Orders fetched successfully.' }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, list_orders_dto_1.ListOrdersDto]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "listOrders", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get an order by id',
    }),
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Order id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Order fetched successfully.' }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "getOrder", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update order status',
    }),
    (0, common_1.Patch)(':id/status'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Order id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_order_status_dto_1.UpdateOrderStatusDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Order status updated successfully.' }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_order_status_dto_1.UpdateOrderStatusDto]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "updateOrderStatus", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Cancel an order',
    }),
    (0, common_1.Patch)(':id/cancel'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Order id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: cancel_order_dto_1.CancelOrderDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Order cancelled successfully.' }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, cancel_order_dto_1.CancelOrderDto]),
    __metadata("design:returntype", Promise)
], OrderController.prototype, "cancelOrder", null);
exports.OrderController = OrderController = __decorate([
    (0, swagger_1.ApiTags)('Orders'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('orders'),
    __metadata("design:paramtypes", [order_service_1.OrderService])
], OrderController);
