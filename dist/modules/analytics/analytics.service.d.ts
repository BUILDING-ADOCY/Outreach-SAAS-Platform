import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { AnalyticsRangeDto } from './dto/analytics-range.dto';
import { OrderItem } from '../order/entities/order-item.entity';
import { Order } from '../order/entities/order.entity';
interface DateRange {
    from: Date;
    to: Date;
}
export declare class AnalyticsService {
    private readonly orderRepository;
    private readonly orderItemRepository;
    private readonly redisClient;
    constructor(orderRepository: Repository<Order>, orderItemRepository: Repository<OrderItem>, redisClient: Redis);
    getOverview(bakeryId: string, query: AnalyticsRangeDto): Promise<{}>;
    getTopProducts(bakeryId: string, query: AnalyticsRangeDto): Promise<{}>;
    getOrdersByStatus(bakeryId: string, query: AnalyticsRangeDto | DateRange): Promise<{}>;
    getSalesByDateRange(bakeryId: string, query: AnalyticsRangeDto): Promise<{}>;
    private getAggregateMetrics;
    private applyOrderAnalyticsScope;
    private resolveDateRange;
    private buildCacheKey;
    private isDateRange;
    private getCached;
    private setCached;
}
export {};
