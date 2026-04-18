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
exports.InventoryPropagationService = void 0;
const common_1 = require("@nestjs/common");
const notification_severity_enum_1 = require("../../../common/enums/notification-severity.enum");
const user_role_enum_1 = require("../../../common/enums/user-role.enum");
const notification_service_1 = require("../../notification/notification.service");
const outbox_service_1 = require("../../outbox/outbox.service");
let InventoryPropagationService = class InventoryPropagationService {
    constructor(notificationService, outboxService) {
        this.notificationService = notificationService;
        this.outboxService = outboxService;
    }
    async emitUploadCommitted(upload, changedItems) {
        await this.outboxService.recordEvent({
            bakeryId: upload.bakeryId,
            eventName: 'inventory.upload.committed',
            payload: {
                uploadId: upload.id,
                uploadType: upload.uploadType,
                committedRows: upload.committedRows,
            },
        });
        for (const item of changedItems) {
            await this.outboxService.recordEvent({
                bakeryId: upload.bakeryId,
                eventName: 'inventory.stock.changed',
                payload: {
                    uploadId: upload.id,
                    locationId: item.locationId,
                    movementId: item.movementId,
                    movementType: item.movementType,
                    productId: item.productId,
                    productVariantId: item.productVariantId,
                    quantityBefore: item.quantityBefore,
                    quantityAfter: item.quantityAfter,
                    quantityChange: item.quantityChange,
                    threshold: item.threshold,
                    reorderPoint: item.reorderPoint,
                    reorderQuantity: item.reorderQuantity,
                },
            });
            if (item.quantityAfter <= 0) {
                await this.notificationService.createOperationalNotification({
                    bakeryId: upload.bakeryId,
                    locationId: item.locationId,
                    severity: notification_severity_enum_1.NotificationSeverity.CRITICAL,
                    category: 'out_of_stock',
                    title: 'Item is out of stock',
                    message: 'A committed inventory transaction pushed stock to zero or below.',
                    entityType: item.productVariantId ? 'product_variant' : 'product',
                    entityId: item.productVariantId ?? item.productId,
                    audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF],
                    metadata: {
                        uploadId: upload.id,
                        movementId: item.movementId,
                        quantityAfter: item.quantityAfter,
                    },
                });
                continue;
            }
            if (item.threshold > 0 && item.quantityAfter <= item.threshold) {
                await this.notificationService.createOperationalNotification({
                    bakeryId: upload.bakeryId,
                    locationId: item.locationId,
                    severity: notification_severity_enum_1.NotificationSeverity.WARNING,
                    category: 'low_stock',
                    title: 'Low stock threshold reached',
                    message: 'Current stock is below the configured branch threshold.',
                    entityType: item.productVariantId ? 'product_variant' : 'product',
                    entityId: item.productVariantId ?? item.productId,
                    audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF],
                    metadata: {
                        uploadId: upload.id,
                        movementId: item.movementId,
                        quantityAfter: item.quantityAfter,
                        threshold: item.threshold,
                    },
                });
            }
            if (item.reorderPoint > 0 &&
                item.quantityAfter <= item.reorderPoint &&
                item.reorderQuantity > 0) {
                await this.notificationService.createOperationalNotification({
                    bakeryId: upload.bakeryId,
                    locationId: item.locationId,
                    severity: notification_severity_enum_1.NotificationSeverity.INFO,
                    category: 'reorder_recommendation',
                    title: 'Reorder recommendation generated',
                    message: `Current stock is at or below the reorder point. Recommended quantity: ${item.reorderQuantity}.`,
                    entityType: item.productVariantId ? 'product_variant' : 'product',
                    entityId: item.productVariantId ?? item.productId,
                    audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN],
                    metadata: {
                        uploadId: upload.id,
                        movementId: item.movementId,
                        quantityAfter: item.quantityAfter,
                        reorderPoint: item.reorderPoint,
                        reorderQuantity: item.reorderQuantity,
                    },
                });
            }
            if (item.quantityChange < 0 &&
                Math.abs(item.quantityChange) >= Math.max(25, Math.ceil(item.quantityBefore * 0.5))) {
                await this.notificationService.createOperationalNotification({
                    bakeryId: upload.bakeryId,
                    locationId: item.locationId,
                    severity: notification_severity_enum_1.NotificationSeverity.WARNING,
                    category: 'abnormal_stock_drop',
                    title: 'Abnormal stock drop detected',
                    message: 'A committed inventory action removed an unusually large quantity.',
                    entityType: item.productVariantId ? 'product_variant' : 'product',
                    entityId: item.productVariantId ?? item.productId,
                    audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN],
                    metadata: {
                        uploadId: upload.id,
                        movementId: item.movementId,
                        quantityBefore: item.quantityBefore,
                        quantityAfter: item.quantityAfter,
                        quantityChange: item.quantityChange,
                    },
                });
            }
        }
    }
};
exports.InventoryPropagationService = InventoryPropagationService;
exports.InventoryPropagationService = InventoryPropagationService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [notification_service_1.NotificationService,
        outbox_service_1.OutboxService])
], InventoryPropagationService);
