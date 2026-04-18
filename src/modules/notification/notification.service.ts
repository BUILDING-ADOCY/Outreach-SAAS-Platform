import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { AppQueueService } from '../../infrastructure/queue/queue.service';
import { APP_QUEUE_NAMES } from '../../infrastructure/queue/queue.constants';
import { NotificationChannel } from '../../common/enums/notification-channel.enum';
import { NotificationDeliveryStatus } from '../../common/enums/notification-delivery-status.enum';
import { NotificationSeverity } from '../../common/enums/notification-severity.enum';
import {
  NOTIFICATION_PROVIDER,
  NotificationMessage,
  NotificationProvider,
} from './providers/notification-provider.interface';
import { renderBakeryWelcomeTemplate } from './templates/bakery-welcome.template';
import { renderOrderConfirmationTemplate } from './templates/order-confirmation.template';
import { renderOrderStatusUpdateTemplate } from './templates/order-status-update.template';
import { AppNotification } from './entities/app-notification.entity';
import { NotificationDelivery } from './entities/notification-delivery.entity';

@Injectable()
export class NotificationService {
  constructor(
    private readonly queueService: AppQueueService,
    @InjectRepository(AppNotification)
    private readonly appNotificationRepository: Repository<AppNotification>,
    @InjectRepository(NotificationDelivery)
    private readonly notificationDeliveryRepository: Repository<NotificationDelivery>,
    @Inject(NOTIFICATION_PROVIDER)
    private readonly notificationProvider: NotificationProvider,
  ) {}

  async sendBakeryWelcomeEmail(params: {
    to: string;
    ownerName: string;
    bakeryName: string;
  }): Promise<boolean> {
    const template = renderBakeryWelcomeTemplate(params);
    await this.enqueueEmail({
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

    await this.enqueueEmail({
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

    await this.enqueueEmail({
      to: params.to,
      ...template,
    });

    return true;
  }

  async listNotifications(input: {
    bakeryId: string;
    userId: string;
    roles: string[];
    severity?: NotificationSeverity;
    unreadOnly?: boolean;
    limit?: number;
  }) {
    const qb = this.appNotificationRepository
      .createQueryBuilder('notification')
      .where('notification.bakeryId = :bakeryId', {
        bakeryId: input.bakeryId,
      })
      .andWhere(
        new Brackets((builder) => {
          builder
            .where('notification.targetUserId IS NULL')
            .orWhere('notification.targetUserId = :userId', {
              userId: input.userId,
            });
        }),
      )
      .andWhere(
        new Brackets((builder) => {
          builder.where(`cardinality(notification."audienceRoles") = 0`);

          if (input.roles.length > 0) {
            builder.orWhere(`notification."audienceRoles" && :roles`, {
              roles: input.roles,
            });
          }
        }),
      );

    if (input.severity) {
      qb.andWhere('notification.severity = :severity', {
        severity: input.severity,
      });
    }

    if (input.unreadOnly) {
      qb.andWhere('notification.isRead = false');
    }

    const [items, unreadCount] = await Promise.all([
      qb.clone()
        .orderBy('notification.createdAt', 'DESC')
        .take(input.limit ?? 50)
        .getMany(),
      qb.clone()
        .andWhere('notification.isRead = false')
        .getCount(),
    ]);

    return {
      items,
      unreadCount,
    };
  }

  async markRead(
    bakeryId: string,
    notificationId: string,
  ): Promise<AppNotification> {
    const notification = await this.getNotificationOrFail(bakeryId, notificationId);

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await this.appNotificationRepository.save(notification);
    }

    return notification;
  }

  async acknowledgeNotification(
    bakeryId: string,
    notificationId: string,
    acknowledgedBy: string,
  ): Promise<AppNotification> {
    const notification = await this.getNotificationOrFail(bakeryId, notificationId);
    notification.acknowledgedAt = new Date();
    notification.acknowledgedBy = acknowledgedBy;

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
    }

    return this.appNotificationRepository.save(notification);
  }

  async resolveNotification(
    bakeryId: string,
    notificationId: string,
    resolvedBy: string,
  ): Promise<AppNotification> {
    const notification = await this.getNotificationOrFail(bakeryId, notificationId);
    notification.resolvedAt = new Date();
    notification.resolvedBy = resolvedBy;

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
    }

    return this.appNotificationRepository.save(notification);
  }

  async createOperationalNotification(input: {
    bakeryId: string;
    locationId?: string | null;
    severity: NotificationSeverity;
    category: string;
    title: string;
    message: string;
    entityType?: string | null;
    entityId?: string | null;
    audienceRoles?: string[];
    targetUserId?: string | null;
    metadata?: Record<string, unknown> | null;
    emailRecipients?: string[];
  }): Promise<AppNotification> {
    const existing = await this.appNotificationRepository
      .createQueryBuilder('notification')
      .where('notification.bakeryId = :bakeryId', {
        bakeryId: input.bakeryId,
      })
      .andWhere('notification.category = :category', {
        category: input.category,
      })
      .andWhere(
        `COALESCE(notification."entityType", '') = :entityType`,
        {
          entityType: input.entityType ?? '',
        },
      )
      .andWhere(`COALESCE(notification."entityId", '') = :entityId`, {
        entityId: input.entityId ?? '',
      })
      .andWhere(`COALESCE(notification."locationId"::text, '') = :locationId`, {
        locationId: input.locationId ?? '',
      })
      .andWhere('notification.resolvedAt IS NULL')
      .andWhere(`notification.createdAt > now() - interval '6 hours'`)
      .orderBy('notification.createdAt', 'DESC')
      .getOne();

    if (existing) {
      return existing;
    }

    const notification = await this.appNotificationRepository.save(
      this.appNotificationRepository.create({
        bakeryId: input.bakeryId,
        locationId: input.locationId ?? null,
        severity: input.severity,
        category: input.category,
        title: input.title,
        message: input.message,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        audienceRoles: input.audienceRoles ?? [],
        targetUserId: input.targetUserId ?? null,
        metadata: input.metadata ?? null,
      }),
    );

    await this.notificationDeliveryRepository.save(
      this.notificationDeliveryRepository.create({
        notificationId: notification.id,
        bakeryId: input.bakeryId,
        channel: NotificationChannel.IN_APP,
        recipient: input.targetUserId ?? null,
        status: NotificationDeliveryStatus.SENT,
        deliveredAt: new Date(),
        metadata: {
          category: input.category,
        },
      }),
    );

    if (input.emailRecipients?.length) {
      for (const recipient of input.emailRecipients) {
        const delivery = await this.notificationDeliveryRepository.save(
          this.notificationDeliveryRepository.create({
            notificationId: notification.id,
            bakeryId: input.bakeryId,
            channel: NotificationChannel.EMAIL,
            recipient,
            status: NotificationDeliveryStatus.PENDING,
            metadata: {
              category: input.category,
            },
          }),
        );

        await this.enqueueEmail(
          {
            to: recipient,
            subject: input.title,
            text: input.message,
            html: `<p>${escapeHtml(input.message)}</p>`,
          },
          delivery.id,
        );
      }
    }

    return notification;
  }

  async deliver(
    message: NotificationMessage,
    deliveryId?: string,
  ): Promise<void> {
    try {
      await this.notificationProvider.send(message);

      if (deliveryId) {
        await this.notificationDeliveryRepository.update(
          { id: deliveryId },
          {
            status: NotificationDeliveryStatus.SENT,
            deliveredAt: new Date(),
            errorMessage: null,
          },
        );
      }
    } catch (error) {
      if (deliveryId) {
        await this.notificationDeliveryRepository.update(
          { id: deliveryId },
          {
            status: NotificationDeliveryStatus.FAILED,
            errorMessage:
              error instanceof Error ? error.message : 'Notification delivery failed',
          },
        );
      }

      throw error;
    }
  }

  private async enqueueEmail(
    message: NotificationMessage,
    deliveryId?: string,
  ): Promise<void> {
    await this.queueService.enqueue(
      APP_QUEUE_NAMES.NOTIFICATIONS,
      'notification.send',
      {
        deliveryId,
        message,
      },
    );
  }

  private async getNotificationOrFail(
    bakeryId: string,
    notificationId: string,
  ): Promise<AppNotification> {
    const notification = await this.appNotificationRepository.findOne({
      where: {
        id: notificationId,
        bakeryId,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    return notification;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
