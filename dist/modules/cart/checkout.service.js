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
exports.CheckoutService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const checkout_status_enum_1 = require("../../common/enums/checkout-status.enum");
const cart_status_enum_1 = require("../../common/enums/cart-status.enum");
const audit_service_1 = require("../audit/audit.service");
const cart_service_1 = require("./cart.service");
const cart_entity_1 = require("./entities/cart.entity");
const checkout_session_entity_1 = require("./entities/checkout-session.entity");
const order_service_1 = require("../order/order.service");
let CheckoutService = class CheckoutService {
    constructor(checkoutRepository, cartRepository, cartService, orderService, auditService) {
        this.checkoutRepository = checkoutRepository;
        this.cartRepository = cartRepository;
        this.cartService = cartService;
        this.orderService = orderService;
        this.auditService = auditService;
    }
    async createCheckoutSession(bakeryId, dto, options) {
        const cart = await this.cartService.getCartById(bakeryId, dto.cartId);
        if (cart.status !== cart_status_enum_1.CartStatus.ACTIVE) {
            throw new common_1.BadRequestException('Cart is not active');
        }
        if (!cart.items || cart.items.length === 0) {
            throw new common_1.BadRequestException('Cart is empty');
        }
        await this.cartRepository.update(cart.id, {
            deliveryFee: dto.deliveryFee ?? 0,
            discountAmount: dto.discountAmount ?? 0,
        });
        const refreshedCart = await this.cartService.refreshCartTotals(bakeryId, cart.id);
        const customerSnapshot = dto.customer
            ? { ...dto.customer }
            : null;
        const sessionEntity = this.checkoutRepository.create({
            bakeryId,
            cartId: refreshedCart.id,
            status: checkout_status_enum_1.CheckoutStatus.PENDING,
            currency: refreshedCart.currency,
            subtotal: refreshedCart.subtotal,
            taxAmount: refreshedCart.taxAmount,
            deliveryFee: refreshedCart.deliveryFee,
            discountAmount: refreshedCart.discountAmount,
            totalAmount: refreshedCart.totalAmount,
            customerSnapshot,
            deliveryType: dto.deliveryType,
            notes: dto.notes?.trim() ?? null,
            expiresAt: new Date(Date.now() + 1000 * 60 * 30),
        });
        const session = await this.checkoutRepository.save(sessionEntity);
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: null,
            action: 'checkout.session.created',
            entityType: 'checkout_session',
            entityId: session.id,
            correlationId: options?.correlationId ?? null,
            afterSnapshot: {
                cartId: session.cartId,
                totalAmount: session.totalAmount,
            },
        });
        return session;
    }
    async confirmCheckoutSession(bakeryId, sessionId, correlationId) {
        const session = await this.checkoutRepository.findOne({
            where: {
                id: sessionId,
                bakeryId,
            },
        });
        if (!session) {
            throw new common_1.NotFoundException('Checkout session not found');
        }
        if (session.status !== checkout_status_enum_1.CheckoutStatus.PENDING) {
            throw new common_1.BadRequestException('Checkout session is not pending');
        }
        if (session.expiresAt.getTime() < Date.now()) {
            session.status = checkout_status_enum_1.CheckoutStatus.EXPIRED;
            await this.checkoutRepository.save(session);
            throw new common_1.BadRequestException('Checkout session has expired');
        }
        const cart = await this.cartService.getCartById(bakeryId, session.cartId);
        if (cart.status !== cart_status_enum_1.CartStatus.ACTIVE) {
            throw new common_1.BadRequestException('Cart is not active');
        }
        const order = await this.orderService.createOrderWithCustomer(bakeryId, {
            customer: session.customerSnapshot ?? undefined,
            items: cart.items.map((item) => ({
                productId: item.productId,
                productVariantId: item.productVariantId ?? undefined,
                quantity: item.quantity,
            })),
            notes: session.notes ?? undefined,
            deliveryType: session.deliveryType,
            deliveryFee: Number(session.deliveryFee),
            discountAmount: Number(session.discountAmount),
            locationId: cart.locationId,
        }, {
            publicOrder: true,
            correlationId,
        });
        session.status = checkout_status_enum_1.CheckoutStatus.COMPLETED;
        session.orderId = order.id;
        await this.checkoutRepository.update(session.id, {
            status: session.status,
            orderId: session.orderId,
        });
        await this.cartRepository.update(cart.id, {
            status: cart_status_enum_1.CartStatus.CONVERTED,
        });
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: null,
            action: 'checkout.session.confirmed',
            entityType: 'checkout_session',
            entityId: session.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
                orderId: order.id,
                cartId: cart.id,
            },
        });
        return order;
    }
};
exports.CheckoutService = CheckoutService;
exports.CheckoutService = CheckoutService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(checkout_session_entity_1.CheckoutSession)),
    __param(1, (0, typeorm_1.InjectRepository)(cart_entity_1.Cart)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        cart_service_1.CartService,
        order_service_1.OrderService,
        audit_service_1.AuditService])
], CheckoutService);
