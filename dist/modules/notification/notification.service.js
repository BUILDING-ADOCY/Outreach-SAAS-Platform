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
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const queue_service_1 = require("../../infrastructure/queue/queue.service");
const queue_constants_1 = require("../../infrastructure/queue/queue.constants");
const notification_channel_enum_1 = require("../../common/enums/notification-channel.enum");
const notification_delivery_status_enum_1 = require("../../common/enums/notification-delivery-status.enum");
const notification_provider_interface_1 = require("./providers/notification-provider.interface");
const bakery_welcome_template_1 = require("./templates/bakery-welcome.template");
const order_confirmation_template_1 = require("./templates/order-confirmation.template");
const order_status_update_template_1 = require("./templates/order-status-update.template");
const app_notification_entity_1 = require("./entities/app-notification.entity");
const notification_delivery_entity_1 = require("./entities/notification-delivery.entity");
let NotificationService = class NotificationService {
    constructor(queueService, appNotificationRepository, notificationDeliveryRepository, notificationProvider) {
        this.queueService = queueService;
        this.appNotificationRepository = appNotificationRepository;
        this.notificationDeliveryRepository = notificationDeliveryRepository;
        this.notificationProvider = notificationProvider;
    }
    async sendBakeryWelcomeEmail(params) {
        const template = (0, bakery_welcome_template_1.renderBakeryWelcomeTemplate)(params);
        await this.enqueueEmail({
            to: params.to,
            ...template,
        });
        return true;
    }
    async sendOrderConfirmationEmail(params) {
        if (!params.to) {
            return false;
        }
        const template = (0, order_confirmation_template_1.renderOrderConfirmationTemplate)({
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
    async sendOrderStatusUpdateEmail(params) {
        if (!params.to) {
            return false;
        }
        const template = (0, order_status_update_template_1.renderOrderStatusUpdateTemplate)({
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
    async listNotifications(input) {
        const qb = this.appNotificationRepository
            .createQueryBuilder('notification')
            .where('notification.bakeryId = :bakeryId', {
            bakeryId: input.bakeryId,
        })
            .andWhere(new typeorm_2.Brackets((builder) => {
            builder
                .where('notification.targetUserId IS NULL')
                .orWhere('notification.targetUserId = :userId', {
                userId: input.userId,
            });
        }))
            .andWhere(new typeorm_2.Brackets((builder) => {
            builder.where(`cardinality(notification."audienceRoles") = 0`);
            if (input.roles.length > 0) {
                builder.orWhere(`notification."audienceRoles" && :roles`, {
                    roles: input.roles,
                });
            }
        }));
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
    async markRead(bakeryId, notificationId) {
        const notification = await this.getNotificationOrFail(bakeryId, notificationId);
        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
            await this.appNotificationRepository.save(notification);
        }
        return notification;
    }
    async acknowledgeNotification(bakeryId, notificationId, acknowledgedBy) {
        const notification = await this.getNotificationOrFail(bakeryId, notificationId);
        notification.acknowledgedAt = new Date();
        notification.acknowledgedBy = acknowledgedBy;
        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
        }
        return this.appNotificationRepository.save(notification);
    }
    async resolveNotification(bakeryId, notificationId, resolvedBy) {
        const notification = await this.getNotificationOrFail(bakeryId, notificationId);
        notification.resolvedAt = new Date();
        notification.resolvedBy = resolvedBy;
        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
        }
        return this.appNotificationRepository.save(notification);
    }
    async createOperationalNotification(input) {
        const existing = await this.appNotificationRepository
            .createQueryBuilder('notification')
            .where('notification.bakeryId = :bakeryId', {
            bakeryId: input.bakeryId,
        })
            .andWhere('notification.category = :category', {
            category: input.category,
        })
            .andWhere(`COALESCE(notification."entityType", '') = :entityType`, {
            entityType: input.entityType ?? '',
        })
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
        const notification = await this.appNotificationRepository.save(this.appNotificationRepository.create({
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
        }));
        await this.notificationDeliveryRepository.save(this.notificationDeliveryRepository.create({
            notificationId: notification.id,
            bakeryId: input.bakeryId,
            channel: notification_channel_enum_1.NotificationChannel.IN_APP,
            recipient: input.targetUserId ?? null,
            status: notification_delivery_status_enum_1.NotificationDeliveryStatus.SENT,
            deliveredAt: new Date(),
            metadata: {
                category: input.category,
            },
        }));
        if (input.emailRecipients?.length) {
            for (const recipient of input.emailRecipients) {
                const delivery = await this.notificationDeliveryRepository.save(this.notificationDeliveryRepository.create({
                    notificationId: notification.id,
                    bakeryId: input.bakeryId,
                    channel: notification_channel_enum_1.NotificationChannel.EMAIL,
                    recipient,
                    status: notification_delivery_status_enum_1.NotificationDeliveryStatus.PENDING,
                    metadata: {
                        category: input.category,
                    },
                }));
                await this.enqueueEmail({
                    to: recipient,
                    subject: input.title,
                    text: input.message,
                    html: `<p>${escapeHtml(input.message)}</p>`,
                }, delivery.id);
            }
        }
        return notification;
    }
    async deliver(message, deliveryId) {
        try {
            await this.notificationProvider.send(message);
            if (deliveryId) {
                await this.notificationDeliveryRepository.update({ id: deliveryId }, {
                    status: notification_delivery_status_enum_1.NotificationDeliveryStatus.SENT,
                    deliveredAt: new Date(),
                    errorMessage: null,
                });
            }
        }
        catch (error) {
            if (deliveryId) {
                await this.notificationDeliveryRepository.update({ id: deliveryId }, {
                    status: notification_delivery_status_enum_1.NotificationDeliveryStatus.FAILED,
                    errorMessage: error instanceof Error ? error.message : 'Notification delivery failed',
                });
            }
            throw error;
        }
    }
    async enqueueEmail(message, deliveryId) {
        await this.queueService.enqueue(queue_constants_1.APP_QUEUE_NAMES.NOTIFICATIONS, 'notification.send', {
            deliveryId,
            message,
        });
    }
    async getNotificationOrFail(bakeryId, notificationId) {
        const notification = await this.appNotificationRepository.findOne({
            where: {
                id: notificationId,
                bakeryId,
            },
        });
        if (!notification) {
            throw new common_1.NotFoundException('Notification not found');
        }
        return notification;
    }
};
exports.NotificationService = NotificationService;
exports.NotificationService = NotificationService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(app_notification_entity_1.AppNotification)),
    __param(2, (0, typeorm_1.InjectRepository)(notification_delivery_entity_1.NotificationDelivery)),
    __param(3, (0, common_1.Inject)(notification_provider_interface_1.NOTIFICATION_PROVIDER)),
    __metadata("design:paramtypes", [queue_service_1.AppQueueService,
        typeorm_2.Repository,
        typeorm_2.Repository, Object])
], NotificationService);
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
