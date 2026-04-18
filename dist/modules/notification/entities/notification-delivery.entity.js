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
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationDelivery = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const notification_channel_enum_1 = require("../../../common/enums/notification-channel.enum");
const notification_delivery_status_enum_1 = require("../../../common/enums/notification-delivery-status.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const app_notification_entity_1 = require("./app-notification.entity");
let NotificationDelivery = class NotificationDelivery {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, notificationId: { required: true, type: () => String }, notification: { required: true, type: () => require("./app-notification.entity").AppNotification }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, channel: { required: true, enum: require("../../../common/enums/notification-channel.enum").NotificationChannel }, recipient: { required: true, type: () => String, nullable: true }, status: { required: true, enum: require("../../../common/enums/notification-delivery-status.enum").NotificationDeliveryStatus }, errorMessage: { required: true, type: () => String, nullable: true }, deliveredAt: { required: true, type: () => Date, nullable: true }, metadata: { required: true, type: () => Object, nullable: true }, createdAt: { required: true, type: () => Date } };
    }
};
exports.NotificationDelivery = NotificationDelivery;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "notificationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => app_notification_entity_1.AppNotification, (notification) => notification.deliveries, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'notificationId' }),
    __metadata("design:type", app_notification_entity_1.AppNotification)
], NotificationDelivery.prototype, "notification", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], NotificationDelivery.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: notification_channel_enum_1.NotificationChannel,
    }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "channel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "recipient", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: notification_delivery_status_enum_1.NotificationDeliveryStatus,
        default: notification_delivery_status_enum_1.NotificationDeliveryStatus.PENDING,
    }),
    __metadata("design:type", String)
], NotificationDelivery.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "deliveredAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], NotificationDelivery.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], NotificationDelivery.prototype, "createdAt", void 0);
exports.NotificationDelivery = NotificationDelivery = __decorate([
    (0, typeorm_1.Entity)('notification_deliveries'),
    (0, typeorm_1.Index)(['bakeryId', 'channel', 'createdAt']),
    (0, typeorm_1.Index)(['notificationId', 'channel'])
], NotificationDelivery);
