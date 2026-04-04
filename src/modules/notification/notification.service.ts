import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_PROVIDER,
  NotificationProvider,
} from './providers/notification-provider.interface';
import { renderBakeryWelcomeTemplate } from './templates/bakery-welcome.template';
import { renderOrderConfirmationTemplate } from './templates/order-confirmation.template';
import { renderOrderStatusUpdateTemplate } from './templates/order-status-update.template';

@Injectable()
export class NotificationService {
  constructor(
    @Inject(NOTIFICATION_PROVIDER)
    private readonly notificationProvider: NotificationProvider,
  ) {}

  async sendBakeryWelcomeEmail(params: {
    to: string;
    ownerName: string;
    bakeryName: string;
  }): Promise<boolean> {
    const template = renderBakeryWelcomeTemplate(params);
    await this.notificationProvider.send({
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

    await this.notificationProvider.send({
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

    await this.notificationProvider.send({
      to: params.to,
      ...template,
    });

    return true;
  }
}
