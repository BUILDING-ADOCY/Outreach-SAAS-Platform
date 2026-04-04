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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const ioredis_1 = __importDefault(require("ioredis"));
const typeorm_2 = require("typeorm");
const order_status_enum_1 = require("../../common/enums/order-status.enum");
const redis_config_1 = require("../../config/redis.config");
const order_item_entity_1 = require("../order/entities/order-item.entity");
const order_entity_1 = require("../order/entities/order.entity");
let AnalyticsService = class AnalyticsService {
    constructor(orderRepository, orderItemRepository, redisClient) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.redisClient = redisClient;
    }
    async getOverview(bakeryId, query) {
        const range = this.resolveDateRange(query);
        const cacheKey = this.buildCacheKey('overview', bakeryId, range, query.limit);
        const cached = await this.getCached(cacheKey);
        if (cached) {
            return cached;
        }
        const [aggregate, topProducts, ordersByStatus, salesByDate] = await Promise.all([
            this.getAggregateMetrics(bakeryId, range),
            this.getTopProducts(bakeryId, query),
            this.getOrdersByStatus(bakeryId, range),
            this.getSalesByDateRange(bakeryId, query),
        ]);
        const overview = {
            totalSales: aggregate.totalSales,
            totalOrders: aggregate.totalOrders,
            averageOrderValue: aggregate.totalOrders > 0
                ? Number((aggregate.totalSales / aggregate.totalOrders).toFixed(2))
                : 0,
            topProducts,
            ordersByStatus,
            salesByDate,
        };
        await this.setCached(cacheKey, overview);
        return overview;
    }
    async getTopProducts(bakeryId, query) {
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
            cancelledStatus: order_status_enum_1.OrderStatus.CANCELLED,
        })
            .andWhere('order.placedAt BETWEEN :from AND :to', {
            from: range.from.toISOString(),
            to: range.to.toISOString(),
        })
            .groupBy('item.productId')
            .addGroupBy('item.productNameSnapshot')
            .orderBy('revenue', 'DESC')
            .limit(limit)
            .getRawMany();
        const result = rows.map((row) => ({
            productId: row.productId,
            productName: row.productName,
            quantitySold: Number(row.quantitySold),
            revenue: Number(row.revenue),
        }));
        await this.setCached(cacheKey, result);
        return result;
    }
    async getOrdersByStatus(bakeryId, query) {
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
            .getRawMany();
        const result = rows.map((row) => ({
            status: row.status,
            count: Number(row.count),
        }));
        await this.setCached(cacheKey, result);
        return result;
    }
    async getSalesByDateRange(bakeryId, query) {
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
            cancelledStatus: order_status_enum_1.OrderStatus.CANCELLED,
        })
            .andWhere('order.placedAt BETWEEN :from AND :to', {
            from: range.from.toISOString(),
            to: range.to.toISOString(),
        })
            .groupBy(`TO_CHAR(order.placedAt, 'YYYY-MM-DD')`)
            .orderBy('date', 'ASC')
            .getRawMany();
        const result = rows.map((row) => ({
            date: row.date,
            orderCount: Number(row.orderCount),
            sales: Number(row.sales),
        }));
        await this.setCached(cacheKey, result);
        return result;
    }
    async getAggregateMetrics(bakeryId, range) {
        const row = await this.applyOrderAnalyticsScope(this.orderRepository
            .createQueryBuilder('order')
            .select('COALESCE(SUM(order.totalAmount), 0)', 'totalSales')
            .addSelect('COUNT(order.id)', 'totalOrders'), bakeryId, range).getRawOne();
        return {
            totalSales: Number(row?.totalSales ?? 0),
            totalOrders: Number(row?.totalOrders ?? 0),
        };
    }
    applyOrderAnalyticsScope(qb, bakeryId, range) {
        return qb
            .where('order.bakeryId = :bakeryId', { bakeryId })
            .andWhere('order.deletedAt IS NULL')
            .andWhere('order.status != :cancelledStatus', {
            cancelledStatus: order_status_enum_1.OrderStatus.CANCELLED,
        })
            .andWhere('order.placedAt BETWEEN :from AND :to', {
            from: range.from.toISOString(),
            to: range.to.toISOString(),
        });
    }
    resolveDateRange(query) {
        const to = query.dateTo ? new Date(query.dateTo) : new Date();
        const from = query.dateFrom
            ? new Date(query.dateFrom)
            : new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
        return {
            from,
            to,
        };
    }
    buildCacheKey(segment, bakeryId, range, limit) {
        return [
            'analytics',
            segment,
            bakeryId,
            range.from.toISOString(),
            range.to.toISOString(),
            limit ?? 'default',
        ].join(':');
    }
    isDateRange(value) {
        return value instanceof Object && 'from' in value && 'to' in value;
    }
    async getCached(key) {
        try {
            const payload = await this.redisClient.get(key);
            return payload ? JSON.parse(payload) : null;
        }
        catch {
            return null;
        }
    }
    async setCached(key, value) {
        try {
            await this.redisClient.set(key, JSON.stringify(value), 'EX', 300);
        }
        catch {
            return;
        }
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(order_entity_1.Order)),
    __param(1, (0, typeorm_1.InjectRepository)(order_item_entity_1.OrderItem)),
    __param(2, (0, common_1.Inject)(redis_config_1.REDIS_CLIENT)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        ioredis_1.default])
], AnalyticsService);
