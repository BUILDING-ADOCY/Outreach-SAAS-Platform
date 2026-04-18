"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var InventoryParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryParserService = void 0;
const crypto_1 = require("crypto");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const XLSX = __importStar(require("xlsx"));
const typeorm_2 = require("typeorm");
const inventory_movement_type_enum_1 = require("../../../common/enums/inventory-movement-type.enum");
const inventory_upload_error_severity_enum_1 = require("../../../common/enums/inventory-upload-error-severity.enum");
const inventory_upload_row_status_enum_1 = require("../../../common/enums/inventory-upload-row-status.enum");
const inventory_upload_status_enum_1 = require("../../../common/enums/inventory-upload-status.enum");
const inventory_upload_type_enum_1 = require("../../../common/enums/inventory-upload-type.enum");
const notification_severity_enum_1 = require("../../../common/enums/notification-severity.enum");
const user_role_enum_1 = require("../../../common/enums/user-role.enum");
const location_entity_1 = require("../../location/entities/location.entity");
const product_entity_1 = require("../../menu/entities/product.entity");
const notification_service_1 = require("../../notification/notification.service");
const outbox_service_1 = require("../../outbox/outbox.service");
const inventory_staging_transaction_entity_1 = require("../entities/inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("../entities/inventory-upload-error.entity");
const inventory_upload_file_entity_1 = require("../entities/inventory-upload-file.entity");
const inventory_upload_mapping_entity_1 = require("../entities/inventory-upload-mapping.entity");
const inventory_upload_row_entity_1 = require("../entities/inventory-upload-row.entity");
const inventory_upload_entity_1 = require("../entities/inventory-upload.entity");
const inventory_upload_storage_service_1 = require("./inventory-upload-storage.service");
const SUPPORTED_UPLOAD_TYPES = new Set([
    inventory_upload_type_enum_1.InventoryUploadType.OPENING_STOCK,
    inventory_upload_type_enum_1.InventoryUploadType.STOCK_INWARD,
    inventory_upload_type_enum_1.InventoryUploadType.STOCK_TRANSFER,
    inventory_upload_type_enum_1.InventoryUploadType.STOCK_ADJUSTMENT,
    inventory_upload_type_enum_1.InventoryUploadType.WASTAGE_EXPIRY_REMOVAL,
    inventory_upload_type_enum_1.InventoryUploadType.REORDER_THRESHOLD_CONFIG,
]);
let InventoryParserService = InventoryParserService_1 = class InventoryParserService {
    constructor(dataSource, uploadRepository, uploadFileRepository, productRepository, locationRepository, storageService, notificationService, outboxService) {
        this.dataSource = dataSource;
        this.uploadRepository = uploadRepository;
        this.uploadFileRepository = uploadFileRepository;
        this.productRepository = productRepository;
        this.locationRepository = locationRepository;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.outboxService = outboxService;
        this.logger = new common_1.Logger(InventoryParserService_1.name);
    }
    async parseUpload(uploadId) {
        const upload = await this.uploadRepository.findOne({
            where: { id: uploadId },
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
        const file = upload.files[0];
        if (!file) {
            throw new common_1.BadRequestException('Inventory upload file is missing');
        }
        await this.uploadRepository.update({ id: upload.id }, {
            status: inventory_upload_status_enum_1.InventoryUploadStatus.PARSING,
            failedAt: null,
            lastError: null,
        });
        try {
            const buffer = await this.storageService.readStoredFile(file.storagePath);
            const worksheetRows = this.extractWorksheetRows(buffer);
            if (worksheetRows.length === 0) {
                throw new common_1.BadRequestException('Uploaded file does not contain any rows');
            }
            const headers = Object.keys(worksheetRows[0] ?? {}).map((header) => normalizeHeader(header));
            const uploadType = upload.uploadType ?? this.detectUploadType(headers) ?? null;
            if (!uploadType || !SUPPORTED_UPLOAD_TYPES.has(uploadType)) {
                throw new common_1.BadRequestException('Upload type is required or could not be inferred from the file structure');
            }
            const [products, locations] = await Promise.all([
                this.productRepository.find({
                    where: {
                        bakeryId: upload.bakeryId,
                    },
                    relations: {
                        variants: true,
                    },
                    order: {
                        createdAt: 'ASC',
                    },
                }),
                this.locationRepository.find({
                    where: {
                        bakeryId: upload.bakeryId,
                    },
                    order: {
                        createdAt: 'ASC',
                    },
                }),
            ]);
            const itemIndex = this.buildItemIndex(products);
            const locationIndex = this.buildLocationIndex(locations);
            const fingerprints = new Set();
            const counters = {
                totalRows: worksheetRows.length,
                validRows: 0,
                invalidRows: 0,
                warningRows: 0,
                unresolvedMappings: 0,
            };
            await this.dataSource.transaction(async (manager) => {
                await manager.delete(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                    uploadId: upload.id,
                });
                await manager.delete(inventory_upload_mapping_entity_1.InventoryUploadMapping, {
                    uploadId: upload.id,
                });
                await manager.delete(inventory_upload_error_entity_1.InventoryUploadError, {
                    uploadId: upload.id,
                });
                await manager.delete(inventory_upload_row_entity_1.InventoryUploadRow, {
                    uploadId: upload.id,
                });
                for (const [index, sourceRow] of worksheetRows.entries()) {
                    const rowNumber = index + 2;
                    const normalizedRow = this.normalizeRow(sourceRow, rowNumber, uploadType);
                    const issues = [];
                    const mappings = [];
                    const fingerprint = (0, crypto_1.createHash)('sha1')
                        .update(JSON.stringify({
                        uploadType,
                        itemReference: normalizedRow.itemReference,
                        locationReference: normalizedRow.locationReference,
                        targetLocationReference: normalizedRow.targetLocationReference,
                        quantity: normalizedRow.quantity,
                        reference: normalizedRow.reference,
                        batchCode: normalizedRow.batchCode,
                    }))
                        .digest('hex');
                    if (fingerprints.has(fingerprint)) {
                        issues.push({
                            severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.WARNING,
                            code: 'DUPLICATE_ROW',
                            message: 'This row duplicates a previous normalized transaction',
                        });
                    }
                    else {
                        fingerprints.add(fingerprint);
                    }
                    const itemMatch = normalizedRow.itemReference
                        ? this.resolveItem(normalizedRow.itemReference, itemIndex)
                        : null;
                    const locationMatch = normalizedRow.locationReference
                        ? this.resolveLocation(normalizedRow.locationReference, locationIndex)
                        : null;
                    const targetLocationMatch = normalizedRow.targetLocationReference
                        ? this.resolveLocation(normalizedRow.targetLocationReference, locationIndex)
                        : null;
                    if (normalizedRow.itemReference) {
                        mappings.push(manager.create(inventory_upload_mapping_entity_1.InventoryUploadMapping, {
                            uploadId: upload.id,
                            bakeryId: upload.bakeryId,
                            mappingType: 'ITEM',
                            sourceValue: normalizedRow.itemReference,
                            resolvedEntityType: itemMatch?.productVariantId
                                ? 'product_variant'
                                : itemMatch?.productId
                                    ? 'product'
                                    : null,
                            resolvedEntityId: itemMatch?.productVariantId ?? itemMatch?.productId ?? null,
                            strategy: itemMatch?.strategy ?? 'unresolved',
                            confidence: itemMatch?.confidence ?? 0,
                            isApplied: itemMatch !== null,
                        }));
                    }
                    if (normalizedRow.locationReference) {
                        mappings.push(manager.create(inventory_upload_mapping_entity_1.InventoryUploadMapping, {
                            uploadId: upload.id,
                            bakeryId: upload.bakeryId,
                            mappingType: 'LOCATION',
                            sourceValue: normalizedRow.locationReference,
                            resolvedEntityType: locationMatch ? 'location' : null,
                            resolvedEntityId: locationMatch?.locationId ?? null,
                            strategy: locationMatch?.strategy ?? 'unresolved',
                            confidence: locationMatch?.confidence ?? 0,
                            isApplied: locationMatch !== null,
                        }));
                    }
                    if (normalizedRow.targetLocationReference) {
                        mappings.push(manager.create(inventory_upload_mapping_entity_1.InventoryUploadMapping, {
                            uploadId: upload.id,
                            bakeryId: upload.bakeryId,
                            mappingType: 'TARGET_LOCATION',
                            sourceValue: normalizedRow.targetLocationReference,
                            resolvedEntityType: targetLocationMatch ? 'location' : null,
                            resolvedEntityId: targetLocationMatch?.locationId ?? null,
                            strategy: targetLocationMatch?.strategy ?? 'unresolved',
                            confidence: targetLocationMatch?.confidence ?? 0,
                            isApplied: targetLocationMatch !== null,
                        }));
                    }
                    this.validateNormalizedRow(normalizedRow, uploadType, itemMatch, locationMatch, targetLocationMatch, issues);
                    const rowStatus = deriveRowStatus(issues);
                    if (rowStatus === inventory_upload_row_status_enum_1.InventoryUploadRowStatus.INVALID) {
                        counters.invalidRows += 1;
                    }
                    else {
                        counters.validRows += 1;
                    }
                    if (rowStatus === inventory_upload_row_status_enum_1.InventoryUploadRowStatus.WARNING ||
                        issues.some((issue) => issue.severity === inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.WARNING)) {
                        counters.warningRows += 1;
                    }
                    if (!itemMatch || !locationMatch) {
                        counters.unresolvedMappings += 1;
                    }
                    const rowEntity = await manager.save(inventory_upload_row_entity_1.InventoryUploadRow, manager.create(inventory_upload_row_entity_1.InventoryUploadRow, {
                        uploadId: upload.id,
                        bakeryId: upload.bakeryId,
                        rowNumber,
                        status: rowStatus,
                        rawData: normalizedRow.rawData,
                        normalizedData: normalizedRow.normalizedData,
                        resolvedProductId: itemMatch?.productId ?? null,
                        resolvedProductVariantId: itemMatch?.productVariantId ?? null,
                        resolvedLocationId: locationMatch?.locationId ?? null,
                        resolvedTargetLocationId: targetLocationMatch?.locationId ?? null,
                        errorCount: issues.filter((issue) => issue.severity === inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR).length,
                        warningCount: issues.filter((issue) => issue.severity === inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.WARNING).length,
                        fingerprint,
                    }));
                    if (mappings.length > 0) {
                        await manager.save(inventory_upload_mapping_entity_1.InventoryUploadMapping, mappings.map((mapping) => manager.merge(inventory_upload_mapping_entity_1.InventoryUploadMapping, mapping, {
                            uploadRowId: rowEntity.id,
                        })));
                    }
                    if (issues.length > 0) {
                        await manager.save(inventory_upload_error_entity_1.InventoryUploadError, issues.map((issue) => manager.create(inventory_upload_error_entity_1.InventoryUploadError, {
                            uploadId: upload.id,
                            bakeryId: upload.bakeryId,
                            uploadRowId: rowEntity.id,
                            rowNumber,
                            fieldName: issue.fieldName ?? null,
                            severity: issue.severity,
                            code: issue.code,
                            message: issue.message,
                            details: issue.details ?? null,
                        })));
                    }
                    if (rowStatus !== inventory_upload_row_status_enum_1.InventoryUploadRowStatus.INVALID) {
                        const stagingTransactions = this.buildStagingTransactions(upload, rowEntity, normalizedRow, uploadType, itemMatch, locationMatch, targetLocationMatch);
                        if (stagingTransactions.length > 0) {
                            await manager.save(inventory_staging_transaction_entity_1.InventoryStagingTransaction, stagingTransactions);
                        }
                    }
                }
                const nextStatus = counters.validRows === 0
                    ? inventory_upload_status_enum_1.InventoryUploadStatus.FAILED
                    : counters.invalidRows > 0
                        ? inventory_upload_status_enum_1.InventoryUploadStatus.PARTIALLY_VALID
                        : inventory_upload_status_enum_1.InventoryUploadStatus.VALIDATED;
                await manager.update(inventory_upload_entity_1.InventoryUpload, { id: upload.id }, {
                    uploadType,
                    status: nextStatus,
                    totalRows: counters.totalRows,
                    validRows: counters.validRows,
                    invalidRows: counters.invalidRows,
                    warningRows: counters.warningRows,
                    failedAt: nextStatus === inventory_upload_status_enum_1.InventoryUploadStatus.FAILED ? new Date() : null,
                    parsingSummary: {
                        uploadType,
                        unresolvedMappings: counters.unresolvedMappings,
                    },
                });
            });
            const parsedUpload = await this.getUpload(upload.id, upload.bakeryId);
            await this.outboxService.recordEvent({
                bakeryId: upload.bakeryId,
                eventName: 'inventory.upload.parsed',
                payload: {
                    uploadId: upload.id,
                    uploadType,
                    status: parsedUpload.status,
                    totalRows: parsedUpload.totalRows,
                    validRows: parsedUpload.validRows,
                    invalidRows: parsedUpload.invalidRows,
                    warningRows: parsedUpload.warningRows,
                },
            });
            const notificationSeverity = parsedUpload.status === inventory_upload_status_enum_1.InventoryUploadStatus.FAILED
                ? notification_severity_enum_1.NotificationSeverity.CRITICAL
                : parsedUpload.status === inventory_upload_status_enum_1.InventoryUploadStatus.PARTIALLY_VALID
                    ? notification_severity_enum_1.NotificationSeverity.WARNING
                    : notification_severity_enum_1.NotificationSeverity.INFO;
            await this.notificationService.createOperationalNotification({
                bakeryId: upload.bakeryId,
                severity: notificationSeverity,
                category: 'inventory_upload',
                title: parsedUpload.status === inventory_upload_status_enum_1.InventoryUploadStatus.FAILED
                    ? 'Inventory upload failed validation'
                    : parsedUpload.status === inventory_upload_status_enum_1.InventoryUploadStatus.PARTIALLY_VALID
                        ? 'Inventory upload requires review'
                        : 'Inventory upload validated',
                message: parsedUpload.status === inventory_upload_status_enum_1.InventoryUploadStatus.FAILED
                    ? `No rows could be committed from upload ${file.originalName}.`
                    : `${parsedUpload.validRows} rows are ready for commit from upload ${file.originalName}.`,
                entityType: 'inventory_upload',
                entityId: upload.id,
                audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF],
                metadata: {
                    uploadId: upload.id,
                    uploadType,
                    invalidRows: parsedUpload.invalidRows,
                    warningRows: parsedUpload.warningRows,
                },
            });
            if (parsedUpload.parsingSummary?.unresolvedMappings ?? 0 > 0) {
                await this.notificationService.createOperationalNotification({
                    bakeryId: upload.bakeryId,
                    severity: notification_severity_enum_1.NotificationSeverity.WARNING,
                    category: 'inventory_mapping',
                    title: 'Inventory upload has unresolved mappings',
                    message: `${parsedUpload.parsingSummary?.unresolvedMappings ?? 0} rows need item or branch mapping review before trustable commit outcomes.`,
                    entityType: 'inventory_upload',
                    entityId: upload.id,
                    audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN],
                    metadata: {
                        uploadId: upload.id,
                        unresolvedMappings: parsedUpload.parsingSummary?.unresolvedMappings,
                    },
                });
            }
            return parsedUpload;
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'Inventory upload parsing failed';
            this.logger.error(`Failed to parse upload ${upload.id}: ${message}`);
            await this.uploadRepository.update({ id: upload.id }, {
                status: inventory_upload_status_enum_1.InventoryUploadStatus.FAILED,
                lastError: message,
                failedAt: new Date(),
            });
            await this.notificationService.createOperationalNotification({
                bakeryId: upload.bakeryId,
                severity: notification_severity_enum_1.NotificationSeverity.CRITICAL,
                category: 'inventory_upload',
                title: 'Inventory upload parsing failed',
                message,
                entityType: 'inventory_upload',
                entityId: upload.id,
                audienceRoles: [user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN],
                metadata: {
                    uploadId: upload.id,
                    fileName: file.originalName,
                },
            });
            throw error;
        }
    }
    async getUpload(uploadId, bakeryId) {
        const upload = await this.uploadRepository.findOne({
            where: {
                id: uploadId,
                bakeryId,
            },
        });
        if (!upload) {
            throw new common_1.NotFoundException('Inventory upload not found');
        }
        return upload;
    }
    extractWorksheetRows(buffer) {
        const workbook = XLSX.read(buffer, {
            type: 'buffer',
            cellDates: false,
        });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
            return [];
        }
        const firstSheet = workbook.Sheets[firstSheetName];
        return XLSX.utils.sheet_to_json(firstSheet, {
            defval: null,
            raw: false,
        });
    }
    detectUploadType(headers) {
        if (headers.some((header) => ['destinationbranch', 'destinationlocation', 'tolocation', 'tobranch'].includes(header))) {
            return inventory_upload_type_enum_1.InventoryUploadType.STOCK_TRANSFER;
        }
        if (headers.some((header) => ['lowstockthreshold', 'reorderpoint', 'reorderquantity'].includes(header))) {
            return inventory_upload_type_enum_1.InventoryUploadType.REORDER_THRESHOLD_CONFIG;
        }
        if (headers.some((header) => ['adjustment', 'adjustmentquantity', 'delta'].includes(header))) {
            return inventory_upload_type_enum_1.InventoryUploadType.STOCK_ADJUSTMENT;
        }
        if (headers.some((header) => ['grn', 'goodsreceipt', 'receivedquantity', 'unitcost'].includes(header))) {
            return inventory_upload_type_enum_1.InventoryUploadType.STOCK_INWARD;
        }
        if (headers.some((header) => ['wastage', 'expirydate'].includes(header))) {
            return inventory_upload_type_enum_1.InventoryUploadType.WASTAGE_EXPIRY_REMOVAL;
        }
        return inventory_upload_type_enum_1.InventoryUploadType.OPENING_STOCK;
    }
    buildItemIndex(products) {
        const bySku = new Map();
        const byName = new Map();
        for (const product of products) {
            if (product.sku) {
                bySku.set(normalizeLookup(product.sku), {
                    productId: product.id,
                    productVariantId: null,
                    sourceValue: product.sku,
                    strategy: 'product_sku',
                    confidence: 1,
                });
            }
            byName.set(normalizeLookup(product.name), {
                productId: product.id,
                productVariantId: null,
                sourceValue: product.name,
                strategy: 'product_name',
                confidence: 0.8,
            });
            for (const variant of product.variants ?? []) {
                if (variant.sku) {
                    bySku.set(normalizeLookup(variant.sku), {
                        productId: product.id,
                        productVariantId: variant.id,
                        sourceValue: variant.sku,
                        strategy: 'variant_sku',
                        confidence: 1,
                    });
                }
                byName.set(normalizeLookup(`${product.name} ${variant.name}`), {
                    productId: product.id,
                    productVariantId: variant.id,
                    sourceValue: `${product.name} ${variant.name}`,
                    strategy: 'composite_name',
                    confidence: 0.75,
                });
                byName.set(normalizeLookup(variant.name), {
                    productId: product.id,
                    productVariantId: variant.id,
                    sourceValue: variant.name,
                    strategy: 'variant_name',
                    confidence: 0.65,
                });
            }
        }
        return {
            byName,
            bySku,
        };
    }
    buildLocationIndex(locations) {
        const byId = new Map();
        const byName = new Map();
        const bySlug = new Map();
        for (const location of locations) {
            byId.set(location.id, {
                locationId: location.id,
                sourceValue: location.id,
                strategy: 'location_id',
                confidence: 1,
            });
            bySlug.set(normalizeLookup(location.slug), {
                locationId: location.id,
                sourceValue: location.slug,
                strategy: 'location_slug',
                confidence: 0.95,
            });
            byName.set(normalizeLookup(location.name), {
                locationId: location.id,
                sourceValue: location.name,
                strategy: 'location_name',
                confidence: 0.85,
            });
        }
        return {
            byId,
            byName,
            bySlug,
        };
    }
    normalizeRow(rawRow, rowNumber, uploadType) {
        const normalizedRecord = Object.fromEntries(Object.entries(rawRow).map(([key, value]) => [normalizeHeader(key), value]));
        const unit = extractString(normalizedRecord, [
            'unit',
            'uom',
            'baseunit',
        ]);
        const quantity = parseQuantity(extractValue(normalizedRecord, [
            'quantity',
            'qty',
            'stockquantity',
            'receivedquantity',
            'adjustmentquantity',
            'transferquantity',
            'wastagequantity',
            'openingstock',
        ]), unit);
        return {
            rowNumber,
            rawData: rawRow,
            normalizedData: normalizedRecord,
            itemReference: extractString(normalizedRecord, [
                'sku',
                'itemsku',
                'variantsku',
                'productsku',
                'barcode',
                'itemcode',
                'item',
                'product',
                'productname',
                'variant',
                'name',
            ]) ?? null,
            locationReference: extractString(normalizedRecord, [
                'locationid',
                'location',
                'branch',
                'branchname',
                'locationslug',
                'branchslug',
                'sourcebranch',
                'sourcelocation',
            ]) ?? null,
            targetLocationReference: extractString(normalizedRecord, [
                'destinationlocation',
                'destinationbranch',
                'tolocation',
                'tobranch',
            ]) ?? null,
            quantity,
            unitCost: parseDecimal(extractValue(normalizedRecord, ['unitcost', 'cost', 'unitprice'])),
            batchCode: extractString(normalizedRecord, ['batchcode', 'batch', 'lot']) ?? null,
            manufacturedAt: parseDateValue(extractValue(normalizedRecord, ['manufacturedate', 'manufacturedat'])),
            expiresAt: parseDateValue(extractValue(normalizedRecord, ['expirydate', 'expiresat', 'expiry'])),
            reference: extractString(normalizedRecord, [
                'reference',
                'grn',
                'ponumber',
                'documentnumber',
            ]) ?? null,
            reason: extractString(normalizedRecord, ['reason', 'remarks', 'comment']) ?? null,
            lowStockThreshold: parseInteger(extractValue(normalizedRecord, ['lowstockthreshold'])),
            reorderPoint: parseInteger(extractValue(normalizedRecord, ['reorderpoint'])),
            reorderQuantity: parseInteger(extractValue(normalizedRecord, ['reorderquantity'])),
            detectedUploadType: uploadType,
        };
    }
    resolveItem(reference, itemIndex) {
        const normalized = normalizeLookup(reference);
        return itemIndex.bySku.get(normalized) ?? itemIndex.byName.get(normalized) ?? null;
    }
    resolveLocation(reference, locationIndex) {
        const normalized = normalizeLookup(reference);
        return (locationIndex.byId.get(reference) ??
            locationIndex.bySlug.get(normalized) ??
            locationIndex.byName.get(normalized) ??
            null);
    }
    validateNormalizedRow(row, uploadType, itemMatch, locationMatch, targetLocationMatch, issues) {
        if (!row.itemReference) {
            issues.push({
                fieldName: 'item',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'ITEM_REQUIRED',
                message: 'Item reference is required',
            });
        }
        else if (!itemMatch) {
            issues.push({
                fieldName: 'item',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'ITEM_UNRESOLVED',
                message: 'Item could not be resolved to a product or variant',
            });
        }
        if (!row.locationReference) {
            issues.push({
                fieldName: 'location',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'LOCATION_REQUIRED',
                message: 'Branch or location reference is required',
            });
        }
        else if (!locationMatch) {
            issues.push({
                fieldName: 'location',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'LOCATION_UNRESOLVED',
                message: 'Branch or location could not be resolved',
            });
        }
        if (uploadType === inventory_upload_type_enum_1.InventoryUploadType.STOCK_TRANSFER) {
            if (!row.targetLocationReference) {
                issues.push({
                    fieldName: 'targetLocation',
                    severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                    code: 'TARGET_LOCATION_REQUIRED',
                    message: 'Destination branch or location is required for transfers',
                });
            }
            else if (!targetLocationMatch) {
                issues.push({
                    fieldName: 'targetLocation',
                    severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                    code: 'TARGET_LOCATION_UNRESOLVED',
                    message: 'Destination branch or location could not be resolved',
                });
            }
            else if (locationMatch && locationMatch.locationId === targetLocationMatch.locationId) {
                issues.push({
                    fieldName: 'targetLocation',
                    severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                    code: 'TRANSFER_LOCATION_DUPLICATE',
                    message: 'Transfer source and destination cannot be the same',
                });
            }
        }
        if (uploadType === inventory_upload_type_enum_1.InventoryUploadType.REORDER_THRESHOLD_CONFIG) {
            if (row.lowStockThreshold === null &&
                row.reorderPoint === null &&
                row.reorderQuantity === null) {
                issues.push({
                    fieldName: 'lowStockThreshold',
                    severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                    code: 'THRESHOLD_VALUES_REQUIRED',
                    message: 'At least one threshold field is required',
                });
            }
            return;
        }
        if (row.quantity === null || Number.isNaN(row.quantity)) {
            issues.push({
                fieldName: 'quantity',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'QUANTITY_REQUIRED',
                message: 'Quantity is required and must map to a supported base unit',
            });
        }
        if (row.quantity !== null && Math.abs(row.quantity) > 5000) {
            issues.push({
                fieldName: 'quantity',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.WARNING,
                code: 'QUANTITY_ANOMALY',
                message: 'Quantity is unusually high and should be reviewed',
            });
        }
        if (row.expiresAt &&
            Number.isNaN(row.expiresAt.getTime())) {
            issues.push({
                fieldName: 'expiresAt',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'INVALID_EXPIRY_DATE',
                message: 'Expiry date could not be parsed',
            });
        }
        if (row.manufacturedAt &&
            row.expiresAt &&
            row.manufacturedAt.getTime() > row.expiresAt.getTime()) {
            issues.push({
                fieldName: 'expiresAt',
                severity: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR,
                code: 'EXPIRY_BEFORE_MANUFACTURE',
                message: 'Expiry date cannot precede manufacture date',
            });
        }
    }
    buildStagingTransactions(upload, row, normalizedRow, uploadType, itemMatch, locationMatch, targetLocationMatch) {
        if (!itemMatch || !locationMatch) {
            return [];
        }
        if (uploadType === inventory_upload_type_enum_1.InventoryUploadType.REORDER_THRESHOLD_CONFIG) {
            return [
                this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                    uploadId: upload.id,
                    uploadRowId: row.id,
                    bakeryId: upload.bakeryId,
                    locationId: locationMatch.locationId,
                    productId: itemMatch.productId,
                    productVariantId: itemMatch.productVariantId,
                    movementType: null,
                    quantityChange: null,
                    unitCost: null,
                    batchCode: normalizedRow.batchCode,
                    manufacturedAt: normalizedRow.manufacturedAt,
                    expiresAt: normalizedRow.expiresAt,
                    reference: normalizedRow.reference,
                    reason: normalizedRow.reason,
                    metadata: {
                        action: 'threshold_config',
                        lowStockThreshold: normalizedRow.lowStockThreshold,
                        reorderPoint: normalizedRow.reorderPoint,
                        reorderQuantity: normalizedRow.reorderQuantity,
                    },
                }),
            ];
        }
        const quantityChange = uploadType === inventory_upload_type_enum_1.InventoryUploadType.WASTAGE_EXPIRY_REMOVAL
            ? -Math.abs(normalizedRow.quantity ?? 0)
            : uploadType === inventory_upload_type_enum_1.InventoryUploadType.STOCK_ADJUSTMENT
                ? normalizedRow.quantity ?? 0
                : Math.abs(normalizedRow.quantity ?? 0);
        const commonShape = {
            uploadId: upload.id,
            uploadRowId: row.id,
            bakeryId: upload.bakeryId,
            productId: itemMatch.productId,
            productVariantId: itemMatch.productVariantId,
            unitCost: normalizedRow.unitCost,
            batchCode: normalizedRow.batchCode,
            manufacturedAt: normalizedRow.manufacturedAt,
            expiresAt: normalizedRow.expiresAt,
            reference: normalizedRow.reference,
            reason: normalizedRow.reason,
            metadata: {
                uploadType,
                rowNumber: normalizedRow.rowNumber,
            },
        };
        switch (uploadType) {
            case inventory_upload_type_enum_1.InventoryUploadType.OPENING_STOCK:
                return [
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: locationMatch.locationId,
                        targetLocationId: null,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.INITIAL_STOCK,
                        quantityChange: Math.abs(quantityChange),
                    }),
                ];
            case inventory_upload_type_enum_1.InventoryUploadType.STOCK_INWARD:
                return [
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: locationMatch.locationId,
                        targetLocationId: null,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.RESTOCK,
                        quantityChange: Math.abs(quantityChange),
                    }),
                ];
            case inventory_upload_type_enum_1.InventoryUploadType.STOCK_ADJUSTMENT:
                return [
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: locationMatch.locationId,
                        targetLocationId: null,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.MANUAL_ADJUSTMENT,
                        quantityChange,
                    }),
                ];
            case inventory_upload_type_enum_1.InventoryUploadType.WASTAGE_EXPIRY_REMOVAL:
                return [
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: locationMatch.locationId,
                        targetLocationId: null,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.WASTE,
                        quantityChange: -Math.abs(quantityChange),
                    }),
                ];
            case inventory_upload_type_enum_1.InventoryUploadType.STOCK_TRANSFER:
                if (!targetLocationMatch) {
                    return [];
                }
                return [
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: locationMatch.locationId,
                        targetLocationId: targetLocationMatch.locationId,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.TRANSFER_OUT,
                        quantityChange: -Math.abs(quantityChange),
                    }),
                    this.dataSource.manager.create(inventory_staging_transaction_entity_1.InventoryStagingTransaction, {
                        ...commonShape,
                        locationId: targetLocationMatch.locationId,
                        targetLocationId: locationMatch.locationId,
                        movementType: inventory_movement_type_enum_1.InventoryMovementType.TRANSFER_IN,
                        quantityChange: Math.abs(quantityChange),
                        metadata: {
                            uploadType,
                            rowNumber: normalizedRow.rowNumber,
                            sourceLocationId: locationMatch.locationId,
                        },
                    }),
                ];
            default:
                return [];
        }
    }
};
exports.InventoryParserService = InventoryParserService;
exports.InventoryParserService = InventoryParserService = InventoryParserService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(inventory_upload_entity_1.InventoryUpload)),
    __param(2, (0, typeorm_1.InjectRepository)(inventory_upload_file_entity_1.InventoryUploadFile)),
    __param(3, (0, typeorm_1.InjectRepository)(product_entity_1.Product)),
    __param(4, (0, typeorm_1.InjectRepository)(location_entity_1.Location)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        inventory_upload_storage_service_1.InventoryUploadStorageService,
        notification_service_1.NotificationService,
        outbox_service_1.OutboxService])
], InventoryParserService);
function deriveRowStatus(issues) {
    if (issues.some((issue) => issue.severity === inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.ERROR)) {
        return inventory_upload_row_status_enum_1.InventoryUploadRowStatus.INVALID;
    }
    if (issues.some((issue) => issue.severity === inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity.WARNING)) {
        return inventory_upload_row_status_enum_1.InventoryUploadRowStatus.WARNING;
    }
    return inventory_upload_row_status_enum_1.InventoryUploadRowStatus.VALID;
}
function normalizeHeader(value) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');
}
function normalizeLookup(value) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function extractValue(row, candidates) {
    for (const candidate of candidates) {
        if (candidate in row) {
            return row[candidate];
        }
    }
    return null;
}
function extractString(row, candidates) {
    const value = extractValue(row, candidates);
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    return null;
}
function parseDecimal(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const numeric = Number(String(value).replace(/,/g, ''));
    return Number.isFinite(numeric) ? numeric : null;
}
function parseInteger(value) {
    const parsed = parseDecimal(value);
    if (parsed === null) {
        return null;
    }
    return Math.round(parsed);
}
function parseQuantity(value, unit) {
    const parsed = parseDecimal(value);
    if (parsed === null) {
        return null;
    }
    const factor = unitToFactor(unit);
    if (factor === null) {
        return null;
    }
    const quantity = parsed * factor;
    return Number.isInteger(quantity) ? quantity : Math.round(quantity);
}
function unitToFactor(unit) {
    if (!unit) {
        return 1;
    }
    switch (normalizeLookup(unit)) {
        case 'pc':
        case 'pcs':
        case 'piece':
        case 'pieces':
        case 'unit':
        case 'units':
            return 1;
        case 'dozen':
            return 12;
        case 'half dozen':
            return 6;
        default:
            return null;
    }
}
function parseDateValue(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value === 'number') {
        const parsed = XLSX.SSF.parse_date_code(value);
        if (!parsed) {
            return null;
        }
        return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H, parsed.M, parsed.S));
    }
    const parsed = new Date(String(value));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}
