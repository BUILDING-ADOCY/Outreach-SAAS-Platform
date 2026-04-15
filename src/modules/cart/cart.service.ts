import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { CartStatus } from '../../common/enums/cart-status.enum';
import { AuditService } from '../audit/audit.service';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Customer } from '../customer/entities/customer.entity';
import { Location } from '../location/entities/location.entity';
import { ProductLocationAvailability } from '../menu/entities/product-location-availability.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { Product } from '../menu/entities/product.entity';
import { CreateCartDto } from './dto/create-cart.dto';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
    @InjectRepository(ProductLocationAvailability)
    private readonly productLocationRepository: Repository<ProductLocationAvailability>,
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    private readonly auditService: AuditService,
  ) {}

  async createCart(
    bakeryId: string,
    dto: CreateCartDto,
    options?: {
      publicCart?: boolean;
      actorIdentityUserId?: string;
      correlationId?: string;
    },
  ): Promise<Cart> {
    const location = await this.resolveLocation(bakeryId, dto.locationId);
    const settings = await this.getSettings(bakeryId);
    let customerId: string | null = null;

    if (dto.customerId) {
      const customer = await this.customerRepository.findOne({
        where: {
          id: dto.customerId,
          bakeryId,
        },
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
      customerId = customer.id;
    }

    const cart = await this.cartRepository.save(
      this.cartRepository.create({
        bakeryId,
        locationId: location.id,
        customerId,
        cartToken: randomUUID(),
        status: CartStatus.ACTIVE,
        currency: settings.currency,
        subtotal: 0,
        taxAmount: 0,
        deliveryFee: 0,
        discountAmount: 0,
        totalAmount: 0,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60),
      }),
    );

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

  async getCartById(bakeryId: string, cartId: string): Promise<Cart> {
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
      throw new NotFoundException('Cart not found');
    }

    return cart;
  }

  async addItem(
    bakeryId: string,
    cartId: string,
    dto: AddCartItemDto,
    options?: { publicCart?: boolean },
  ): Promise<Cart> {
    const cart = await this.getCartById(bakeryId, cartId);

    if (cart.status !== CartStatus.ACTIVE) {
      throw new BadRequestException('Cart is not active');
    }

    const { product, variant } = await this.resolveProduct(
      bakeryId,
      cart.locationId,
      dto.productId,
      dto.productVariantId ?? null,
      options?.publicCart ?? false,
    );

    const unitPrice = this.roundAmount(Number(variant?.price ?? product.price));
    const lineTotal = this.roundAmount(unitPrice * dto.quantity);
    const existing = await this.cartItemRepository.findOne({
      where: {
        cartId: cart.id,
        productId: product.id,
        productVariantId: variant?.id ?? IsNull(),
      },
    });

    if (existing) {
      existing.quantity += dto.quantity;
      existing.unitPrice = unitPrice;
      existing.lineTotal = this.roundAmount(existing.quantity * unitPrice);
      await this.cartItemRepository.save(existing);
    } else {
      await this.cartItemRepository.save(
        this.cartItemRepository.create({
          cartId: cart.id,
          productId: product.id,
          productVariantId: variant?.id ?? null,
          productNameSnapshot: product.name,
          variantNameSnapshot: variant?.name ?? null,
          unitPrice,
          quantity: dto.quantity,
          lineTotal,
        }),
      );
    }

    await this.recalculateCart(cart);
    return this.getCartById(bakeryId, cart.id);
  }

  async updateItem(
    bakeryId: string,
    cartId: string,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<Cart> {
    const cart = await this.getCartById(bakeryId, cartId);
    const item = await this.cartItemRepository.findOne({
      where: {
        id: itemId,
        cartId: cart.id,
      },
    });

    if (!item) {
      throw new NotFoundException('Cart item not found');
    }

    item.quantity = dto.quantity;
    item.lineTotal = this.roundAmount(Number(item.unitPrice) * item.quantity);
    await this.cartItemRepository.save(item);
    await this.recalculateCart(cart);

    return this.getCartById(bakeryId, cart.id);
  }

  async removeItem(
    bakeryId: string,
    cartId: string,
    itemId: string,
  ): Promise<Cart> {
    const cart = await this.getCartById(bakeryId, cartId);
    await this.cartItemRepository.delete({
      id: itemId,
      cartId: cart.id,
    });
    await this.recalculateCart(cart);

    return this.getCartById(bakeryId, cart.id);
  }

  async updateLocation(
    bakeryId: string,
    cartId: string,
    locationId: string,
  ): Promise<Cart> {
    const cart = await this.getCartById(bakeryId, cartId);
    const location = await this.resolveLocation(bakeryId, locationId);
    await this.cartRepository.update(cart.id, {
      locationId: location.id,
    });
    await this.recalculateCart(cart);
    return this.getCartById(bakeryId, cart.id);
  }

  async refreshCartTotals(bakeryId: string, cartId: string): Promise<Cart> {
    const cart = await this.getCartById(bakeryId, cartId);
    await this.recalculateCart(cart);
    return this.getCartById(bakeryId, cart.id);
  }

  private async recalculateCart(cart: Cart): Promise<void> {
    const settings = await this.getSettings(cart.bakeryId);
    const items = await this.cartItemRepository.find({
      where: {
        cartId: cart.id,
      },
    });
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.lineTotal),
      0,
    );
    const taxAmount = this.roundAmount(subtotal * (settings.taxRate / 100));
    const totalAmount = this.roundAmount(
      subtotal +
        taxAmount +
        Number(cart.deliveryFee) -
        Number(cart.discountAmount),
    );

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

  private async resolveLocation(
    bakeryId: string,
    locationId?: string,
  ): Promise<Location> {
    if (locationId) {
      const location = await this.locationRepository.findOne({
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

    const location = await this.locationRepository.findOne({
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

  private async resolveProduct(
    bakeryId: string,
    locationId: string,
    productId: string,
    productVariantId: string | null,
    publicCart: boolean,
  ): Promise<{ product: Product; variant: ProductVariant | null }> {
    const product = await this.productRepository.findOne({
      where: {
        id: productId,
        bakeryId,
      },
    });

    if (!product || !product.isAvailable) {
      throw new BadRequestException('Product is not available');
    }

    if (publicCart && !product.isPublished) {
      throw new BadRequestException('Product is not published');
    }

    const override = await this.productLocationRepository.findOne({
      where: {
        productId: product.id,
        locationId,
      },
    });

    if (override) {
      if (!override.isAvailable) {
        throw new BadRequestException('Product is not available at location');
      }
      if (publicCart && !override.isPublished) {
        throw new BadRequestException('Product is not published at location');
      }
    }

    let variant: ProductVariant | null = null;

    if (productVariantId) {
      variant = await this.productVariantRepository.findOne({
        where: {
          id: productVariantId,
          productId: product.id,
        },
      });

      if (!variant) {
        throw new BadRequestException('Product variant is not valid');
      }
    }

    return { product, variant };
  }

  private async getSettings(bakeryId: string): Promise<BakerySettings> {
    const settings = await this.bakerySettingsRepository.findOne({
      where: {
        bakeryId,
      },
    });
    if (!settings) {
      throw new NotFoundException('Bakery settings not found');
    }
    return settings;
  }

  private roundAmount(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
