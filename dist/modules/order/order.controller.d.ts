import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListOrdersDto } from './dto/list-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderService } from './order.service';
export declare class OrderController {
    private readonly orderService;
    constructor(orderService: OrderService);
    createOrder(bakeryId: string, dto: CreateOrderDto): Promise<{
        message: string;
        data: import("./entities/order.entity").Order;
    }>;
    listOrders(bakeryId: string, query: ListOrdersDto): Promise<{
        message: string;
        data: import("./entities/order.entity").Order[];
    }>;
    getOrder(bakeryId: string, orderId: string): Promise<{
        message: string;
        data: import("./entities/order.entity").Order;
    }>;
    updateOrderStatus(bakeryId: string, orderId: string, dto: UpdateOrderStatusDto): Promise<{
        message: string;
        data: import("./entities/order.entity").Order;
    }>;
    cancelOrder(bakeryId: string, orderId: string, dto: CancelOrderDto): Promise<{
        message: string;
        data: import("./entities/order.entity").Order;
    }>;
}
