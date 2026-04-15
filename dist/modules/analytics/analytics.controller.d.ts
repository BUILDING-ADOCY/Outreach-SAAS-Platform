import { AnalyticsRangeDto } from './dto/analytics-range.dto';
import { AnalyticsService } from './analytics.service';
export declare class AnalyticsController {
    private readonly analyticsService;
    constructor(analyticsService: AnalyticsService);
    getOverview(bakeryId: string, query: AnalyticsRangeDto): Promise<{
        message: string;
        data: {};
    }>;
    getTopProducts(bakeryId: string, query: AnalyticsRangeDto): Promise<{
        message: string;
        data: {};
    }>;
    getOrdersByStatus(bakeryId: string, query: AnalyticsRangeDto): Promise<{
        message: string;
        data: {};
    }>;
    getSalesByDateRange(bakeryId: string, query: AnalyticsRangeDto): Promise<{
        message: string;
        data: {};
    }>;
}
