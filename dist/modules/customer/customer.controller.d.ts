import { CreateCustomerDto } from './dto/create-customer.dto';
import { SearchCustomersDto } from './dto/search-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerService } from './customer.service';
export declare class CustomerController {
    private readonly customerService;
    constructor(customerService: CustomerService);
    createCustomer(bakeryId: string, dto: CreateCustomerDto): Promise<{
        message: string;
        data: import("./entities/customer.entity").Customer;
    }>;
    listCustomers(bakeryId: string, query: SearchCustomersDto): Promise<{
        message: string;
        data: import("./entities/customer.entity").Customer[];
    }>;
    getCustomer(bakeryId: string, customerId: string): Promise<{
        message: string;
        data: import("./entities/customer.entity").Customer;
    }>;
    updateCustomer(bakeryId: string, customerId: string, dto: UpdateCustomerDto): Promise<{
        message: string;
        data: import("./entities/customer.entity").Customer;
    }>;
    removeCustomer(bakeryId: string, customerId: string): Promise<{
        message: string;
        data: null;
    }>;
    getCustomerOrderHistory(bakeryId: string, customerId: string): Promise<{
        message: string;
        data: import("../order/entities/order.entity").Order[];
    }>;
}
