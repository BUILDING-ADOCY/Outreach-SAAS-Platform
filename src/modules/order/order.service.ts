import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, IsNull, Repository } from 'typeorm';
import { InventoryMovementType } from '../../common/enums/inventory-movement-type.enum';
import { OrderEventType } from '../../common/enums/order-event-type.enum';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentStatus } from '../../common/enums/payment-status.enum';
import { AuditService } from '../audit/audit.service';
import { BakeryService } from '../bakery/bakery.service';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Customer } from '../customer/entities/customer.entity';
import { Location } from '../location/entities/location.entity';
import { InventoryMovement } from '../menu/entities/inventory-movement.entity';
import { InventoryStock } from '../menu/entities/inventory-stock.entity';
import { ProductLocationAvailability } from '../menu/entities/product-location-availability.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { Product } from '../menu/entities/product.entity';
import { NotificationService } from '../notification/notification.service';
import { ObservabilityService } from '../observability/observability.service';
import { OutboxService } from '../outbox/outbox.service';
import { CancelOrderDto } from './dto/cancel-order.dto';
import {
  CreatePublicOrderDto,
  PublicOrderCustomerDto,
} from './dto/create-public-order.dto';
import { AddInternalOrderNoteDto } from './dto/add-internal-order-note.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListOrdersDto } from './dto/list-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderEvent } from './entities/order-event.entity';
import { OrderItem } from './entities/order-item.entity';
import { Order } from './entities/order.entity';
import { appendInternalOrderNote } from './order-notes.util';

interface PreparedOrderItem {
  productId: string;
  productVariantId: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  inventoryTracked: boolean;
  quantityBefore: number | null;
  quantityAfter: number | null;
  unitCost: number | null;
}

@Injectable()
export class OrderService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
    @InjectRepository(ProductLocationAvailability)
    private readonly productLocationRepository: Repository<ProductLocationAvailability>,
    @InjectRepository(InventoryStock)
    private readonly inventoryStockRepository: Repository<InventoryStock>,
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
    @InjectRepository(OrderEvent)
    private readonly orderEventRepository: Repository<OrderEvent>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly bakeryService: BakeryService,
    private readonly notificationService: NotificationService,
    private readonly auditService: AuditService,
    private readonly observabilityService: ObservabilityService,
    private readonly outboxService: OutboxService,
  ) {}

  async createPublicOrder(
    slug: string,
    dto: CreatePublicOrderDto,
    correlationId?: string,
  ): Promise<Order> {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);

    if (!bakery.settings?.allowOnlineOrders) {
      throw new BadRequestException(
        'Online ordering is disabled for this bakery',
      );
    }

    const customer = await this.upsertPublicCustomer(bakery.id, dto.customer);

    return this.createOrder(
      bakery.id,
      {
        customerId: customer?.id,
        items: dto.items,
        notes: dto.notes,
        deliveryType: dto.deliveryType,
        deliveryFee: dto.deliveryFee,
        discountAmount: dto.discountAmount,
      },
      {
        publicOrder: true,
        correlationId,
      },
    );
  }

  async createOrderWithCustomer(
    bakeryId: string,
    input: {
      customer?: PublicOrderCustomerDto | Record<string, unknown>;
      items: CreateOrderDto['items'];
      notes?: string;
      deliveryType: CreateOrderDto['deliveryType'];
      deliveryFee?: number;
      discountAmount?: number;
      locationId?: string;
    },
    options?: {
      publicOrder?: boolean;
      actorIdentityUserId?: string;
      correlationId?: string;
    },
  ): Promise<Order> {
    let customerId: string | undefined;

    if (input.customer && typeof input.customer === 'object') {
      const customerDto = input.customer as PublicOrderCustomerDto;
      const customer = await this.upsertPublicCustomer(bakeryId, customerDto);
      customerId = customer?.id;
    }

    return this.createOrder(
      bakeryId,
      {
        customerId,
        items: input.items,
        notes: input.notes,
        deliveryType: input.deliveryType,
        deliveryFee: input.deliveryFee,
        discountAmount: input.discountAmount,
        locationId: input.locationId,
      },
      {
        publicOrder: options?.publicOrder,
        actorIdentityUserId: options?.actorIdentityUserId,
        correlationId: options?.correlationId,
      },
    );
  }

  async createOrder(
    bakeryId: string,
    dto: CreateOrderDto,
    options?: {
      publicOrder?: boolean;
      actorIdentityUserId?: string;
      correlationId?: string;
    },
  ): Promise<Order> {
    try {
      const orderId = await this.dataSource.transaction(async (manager) => {
        const settingsRepository = manager.getRepository(BakerySettings);
        const customerRepository = manager.getRepository(Customer);
        const productRepository = manager.getRepository(Product);
        const variantRepository = manager.getRepository(ProductVariant);
        const locationRepository = manager.getRepository(Location);
        const productLocationRepository = manager.getRepository(
          ProductLocationAvailability,
        );
        const inventoryStockRepository = manager.getRepository(InventoryStock);
        const orderRepository = manager.getRepository(Order);
        const orderItemRepository = manager.getRepository(OrderItem);
        const orderEventRepository = manager.getRepository(OrderEvent);
        const inventoryMovementRepository =
          manager.getRepository(InventoryMovement);

        const settings = await settingsRepository.findOne({
          where: {
            bakeryId,
          },
        });

        if (!settings) {
          throw new NotFoundException('Bakery settings not found');
        }

        const location = await this.resolveLocation(
          locationRepository,
          bakeryId,
          dto.locationId,
        );

        let customer: Customer | null = null;

        if (dto.customerId) {
          customer = await customerRepository.findOne({
            where: {
              id: dto.customerId,
              bakeryId,
            },
          });

          if (!customer) {
            throw new NotFoundException('Customer not found');
          }
        }

        let subtotal = 0;
        const deliveryFee = this.roundAmount(dto.deliveryFee ?? 0);
        const discountAmount = this.roundAmount(dto.discountAmount ?? 0);

        const preparedItems: PreparedOrderItem[] = [];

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
            throw new BadRequestException(
              `Product ${item.productId} is not available for ordering`,
            );
          }

          if (options?.publicOrder && !product.isPublished) {
            throw new BadRequestException(
              `Product ${item.productId} is not published for storefront ordering`,
            );
          }

          const locationOverride = await productLocationRepository.findOne({
            where: {
              productId: product.id,
              locationId: location.id,
            },
          });

          if (locationOverride) {
            if (!locationOverride.isAvailable) {
              throw new BadRequestException(
                `Product ${item.productId} is not available at this location`,
              );
            }

            if (options?.publicOrder && !locationOverride.isPublished) {
              throw new BadRequestException(
                `Product ${item.productId} is not published for this location`,
              );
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

          let variant: ProductVariant | null = null;

          if (item.productVariantId) {
            variant =
              variants.find(
                (candidate) => candidate.id === item.productVariantId,
              ) ?? null;

            if (!variant) {
              throw new BadRequestException(
                `Variant ${item.productVariantId} is invalid for product ${product.id}`,
              );
            }
          } else if (variants.length > 0) {
            variant =
              variants.find((candidate) => candidate.isDefault) ?? variants[0];
          }

          if (variant) {
            if (!variant.isAvailable) {
              throw new BadRequestException(
                `Variant ${variant.name} is not available for ordering`,
              );
            }

            const variantStock = await inventoryStockRepository.findOne({
              where: {
                locationId: location.id,
                productId: product.id,
                productVariantId: variant.id,
              },
            });

            const trackInventory =
              variantStock?.trackInventory ?? variant.trackInventory;
            const availableQuantity =
              variantStock?.stockQuantity ?? variant.stockQuantity;

            if (trackInventory && availableQuantity < item.quantity) {
              throw new BadRequestException(
                `Insufficient stock for variant ${variant.name}`,
              );
            }

            const quantityBefore = trackInventory ? availableQuantity : null;

            if (trackInventory) {
              if (variantStock) {
                variantStock.stockQuantity -= item.quantity;
                await inventoryStockRepository.save(variantStock);
              } else {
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
              quantityAfter:
                quantityBefore === null ? null : quantityBefore - item.quantity,
              unitCost:
                variant.costPrice === null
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
              productVariantId: IsNull(),
            },
          });

          const trackInventory =
            productStock?.trackInventory ?? product.trackInventory;
          const availableQuantity =
            productStock?.stockQuantity ?? product.stockQuantity;

          if (trackInventory && availableQuantity < item.quantity) {
            throw new BadRequestException(
              `Insufficient stock for product ${product.name}`,
            );
          }

          const quantityBefore = trackInventory ? availableQuantity : null;

          if (trackInventory) {
            if (productStock) {
              productStock.stockQuantity -= item.quantity;
              await inventoryStockRepository.save(productStock);
            } else {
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
            quantityAfter:
              quantityBefore === null ? null : quantityBefore - item.quantity,
            unitCost:
              product.costPrice === null ? null : Number(product.costPrice),
          });
        }

        subtotal = this.roundAmount(subtotal);
        const taxRate = Number(settings.taxRate);
        const taxAmount = this.roundAmount((subtotal * taxRate) / 100);
        const totalAmount = this.roundAmount(
          subtotal + taxAmount + deliveryFee - discountAmount,
        );

        if (totalAmount < 0) {
          throw new BadRequestException('Order total cannot be negative');
        }

        const order = await orderRepository.save(
          orderRepository.create({
            bakeryId,
            customerId: customer?.id ?? null,
            locationId: location.id,
            orderNumber: this.generateOrderNumber(settings.orderPrefix),
            status: OrderStatus.PENDING,
            subtotal,
            taxAmount,
            deliveryFee,
            discountAmount,
            totalAmount,
            notes: dto.notes?.trim() ?? null,
            deliveryType: dto.deliveryType,
            paymentStatus: PaymentStatus.PENDING,
          }),
        );

        await orderItemRepository.save(
          preparedItems.map((item) =>
            orderItemRepository.create({
              ...item,
              orderId: order.id,
            }),
          ),
        );

        await orderEventRepository.save(
          orderEventRepository.create({
            orderId: order.id,
            type: OrderEventType.CREATED,
            actorIdentityUserId: options?.actorIdentityUserId ?? null,
            correlationId: options?.correlationId ?? null,
            metadata: {
              totalAmount: order.totalAmount,
              deliveryType: order.deliveryType,
            },
          }),
        );

        for (const item of preparedItems) {
          if (
            !item.inventoryTracked ||
            item.quantityBefore === null ||
            item.quantityAfter === null
          ) {
            continue;
          }

          await inventoryMovementRepository.save(
            inventoryMovementRepository.create({
              bakeryId,
              locationId: location.id,
              productId: item.productId,
              productVariantId: item.productVariantId,
              type: InventoryMovementType.SALE,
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
            }),
          );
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
    } catch (error) {
      this.observabilityService.recordOrderCreationFailure(
        options?.publicOrder ? 'storefront' : 'admin',
      );
      throw error;
    }
  }

  async listOrders(bakeryId: string, query: ListOrdersDto): Promise<Order[]> {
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

  async getOrderById(bakeryId: string, orderId: string): Promise<Order> {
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
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async updateOrderStatus(
    bakeryId: string,
    orderId: string,
    dto: UpdateOrderStatusDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<Order> {
    const order = await this.getOrderById(bakeryId, orderId);
    const previousStatus = order.status;

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cancelled orders cannot be updated');
    }

    if (
      order.status === OrderStatus.COMPLETED &&
      dto.status !== OrderStatus.COMPLETED
    ) {
      throw new BadRequestException('Completed orders cannot move backwards');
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

    await this.orderEventRepository.save(
      this.orderEventRepository.create({
        orderId: updatedOrder.id,
        type: OrderEventType.STATUS_UPDATED,
        actorIdentityUserId: actorIdentityUserId ?? null,
        correlationId: correlationId ?? null,
        metadata: {
          previousStatus,
          status: updatedOrder.status,
        },
      }),
    );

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

  async addInternalOrderNote(
    bakeryId: string,
    orderId: string,
    dto: AddInternalOrderNoteDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<Order> {
    const normalizedNote = dto.note.trim();

    if (!normalizedNote) {
      throw new BadRequestException('Internal note cannot be empty');
    }

    await this.dataSource.transaction(async (manager) => {
      const orderRepository = manager.getRepository(Order);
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
        throw new NotFoundException('Order not found');
      }

      order.notes = appendInternalOrderNote(
        order.notes,
        normalizedNote,
        actorIdentityUserId,
      );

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

  async cancelOrder(
    bakeryId: string,
    orderId: string,
    dto: CancelOrderDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<Order> {
    await this.dataSource.transaction(async (manager) => {
      const orderRepository = manager.getRepository(Order);
      const productRepository = manager.getRepository(Product);
      const variantRepository = manager.getRepository(ProductVariant);
      const inventoryStockRepository = manager.getRepository(InventoryStock);
      const inventoryMovementRepository =
        manager.getRepository(InventoryMovement);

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
        throw new NotFoundException('Order not found');
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException('Order is already cancelled');
      }

      if (order.status === OrderStatus.COMPLETED) {
        throw new BadRequestException('Completed orders cannot be cancelled');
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

          const trackInventory =
            variantStock?.trackInventory ?? variant?.trackInventory ?? false;

          if (trackInventory) {
            const quantityBefore =
              variantStock?.stockQuantity ?? variant?.stockQuantity ?? 0;
            const unitCostValue =
              variant?.costPrice === null || variant?.costPrice === undefined
                ? null
                : Number(variant.costPrice);
            if (variantStock) {
              variantStock.stockQuantity += item.quantity;
              await inventoryStockRepository.save(variantStock);
            } else if (variant) {
              variant.stockQuantity += item.quantity;
              await variantRepository.save(variant);
            }
            await inventoryMovementRepository.save(
              inventoryMovementRepository.create({
                bakeryId,
                locationId: order.locationId,
                productId: item.productId,
                productVariantId: item.productVariantId,
                type: InventoryMovementType.ORDER_CANCELLATION,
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
              }),
            );
          }
        } else {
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
              productVariantId: IsNull(),
            },
          });

          const trackInventory =
            productStock?.trackInventory ?? product?.trackInventory ?? false;

          if (trackInventory) {
            const quantityBefore =
              productStock?.stockQuantity ?? product?.stockQuantity ?? 0;
            if (productStock) {
              productStock.stockQuantity += item.quantity;
              await inventoryStockRepository.save(productStock);
            } else if (product) {
              product.stockQuantity += item.quantity;
              await productRepository.save(product);
            }
            await inventoryMovementRepository.save(
              inventoryMovementRepository.create({
                bakeryId,
                locationId: order.locationId,
                productId: item.productId,
                productVariantId: null,
                type: InventoryMovementType.ORDER_CANCELLATION,
                quantityChange: item.quantity,
                quantityBefore,
                quantityAfter: quantityBefore + item.quantity,
                unitCost:
                  product?.costPrice === null ||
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
              }),
            );
          }
        }
      }

      order.status = OrderStatus.CANCELLED;

      if (
        order.paymentStatus === PaymentStatus.PENDING ||
        order.paymentStatus === PaymentStatus.AUTHORIZED
      ) {
        order.paymentStatus = PaymentStatus.CANCELLED;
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

    await this.orderEventRepository.save(
      this.orderEventRepository.create({
        orderId: cancelledOrder.id,
        type: OrderEventType.CANCELLED,
        actorIdentityUserId: actorIdentityUserId ?? null,
        correlationId: correlationId ?? null,
        metadata: {
          reason: dto.reason ?? null,
        },
      }),
    );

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

  private generateOrderNumber(prefix: string): string {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = randomInt(100000, 999999);
    return `${prefix.toUpperCase()}-${date}-${suffix}`;
  }

  private async resolveLocation(
    locationRepository: Repository<Location>,
    bakeryId: string,
    locationId?: string,
  ): Promise<Location> {
    if (locationId) {
      const location = await locationRepository.findOne({
        where: {
          id: locationId,
          bakeryId,
          isActive: true,
        },
      });
      if (!location) {
        throw new NotFoundException('Location not found');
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
      throw new NotFoundException('Default location not found');
    }

    return location;
  }

  private roundAmount(value: number): number {
    return Number(value.toFixed(2));
  }

  private async upsertPublicCustomer(
    bakeryId: string,
    customerDto: PublicOrderCustomerDto,
  ): Promise<Customer> {
    const normalizedEmail = customerDto.email?.trim().toLowerCase() ?? null;
    const normalizedPhone = customerDto.phone?.trim() ?? null;

    let customer: Customer | null = null;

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
}
