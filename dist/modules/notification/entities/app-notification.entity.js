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
exports.AppNotification = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const notification_severity_enum_1 = require("../../../common/enums/notification-severity.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const location_entity_1 = require("../../location/entities/location.entity");
const notification_delivery_entity_1 = require("./notification-delivery.entity");
let AppNotification = class AppNotification {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, locationId: { required: true, type: () => String, nullable: true }, location: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, severity: { required: true, enum: require("../../../common/enums/notification-severity.enum").NotificationSeverity }, category: { required: true, type: () => String }, title: { required: true, type: () => String }, message: { required: true, type: () => String }, entityType: { required: true, type: () => String, nullable: true }, entityId: { required: true, type: () => String, nullable: true }, audienceRoles: { required: true, type: () => [String] }, targetUserId: { required: true, type: () => String, nullable: true }, isRead: { required: true, type: () => Boolean }, readAt: { required: true, type: () => Date, nullable: true }, acknowledgedAt: { required: true, type: () => Date, nullable: true }, acknowledgedBy: { required: true, type: () => String, nullable: true }, resolvedAt: { required: true, type: () => Date, nullable: true }, resolvedBy: { required: true, type: () => String, nullable: true }, metadata: { required: true, type: () => Object, nullable: true }, deliveries: { required: true, type: () => [require("./notification-delivery.entity").NotificationDelivery] }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.AppNotification = AppNotification;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], AppNotification.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], AppNotification.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], AppNotification.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'locationId' }),
    __metadata("design:type", Object)
], AppNotification.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: notification_severity_enum_1.NotificationSeverity,
        default: notification_severity_enum_1.NotificationSeverity.INFO,
    }),
    __metadata("design:type", String)
], AppNotification.prototype, "severity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80 }),
    __metadata("design:type", String)
], AppNotification.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 180 }),
    __metadata("design:type", String)
], AppNotification.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], AppNotification.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "entityType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "entityId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: '{}' }),
    __metadata("design:type", Array)
], AppNotification.prototype, "audienceRoles", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "targetUserId", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], AppNotification.prototype, "isRead", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "readAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "acknowledgedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "acknowledgedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "resolvedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "resolvedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], AppNotification.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => notification_delivery_entity_1.NotificationDelivery, (delivery) => delivery.notification),
    __metadata("design:type", Array)
], AppNotification.prototype, "deliveries", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], AppNotification.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], AppNotification.prototype, "updatedAt", void 0);
exports.AppNotification = AppNotification = __decorate([
    (0, typeorm_1.Entity)('notifications'),
    (0, typeorm_1.Index)(['bakeryId', 'createdAt']),
    (0, typeorm_1.Index)(['bakeryId', 'isRead', 'createdAt']),
    (0, typeorm_1.Index)(['bakeryId', 'severity', 'createdAt'])
], AppNotification);
