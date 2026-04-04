import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Redis from 'ioredis';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { REDIS_CLIENT } from '../../config/redis.config';
import { AnalyticsRangeDto } from './dto/analytics-range.dto';
import { OrderItem } from '../order/entities/order-item.entity';
import { Order } from '../order/entities/order.entity';

interface DateRange {
  from: Date;
  to: Date;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @Inject(REDIS_CLIENT)
    private readonly redisClient: Redis,
  ) {}

  async getOverview(bakeryId: string, query: AnalyticsRangeDto) {
    const range = this.resolveDateRange(query);
    const cacheKey = this.buildCacheKey(
      'overview',
      bakeryId,
      range,
      query.limit,
    );
    const cached = await this.getCached(cacheKey);

    if (cached) {
      return cached;
    }

    const [aggregate, topProducts, ordersByStatus, salesByDate] =
      await Promise.all([
        this.getAggregateMetrics(bakeryId, range),
        this.getTopProducts(bakeryId, query),
        this.getOrdersByStatus(bakeryId, range),
        this.getSalesByDateRange(bakeryId, query),
      ]);

    const overview = {
      totalSales: aggregate.totalSales,
      totalOrders: aggregate.totalOrders,
      averageOrderValue:
        aggregate.totalOrders > 0
          ? Number((aggregate.totalSales / aggregate.totalOrders).toFixed(2))
          : 0,
      topProducts,
      ordersByStatus,
      salesByDate,
    };

    await this.setCached(cacheKey, overview);
    return overview;
  }

  async getTopProducts(bakeryId: string, query: AnalyticsRangeDto) {
    const range = this.resolveDateRange(query);
    const limit = query.limit ?? 5;
    const cacheKey = this.buildCacheKey('top-products', bakeryId, range, limit);
    const cached = await this.getCached(cacheKey);

    if (cached) {
      return cached;
    }

    const rows = await this.orderItemRepository
      .createQueryBuilder('item')
      .innerJoin('item.order', 'order')
      .select('item.productId', 'productId')
      .addSelect('item.productNameSnapshot', 'productName')
      .addSelect('SUM(item.quantity)', 'quantitySold')
      .addSelect('COALESCE(SUM(item.lineTotal), 0)', 'revenue')
      .where('order.bakeryId = :bakeryId', { bakeryId })
      .andWhere('order.deletedAt IS NULL')
      .andWhere('order.status != :cancelledStatus', {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .andWhere('order.placedAt BETWEEN :from AND :to', {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      })
      .groupBy('item.productId')
      .addGroupBy('item.productNameSnapshot')
      .orderBy('revenue', 'DESC')
      .limit(limit)
      .getRawMany<{
        productId: string;
        productName: string;
        quantitySold: string;
        revenue: string;
      }>();

    const result = rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      quantitySold: Number(row.quantitySold),
      revenue: Number(row.revenue),
    }));

    await this.setCached(cacheKey, result);
    return result;
  }

  async getOrdersByStatus(
    bakeryId: string,
    query: AnalyticsRangeDto | DateRange,
  ) {
    const range = this.isDateRange(query)
      ? query
      : this.resolveDateRange(query);
    const cacheKey = this.buildCacheKey('orders-by-status', bakeryId, range);
    const cached = await this.getCached(cacheKey);

    if (cached) {
      return cached;
    }

    const rows = await this.orderRepository
      .createQueryBuilder('order')
      .select('order.status', 'status')
      .addSelect('COUNT(order.id)', 'count')
      .where('order.bakeryId = :bakeryId', { bakeryId })
      .andWhere('order.deletedAt IS NULL')
      .andWhere('order.placedAt BETWEEN :from AND :to', {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      })
      .groupBy('order.status')
      .orderBy('order.status', 'ASC')
      .getRawMany<{ status: string; count: string }>();

    const result = rows.map((row) => ({
      status: row.status,
      count: Number(row.count),
    }));

    await this.setCached(cacheKey, result);
    return result;
  }

  async getSalesByDateRange(bakeryId: string, query: AnalyticsRangeDto) {
    const range = this.resolveDateRange(query);
    const cacheKey = this.buildCacheKey('sales-by-date', bakeryId, range);
    const cached = await this.getCached(cacheKey);

    if (cached) {
      return cached;
    }

    const rows = await this.orderRepository
      .createQueryBuilder('order')
      .select(`TO_CHAR(order.placedAt, 'YYYY-MM-DD')`, 'date')
      .addSelect('COUNT(order.id)', 'orderCount')
      .addSelect('COALESCE(SUM(order.totalAmount), 0)', 'sales')
      .where('order.bakeryId = :bakeryId', { bakeryId })
      .andWhere('order.deletedAt IS NULL')
      .andWhere('order.status != :cancelledStatus', {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .andWhere('order.placedAt BETWEEN :from AND :to', {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      })
      .groupBy(`TO_CHAR(order.placedAt, 'YYYY-MM-DD')`)
      .orderBy('date', 'ASC')
      .getRawMany<{ date: string; orderCount: string; sales: string }>();

    const result = rows.map((row) => ({
      date: row.date,
      orderCount: Number(row.orderCount),
      sales: Number(row.sales),
    }));

    await this.setCached(cacheKey, result);
    return result;
  }

  private async getAggregateMetrics(bakeryId: string, range: DateRange) {
    const row = await this.applyOrderAnalyticsScope(
      this.orderRepository
        .createQueryBuilder('order')
        .select('COALESCE(SUM(order.totalAmount), 0)', 'totalSales')
        .addSelect('COUNT(order.id)', 'totalOrders'),
      bakeryId,
      range,
    ).getRawOne<{ totalSales: string; totalOrders: string }>();

    return {
      totalSales: Number(row?.totalSales ?? 0),
      totalOrders: Number(row?.totalOrders ?? 0),
    };
  }

  private applyOrderAnalyticsScope(
    qb: SelectQueryBuilder<Order>,
    bakeryId: string,
    range: DateRange,
  ): SelectQueryBuilder<Order> {
    return qb
      .where('order.bakeryId = :bakeryId', { bakeryId })
      .andWhere('order.deletedAt IS NULL')
      .andWhere('order.status != :cancelledStatus', {
        cancelledStatus: OrderStatus.CANCELLED,
      })
      .andWhere('order.placedAt BETWEEN :from AND :to', {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      });
  }

  private resolveDateRange(query: AnalyticsRangeDto): DateRange {
    const to = query.dateTo ? new Date(query.dateTo) : new Date();
    const from = query.dateFrom
      ? new Date(query.dateFrom)
      : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);

    return {
      from,
      to,
    };
  }

  private buildCacheKey(
    segment: string,
    bakeryId: string,
    range: DateRange,
    limit?: number,
  ): string {
    return [
      'analytics',
      segment,
      bakeryId,
      range.from.toISOString(),
      range.to.toISOString(),
      limit ?? 'default',
    ].join(':');
  }

  private isDateRange(
    value: AnalyticsRangeDto | DateRange,
  ): value is DateRange {
    return value instanceof Object && 'from' in value && 'to' in value;
  }

  private async getCached<T>(key: string): Promise<T | null> {
    try {
      const payload = await this.redisClient.get(key);
      return payload ? (JSON.parse(payload) as T) : null;
    } catch {
      return null;
    }
  }

  private async setCached(key: string, value: unknown): Promise<void> {
    try {
      await this.redisClient.set(key, JSON.stringify(value), 'EX', 300);
    } catch {
      return;
    }
  }
}
