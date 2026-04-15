import { Inject, Injectable } from '@nestjs/common';
import { AppQueueService } from '../../infrastructure/queue/queue.service';
import { APP_QUEUE_NAMES } from '../../infrastructure/queue/queue.constants';
import {
  NOTIFICATION_PROVIDER,
  NotificationMessage,
  NotificationProvider,
} from './providers/notification-provider.interface';
import { renderBakeryWelcomeTemplate } from './templates/bakery-welcome.template';
import { renderOrderConfirmationTemplate } from './templates/order-confirmation.template';
import { renderOrderStatusUpdateTemplate } from './templates/order-status-update.template';

@Injectable()
export class NotificationService {
  constructor(
    private readonly queueService: AppQueueService,
    @Inject(NOTIFICATION_PROVIDER)
    private readonly notificationProvider: NotificationProvider,
  ) {}

  async sendBakeryWelcomeEmail(params: {
    to: string;
    ownerName: string;
    bakeryName: string;
  }): Promise<boolean> {
    const template = renderBakeryWelcomeTemplate(params);
    await this.enqueue({
      to: params.to,
      ...template,
    });
    return true;
  }

  async sendOrderConfirmationEmail(params: {
    to?: string | null;
    customerName: string;
    orderNumber: string;
    totalAmount: number;
    currency: string;
  }): Promise<boolean> {
    if (!params.to) {
      return false;
    }

    const template = renderOrderConfirmationTemplate({
      customerName: params.customerName,
      orderNumber: params.orderNumber,
      totalAmount: params.totalAmount,
      currency: params.currency,
    });

    await this.enqueue({
      to: params.to,
      ...template,
    });

    return true;
  }

  async sendOrderStatusUpdateEmail(params: {
    to?: string | null;
    customerName: string;
    orderNumber: string;
    status: string;
  }): Promise<boolean> {
    if (!params.to) {
      return false;
    }

    const template = renderOrderStatusUpdateTemplate({
      customerName: params.customerName,
      orderNumber: params.orderNumber,
      status: params.status,
    });

    await this.enqueue({
      to: params.to,
      ...template,
    });

    return true;
  }

  async deliver(message: NotificationMessage): Promise<void> {
    await this.notificationProvider.send(message);
  }

  private async enqueue(message: NotificationMessage): Promise<void> {
    await this.queueService.enqueue(
      APP_QUEUE_NAMES.NOTIFICATIONS,
      'notification.send',
      {
        message,
      },
    );
  }
}
