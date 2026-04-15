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
exports.CartService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const crypto_1 = require("crypto");
const typeorm_2 = require("typeorm");
const cart_status_enum_1 = require("../../common/enums/cart-status.enum");
const audit_service_1 = require("../audit/audit.service");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const customer_entity_1 = require("../customer/entities/customer.entity");
const location_entity_1 = require("../location/entities/location.entity");
const product_location_availability_entity_1 = require("../menu/entities/product-location-availability.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const cart_entity_1 = require("./entities/cart.entity");
const cart_item_entity_1 = require("./entities/cart-item.entity");
let CartService = class CartService {
    constructor(cartRepository, cartItemRepository, productRepository, productVariantRepository, productLocationRepository, locationRepository, customerRepository, bakerySettingsRepository, auditService) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.productLocationRepository = productLocationRepository;
        this.locationRepository = locationRepository;
        this.customerRepository = customerRepository;
        this.bakerySettingsRepository = bakerySettingsRepository;
        this.auditService = auditService;
    }
    async createCart(bakeryId, dto, options) {
        const location = await this.resolveLocation(bakeryId, dto.locationId);
        const settings = await this.getSettings(bakeryId);
        let customerId = null;
        if (dto.customerId) {
            const customer = await this.customerRepository.findOne({
                where: {
                    id: dto.customerId,
                    bakeryId,
                },
            });
            if (!customer) {
                throw new common_1.NotFoundException('Customer not found');
            }
            customerId = customer.id;
        }
        const cart = await this.cartRepository.save(this.cartRepository.create({
            bakeryId,
            locationId: location.id,
            customerId,
            cartToken: (0, crypto_1.randomUUID)(),
            status: cart_status_enum_1.CartStatus.ACTIVE,
            currency: settings.currency,
            subtotal: 0,
            taxAmount: 0,
            deliveryFee: 0,
            discountAmount: 0,
            totalAmount: 0,
            expiresAt: new Date(Date.now() + 1000 * 60 * 60),
        }));
        await this.auditService.record({
            bakeryId,
            actorIdentityUserId: options?.actorIdentityUserId ?? null,
            action: 'cart.created',
            entityType: 'cart',
            entityId: cart.id,
            correlationId: options?.correlationId ?? null,
            afterSnapshot: {
                locationId: cart.locationId,
                publicCart: options?.publicCart ?? false,
            },
        });
        return this.getCartById(bakeryId, cart.id);
    }
    async getCartById(bakeryId, cartId) {
        const cart = await this.cartRepository.findOne({
            where: {
                id: cartId,
                bakeryId,
            },
            relations: {
                items: true,
            },
        });
        if (!cart) {
            throw new common_1.NotFoundException('Cart not found');
        }
        return cart;
    }
    async addItem(bakeryId, cartId, dto, options) {
        const cart = await this.getCartById(bakeryId, cartId);
        if (cart.status !== cart_status_enum_1.CartStatus.ACTIVE) {
            throw new common_1.BadRequestException('Cart is not active');
        }
        const { product, variant } = await this.resolveProduct(bakeryId, cart.locationId, dto.productId, dto.productVariantId ?? null, options?.publicCart ?? false);
        const unitPrice = this.roundAmount(Number(variant?.price ?? product.price));
        const lineTotal = this.roundAmount(unitPrice * dto.quantity);
        const existing = await this.cartItemRepository.findOne({
            where: {
                cartId: cart.id,
                productId: product.id,
                productVariantId: variant?.id ?? (0, typeorm_2.IsNull)(),
            },
        });
        if (existing) {
            existing.quantity += dto.quantity;
            existing.unitPrice = unitPrice;
            existing.lineTotal = this.roundAmount(existing.quantity * unitPrice);
            await this.cartItemRepository.save(existing);
        }
        else {
            await this.cartItemRepository.save(this.cartItemRepository.create({
                cartId: cart.id,
                productId: product.id,
                productVariantId: variant?.id ?? null,
                productNameSnapshot: product.name,
                variantNameSnapshot: variant?.name ?? null,
                unitPrice,
                quantity: dto.quantity,
                lineTotal,
            }));
        }
        await this.recalculateCart(cart);
        return this.getCartById(bakeryId, cart.id);
    }
    async updateItem(bakeryId, cartId, itemId, dto) {
        const cart = await this.getCartById(bakeryId, cartId);
        const item = await this.cartItemRepository.findOne({
            where: {
                id: itemId,
                cartId: cart.id,
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('Cart item not found');
        }
        item.quantity = dto.quantity;
        item.lineTotal = this.roundAmount(Number(item.unitPrice) * item.quantity);
        await this.cartItemRepository.save(item);
        await this.recalculateCart(cart);
        return this.getCartById(bakeryId, cart.id);
    }
    async removeItem(bakeryId, cartId, itemId) {
        const cart = await this.getCartById(bakeryId, cartId);
        await this.cartItemRepository.delete({
            id: itemId,
            cartId: cart.id,
        });
        await this.recalculateCart(cart);
        return this.getCartById(bakeryId, cart.id);
    }
    async updateLocation(bakeryId, cartId, locationId) {
        const cart = await this.getCartById(bakeryId, cartId);
        const location = await this.resolveLocation(bakeryId, locationId);
        await this.cartRepository.update(cart.id, {
            locationId: location.id,
        });
        await this.recalculateCart(cart);
        return this.getCartById(bakeryId, cart.id);
    }
    async refreshCartTotals(bakeryId, cartId) {
        const cart = await this.getCartById(bakeryId, cartId);
        await this.recalculateCart(cart);
        return this.getCartById(bakeryId, cart.id);
    }
    async recalculateCart(cart) {
        const settings = await this.getSettings(cart.bakeryId);
        const items = await this.cartItemRepository.find({
            where: {
                cartId: cart.id,
            },
        });
        const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal), 0);
        const taxAmount = this.roundAmount(subtotal * (settings.taxRate / 100));
        const totalAmount = this.roundAmount(subtotal +
            taxAmount +
            Number(cart.deliveryFee) -
            Number(cart.discountAmount));
        cart.subtotal = subtotal;
        cart.taxAmount = taxAmount;
        cart.totalAmount = totalAmount;
        cart.currency = settings.currency;
        await this.cartRepository.update(cart.id, {
            subtotal,
            taxAmount,
            totalAmount,
            currency: settings.currency,
        });
    }
    async resolveLocation(bakeryId, locationId) {
        if (locationId) {
            const location = await this.locationRepository.findOne({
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
        const location = await this.locationRepository.findOne({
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
    async resolveProduct(bakeryId, locationId, productId, productVariantId, publicCart) {
        const product = await this.productRepository.findOne({
            where: {
                id: productId,
                bakeryId,
            },
        });
        if (!product || !product.isAvailable) {
            throw new common_1.BadRequestException('Product is not available');
        }
        if (publicCart && !product.isPublished) {
            throw new common_1.BadRequestException('Product is not published');
        }
        const override = await this.productLocationRepository.findOne({
            where: {
                productId: product.id,
                locationId,
            },
        });
        if (override) {
            if (!override.isAvailable) {
                throw new common_1.BadRequestException('Product is not available at location');
            }
            if (publicCart && !override.isPublished) {
                throw new common_1.BadRequestException('Product is not published at location');
            }
        }
        let variant = null;
        if (productVariantId) {
            variant = await this.productVariantRepository.findOne({
                where: {
                    id: productVariantId,
                    productId: product.id,
                },
            });
            if (!variant) {
                throw new common_1.BadRequestException('Product variant is not valid');
            }
        }
        return { product, variant };
    }
    async getSettings(bakeryId) {
        const settings = await this.bakerySettingsRepository.findOne({
            where: {
                bakeryId,
            },
        });
        if (!settings) {
            throw new common_1.NotFoundException('Bakery settings not found');
        }
        return settings;
    }
    roundAmount(value) {
        return Math.round(value * 100) / 100;
    }
};
exports.CartService = CartService;
exports.CartService = CartService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(cart_entity_1.Cart)),
    __param(1, (0, typeorm_1.InjectRepository)(cart_item_entity_1.CartItem)),
    __param(2, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(3, (0, typeorm_1.InjectRepository)(product_variant_entity_1.ProductVariant)),
    __param(4, (0, typeorm_1.InjectRepository)(product_location_availability_entity_1.ProductLocationAvailability)),
    __param(5, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __param(6, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(7, (0, typeorm_1.InjectRepository)(bakery_settings_entity_1.BakerySettings)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        audit_service_1.AuditService])
], CartService);
