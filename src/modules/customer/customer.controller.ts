import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentBakery } from '../../common/decorators/current-bakery.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakeryGuard } from '../../common/guards/bakery.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { SearchCustomersDto } from './dto/search-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerService } from './customer.service';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BakeryGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF)
@Controller('customers')
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @ApiOperation({
    summary: 'Create a customer',
  })
  @ApiBody({ type: CreateCustomerDto })
  @ApiCreatedResponse({ description: 'Customer created successfully.' })
  @Post()
  async createCustomer(
    @CurrentBakery() bakeryId: string,
    @Body() dto: CreateCustomerDto,
  ) {
    return {
      message: 'Customer created successfully',
      data: await this.customerService.createCustomer(bakeryId, dto),
    };
  }

  @ApiOperation({
    summary: 'List customers for the current bakery',
  })
  @Get()
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search customers by name, email, or phone.',
  })
  @ApiOkResponse({ description: 'Customers fetched successfully.' })
  async listCustomers(
    @CurrentBakery() bakeryId: string,
    @Query() query: SearchCustomersDto,
  ) {
    return {
      message: 'Customers fetched successfully',
      data: await this.customerService.listCustomers(bakeryId, query),
    };
  }

  @ApiOperation({
    summary: 'Get a customer by id',
  })
  @Get(':id')
  @ApiParam({
    name: 'id',
    description: 'Customer id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Customer fetched successfully.' })
  async getCustomer(
    @CurrentBakery() bakeryId: string,
    @Param('id') customerId: string,
  ) {
    return {
      message: 'Customer fetched successfully',
      data: await this.customerService.getCustomerById(bakeryId, customerId),
    };
  }

  @ApiOperation({
    summary: 'Update a customer',
  })
  @Patch(':id')
  @ApiParam({
    name: 'id',
    description: 'Customer id',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateCustomerDto })
  @ApiOkResponse({ description: 'Customer updated successfully.' })
  async updateCustomer(
    @CurrentBakery() bakeryId: string,
    @Param('id') customerId: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return {
      message: 'Customer updated successfully',
      data: await this.customerService.updateCustomer(
        bakeryId,
        customerId,
        dto,
      ),
    };
  }

  @ApiOperation({
    summary: 'Delete a customer',
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    description: 'Customer id',
    format: 'uuid',
  })
  @ApiOkResponse({ description: 'Customer deleted successfully.' })
  async removeCustomer(
    @CurrentBakery() bakeryId: string,
    @Param('id') customerId: string,
  ) {
    await this.customerService.removeCustomer(bakeryId, customerId);
    return {
      message: 'Customer deleted successfully',
      data: null,
    };
  }

  @ApiOperation({
    summary: 'Get customer order history',
  })
  @Get(':id/orders')
  @ApiParam({
    name: 'id',
    description: 'Customer id',
    format: 'uuid',
  })
  @ApiOkResponse({
    description: 'Customer order history fetched successfully.',
  })
  async getCustomerOrderHistory(
    @CurrentBakery() bakeryId: string,
    @Param('id') customerId: string,
  ) {
    return {
      message: 'Customer order history fetched successfully',
      data: await this.customerService.getCustomerOrderHistory(
        bakeryId,
        customerId,
      ),
    };
  }
}
