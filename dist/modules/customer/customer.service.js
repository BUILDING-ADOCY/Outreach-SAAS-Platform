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
exports.CustomerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const order_entity_1 = require("../order/entities/order.entity");
const customer_entity_1 = require("./entities/customer.entity");
let CustomerService = class CustomerService {
    constructor(customerRepository, orderRepository) {
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
    }
    async createCustomer(bakeryId, dto) {
        return this.customerRepository.save(this.customerRepository.create({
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
        }));
    }
    async listCustomers(bakeryId, query) {
        const qb = this.customerRepository
            .createQueryBuilder('customer')
            .where('customer.bakeryId = :bakeryId', { bakeryId })
            .andWhere('customer.deletedAt IS NULL');
        if (query.search) {
            qb.andWhere("(LOWER(customer.name) LIKE :search OR LOWER(COALESCE(customer.email, '')) LIKE :search OR LOWER(COALESCE(customer.phone, '')) LIKE :search)", {
                search: `%${query.search.trim().toLowerCase()}%`,
            });
        }
        qb.orderBy('customer.createdAt', 'DESC');
        return qb.getMany();
    }
    async getCustomerById(bakeryId, customerId) {
        const customer = await this.customerRepository.findOne({
            where: {
                id: customerId,
                bakeryId,
            },
        });
        if (!customer) {
            throw new common_1.NotFoundException('Customer not found');
        }
        return customer;
    }
    async updateCustomer(bakeryId, customerId, dto) {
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
    async removeCustomer(bakeryId, customerId) {
        await this.getCustomerById(bakeryId, customerId);
        await this.customerRepository.softDelete({
            id: customerId,
            bakeryId,
        });
    }
    async getCustomerOrderHistory(bakeryId, customerId) {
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
};
exports.CustomerService = CustomerService;
exports.CustomerService = CustomerService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(customer_entity_1.Customer)),
    __param(1, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], CustomerService);
