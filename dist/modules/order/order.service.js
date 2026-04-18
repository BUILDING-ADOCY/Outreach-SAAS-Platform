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
const inventory_movement_type_enum_1 = require("../../common/enums/inventory-movement-type.enum");
const order_event_type_enum_1 = require("../../common/enums/order-event-type.enum");
const order_status_enum_1 = require("../../common/enums/order-status.enum");
const payment_status_enum_1 = require("../../common/enums/payment-status.enum");
const audit_service_1 = require("../audit/audit.service");
const bakery_service_1 = require("../bakery/bakery.service");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const customer_entity_1 = require("../customer/entities/customer.entity");
const location_entity_1 = require("../location/entities/location.entity");
const inventory_movement_entity_1 = require("../menu/entities/inventory-movement.entity");
const inventory_stock_entity_1 = require("../menu/entities/inventory-stock.entity");
const product_location_availability_entity_1 = require("../menu/entities/product-location-availability.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const notification_service_1 = require("../notification/notification.service");
const observability_service_1 = require("../observability/observability.service");
const outbox_service_1 = require("../outbox/outbox.service");
const order_event_entity_1 = require("./entities/order-event.entity");
const order_item_entity_1 = require("./entities/order-item.entity");
const order_entity_1 = require("./entities/order.entity");
const order_notes_util_1 = require("./order-notes.util");
let OrderService = class OrderService {
    constructor(dataSource, orderRepository, orderItemRepository, productRepository, productVariantRepository, productLocationRepository, inventoryStockRepository, locationRepository, orderEventRepository, customerRepository, bakerySettingsRepository, bakeryService, notificationService, auditService, observabilityService, outboxService) {
        this.dataSource = dataSource;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.productLocationRepository = productLocationRepository;
        this.inventoryStockRepository = inventoryStockRepository;
        this.locationRepository = locationRepository;
        this.orderEventRepository = orderEventRepository;
        this.customerRepository = customerRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.bakeryService = bakeryService;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.observabilityService = observabilityService;
        this.outboxService = outboxService;
    }
    async createPublicOrder(slug, dto, correlationId) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        if (!bakery.settings?.allowOnlineOrders) {
            throw new common_1.BadRequestException('Online ordering is disabled for this bakery');
        }
        const customer = await this.upsertPublicCustomer(bakery.id, dto.customer);
        return this.createOrder(bakery.id, {
            customerId: customer?.id,
            items: dto.items,
            notes: dto.notes,
            deliveryType: dto.deliveryType,
            deliveryFee: dto.deliveryFee,
            discountAmount: dto.discountAmount,
        }, {
            publicOrder: true,
            correlationId,
        });
    }
    async createOrderWithCustomer(bakeryId, input, options) {
        let customerId;
        if (input.customer && typeof input.customer === 'object') {
            const customerDto = input.customer;
            const customer = await this.upsertPublicCustomer(bakeryId, customerDto);
            customerId = customer?.id;
        }
        return this.createOrder(bakeryId, {
            customerId,
            items: input.items,
            notes: input.notes,
            deliveryType: input.deliveryType,
            deliveryFee: input.deliveryFee,
            discountAmount: input.discountAmount,
            locationId: input.locationId,
        }, {
            publicOrder: options?.publicOrder,
            actorIdentityUserId: options?.actorIdentityUserId,
            correlationId: options?.correlationId,
        });
    }
    async createOrder(bakeryId, dto, options) {
        try {
            const orderId = await this.dataSource.transaction(async (manager) => {
                const settingsRepository = manager.getRepository(bakery_settings_entity_1.BakerySettings);
                const customerRepository = manager.getRepository(customer_entity_1.Customer);
                const productRepository = manager.getRepository(product_entity_1.Product);
                const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
                const locationRepository = manager.getRepository(location_entity_1.Location);
                const productLocationRepository = manager.getRepository(product_location_availability_entity_1.ProductLocationAvailability);
                const inventoryStockRepository = manager.getRepository(inventory_stock_entity_1.InventoryStock);
                const orderRepository = manager.getRepository(order_entity_1.Order);
                const orderItemRepository = manager.getRepository(order_item_entity_1.OrderItem);
                const orderEventRepository = manager.getRepository(order_event_entity_1.OrderEvent);
                const inventoryMovementRepository = manager.getRepository(inventory_movement_entity_1.InventoryMovement);
                const settings = await settingsRepository.findOne({
                    where: {
                        bakeryId,
                    },
                });
                if (!settings) {
                    throw new common_1.NotFoundException('Bakery settings not found');
                }
                const location = await this.resolveLocation(locationRepository, bakeryId, dto.locationId);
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
                    const product = await productRepository
                        .createQueryBuilder('product')
                        .where('product.id = :id', {
                        id: item.productId,
                    })
                        .andWhere('product.bakeryId = :bakeryId', {
                        bakeryId,
                    })
                        .andWhere('product.deletedAt IS NULL')
                        .setLock('pessimistic_write')
                        .getOne();
                    if (!product || !product.isAvailable) {
                        throw new common_1.BadRequestException(`Product ${item.productId} is not available for ordering`);
                    }
                    if (options?.publicOrder && !product.isPublished) {
                        throw new common_1.BadRequestException(`Product ${item.productId} is not published for storefront ordering`);
                    }
                    const locationOverride = await productLocationRepository.findOne({
                        where: {
                            productId: product.id,
                            locationId: location.id,
                        },
                    });
                    if (locationOverride) {
                        if (!locationOverride.isAvailable) {
                            throw new common_1.BadRequestException(`Product ${item.productId} is not available at this location`);
                        }
                        if (options?.publicOrder && !locationOverride.isPublished) {
                            throw new common_1.BadRequestException(`Product ${item.productId} is not published for this location`);
                        }
                    }
                    const variants = await variantRepository
                        .createQueryBuilder('variant')
                        .where('variant.productId = :productId', {
                        productId: product.id,
                    })
                        .andWhere('variant.deletedAt IS NULL')
                        .orderBy('variant.isDefault', 'DESC')
                        .addOrderBy('variant.createdAt', 'ASC')
                        .setLock('pessimistic_write')
                        .getMany();
                    let variant = null;
                    if (item.productVariantId) {
                        variant =
                            variants.find((candidate) => candidate.id === item.productVariantId) ?? null;
                        if (!variant) {
                            throw new common_1.BadRequestException(`Variant ${item.productVariantId} is invalid for product ${product.id}`);
                        }
                    }
                    else if (variants.length > 0) {
                        variant =
                            variants.find((candidate) => candidate.isDefault) ?? variants[0];
                    }
                    if (variant) {
                        if (!variant.isAvailable) {
                            throw new common_1.BadRequestException(`Variant ${variant.name} is not available for ordering`);
                        }
                        const variantStock = await inventoryStockRepository.findOne({
                            where: {
                                locationId: location.id,
                                productId: product.id,
                                productVariantId: variant.id,
                            },
                        });
                        const trackInventory = variantStock?.trackInventory ?? variant.trackInventory;
                        const availableQuantity = variantStock?.stockQuantity ?? variant.stockQuantity;
                        if (trackInventory && availableQuantity < item.quantity) {
                            throw new common_1.BadRequestException(`Insufficient stock for variant ${variant.name}`);
                        }
                        const quantityBefore = trackInventory ? availableQuantity : null;
                        if (trackInventory) {
                            if (variantStock) {
                                variantStock.stockQuantity -= item.quantity;
                                await inventoryStockRepository.save(variantStock);
                            }
                            else {
                                variant.stockQuantity -= item.quantity;
                                await variantRepository.save(variant);
                            }
                        }
                        const unitPrice = this.roundAmount(Number(variant.price));
                        const lineTotal = this.roundAmount(unitPrice * item.quantity);
                        subtotal += lineTotal;
                        preparedItems.push({
                            productId: product.id,
                            productVariantId: variant.id,
                            productNameSnapshot: product.name,
                            variantNameSnapshot: variant.name,
                            unitPrice,
                            quantity: item.quantity,
                            lineTotal,
                            inventoryTracked: trackInventory,
                            quantityBefore,
                            quantityAfter: quantityBefore === null ? null : quantityBefore - item.quantity,
                            unitCost: variant.costPrice === null
                                ? product.costPrice === null
                                    ? null
                                    : Number(product.costPrice)
                                : Number(variant.costPrice),
                        });
                        continue;
                    }
                    const productStock = await inventoryStockRepository.findOne({
                        where: {
                            locationId: location.id,
                            productId: product.id,
                            productVariantId: (0, typeorm_2.IsNull)(),
                        },
                    });
                    const trackInventory = productStock?.trackInventory ?? product.trackInventory;
                    const availableQuantity = productStock?.stockQuantity ?? product.stockQuantity;
                    if (trackInventory && availableQuantity < item.quantity) {
                        throw new common_1.BadRequestException(`Insufficient stock for product ${product.name}`);
                    }
                    const quantityBefore = trackInventory ? availableQuantity : null;
                    if (trackInventory) {
                        if (productStock) {
                            productStock.stockQuantity -= item.quantity;
                            await inventoryStockRepository.save(productStock);
                        }
                        else {
                            product.stockQuantity -= item.quantity;
                            await productRepository.save(product);
                        }
                    }
                    const unitPrice = this.roundAmount(Number(product.price));
                    const lineTotal = this.roundAmount(unitPrice * item.quantity);
                    subtotal += lineTotal;
                    preparedItems.push({
                        productId: product.id,
                        productVariantId: null,
                        productNameSnapshot: product.name,
                        variantNameSnapshot: null,
                        unitPrice,
                        quantity: item.quantity,
                        lineTotal,
                        inventoryTracked: trackInventory,
                        quantityBefore,
                        quantityAfter: quantityBefore === null ? null : quantityBefore - item.quantity,
                        unitCost: product.costPrice === null ? null : Number(product.costPrice),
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
                    locationId: location.id,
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
                await orderEventRepository.save(orderEventRepository.create({
                    orderId: order.id,
                    type: order_event_type_enum_1.OrderEventType.CREATED,
                    actorIdentityUserId: options?.actorIdentityUserId ?? null,
                    correlationId: options?.correlationId ?? null,
                    metadata: {
                        totalAmount: order.totalAmount,
                        deliveryType: order.deliveryType,
                    },
                }));
                for (const item of preparedItems) {
                    if (!item.inventoryTracked ||
                        item.quantityBefore === null ||
                        item.quantityAfter === null) {
                        continue;
                    }
                    await inventoryMovementRepository.save(inventoryMovementRepository.create({
                        bakeryId,
                        locationId: location.id,
                        productId: item.productId,
                        productVariantId: item.productVariantId,
                        type: inventory_movement_type_enum_1.InventoryMovementType.SALE,
                        quantityChange: -item.quantity,
                        quantityBefore: item.quantityBefore,
                        quantityAfter: item.quantityAfter,
                        unitCost: item.unitCost,
                        reason: `Inventory deducted for order ${order.orderNumber}`,
                        reference: `order:${order.id}`,
                        performedBy: null,
                        metadata: {
                            orderId: order.id,
                            orderNumber: order.orderNumber,
                        },
                    }));
                }
                await this.outboxService.recordEvent({
                    bakeryId,
                    eventName: 'order.created',
                    payload: {
                        orderId: order.id,
                        bakeryId,
                        locationId: location.id,
                        totalAmount: order.totalAmount,
                    },
                });
                return order.id;
            });
            const order = await this.getOrderById(bakeryId, orderId);
            const settings = await this.bakerySettingsRepository.findOne({
                where: { bakeryId },
            });
            await this.auditService.record({
                bakeryId,
                actorIdentityUserId: options?.actorIdentityUserId ?? null,
                action: options?.publicOrder
                    ? 'order.storefront.created'
                    : 'order.admin.created',
                entityType: 'order',
                entityId: order.id,
                correlationId: options?.correlationId ?? null,
                afterSnapshot: {
                    orderNumber: order.orderNumber,
                    totalAmount: Number(order.totalAmount),
                    paymentStatus: order.paymentStatus,
                    status: order.status,
                },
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
        catch (error) {
            this.observabilityService.recordOrderCreationFailure(options?.publicOrder ? 'storefront' : 'admin');
            throw error;
        }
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
    async updateOrderStatus(bakeryId, orderId, dto, actorIdentityUserId, correlationId) {
        const order = await this.getOrderById(bakeryId, orderId);
        const previousStatus = order.status;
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
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'order.status.updated',
            entityType: 'order',
            entityId: updatedOrder.id,
            correlationId: correlationId ?? null,
            beforeSnapshot: {
                status: previousStatus,
            },
            afterSnapshot: {
                status: updatedOrder.status,
            },
        });
        await this.orderEventRepository.save(this.orderEventRepository.create({
            orderId: updatedOrder.id,
            type: order_event_type_enum_1.OrderEventType.STATUS_UPDATED,
            actorIdentityUserId: actorIdentityUserId ?? null,
            correlationId: correlationId ?? null,
            metadata: {
                previousStatus,
                status: updatedOrder.status,
            },
        }));
        await this.outboxService.recordEvent({
            bakeryId,
            eventName: 'order.status.updated',
            payload: {
                orderId: updatedOrder.id,
                previousStatus,
                status: updatedOrder.status,
            },
        });
        return updatedOrder;
    }
    async addInternalOrderNote(bakeryId, orderId, dto, actorIdentityUserId, correlationId) {
        const normalizedNote = dto.note.trim();
        if (!normalizedNote) {
            throw new common_1.BadRequestException('Internal note cannot be empty');
        }
        await this.dataSource.transaction(async (manager) => {
            const orderRepository = manager.getRepository(order_entity_1.Order);
            const order = await orderRepository
                .createQueryBuilder('order')
                .where('order.id = :orderId', {
                orderId,
            })
                .andWhere('order.bakeryId = :bakeryId', {
                bakeryId,
            })
                .andWhere('order.deletedAt IS NULL')
                .setLock('pessimistic_write')
                .getOne();
            if (!order) {
                throw new common_1.NotFoundException('Order not found');
            }
            order.notes = (0, order_notes_util_1.appendInternalOrderNote)(order.notes, normalizedNote, actorIdentityUserId);
            await orderRepository.save(order);
        });
        const updatedOrder = await this.getOrderById(bakeryId, orderId);
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'order.internal_note.added',
            entityType: 'order',
            entityId: updatedOrder.id,
            correlationId: correlationId ?? null,
            metadata: {
                noteLength: normalizedNote.length,
            },
        });
        return updatedOrder;
    }
    async cancelOrder(bakeryId, orderId, dto, actorIdentityUserId, correlationId) {
        await this.dataSource.transaction(async (manager) => {
            const orderRepository = manager.getRepository(order_entity_1.Order);
            const productRepository = manager.getRepository(product_entity_1.Product);
            const variantRepository = manager.getRepository(product_variant_entity_1.ProductVariant);
            const inventoryStockRepository = manager.getRepository(inventory_stock_entity_1.InventoryStock);
            const inventoryMovementRepository = manager.getRepository(inventory_movement_entity_1.InventoryMovement);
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
                    const variant = await variantRepository
                        .createQueryBuilder('variant')
                        .withDeleted()
                        .where('variant.id = :id', {
                        id: item.productVariantId,
                    })
                        .setLock('pessimistic_write')
                        .getOne();
                    const variantStock = await inventoryStockRepository.findOne({
                        where: {
                            locationId: order.locationId,
                            productId: item.productId,
                            productVariantId: item.productVariantId,
                        },
                    });
                    const trackInventory = variantStock?.trackInventory ?? variant?.trackInventory ?? false;
                    if (trackInventory) {
                        const quantityBefore = variantStock?.stockQuantity ?? variant?.stockQuantity ?? 0;
                        const unitCostValue = variant?.costPrice === null || variant?.costPrice === undefined
                            ? null
                            : Number(variant.costPrice);
                        if (variantStock) {
                            variantStock.stockQuantity += item.quantity;
                            await inventoryStockRepository.save(variantStock);
                        }
                        else if (variant) {
                            variant.stockQuantity += item.quantity;
                            await variantRepository.save(variant);
                        }
                        await inventoryMovementRepository.save(inventoryMovementRepository.create({
                            bakeryId,
                            locationId: order.locationId,
                            productId: item.productId,
                            productVariantId: item.productVariantId,
                            type: inventory_movement_type_enum_1.InventoryMovementType.ORDER_CANCELLATION,
                            quantityChange: item.quantity,
                            quantityBefore,
                            quantityAfter: quantityBefore + item.quantity,
                            unitCost: unitCostValue,
                            reason: `Inventory restored after cancelling order ${order.orderNumber}`,
                            reference: `order:${order.id}`,
                            performedBy: null,
                            metadata: {
                                orderId: order.id,
                                orderNumber: order.orderNumber,
                            },
                        }));
                    }
                }
                else {
                    const product = await productRepository
                        .createQueryBuilder('product')
                        .withDeleted()
                        .where('product.id = :id', {
                        id: item.productId,
                    })
                        .andWhere('product.bakeryId = :bakeryId', {
                        bakeryId,
                    })
                        .setLock('pessimistic_write')
                        .getOne();
                    const productStock = await inventoryStockRepository.findOne({
                        where: {
                            locationId: order.locationId,
                            productId: item.productId,
                            productVariantId: (0, typeorm_2.IsNull)(),
                        },
                    });
                    const trackInventory = productStock?.trackInventory ?? product?.trackInventory ?? false;
                    if (trackInventory) {
                        const quantityBefore = productStock?.stockQuantity ?? product?.stockQuantity ?? 0;
                        if (productStock) {
                            productStock.stockQuantity += item.quantity;
                            await inventoryStockRepository.save(productStock);
                        }
                        else if (product) {
                            product.stockQuantity += item.quantity;
                            await productRepository.save(product);
                        }
                        await inventoryMovementRepository.save(inventoryMovementRepository.create({
                            bakeryId,
                            locationId: order.locationId,
                            productId: item.productId,
                            productVariantId: null,
                            type: inventory_movement_type_enum_1.InventoryMovementType.ORDER_CANCELLATION,
                            quantityChange: item.quantity,
                            quantityBefore,
                            quantityAfter: quantityBefore + item.quantity,
                            unitCost: product?.costPrice === null ||
                                product?.costPrice === undefined
                                ? null
                                : Number(product.costPrice),
                            reason: `Inventory restored after cancelling order ${order.orderNumber}`,
                            reference: `order:${order.id}`,
                            performedBy: null,
                            metadata: {
                                orderId: order.id,
                                orderNumber: order.orderNumber,
                            },
                        }));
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
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: actorIdentityUserId ?? null,
            action: 'order.cancelled',
            entityType: 'order',
            entityId: cancelledOrder.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
                status: cancelledOrder.status,
                paymentStatus: cancelledOrder.paymentStatus,
            },
            metadata: {
                reason: dto.reason ?? null,
            },
        });
        await this.orderEventRepository.save(this.orderEventRepository.create({
            orderId: cancelledOrder.id,
            type: order_event_type_enum_1.OrderEventType.CANCELLED,
            actorIdentityUserId: actorIdentityUserId ?? null,
            correlationId: correlationId ?? null,
            metadata: {
                reason: dto.reason ?? null,
            },
        }));
        await this.outboxService.recordEvent({
            bakeryId,
            eventName: 'order.cancelled',
            payload: {
                orderId: cancelledOrder.id,
                reason: dto.reason ?? null,
            },
        });
        return cancelledOrder;
    }
    generateOrderNumber(prefix) {
        const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const suffix = (0, crypto_1.randomInt)(100000, 999999);
        return `${prefix.toUpperCase()}-${date}-${suffix}`;
    }
    async resolveLocation(locationRepository, bakeryId, locationId) {
        if (locationId) {
            const location = await locationRepository.findOne({
                where: {
                    id: locationId,
                    bakeryId,
                    isActive: true,
                },
            });
            if (!location) {
                throw new common_1.NotFoundException('Location not found');
            }
            return location;
        }
        const location = await locationRepository.findOne({
            where: {
                bakeryId,
                isDefault: true,
                isActive: true,
            },
        });
        if (!location) {
            throw new common_1.NotFoundException('Default location not found');
        }
        return location;
    }
    roundAmount(value) {
        return Number(value.toFixed(2));
    }
    async upsertPublicCustomer(bakeryId, customerDto) {
        const normalizedEmail = customerDto.email?.trim().toLowerCase() ?? null;
        const normalizedPhone = customerDto.phone?.trim() ?? null;
        let customer = null;
        if (normalizedEmail) {
            customer = await this.customerRepository.findOne({
                where: {
                    bakeryId,
                    email: normalizedEmail,
                },
            });
        }
        if (!customer && normalizedPhone) {
            customer = await this.customerRepository.findOne({
                where: {
                    bakeryId,
                    phone: normalizedPhone,
                },
            });
        }
        if (!customer) {
            customer = this.customerRepository.create({
                bakeryId,
            });
        }
        customer.name = customerDto.name.trim();
        customer.email = normalizedEmail;
        customer.phone = normalizedPhone;
        customer.addressLine1 = customerDto.addressLine1?.trim() ?? null;
        customer.addressLine2 = customerDto.addressLine2?.trim() ?? null;
        customer.city = customerDto.city?.trim() ?? null;
        customer.state = customerDto.state?.trim() ?? null;
        customer.country = customerDto.country?.trim() ?? null;
        customer.postalCode = customerDto.postalCode?.trim() ?? null;
        customer.notes = customerDto.notes?.trim() ?? null;
        return this.customerRepository.save(customer);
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
    __param(5, (0, typeorm_1.InjectRepository)(product_location_availability_entity_1.ProductLocationAvailability)),
    __param(6, (0, typeorm_1.InjectRepository)(inventory_stock_entity_1.InventoryStock)),
    __param(7, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __param(8, (0, typeorm_1.InjectRepository)(order_event_entity_1.OrderEvent)),
    __param(9, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(10, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        bakery_service_1.BakeryService,
        notification_service_1.NotificationService,
        audit_service_1.AuditService,
        observability_service_1.ObservabilityService,
        outbox_service_1.OutboxService])
], OrderService);
