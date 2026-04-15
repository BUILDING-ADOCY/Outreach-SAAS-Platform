import { NotificationMessage, NotificationProvider } from './notification-provider.interface';
export declare class ConsoleNotificationProvider implements NotificationProvider {
    private readonly logger;
    send(message: NotificationMessage): Promise<void>;
}
