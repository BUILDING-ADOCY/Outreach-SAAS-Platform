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
exports.InventoryIntelligenceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const inventory_movement_type_enum_1 = require("../../../common/enums/inventory-movement-type.enum");
const inventory_staging_transaction_status_enum_1 = require("../../../common/enums/inventory-staging-transaction-status.enum");
const inventory_upload_status_enum_1 = require("../../../common/enums/inventory-upload-status.enum");
const notification_severity_enum_1 = require("../../../common/enums/notification-severity.enum");
const user_role_enum_1 = require("../../../common/enums/user-role.enum");
const audit_service_1 = require("../../audit/audit.service");
const queue_service_1 = require("../../../infrastructure/queue/queue.service");
const queue_constants_1 = require("../../../infrastructure/queue/queue.constants");
const location_entity_1 = require("../../location/entities/location.entity");
const inventory_movement_entity_1 = require("../../menu/entities/inventory-movement.entity");
const inventory_stock_entity_1 = require("../../menu/entities/inventory-stock.entity");
const product_variant_entity_1 = require("../../menu/entities/product-variant.entity");
const product_entity_1 = require("../../menu/entities/product.entity");
const notification_service_1 = require("../../notification/notification.service");
const inventory_staging_transaction_entity_1 = require("../entities/inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("../entities/inventory-upload-error.entity");
const inventory_upload_file_entity_1 = require("../entities/inventory-upload-file.entity");
const inventory_upload_mapping_entity_1 = require("../entities/inventory-upload-mapping.entity");
const inventory_upload_row_entity_1 = require("../entities/inventory-upload-row.entity");
const inventory_upload_entity_1 = require("../entities/inventory-upload.entity");
const stock_batch_entity_1 = require("../entities/stock-batch.entity");
const stock_threshold_entity_1 = require("../entities/stock-threshold.entity");
const inventory_propagation_service_1 = require("./inventory-propagation.service");
const inventory_upload_storage_service_1 = require("./inventory-upload-storage.service");
let InventoryIntelligenceService = class InventoryIntelligenceService {
    constructor(dataSource, uploadRepository, uploadFileRepository, uploadRowRepository, uploadErrorRepository, uploadMappingRepository, stagingTransactionRepository, stockThresholdRepository, stockBatchRepository, locationRepository, storageService, queueService, auditService, notificationService, propagationService) {
        this.dataSource = dataSource;
        this.uploadRepository = uploadRepository;
        this.uploadFileRepository = uploadFileRepository;
        this.uploadRowRepository = uploadRowRepository;
        this.uploadErrorRepository = uploadErrorRepository;
        this.uploadMappingRepository = uploadMappingRepository;
        this.stagingTransactionRepository = stagingTransactionRepository;
        this.stockThresholdRepository = stockThresholdRepository;
        this.stockBatchRepository = stockBatchRepository;
        this.locationRepository = locationRepository;
        this.storageService = storageService;
        this.queueService = queueService;
        this.auditService = auditService;
        this.notificationService = notificationService;
        this.propagationService = propagationService;
    }
    async createUpload(bakeryId, uploadedBy, file, dto, correlationId) {
        if (!file) {
            throw new common_1.BadRequestException('Inventory upload file is required');
        }
        if (!file.buffer?.length) {
            throw new common_1.BadRequestException('Uploaded inventory file is empty');
        }
        if (!isSupportedInventoryFile(file.originalname, file.mimetype)) {
            throw new common_1.BadRequestException('Only CSV and XLSX inventory uploads are supported');
        }
        const storedFile = await this.storageService.storeUploadedFile({
            bakeryId,
            file,
        });
        const upload = await this.dataSource.transaction(async (manager) => {
            const inventoryUpload = await manager.save(inventory_upload_entity_1.InventoryUpload, manager.create(inventory_upload_entity_1.InventoryUpload, {
                bakeryId,
                uploadedBy,
                uploadType: dto.uploadType ?? null,
                status: inventory_upload_status_enum_1.InventoryUploadStatus.UPLOADED,
                note: dto.note?.trim() ?? null,
            }));
            await manager.save(inventory_upload_file_entity_1.InventoryUploadFile, manager.create(inventory_upload_file_entity_1.InventoryUploadFile, {
                uploadId: inventoryUpload.id,
                bakeryId,
                originalName: storedFile.originalName,
                storedFileName: storedFile.storedFileName,
                mimeType: file.mimetype,
                size: storedFile.size,
                checksum: storedFile.checksum,
                storagePath: storedFile.storagePath,
            }));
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
        await this.queueService.enqueue(queue_constants_1.APP_QUEUE_NAMES.INVENTORY_UPLOADS, 'inventory.upload.parse', {
            uploadId: upload.id,
        });
        return this.getUploadPreview(bakeryId, upload.id, 25);
    }
    async listUploads(bakeryId, query) {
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
                .getRawMany(),
        ]);
        return {
            items,
            counters: countersRaw.reduce((summary, item) => {
                summary[item.status] = Number(item.count);
                return summary;
            }, {}),
        };
    }
    async getUploadPreview(bakeryId, uploadId, rowsLimit = 50) {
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
            throw new common_1.NotFoundException('Inventory upload not found');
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
    async commitUpload(bakeryId, uploadId, committedBy, roles, options, correlationId) {
        const allowNegativeOverride = Boolean(options.allowNegativeOverride);
        if (allowNegativeOverride &&
            !roles.some((role) => role === user_role_enum_1.UserRole.OWNER || role === user_role_enum_1.UserRole.ADMIN)) {
            throw new common_1.ForbiddenException('Only owner and admin roles can override negative stock protection');
        }
        const changedItems = new Array();
        const transferAllocations = new Map();
        await this.dataSource.transaction(async (manager) => {
            const upload = await manager
                .getRepository(inventory_upload_entity_1.InventoryUpload)
                .createQueryBuilder('upload')
                .where('upload.id = :uploadId', { uploadId })
                .andWhere('upload.bakeryId = :bakeryId', { bakeryId })
                .setLock('pessimistic_write')
                .getOne();
            if (!upload) {
                throw new common_1.NotFoundException('Inventory upload not found');
            }
            if (upload.status === inventory_upload_status_enum_1.InventoryUploadStatus.COMMITTED) {
                throw new common_1.BadRequestException('Inventory upload has already been committed');
            }
            if (upload.status !== inventory_upload_status_enum_1.InventoryUploadStatus.VALIDATED &&
                upload.status !== inventory_upload_status_enum_1.InventoryUploadStatus.PARTIALLY_VALID) {
                throw new common_1.BadRequestException('Inventory upload must be validated before commit');
            }
            upload.status = inventory_upload_status_enum_1.InventoryUploadStatus.COMMITTING;
            await manager.save(inventory_upload_entity_1.InventoryUpload, upload);
            const stagingTransactions = await manager
                .getRepository(inventory_staging_transaction_entity_1.InventoryStagingTransaction)
                .createQueryBuilder('staging')
                .leftJoinAndSelect('staging.uploadRow', 'uploadRow')
                .where('staging.uploadId = :uploadId', { uploadId })
                .andWhere('staging.bakeryId = :bakeryId', { bakeryId })
                .andWhere('staging.status = :status', {
                status: inventory_staging_transaction_status_enum_1.InventoryStagingTransactionStatus.PENDING,
            })
                .orderBy('uploadRow.rowNumber', 'ASC')
                .addOrderBy('staging.createdAt', 'ASC')
                .getMany();
            if (stagingTransactions.length === 0) {
                throw new common_1.BadRequestException('No staged inventory transactions found');
            }
            let committedRows = 0;
            for (const staging of stagingTransactions) {
                if (staging.metadata?.action === 'threshold_config' ||
                    staging.movementType === null) {
                    const thresholdResult = await this.applyThresholdStage(manager, staging);
                    committedRows += 1;
                    changedItems.push(thresholdResult);
                    staging.status = inventory_staging_transaction_status_enum_1.InventoryStagingTransactionStatus.COMMITTED;
                    staging.committedAt = new Date();
                    staging.failureReason = null;
                    staging.failedAt = null;
                    await manager.save(inventory_staging_transaction_entity_1.InventoryStagingTransaction, staging);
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
                const movementResult = await this.applyMovementStage(manager, upload, staging, committedBy, allowNegativeOverride, transferAllocations.get(staging.uploadRowId) ?? []);
                if (staging.movementType === inventory_movement_type_enum_1.InventoryMovementType.TRANSFER_OUT &&
                    movementResult.batchAllocations.length > 0) {
                    transferAllocations.set(staging.uploadRowId, movementResult.batchAllocations);
                }
                changedItems.push(movementResult.changedItem);
                committedRows += 1;
                staging.status = inventory_staging_transaction_status_enum_1.InventoryStagingTransactionStatus.COMMITTED;
                staging.committedAt = new Date();
                staging.committedMovementId = movementResult.movement.id;
                staging.failureReason = null;
                staging.failedAt = null;
                await manager.save(inventory_staging_transaction_entity_1.InventoryStagingTransaction, staging);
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
            upload.status = inventory_upload_status_enum_1.InventoryUploadStatus.COMMITTED;
            upload.committedAt = new Date();
            upload.committedRows = committedRows;
            upload.lastError = null;
            await manager.save(inventory_upload_entity_1.InventoryUpload, upload);
        });
        const upload = await this.uploadRepository.findOne({
            where: {
                id: uploadId,
                bakeryId,
            },
        });
        if (!upload) {
            throw new common_1.NotFoundException('Inventory upload not found');
        }
        await this.propagationService.emitUploadCommitted(upload, changedItems);
        await this.notificationService.createOperationalNotification({
            bakeryId,
            severity: notification_severity_enum_1.NotificationSeverity.INFO,
            category: 'inventory_upload',
            title: 'Inventory upload committed',
            message: `${upload.committedRows} staged transactions were applied successfully.`,
            entityType: 'inventory_upload',
            entityId: upload.id,
            audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF],
            metadata: {
                uploadId: upload.id,
                committedRows: upload.committedRows,
                uploadType: upload.uploadType,
            },
        });
        return this.getUploadPreview(bakeryId, upload.id, 50);
    }
    async applyThresholdStage(manager, staging) {
        if (!staging.locationId || !staging.productId) {
            throw new common_1.BadRequestException('Threshold stage is missing required references');
        }
        const metadata = (staging.metadata ?? {});
        const lowStockThreshold = toInteger(metadata.lowStockThreshold) ?? 0;
        const reorderPoint = toInteger(metadata.reorderPoint) ?? 0;
        const reorderQuantity = toInteger(metadata.reorderQuantity) ?? 0;
        const existingThreshold = await findThresholdRecord(manager.getRepository(stock_threshold_entity_1.StockThreshold), staging.bakeryId, staging.locationId, staging.productId, staging.productVariantId);
        const threshold = await manager.save(stock_threshold_entity_1.StockThreshold, manager.merge(stock_threshold_entity_1.StockThreshold, existingThreshold ??
            manager.create(stock_threshold_entity_1.StockThreshold, {
                bakeryId: staging.bakeryId,
                locationId: staging.locationId,
                productId: staging.productId,
                productVariantId: staging.productVariantId,
            }), {
            lowStockThreshold,
            reorderPoint,
            reorderQuantity,
            metadata,
        }));
        const product = await manager.findOne(product_entity_1.Product, {
            where: {
                id: staging.productId,
                bakeryId: staging.bakeryId,
            },
        });
        if (!product) {
            throw new common_1.NotFoundException('Threshold product not found');
        }
        let variant = null;
        if (staging.productVariantId) {
            variant = await manager.findOne(product_variant_entity_1.ProductVariant, {
                where: {
                    id: staging.productVariantId,
                    productId: staging.productId,
                },
            });
        }
        const stock = await this.ensureInventoryStock(manager, staging.locationId, product, variant, threshold.lowStockThreshold);
        stock.lowStockThreshold = threshold.lowStockThreshold;
        await manager.save(inventory_stock_entity_1.InventoryStock, stock);
        if (variant) {
            variant.lowStockThreshold = threshold.lowStockThreshold;
            await manager.save(product_variant_entity_1.ProductVariant, variant);
        }
        else {
            product.lowStockThreshold = threshold.lowStockThreshold;
            await manager.save(product_entity_1.Product, product);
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
    async applyMovementStage(manager, upload, staging, committedBy, allowNegativeOverride, transferInAllocations) {
        if (!staging.locationId || !staging.productId || !staging.movementType) {
            throw new common_1.BadRequestException('Staged transaction is incomplete');
        }
        const product = await manager
            .getRepository(product_entity_1.Product)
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
            throw new common_1.NotFoundException('Inventory product not found');
        }
        let variant = null;
        if (staging.productVariantId) {
            variant = await manager
                .getRepository(product_variant_entity_1.ProductVariant)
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
                throw new common_1.NotFoundException('Inventory variant not found');
            }
        }
        const thresholdRecord = await findThresholdRecord(manager.getRepository(stock_threshold_entity_1.StockThreshold), staging.bakeryId, staging.locationId, product.id, variant?.id ?? null);
        const threshold = thresholdRecord?.lowStockThreshold ?? variant?.lowStockThreshold ?? product.lowStockThreshold;
        const reorderPoint = thresholdRecord?.reorderPoint ?? 0;
        const reorderQuantity = thresholdRecord?.reorderQuantity ?? 0;
        const stock = await this.ensureInventoryStock(manager, staging.locationId, product, variant, threshold);
        const quantityBefore = stock.stockQuantity;
        const quantityChange = staging.quantityChange ?? 0;
        const quantityAfter = quantityBefore + quantityChange;
        if (quantityAfter < 0 && !allowNegativeOverride) {
            throw new common_1.BadRequestException(`Insufficient stock for row ${staging.uploadRow?.rowNumber ?? 'unknown'}`);
        }
        stock.trackInventory = true;
        stock.lowStockThreshold = threshold;
        stock.stockQuantity = quantityAfter;
        await manager.save(inventory_stock_entity_1.InventoryStock, stock);
        if (variant) {
            variant.trackInventory = true;
            variant.stockQuantity += quantityChange;
            if (staging.unitCost !== null) {
                variant.costPrice = staging.unitCost;
            }
            variant.lowStockThreshold = threshold;
            await manager.save(product_variant_entity_1.ProductVariant, variant);
        }
        else {
            product.trackInventory = true;
            product.stockQuantity += quantityChange;
            if (staging.unitCost !== null) {
                product.costPrice = staging.unitCost;
            }
            product.lowStockThreshold = threshold;
            await manager.save(product_entity_1.Product, product);
        }
        const movement = await manager.save(inventory_movement_entity_1.InventoryMovement, manager.create(inventory_movement_entity_1.InventoryMovement, {
            bakeryId: upload.bakeryId,
            locationId: staging.locationId,
            productId: product.id,
            productVariantId: variant?.id ?? null,
            type: staging.movementType,
            quantityChange,
            quantityBefore,
            quantityAfter,
            unitCost: staging.unitCost ??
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
        }));
        let batchAllocations = [];
        if (quantityChange > 0) {
            batchAllocations = await this.addStockBatches(manager, upload, staging, product, variant, quantityChange, transferInAllocations);
        }
        else if (quantityChange < 0) {
            batchAllocations = await this.consumeStockBatches(manager, upload, staging, product, variant, Math.abs(quantityChange), allowNegativeOverride);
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
    async ensureInventoryStock(manager, locationId, product, variant, threshold) {
        const repository = manager.getRepository(inventory_stock_entity_1.InventoryStock);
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
        }
        else {
            qb.andWhere('stock.productVariantId IS NULL');
        }
        const existing = await qb.setLock('pessimistic_write').getOne();
        if (existing) {
            return existing;
        }
        return repository.save(repository.create({
            locationId,
            productId: product.id,
            productVariantId: variant?.id ?? null,
            trackInventory: true,
            stockQuantity: 0,
            lowStockThreshold: threshold,
        }));
    }
    async addStockBatches(manager, upload, staging, product, variant, quantity, transferInAllocations) {
        if (!staging.locationId) {
            return [];
        }
        if (transferInAllocations.length > 0) {
            for (const allocation of transferInAllocations) {
                await this.upsertBatch(manager, upload, staging, product, variant, allocation.batchCode, allocation.quantity, allocation.unitCost, allocation.manufacturedAt, allocation.expiresAt);
            }
            return transferInAllocations;
        }
        const batchCode = staging.batchCode ??
            `auto-${upload.id.slice(0, 8)}-${staging.uploadRowId.slice(0, 8)}`;
        await this.upsertBatch(manager, upload, staging, product, variant, batchCode, quantity, staging.unitCost, staging.manufacturedAt, staging.expiresAt);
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
    async consumeStockBatches(manager, upload, staging, product, variant, requestedQuantity, allowNegativeOverride) {
        if (!staging.locationId) {
            return [];
        }
        const batchRepository = manager.getRepository(stock_batch_entity_1.StockBatch);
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
        }
        else {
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
        const allocations = [];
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
                throw new common_1.BadRequestException('Insufficient batch stock for staged movement');
            }
            const overrideBatchCode = staging.batchCode ??
                `override-${upload.id.slice(0, 8)}-${staging.uploadRowId.slice(0, 8)}`;
            await this.upsertBatch(manager, upload, staging, product, variant, overrideBatchCode, -remaining, staging.unitCost, staging.manufacturedAt, staging.expiresAt);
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
    async upsertBatch(manager, upload, staging, product, variant, batchCode, quantityDelta, unitCost, manufacturedAt, expiresAt) {
        if (!staging.locationId) {
            return;
        }
        const repository = manager.getRepository(stock_batch_entity_1.StockBatch);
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
        }
        else {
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
        await repository.save(repository.create({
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
        }));
    }
};
exports.InventoryIntelligenceService = InventoryIntelligenceService;
exports.InventoryIntelligenceService = InventoryIntelligenceService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(inventory_upload_entity_1.InventoryUpload)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_upload_file_entity_1.InventoryUploadFile)),
    __param(3, (0, typeorm_1.InjectRepository)(inventory_upload_row_entity_1.InventoryUploadRow)),
    __param(4, (0, typeorm_1.InjectRepository)(inventory_upload_error_entity_1.InventoryUploadError)),
    __param(5, (0, typeorm_1.InjectRepository)(inventory_upload_mapping_entity_1.InventoryUploadMapping)),
    __param(6, (0, typeorm_1.InjectRepository)(inventory_staging_transaction_entity_1.InventoryStagingTransaction)),
    __param(7, (0, typeorm_1.InjectRepository)(stock_threshold_entity_1.StockThreshold)),
    __param(8, (0, typeorm_1.InjectRepository)(stock_batch_entity_1.StockBatch)),
    __param(9, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        inventory_upload_storage_service_1.InventoryUploadStorageService,
        queue_service_1.AppQueueService,
        audit_service_1.AuditService,
        notification_service_1.NotificationService,
        inventory_propagation_service_1.InventoryPropagationService])
], InventoryIntelligenceService);
async function findThresholdRecord(repository, bakeryId, locationId, productId, productVariantId) {
    return repository.findOne({
        where: {
            bakeryId,
            locationId,
            productId,
            productVariantId: productVariantId ?? (0, typeorm_2.IsNull)(),
        },
    });
}
function isSupportedInventoryFile(fileName, mimeType) {
    const lowerFileName = fileName.toLowerCase();
    return (lowerFileName.endsWith('.csv') ||
        lowerFileName.endsWith('.xlsx') ||
        lowerFileName.endsWith('.xls') ||
        mimeType === 'text/csv' ||
        mimeType ===
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        mimeType === 'application/vnd.ms-excel');
}
function toInteger(value) {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return Math.round(value);
    }
    if (typeof value === 'string' && value.trim().length > 0) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? Math.round(parsed) : null;
    }
    return null;
}
