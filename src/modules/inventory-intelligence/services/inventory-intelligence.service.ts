import type { Express } from 'express';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';
import { InventoryStagingTransactionStatus } from '../../../common/enums/inventory-staging-transaction-status.enum';
import { InventoryUploadStatus } from '../../../common/enums/inventory-upload-status.enum';
import { InventoryUploadType } from '../../../common/enums/inventory-upload-type.enum';
import { NotificationSeverity } from '../../../common/enums/notification-severity.enum';
import { UserRole } from '../../../common/enums/user-role.enum';
import { AuditService } from '../../audit/audit.service';
import { AppQueueService } from '../../../infrastructure/queue/queue.service';
import { APP_QUEUE_NAMES } from '../../../infrastructure/queue/queue.constants';
import { Location } from '../../location/entities/location.entity';
import { InventoryMovement } from '../../menu/entities/inventory-movement.entity';
import { InventoryStock } from '../../menu/entities/inventory-stock.entity';
import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { NotificationService } from '../../notification/notification.service';
import { InventoryStagingTransaction } from '../entities/inventory-staging-transaction.entity';
import { InventoryUploadError } from '../entities/inventory-upload-error.entity';
import { InventoryUploadFile } from '../entities/inventory-upload-file.entity';
import { InventoryUploadMapping } from '../entities/inventory-upload-mapping.entity';
import { InventoryUploadRow } from '../entities/inventory-upload-row.entity';
import { InventoryUpload } from '../entities/inventory-upload.entity';
import { StockBatch } from '../entities/stock-batch.entity';
import { StockThreshold } from '../entities/stock-threshold.entity';
import { InventoryPropagationService } from './inventory-propagation.service';
import { InventoryUploadStorageService } from './inventory-upload-storage.service';

interface BatchAllocation {
  batchCode: string;
  expiresAt: Date | null;
  manufacturedAt: Date | null;
  quantity: number;
  unitCost: number | null;
}

@Injectable()
export class InventoryIntelligenceService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(InventoryUpload)
    private readonly uploadRepository: Repository<InventoryUpload>,
    @InjectRepository(InventoryUploadFile)
    private readonly uploadFileRepository: Repository<InventoryUploadFile>,
    @InjectRepository(InventoryUploadRow)
    private readonly uploadRowRepository: Repository<InventoryUploadRow>,
    @InjectRepository(InventoryUploadError)
    private readonly uploadErrorRepository: Repository<InventoryUploadError>,
    @InjectRepository(InventoryUploadMapping)
    private readonly uploadMappingRepository: Repository<InventoryUploadMapping>,
    @InjectRepository(InventoryStagingTransaction)
    private readonly stagingTransactionRepository: Repository<InventoryStagingTransaction>,
    @InjectRepository(StockThreshold)
    private readonly stockThresholdRepository: Repository<StockThreshold>,
    @InjectRepository(StockBatch)
    private readonly stockBatchRepository: Repository<StockBatch>,
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
    private readonly storageService: InventoryUploadStorageService,
    private readonly queueService: AppQueueService,
    private readonly auditService: AuditService,
    private readonly notificationService: NotificationService,
    private readonly propagationService: InventoryPropagationService,
  ) {}

  async createUpload(
    bakeryId: string,
    uploadedBy: string,
    file: Express.Multer.File | undefined,
    dto: {
      uploadType?: InventoryUploadType;
      note?: string;
    },
    correlationId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Inventory upload file is required');
    }

    if (!file.buffer?.length) {
      throw new BadRequestException('Uploaded inventory file is empty');
    }

    if (!isSupportedInventoryFile(file.originalname, file.mimetype)) {
      throw new BadRequestException('Only CSV and XLSX inventory uploads are supported');
    }

    const storedFile = await this.storageService.storeUploadedFile({
      bakeryId,
      file,
    });

    const upload = await this.dataSource.transaction(async (manager) => {
      const inventoryUpload = await manager.save(
        InventoryUpload,
        manager.create(InventoryUpload, {
          bakeryId,
          uploadedBy,
          uploadType: dto.uploadType ?? null,
          status: InventoryUploadStatus.UPLOADED,
          note: dto.note?.trim() ?? null,
        }),
      );

      await manager.save(
        InventoryUploadFile,
        manager.create(InventoryUploadFile, {
          uploadId: inventoryUpload.id,
          bakeryId,
          originalName: storedFile.originalName,
          storedFileName: storedFile.storedFileName,
          mimeType: file.mimetype,
          size: storedFile.size,
          checksum: storedFile.checksum,
          storagePath: storedFile.storagePath,
        }),
      );

      await this.auditService.record({
        bakeryId,
        actorIdentityUserId: uploadedBy,
        action: 'inventory.upload.created',
        entityType: 'inventory_upload',
        entityId: inventoryUpload.id,
        correlationId: correlationId ?? null,
        afterSnapshot: {
          uploadType: inventoryUpload.uploadType,
          originalName: storedFile.originalName,
          size: storedFile.size,
        },
      });

      return inventoryUpload;
    });

    await this.queueService.enqueue(
      APP_QUEUE_NAMES.INVENTORY_UPLOADS,
      'inventory.upload.parse',
      {
        uploadId: upload.id,
      },
    );

    return this.getUploadPreview(bakeryId, upload.id, 25);
  }

  async listUploads(
    bakeryId: string,
    query: {
      status?: InventoryUploadStatus;
      limit?: number;
    },
  ) {
    const qb = this.uploadRepository
      .createQueryBuilder('upload')
      .leftJoinAndSelect('upload.files', 'files')
      .where('upload.bakeryId = :bakeryId', { bakeryId });

    if (query.status) {
      qb.andWhere('upload.status = :status', {
        status: query.status,
      });
    }

    const [items, countersRaw] = await Promise.all([
      qb.orderBy('upload.createdAt', 'DESC')
        .take(query.limit ?? 20)
        .getMany(),
      this.uploadRepository
        .createQueryBuilder('upload')
        .select('upload.status', 'status')
        .addSelect('COUNT(*)::int', 'count')
        .where('upload.bakeryId = :bakeryId', { bakeryId })
        .groupBy('upload.status')
        .getRawMany<{ status: InventoryUploadStatus; count: string }>(),
    ]);

    return {
      items,
      counters: countersRaw.reduce<Record<string, number>>((summary, item) => {
        summary[item.status] = Number(item.count);
        return summary;
      }, {}),
    };
  }

  async getUploadPreview(
    bakeryId: string,
    uploadId: string,
    rowsLimit = 50,
  ) {
    const upload = await this.uploadRepository.findOne({
      where: {
        id: uploadId,
        bakeryId,
      },
      relations: {
        files: true,
      },
      order: {
        files: {
          createdAt: 'ASC',
        },
      },
    });

    if (!upload) {
      throw new NotFoundException('Inventory upload not found');
    }

    const [rows, errors, mappings, stagingTransactions] = await Promise.all([
      this.uploadRowRepository.find({
        where: {
          uploadId,
          bakeryId,
        },
        order: {
          rowNumber: 'ASC',
        },
        take: rowsLimit,
      }),
      this.uploadErrorRepository.find({
        where: {
          uploadId,
          bakeryId,
        },
        order: {
          rowNumber: 'ASC',
          createdAt: 'ASC',
        },
        take: 200,
      }),
      this.uploadMappingRepository.find({
        where: {
          uploadId,
          bakeryId,
        },
        order: {
          createdAt: 'ASC',
        },
        take: 200,
      }),
      this.stagingTransactionRepository.find({
        where: {
          uploadId,
          bakeryId,
        },
        order: {
          createdAt: 'ASC',
        },
        take: 200,
      }),
    ]);

    return {
      upload,
      rows,
      errors,
      mappings,
      stagingTransactions,
    };
  }

  async commitUpload(
    bakeryId: string,
    uploadId: string,
    committedBy: string,
    roles: string[],
    options: {
      allowNegativeOverride?: boolean;
    },
    correlationId?: string,
  ) {
    const allowNegativeOverride = Boolean(options.allowNegativeOverride);

    if (
      allowNegativeOverride &&
      !roles.some((role) => role === UserRole.OWNER || role === UserRole.ADMIN)
    ) {
      throw new ForbiddenException(
        'Only owner and admin roles can override negative stock protection',
      );
    }

    const changedItems = new Array<{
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
    }>();

    const transferAllocations = new Map<string, BatchAllocation[]>();

    await this.dataSource.transaction(async (manager) => {
      const upload = await manager
        .getRepository(InventoryUpload)
        .createQueryBuilder('upload')
        .where('upload.id = :uploadId', { uploadId })
        .andWhere('upload.bakeryId = :bakeryId', { bakeryId })
        .setLock('pessimistic_write')
        .getOne();

      if (!upload) {
        throw new NotFoundException('Inventory upload not found');
      }

      if (upload.status === InventoryUploadStatus.COMMITTED) {
        throw new BadRequestException('Inventory upload has already been committed');
      }

      if (
        upload.status !== InventoryUploadStatus.VALIDATED &&
        upload.status !== InventoryUploadStatus.PARTIALLY_VALID
      ) {
        throw new BadRequestException(
          'Inventory upload must be validated before commit',
        );
      }

      upload.status = InventoryUploadStatus.COMMITTING;
      await manager.save(InventoryUpload, upload);

      const stagingTransactions = await manager
        .getRepository(InventoryStagingTransaction)
        .createQueryBuilder('staging')
        .leftJoinAndSelect('staging.uploadRow', 'uploadRow')
        .where('staging.uploadId = :uploadId', { uploadId })
        .andWhere('staging.bakeryId = :bakeryId', { bakeryId })
        .andWhere('staging.status = :status', {
          status: InventoryStagingTransactionStatus.PENDING,
        })
        .orderBy('uploadRow.rowNumber', 'ASC')
        .addOrderBy('staging.createdAt', 'ASC')
        .getMany();

      if (stagingTransactions.length === 0) {
        throw new BadRequestException('No staged inventory transactions found');
      }

      let committedRows = 0;

      for (const staging of stagingTransactions) {
        if (
          staging.metadata?.action === 'threshold_config' ||
          staging.movementType === null
        ) {
          const thresholdResult = await this.applyThresholdStage(manager, staging);
          committedRows += 1;
          changedItems.push(thresholdResult);

          staging.status = InventoryStagingTransactionStatus.COMMITTED;
          staging.committedAt = new Date();
          staging.failureReason = null;
          staging.failedAt = null;
          await manager.save(InventoryStagingTransaction, staging);

          await this.auditService.record({
            bakeryId,
            actorIdentityUserId: committedBy,
            action: 'inventory.threshold.uploaded',
            entityType: 'inventory_staging_transaction',
            entityId: staging.id,
            correlationId: correlationId ?? null,
            afterSnapshot: {
              locationId: staging.locationId,
              productId: staging.productId,
              productVariantId: staging.productVariantId,
              metadata: staging.metadata,
            },
          });

          continue;
        }

        const movementResult = await this.applyMovementStage(
          manager,
          upload,
          staging,
          committedBy,
          allowNegativeOverride,
          transferAllocations.get(staging.uploadRowId) ?? [],
        );

        if (
          staging.movementType === InventoryMovementType.TRANSFER_OUT &&
          movementResult.batchAllocations.length > 0
        ) {
          transferAllocations.set(staging.uploadRowId, movementResult.batchAllocations);
        }

        changedItems.push(movementResult.changedItem);
        committedRows += 1;

        staging.status = InventoryStagingTransactionStatus.COMMITTED;
        staging.committedAt = new Date();
        staging.committedMovementId = movementResult.movement.id;
        staging.failureReason = null;
        staging.failedAt = null;
        await manager.save(InventoryStagingTransaction, staging);

        await this.auditService.record({
          bakeryId,
          actorIdentityUserId: committedBy,
          action: 'inventory.upload.committed',
          entityType: 'inventory_movement',
          entityId: movementResult.movement.id,
          correlationId: correlationId ?? null,
          afterSnapshot: {
            locationId: movementResult.changedItem.locationId,
            productId: movementResult.changedItem.productId,
            productVariantId: movementResult.changedItem.productVariantId,
            quantityBefore: movementResult.changedItem.quantityBefore,
            quantityAfter: movementResult.changedItem.quantityAfter,
            quantityChange: movementResult.changedItem.quantityChange,
            movementType: movementResult.changedItem.movementType,
          },
        });
      }

      upload.status = InventoryUploadStatus.COMMITTED;
      upload.committedAt = new Date();
      upload.committedRows = committedRows;
      upload.lastError = null;
      await manager.save(InventoryUpload, upload);
    });

    const upload = await this.uploadRepository.findOne({
      where: {
        id: uploadId,
        bakeryId,
      },
    });

    if (!upload) {
      throw new NotFoundException('Inventory upload not found');
    }

    await this.propagationService.emitUploadCommitted(upload, changedItems);

    await this.notificationService.createOperationalNotification({
      bakeryId,
      severity: NotificationSeverity.INFO,
      category: 'inventory_upload',
      title: 'Inventory upload committed',
      message: `${upload.committedRows} staged transactions were applied successfully.`,
      entityType: 'inventory_upload',
      entityId: upload.id,
      audienceRoles: [UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF],
      metadata: {
        uploadId: upload.id,
        committedRows: upload.committedRows,
        uploadType: upload.uploadType,
      },
    });

    return this.getUploadPreview(bakeryId, upload.id, 50);
  }

  private async applyThresholdStage(
    manager: DataSource['manager'],
    staging: InventoryStagingTransaction,
  ) {
    if (!staging.locationId || !staging.productId) {
      throw new BadRequestException('Threshold stage is missing required references');
    }

    const metadata = (staging.metadata ?? {}) as Record<string, unknown>;
    const lowStockThreshold = toInteger(metadata.lowStockThreshold) ?? 0;
    const reorderPoint = toInteger(metadata.reorderPoint) ?? 0;
    const reorderQuantity = toInteger(metadata.reorderQuantity) ?? 0;

    const existingThreshold = await findThresholdRecord(
      manager.getRepository(StockThreshold),
      staging.bakeryId,
      staging.locationId,
      staging.productId,
      staging.productVariantId,
    );

    const threshold = await manager.save(
      StockThreshold,
      manager.merge(
        StockThreshold,
        existingThreshold ??
          manager.create(StockThreshold, {
            bakeryId: staging.bakeryId,
            locationId: staging.locationId,
            productId: staging.productId,
            productVariantId: staging.productVariantId,
          }),
        {
          lowStockThreshold,
          reorderPoint,
          reorderQuantity,
          metadata,
        },
      ),
    );

    const product = await manager.findOne(Product, {
      where: {
        id: staging.productId,
        bakeryId: staging.bakeryId,
      },
    });

    if (!product) {
      throw new NotFoundException('Threshold product not found');
    }

    let variant: ProductVariant | null = null;
    if (staging.productVariantId) {
      variant = await manager.findOne(ProductVariant, {
        where: {
          id: staging.productVariantId,
          productId: staging.productId,
        },
      });
    }

    const stock = await this.ensureInventoryStock(
      manager,
      staging.locationId,
      product,
      variant,
      threshold.lowStockThreshold,
    );
    stock.lowStockThreshold = threshold.lowStockThreshold;
    await manager.save(InventoryStock, stock);

    if (variant) {
      variant.lowStockThreshold = threshold.lowStockThreshold;
      await manager.save(ProductVariant, variant);
    } else {
      product.lowStockThreshold = threshold.lowStockThreshold;
      await manager.save(Product, product);
    }

    return {
      locationId: staging.locationId,
      movementId: null,
      movementType: null,
      productId: staging.productId,
      productVariantId: staging.productVariantId,
      quantityBefore: stock.stockQuantity,
      quantityAfter: stock.stockQuantity,
      quantityChange: 0,
      threshold: threshold.lowStockThreshold,
      reorderPoint: threshold.reorderPoint,
      reorderQuantity: threshold.reorderQuantity,
    };
  }

  private async applyMovementStage(
    manager: DataSource['manager'],
    upload: InventoryUpload,
    staging: InventoryStagingTransaction,
    committedBy: string,
    allowNegativeOverride: boolean,
    transferInAllocations: BatchAllocation[],
  ): Promise<{
    movement: InventoryMovement;
    changedItem: {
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
    };
    batchAllocations: BatchAllocation[];
  }> {
    if (!staging.locationId || !staging.productId || !staging.movementType) {
      throw new BadRequestException('Staged transaction is incomplete');
    }

    const product = await manager
      .getRepository(Product)
      .createQueryBuilder('product')
      .where('product.id = :productId', {
        productId: staging.productId,
      })
      .andWhere('product.bakeryId = :bakeryId', {
        bakeryId: staging.bakeryId,
      })
      .setLock('pessimistic_write')
      .getOne();

    if (!product) {
      throw new NotFoundException('Inventory product not found');
    }

    let variant: ProductVariant | null = null;
    if (staging.productVariantId) {
      variant = await manager
        .getRepository(ProductVariant)
        .createQueryBuilder('variant')
        .where('variant.id = :variantId', {
          variantId: staging.productVariantId,
        })
        .andWhere('variant.productId = :productId', {
          productId: staging.productId,
        })
        .setLock('pessimistic_write')
        .getOne();

      if (!variant) {
        throw new NotFoundException('Inventory variant not found');
      }
    }

    const thresholdRecord = await findThresholdRecord(
      manager.getRepository(StockThreshold),
      staging.bakeryId,
      staging.locationId,
      product.id,
      variant?.id ?? null,
    );
    const threshold = thresholdRecord?.lowStockThreshold ?? variant?.lowStockThreshold ?? product.lowStockThreshold;
    const reorderPoint = thresholdRecord?.reorderPoint ?? 0;
    const reorderQuantity = thresholdRecord?.reorderQuantity ?? 0;

    const stock = await this.ensureInventoryStock(
      manager,
      staging.locationId,
      product,
      variant,
      threshold,
    );
    const quantityBefore = stock.stockQuantity;
    const quantityChange = staging.quantityChange ?? 0;
    const quantityAfter = quantityBefore + quantityChange;

    if (quantityAfter < 0 && !allowNegativeOverride) {
      throw new BadRequestException(
        `Insufficient stock for row ${staging.uploadRow?.rowNumber ?? 'unknown'}`,
      );
    }

    stock.trackInventory = true;
    stock.lowStockThreshold = threshold;
    stock.stockQuantity = quantityAfter;
    await manager.save(InventoryStock, stock);

    if (variant) {
      variant.trackInventory = true;
      variant.stockQuantity += quantityChange;
      if (staging.unitCost !== null) {
        variant.costPrice = staging.unitCost;
      }
      variant.lowStockThreshold = threshold;
      await manager.save(ProductVariant, variant);
    } else {
      product.trackInventory = true;
      product.stockQuantity += quantityChange;
      if (staging.unitCost !== null) {
        product.costPrice = staging.unitCost;
      }
      product.lowStockThreshold = threshold;
      await manager.save(Product, product);
    }

    const movement = await manager.save(
      InventoryMovement,
      manager.create(InventoryMovement, {
        bakeryId: upload.bakeryId,
        locationId: staging.locationId,
        productId: product.id,
        productVariantId: variant?.id ?? null,
        type: staging.movementType,
        quantityChange,
        quantityBefore,
        quantityAfter,
        unitCost:
          staging.unitCost ??
          variant?.costPrice ??
          product.costPrice ??
          null,
        reason: staging.reason ?? null,
        reference: staging.reference ?? null,
        performedBy: committedBy,
        metadata: {
          ...(staging.metadata ?? {}),
          uploadId: upload.id,
          uploadRowId: staging.uploadRowId,
          batchCode: staging.batchCode,
          targetLocationId: staging.targetLocationId,
        },
      }),
    );

    let batchAllocations: BatchAllocation[] = [];
    if (quantityChange > 0) {
      batchAllocations = await this.addStockBatches(
        manager,
        upload,
        staging,
        product,
        variant,
        quantityChange,
        transferInAllocations,
      );
    } else if (quantityChange < 0) {
      batchAllocations = await this.consumeStockBatches(
        manager,
        upload,
        staging,
        product,
        variant,
        Math.abs(quantityChange),
        allowNegativeOverride,
      );
    }

    return {
      movement,
      changedItem: {
        locationId: staging.locationId,
        movementId: movement.id,
        movementType: staging.movementType,
        productId: product.id,
        productVariantId: variant?.id ?? null,
        quantityBefore,
        quantityAfter,
        quantityChange,
        threshold,
        reorderPoint,
        reorderQuantity,
      },
      batchAllocations,
    };
  }

  private async ensureInventoryStock(
    manager: DataSource['manager'],
    locationId: string,
    product: Product,
    variant: ProductVariant | null,
    threshold: number,
  ): Promise<InventoryStock> {
    const repository = manager.getRepository(InventoryStock);
    const qb = repository
      .createQueryBuilder('stock')
      .where('stock.locationId = :locationId', {
        locationId,
      })
      .andWhere('stock.productId = :productId', {
        productId: product.id,
      });

    if (variant) {
      qb.andWhere('stock.productVariantId = :variantId', {
        variantId: variant.id,
      });
    } else {
      qb.andWhere('stock.productVariantId IS NULL');
    }

    const existing = await qb.setLock('pessimistic_write').getOne();

    if (existing) {
      return existing;
    }

    return repository.save(
      repository.create({
        locationId,
        productId: product.id,
        productVariantId: variant?.id ?? null,
        trackInventory: true,
        stockQuantity: 0,
        lowStockThreshold: threshold,
      }),
    );
  }

  private async addStockBatches(
    manager: DataSource['manager'],
    upload: InventoryUpload,
    staging: InventoryStagingTransaction,
    product: Product,
    variant: ProductVariant | null,
    quantity: number,
    transferInAllocations: BatchAllocation[],
  ): Promise<BatchAllocation[]> {
    if (!staging.locationId) {
      return [];
    }

    if (transferInAllocations.length > 0) {
      for (const allocation of transferInAllocations) {
        await this.upsertBatch(
          manager,
          upload,
          staging,
          product,
          variant,
          allocation.batchCode,
          allocation.quantity,
          allocation.unitCost,
          allocation.manufacturedAt,
          allocation.expiresAt,
        );
      }

      return transferInAllocations;
    }

    const batchCode =
      staging.batchCode ??
      `auto-${upload.id.slice(0, 8)}-${staging.uploadRowId.slice(0, 8)}`;

    await this.upsertBatch(
      manager,
      upload,
      staging,
      product,
      variant,
      batchCode,
      quantity,
      staging.unitCost,
      staging.manufacturedAt,
      staging.expiresAt,
    );

    return [
      {
        batchCode,
        quantity,
        unitCost: staging.unitCost,
        manufacturedAt: staging.manufacturedAt,
        expiresAt: staging.expiresAt,
      },
    ];
  }

  private async consumeStockBatches(
    manager: DataSource['manager'],
    upload: InventoryUpload,
    staging: InventoryStagingTransaction,
    product: Product,
    variant: ProductVariant | null,
    requestedQuantity: number,
    allowNegativeOverride: boolean,
  ): Promise<BatchAllocation[]> {
    if (!staging.locationId) {
      return [];
    }

    const batchRepository = manager.getRepository(StockBatch);
    const qb = batchRepository
      .createQueryBuilder('batch')
      .where('batch.bakeryId = :bakeryId', {
        bakeryId: upload.bakeryId,
      })
      .andWhere('batch.locationId = :locationId', {
        locationId: staging.locationId,
      })
      .andWhere('batch.productId = :productId', {
        productId: product.id,
      })
      .andWhere('batch.quantityOnHand > 0');

    if (variant) {
      qb.andWhere('batch.productVariantId = :variantId', {
        variantId: variant.id,
      });
    } else {
      qb.andWhere('batch.productVariantId IS NULL');
    }

    if (staging.batchCode) {
      qb.andWhere('batch.batchCode = :batchCode', {
        batchCode: staging.batchCode,
      });
    }

    const batches = await qb
      .setLock('pessimistic_write')
      .orderBy('CASE WHEN batch.expiresAt IS NULL THEN 1 ELSE 0 END', 'ASC')
      .addOrderBy('batch.expiresAt', 'ASC')
      .addOrderBy('batch.receivedAt', 'ASC')
      .addOrderBy('batch.createdAt', 'ASC')
      .getMany();

    const allocations: BatchAllocation[] = [];
    let remaining = requestedQuantity;

    for (const batch of batches) {
      if (remaining <= 0) {
        break;
      }

      const consumed = Math.min(remaining, batch.quantityOnHand);
      batch.quantityOnHand -= consumed;
      remaining -= consumed;
      allocations.push({
        batchCode: batch.batchCode,
        quantity: consumed,
        unitCost: batch.unitCost,
        manufacturedAt: batch.manufacturedAt,
        expiresAt: batch.expiresAt,
      });
      await batchRepository.save(batch);
    }

    if (remaining > 0) {
      if (!allowNegativeOverride) {
        throw new BadRequestException('Insufficient batch stock for staged movement');
      }

      const overrideBatchCode =
        staging.batchCode ??
        `override-${upload.id.slice(0, 8)}-${staging.uploadRowId.slice(0, 8)}`;
      await this.upsertBatch(
        manager,
        upload,
        staging,
        product,
        variant,
        overrideBatchCode,
        -remaining,
        staging.unitCost,
        staging.manufacturedAt,
        staging.expiresAt,
      );
      allocations.push({
        batchCode: overrideBatchCode,
        quantity: remaining,
        unitCost: staging.unitCost,
        manufacturedAt: staging.manufacturedAt,
        expiresAt: staging.expiresAt,
      });
    }

    return allocations;
  }

  private async upsertBatch(
    manager: DataSource['manager'],
    upload: InventoryUpload,
    staging: InventoryStagingTransaction,
    product: Product,
    variant: ProductVariant | null,
    batchCode: string,
    quantityDelta: number,
    unitCost: number | null,
    manufacturedAt: Date | null,
    expiresAt: Date | null,
  ): Promise<void> {
    if (!staging.locationId) {
      return;
    }

    const repository = manager.getRepository(StockBatch);
    const qb = repository
      .createQueryBuilder('batch')
      .where('batch.bakeryId = :bakeryId', {
        bakeryId: upload.bakeryId,
      })
      .andWhere('batch.locationId = :locationId', {
        locationId: staging.locationId,
      })
      .andWhere('batch.productId = :productId', {
        productId: product.id,
      })
      .andWhere('batch.batchCode = :batchCode', {
        batchCode,
      });

    if (variant) {
      qb.andWhere('batch.productVariantId = :variantId', {
        variantId: variant.id,
      });
    } else {
      qb.andWhere('batch.productVariantId IS NULL');
    }

    const existing = await qb.setLock('pessimistic_write').getOne();

    if (existing) {
      existing.quantityOnHand += quantityDelta;
      existing.unitCost = unitCost ?? existing.unitCost;
      existing.manufacturedAt = manufacturedAt ?? existing.manufacturedAt;
      existing.expiresAt = expiresAt ?? existing.expiresAt;
      existing.metadata = {
        ...(existing.metadata ?? {}),
        lastUploadId: upload.id,
      };
      await repository.save(existing);
      return;
    }

    await repository.save(
      repository.create({
        bakeryId: upload.bakeryId,
        locationId: staging.locationId,
        productId: product.id,
        productVariantId: variant?.id ?? null,
        batchCode,
        quantityOnHand: quantityDelta,
        quantityReserved: 0,
        unitCost,
        manufacturedAt,
        expiresAt,
        sourceUploadId: upload.id,
        metadata: {
          uploadRowId: staging.uploadRowId,
          uploadType: upload.uploadType,
        },
      }),
    );
  }
}

async function findThresholdRecord(
  repository: Repository<StockThreshold>,
  bakeryId: string,
  locationId: string,
  productId: string,
  productVariantId: string | null,
): Promise<StockThreshold | null> {
  return repository.findOne({
    where: {
      bakeryId,
      locationId,
      productId,
      productVariantId: productVariantId ?? IsNull(),
    },
  });
}

function isSupportedInventoryFile(fileName: string, mimeType: string): boolean {
  const lowerFileName = fileName.toLowerCase();

  return (
    lowerFileName.endsWith('.csv') ||
    lowerFileName.endsWith('.xlsx') ||
    lowerFileName.endsWith('.xls') ||
    mimeType === 'text/csv' ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimeType === 'application/vnd.ms-excel'
  );
}

function toInteger(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value);
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.round(parsed) : null;
  }

  return null;
}
