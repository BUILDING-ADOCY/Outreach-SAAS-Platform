import { Injectable } from '@nestjs/common';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';
import { NotificationSeverity } from '../../../common/enums/notification-severity.enum';
import { UserRole } from '../../../common/enums/user-role.enum';
import { NotificationService } from '../../notification/notification.service';
import { OutboxService } from '../../outbox/outbox.service';
import { InventoryUpload } from '../entities/inventory-upload.entity';

export interface ChangedStockContext {
  locationId: string | null;
  movementId: string | null;
  movementType: InventoryMovementType | null;
  productId: string;
  productVariantId: string | null;
  quantityBefore: number;
  quantityAfter: number;
  quantityChange: number;
  threshold: number;
  reorderPoint: number;
  reorderQuantity: number;
}

@Injectable()
export class InventoryPropagationService {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly outboxService: OutboxService,
  ) {}

  async emitUploadCommitted(
    upload: InventoryUpload,
    changedItems: ChangedStockContext[],
  ): Promise<void> {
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
          severity: NotificationSeverity.CRITICAL,
          category: 'out_of_stock',
          title: 'Item is out of stock',
          message: 'A committed inventory transaction pushed stock to zero or below.',
          entityType: item.productVariantId ? 'product_variant' : 'product',
          entityId: item.productVariantId ?? item.productId,
          audienceRoles: [UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF],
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
          severity: NotificationSeverity.WARNING,
          category: 'low_stock',
          title: 'Low stock threshold reached',
          message: 'Current stock is below the configured branch threshold.',
          entityType: item.productVariantId ? 'product_variant' : 'product',
          entityId: item.productVariantId ?? item.productId,
          audienceRoles: [UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF],
          metadata: {
            uploadId: upload.id,
            movementId: item.movementId,
            quantityAfter: item.quantityAfter,
            threshold: item.threshold,
          },
        });
      }

      if (
        item.reorderPoint > 0 &&
        item.quantityAfter <= item.reorderPoint &&
        item.reorderQuantity > 0
      ) {
        await this.notificationService.createOperationalNotification({
          bakeryId: upload.bakeryId,
          locationId: item.locationId,
          severity: NotificationSeverity.INFO,
          category: 'reorder_recommendation',
          title: 'Reorder recommendation generated',
          message: `Current stock is at or below the reorder point. Recommended quantity: ${item.reorderQuantity}.`,
          entityType: item.productVariantId ? 'product_variant' : 'product',
          entityId: item.productVariantId ?? item.productId,
          audienceRoles: [UserRole.OWNER, UserRole.ADMIN],
          metadata: {
            uploadId: upload.id,
            movementId: item.movementId,
            quantityAfter: item.quantityAfter,
            reorderPoint: item.reorderPoint,
            reorderQuantity: item.reorderQuantity,
          },
        });
      }

      if (
        item.quantityChange < 0 &&
        Math.abs(item.quantityChange) >= Math.max(25, Math.ceil(item.quantityBefore * 0.5))
      ) {
        await this.notificationService.createOperationalNotification({
          bakeryId: upload.bakeryId,
          locationId: item.locationId,
          severity: NotificationSeverity.WARNING,
          category: 'abnormal_stock_drop',
          title: 'Abnormal stock drop detected',
          message: 'A committed inventory action removed an unusually large quantity.',
          entityType: item.productVariantId ? 'product_variant' : 'product',
          entityId: item.productVariantId ?? item.productId,
          audienceRoles: [UserRole.OWNER, UserRole.ADMIN],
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
}
