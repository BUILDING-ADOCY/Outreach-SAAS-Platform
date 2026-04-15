import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartService } from './cart.service';

@ApiTags('Carts')
@Controller('carts')
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @ApiCreatedResponse({ description: 'Cart created successfully.' })
  @Post()
  async createCart(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreateCartDto,
    @CurrentUser('identityUserId') actorIdentityUserId: string | undefined,
    @Req() request: { correlationId?: string },
  ) {
    return {
      message: 'Cart created successfully',
      data: await this.cartService.createCart(bakeryId, dto, {
        actorIdentityUserId,
        correlationId: request.correlationId,
      }),
    };
  }

  @ApiOkResponse({ description: 'Cart fetched successfully.' })
  @Get(':id')
  async getCart(
    @CurrentBakery() bakeryId: string,
    @Param('id') cartId: string,
  ) {
    return {
      message: 'Cart fetched successfully',
      data: await this.cartService.getCartById(bakeryId, cartId),
    };
  }

  @ApiOkResponse({ description: 'Cart item added successfully.' })
  @Post(':id/items')
  async addItem(
    @CurrentBakery() bakeryId: string,
    @Param('id') cartId: string,
    @Body() dto: AddCartItemDto,
  ) {
    return {
      message: 'Cart item added successfully',
      data: await this.cartService.addItem(bakeryId, cartId, dto),
    };
  }

  @ApiOkResponse({ description: 'Cart item updated successfully.' })
  @Patch(':id/items/:itemId')
  async updateItem(
    @CurrentBakery() bakeryId: string,
    @Param('id') cartId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return {
      message: 'Cart item updated successfully',
      data: await this.cartService.updateItem(bakeryId, cartId, itemId, dto),
    };
  }

  @ApiOkResponse({ description: 'Cart item removed successfully.' })
  @Patch(':id/items/:itemId/remove')
  async removeItem(
    @CurrentBakery() bakeryId: string,
    @Param('id') cartId: string,
    @Param('itemId') itemId: string,
  ) {
    return {
      message: 'Cart item removed successfully',
      data: await this.cartService.removeItem(bakeryId, cartId, itemId),
    };
  }
}
