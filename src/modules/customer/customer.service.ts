import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../order/entities/order.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { SearchCustomersDto } from './dto/search-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer } from './entities/customer.entity';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  async createCustomer(
    bakeryId: string,
    dto: CreateCustomerDto,
  ): Promise<Customer> {
    return this.customerRepository.save(
      this.customerRepository.create({
        bakeryId,
        name: dto.name.trim(),
        email: dto.email?.trim().toLowerCase() ?? null,
        phone: dto.phone?.trim() ?? null,
        addressLine1: dto.addressLine1?.trim() ?? null,
        addressLine2: dto.addressLine2?.trim() ?? null,
        city: dto.city?.trim() ?? null,
        state: dto.state?.trim() ?? null,
        country: dto.country?.trim() ?? null,
        postalCode: dto.postalCode?.trim() ?? null,
        notes: dto.notes?.trim() ?? null,
      }),
    );
  }

  async listCustomers(
    bakeryId: string,
    query: SearchCustomersDto,
  ): Promise<Customer[]> {
    const qb = this.customerRepository
      .createQueryBuilder('customer')
      .where('customer.bakeryId = :bakeryId', { bakeryId })
      .andWhere('customer.deletedAt IS NULL');

    if (query.search) {
      qb.andWhere(
        "(LOWER(customer.name) LIKE :search OR LOWER(COALESCE(customer.email, '')) LIKE :search OR LOWER(COALESCE(customer.phone, '')) LIKE :search)",
        {
          search: `%${query.search.trim().toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('customer.createdAt', 'DESC');

    return qb.getMany();
  }

  async getCustomerById(
    bakeryId: string,
    customerId: string,
  ): Promise<Customer> {
    const customer = await this.customerRepository.findOne({
      where: {
        id: customerId,
        bakeryId,
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async updateCustomer(
    bakeryId: string,
    customerId: string,
    dto: UpdateCustomerDto,
  ): Promise<Customer> {
    const customer = await this.getCustomerById(bakeryId, customerId);

    if (dto.name !== undefined) {
      customer.name = dto.name.trim();
    }

    if (dto.email !== undefined) {
      customer.email = dto.email?.trim().toLowerCase() || null;
    }

    if (dto.phone !== undefined) {
      customer.phone = dto.phone.trim();
    }

    if (dto.addressLine1 !== undefined) {
      customer.addressLine1 = dto.addressLine1.trim();
    }

    if (dto.addressLine2 !== undefined) {
      customer.addressLine2 = dto.addressLine2.trim();
    }

    if (dto.city !== undefined) {
      customer.city = dto.city.trim();
    }

    if (dto.state !== undefined) {
      customer.state = dto.state.trim();
    }

    if (dto.country !== undefined) {
      customer.country = dto.country.trim();
    }

    if (dto.postalCode !== undefined) {
      customer.postalCode = dto.postalCode.trim();
    }

    if (dto.notes !== undefined) {
      customer.notes = dto.notes.trim();
    }

    return this.customerRepository.save(customer);
  }

  async removeCustomer(bakeryId: string, customerId: string): Promise<void> {
    await this.getCustomerById(bakeryId, customerId);
    await this.customerRepository.softDelete({
      id: customerId,
      bakeryId,
    });
  }

  async getCustomerOrderHistory(
    bakeryId: string,
    customerId: string,
  ): Promise<Order[]> {
    await this.getCustomerById(bakeryId, customerId);

    return this.orderRepository.find({
      where: {
        bakeryId,
        customerId,
      },
      relations: {
        items: true,
      },
      order: {
        placedAt: 'DESC',
      },
    });
  }
}
