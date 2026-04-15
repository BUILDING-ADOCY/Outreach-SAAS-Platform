import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { BakeryService } from '../bakery/bakery.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { CreateCartDto } from './dto/create-cart.dto';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';
import { CheckoutService } from './checkout.service';

@ApiTags('Public Storefront Carts')
@Controller('public/bakeries/:slug/carts')
export class PublicCartController {
  constructor(
    private readonly bakeryService: BakeryService,
    private readonly cartService: CartService,
    private readonly checkoutService: CheckoutService,
  ) {}

  @ApiCreatedResponse({ description: 'Public cart created successfully.' })
  @Post()
  async createCart(
    @Param('slug') slug: string,
    @Body() dto: CreateCartDto,
    @Req() request: { correlationId?: string },
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Public cart created successfully',
      data: await this.cartService.createCart(bakery.id, dto, {
        publicCart: true,
        correlationId: request.correlationId,
      }),
    };
  }

  @ApiOkResponse({ description: 'Public cart fetched successfully.' })
  @Get(':id')
  async getCart(@Param('slug') slug: string, @Param('id') cartId: string) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Public cart fetched successfully',
      data: await this.cartService.getCartById(bakery.id, cartId),
    };
  }

  @ApiOkResponse({ description: 'Public cart item added successfully.' })
  @Post(':id/items')
  async addItem(
    @Param('slug') slug: string,
    @Param('id') cartId: string,
    @Body() dto: AddCartItemDto,
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Public cart item added successfully',
      data: await this.cartService.addItem(bakery.id, cartId, dto, {
        publicCart: true,
      }),
    };
  }

  @ApiOkResponse({ description: 'Public cart item updated successfully.' })
  @Patch(':id/items/:itemId')
  async updateItem(
    @Param('slug') slug: string,
    @Param('id') cartId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Public cart item updated successfully',
      data: await this.cartService.updateItem(bakery.id, cartId, itemId, dto),
    };
  }

  @ApiOkResponse({ description: 'Public cart item removed successfully.' })
  @Patch(':id/items/:itemId/remove')
  async removeItem(
    @Param('slug') slug: string,
    @Param('id') cartId: string,
    @Param('itemId') itemId: string,
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Public cart item removed successfully',
      data: await this.cartService.removeItem(bakery.id, cartId, itemId),
    };
  }

  @ApiCreatedResponse({ description: 'Checkout session created successfully.' })
  @Post(':id/checkout')
  async createCheckout(
    @Param('slug') slug: string,
    @Param('id') cartId: string,
    @Body() dto: CreateCheckoutSessionDto,
    @Req() request: { correlationId?: string },
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    if (dto.cartId !== cartId) {
      dto.cartId = cartId;
    }

    return {
      message: 'Checkout session created successfully',
      data: await this.checkoutService.createCheckoutSession(bakery.id, dto, {
        publicCheckout: true,
        correlationId: request.correlationId,
      }),
    };
  }

  @ApiOkResponse({ description: 'Checkout session confirmed successfully.' })
  @Post(':id/checkout/:sessionId/confirm')
  async confirmCheckout(
    @Param('slug') slug: string,
    @Param('sessionId') sessionId: string,
    @Req() request: { correlationId?: string },
  ) {
    const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
    return {
      message: 'Checkout session confirmed successfully',
      data: await this.checkoutService.confirmCheckoutSession(
        bakery.id,
        sessionId,
        request.correlationId,
      ),
    };
  }
}
