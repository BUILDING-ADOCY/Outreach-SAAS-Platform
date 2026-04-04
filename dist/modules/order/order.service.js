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
exports.OrderService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const order_status_enum_1 = require("../../common/enums/order-status.enum");
const payment_status_enum_1 = require("../../common/enums/payment-status.enum");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const customer_entity_1 = require("../customer/entities/customer.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const notification_service_1 = require("../notification/notification.service");
const order_item_entity_1 = require("./entities/order-item.entity");
const order_entity_1 = require("./entities/order.entity");
let OrderService = class OrderService {
    constructor(dataSource, orderRepository, orderItemRepository, productRepository, productVariantRepository, customerRepository, bakerySettingsRepository, notificationService) {
        this.dataSource = dataSource;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.customerRepository = customerRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.notificationService = notificationService;
    }
    async createOrder(bakeryId, dto) {
        const orderId = await this.dataSource.transaction(async (manager) => {
            const settingsRepository = manager.getRepository(bakery_settings_entity_1.BakerySettings);
            const customerRepository = manager.getRepository(customer_entity_1.Customer);
            const productRepository = manager.getRepository(product_entity_1.Product);
            const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
            const orderRepository = manager.getRepository(order_entity_1.Order);
            const orderItemRepository = manager.getRepository(order_item_entity_1.OrderItem);
            const settings = await settingsRepository.findOne({
                where: {
                    bakeryId,
                },
            });
            if (!settings) {
                throw new common_1.NotFoundException('Bakery settings not found');
            }
            let customer = null;
            if (dto.customerId) {
                customer = await customerRepository.findOne({
                    where: {
                        id: dto.customerId,
                        bakeryId,
                    },
                });
                if (!customer) {
                    throw new common_1.NotFoundException('Customer not found');
                }
            }
            let subtotal = 0;
            const deliveryFee = this.roundAmount(dto.deliveryFee ?? 0);
            const discountAmount = this.roundAmount(dto.discountAmount ?? 0);
            const preparedItems = [];
            for (const item of dto.items) {
                const product = await productRepository.findOne({
                    where: {
                        id: item.productId,
                        bakeryId,
                    },
                });
                if (!product || !product.isAvailable) {
                    throw new common_1.BadRequestException(`Product ${item.productId} is not available for ordering`);
                }
                let variant = null;
                if (item.productVariantId) {
                    variant = await variantRepository.findOne({
                        where: {
                            id: item.productVariantId,
                            productId: product.id,
                        },
                    });
                    if (!variant) {
                        throw new common_1.BadRequestException(`Variant ${item.productVariantId} is invalid for product ${product.id}`);
                    }
                    if (variant.stockQuantity < item.quantity) {
                        throw new common_1.BadRequestException(`Insufficient stock for variant ${variant.name}`);
                    }
                    variant.stockQuantity -= item.quantity;
                    await variantRepository.save(variant);
                }
                const unitPrice = this.roundAmount(variant ? Number(variant.price) : Number(product.price));
                const lineTotal = this.roundAmount(unitPrice * item.quantity);
                subtotal += lineTotal;
                preparedItems.push({
                    productId: product.id,
                    productVariantId: variant?.id ?? null,
                    productNameSnapshot: product.name,
                    variantNameSnapshot: variant?.name ?? null,
                    unitPrice,
                    quantity: item.quantity,
                    lineTotal,
                });
            }
            subtotal = this.roundAmount(subtotal);
            const taxRate = Number(settings.taxRate);
            const taxAmount = this.roundAmount((subtotal * taxRate) / 100);
            const totalAmount = this.roundAmount(subtotal + taxAmount + deliveryFee - discountAmount);
            if (totalAmount < 0) {
                throw new common_1.BadRequestException('Order total cannot be negative');
            }
            const order = await orderRepository.save(orderRepository.create({
                bakeryId,
                customerId: customer?.id ?? null,
                orderNumber: this.generateOrderNumber(settings.orderPrefix),
                status: order_status_enum_1.OrderStatus.PENDING,
                subtotal,
                taxAmount,
                deliveryFee,
                discountAmount,
                totalAmount,
                notes: dto.notes?.trim() ?? null,
                deliveryType: dto.deliveryType,
                paymentStatus: payment_status_enum_1.PaymentStatus.PENDING,
            }));
            await orderItemRepository.save(preparedItems.map((item) => orderItemRepository.create({
                ...item,
                orderId: order.id,
            })));
            return order.id;
        });
        const order = await this.getOrderById(bakeryId, orderId);
        const settings = await this.bakerySettingsRepository.findOne({
            where: { bakeryId },
        });
        if (order.customer?.email) {
            await this.notificationService.sendOrderConfirmationEmail({
                to: order.customer.email,
                customerName: order.customer.name,
                orderNumber: order.orderNumber,
                totalAmount: Number(order.totalAmount),
                currency: settings?.currency ?? 'USD',
            });
        }
        return order;
    }
    async listOrders(bakeryId, query) {
        const qb = this.orderRepository
            .createQueryBuilder('order')
            .leftJoinAndSelect('order.customer', 'customer')
            .leftJoinAndSelect('order.items', 'items')
            .where('order.bakeryId = :bakeryId', { bakeryId })
            .andWhere('order.deletedAt IS NULL');
        if (query.status) {
            qb.andWhere('order.status = :status', {
                status: query.status,
            });
        }
        if (query.paymentStatus) {
            qb.andWhere('order.paymentStatus = :paymentStatus', {
                paymentStatus: query.paymentStatus,
            });
        }
        if (query.customerId) {
            qb.andWhere('order.customerId = :customerId', {
                customerId: query.customerId,
            });
        }
        if (query.orderNumber) {
            qb.andWhere('LOWER(order.orderNumber) LIKE :orderNumber', {
                orderNumber: `%${query.orderNumber.trim().toLowerCase()}%`,
            });
        }
        if (query.dateFrom) {
            qb.andWhere('order.placedAt >= :dateFrom', {
                dateFrom: query.dateFrom,
            });
        }
        if (query.dateTo) {
            qb.andWhere('order.placedAt <= :dateTo', {
                dateTo: query.dateTo,
            });
        }
        qb.orderBy('order.placedAt', 'DESC');
        return qb.getMany();
    }
    async getOrderById(bakeryId, orderId) {
        const order = await this.orderRepository.findOne({
            where: {
                id: orderId,
                bakeryId,
            },
            relations: {
                customer: true,
                items: {
                    product: true,
                    productVariant: true,
                },
                payments: true,
            },
        });
        if (!order) {
            throw new common_1.NotFoundException('Order not found');
        }
        return order;
    }
    async updateOrderStatus(bakeryId, orderId, dto) {
        const order = await this.getOrderById(bakeryId, orderId);
        if (order.status === order_status_enum_1.OrderStatus.CANCELLED) {
            throw new common_1.BadRequestException('Cancelled orders cannot be updated');
        }
        if (order.status === order_status_enum_1.OrderStatus.COMPLETED &&
            dto.status !== order_status_enum_1.OrderStatus.COMPLETED) {
            throw new common_1.BadRequestException('Completed orders cannot move backwards');
        }
        order.status = dto.status;
        await this.orderRepository.save(order);
        const updatedOrder = await this.getOrderById(bakeryId, orderId);
        if (updatedOrder.customer?.email) {
            await this.notificationService.sendOrderStatusUpdateEmail({
                to: updatedOrder.customer.email,
                customerName: updatedOrder.customer.name,
                orderNumber: updatedOrder.orderNumber,
                status: updatedOrder.status,
            });
        }
        return updatedOrder;
    }
    async cancelOrder(bakeryId, orderId, dto) {
        await this.dataSource.transaction(async (manager) => {
            const orderRepository = manager.getRepository(order_entity_1.Order);
            const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
            const order = await orderRepository.findOne({
                where: {
                    id: orderId,
                    bakeryId,
                },
                relations: {
                    items: true,
                },
            });
            if (!order) {
                throw new common_1.NotFoundException('Order not found');
            }
            if (order.status === order_status_enum_1.OrderStatus.CANCELLED) {
                throw new common_1.BadRequestException('Order is already cancelled');
            }
            if (order.status === order_status_enum_1.OrderStatus.COMPLETED) {
                throw new common_1.BadRequestException('Completed orders cannot be cancelled');
            }
            for (const item of order.items) {
                if (item.productVariantId) {
                    const variant = await variantRepository.findOne({
                        where: {
                            id: item.productVariantId,
                        },
                    });
                    if (variant) {
                        variant.stockQuantity += item.quantity;
                        await variantRepository.save(variant);
                    }
                }
            }
            order.status = order_status_enum_1.OrderStatus.CANCELLED;
            if (order.paymentStatus === payment_status_enum_1.PaymentStatus.PENDING ||
                order.paymentStatus === payment_status_enum_1.PaymentStatus.AUTHORIZED) {
                order.paymentStatus = payment_status_enum_1.PaymentStatus.CANCELLED;
            }
            if (dto.reason) {
                const cancellationNote = `Cancellation reason: ${dto.reason.trim()}`;
                order.notes = order.notes
                    ? `${order.notes}\n${cancellationNote}`
                    : cancellationNote;
            }
            await orderRepository.save(order);
        });
        const cancelledOrder = await this.getOrderById(bakeryId, orderId);
        if (cancelledOrder.customer?.email) {
            await this.notificationService.sendOrderStatusUpdateEmail({
                to: cancelledOrder.customer.email,
                customerName: cancelledOrder.customer.name,
                orderNumber: cancelledOrder.orderNumber,
                status: cancelledOrder.status,
            });
        }
        return cancelledOrder;
    }
    generateOrderNumber(prefix) {
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const suffix = (0, crypto_1.randomInt)(100000, 999999);
        return `${prefix.toUpperCase()}-${date}-${suffix}`;
    }
    roundAmount(value) {
        return Number(value.toFixed(2));
    }
};
exports.OrderService = OrderService;
exports.OrderService = OrderService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(2, (0, typeorm_1.InjectRepository)(order_item_entity_1.OrderItem)),
    __param(3, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(4, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(5, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(6, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        notification_service_1.NotificationService])
], OrderService);
