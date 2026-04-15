import { NotificationProvider } from './providers/notification-provider.interface';
export declare class NotificationService {
    private readonly notificationProvider;
    constructor(notificationProvider: NotificationProvider);
    sendBakeryWelcomeEmail(params: {
        to: string;
        ownerName: string;
        bakeryName: string;
    }): Promise<boolean>;
    sendOrderConfirmationEmail(params: {
        to?: string | null;
        customerName: string;
        orderNumber: string;
        totalAmount: number;
        currency: string;
    }): Promise<boolean>;
    sendOrderStatusUpdateEmail(params: {
        to?: string | null;
        customerName: string;
        orderNumber: string;
        status: string;
    }): Promise<boolean>;
}
