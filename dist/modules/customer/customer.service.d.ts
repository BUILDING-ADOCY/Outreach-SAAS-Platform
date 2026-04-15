import { Repository } from 'typeorm';
import { Order } from '../order/entities/order.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { SearchCustomersDto } from './dto/search-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer } from './entities/customer.entity';
export declare class CustomerService {
    private readonly customerRepository;
    private readonly orderRepository;
    constructor(customerRepository: Repository<Customer>, orderRepository: Repository<Order>);
    createCustomer(bakeryId: string, dto: CreateCustomerDto): Promise<Customer>;
    listCustomers(bakeryId: string, query: SearchCustomersDto): Promise<Customer[]>;
    getCustomerById(bakeryId: string, customerId: string): Promise<Customer>;
    updateCustomer(bakeryId: string, customerId: string, dto: UpdateCustomerDto): Promise<Customer>;
    removeCustomer(bakeryId: string, customerId: string): Promise<void>;
    getCustomerOrderHistory(bakeryId: string, customerId: string): Promise<Order[]>;
}
