import { createHash } from 'crypto';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import * as XLSX from 'xlsx';
import { DataSource, Repository } from 'typeorm';
import { InventoryMovementType } from '../../../common/enums/inventory-movement-type.enum';
import { InventoryUploadErrorSeverity } from '../../../common/enums/inventory-upload-error-severity.enum';
import { InventoryUploadRowStatus } from '../../../common/enums/inventory-upload-row-status.enum';
import { InventoryUploadStatus } from '../../../common/enums/inventory-upload-status.enum';
import { InventoryUploadType } from '../../../common/enums/inventory-upload-type.enum';
import { NotificationSeverity } from '../../../common/enums/notification-severity.enum';
import { UserRole } from '../../../common/enums/user-role.enum';
import { Location } from '../../location/entities/location.entity';
import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { NotificationService } from '../../notification/notification.service';
import { OutboxService } from '../../outbox/outbox.service';
import { InventoryStagingTransaction } from '../entities/inventory-staging-transaction.entity';
import { InventoryUploadError } from '../entities/inventory-upload-error.entity';
import { InventoryUploadFile } from '../entities/inventory-upload-file.entity';
import { InventoryUploadMapping } from '../entities/inventory-upload-mapping.entity';
import { InventoryUploadRow } from '../entities/inventory-upload-row.entity';
import { InventoryUpload } from '../entities/inventory-upload.entity';
import {
  NormalizedUploadRow,
  ParsedUploadIssue,
  ResolvedItemMatch,
  ResolvedLocationMatch,
} from '../types/inventory-upload.types';
import { InventoryUploadStorageService } from './inventory-upload-storage.service';

type ItemIndex = {
  byName: Map<string, ResolvedItemMatch>;
  bySku: Map<string, ResolvedItemMatch>;
};

type LocationIndex = {
  byId: Map<string, ResolvedLocationMatch>;
  byName: Map<string, ResolvedLocationMatch>;
  bySlug: Map<string, ResolvedLocationMatch>;
};

const SUPPORTED_UPLOAD_TYPES = new Set<InventoryUploadType>([
  InventoryUploadType.OPENING_STOCK,
  InventoryUploadType.STOCK_INWARD,
  InventoryUploadType.STOCK_TRANSFER,
  InventoryUploadType.STOCK_ADJUSTMENT,
  InventoryUploadType.WASTAGE_EXPIRY_REMOVAL,
  InventoryUploadType.REORDER_THRESHOLD_CONFIG,
]);

@Injectable()
export class InventoryParserService {
  private readonly logger = new Logger(InventoryParserService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(InventoryUpload)
    private readonly uploadRepository: Repository<InventoryUpload>,
    @InjectRepository(InventoryUploadFile)
    private readonly uploadFileRepository: Repository<InventoryUploadFile>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Location)
    private readonly locationRepository: Repository<Location>,
    private readonly storageService: InventoryUploadStorageService,
    private readonly notificationService: NotificationService,
    private readonly outboxService: OutboxService,
  ) {}

  async parseUpload(uploadId: string): Promise<InventoryUpload> {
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
      throw new NotFoundException('Inventory upload not found');
    }

    const file = upload.files[0];

    if (!file) {
      throw new BadRequestException('Inventory upload file is missing');
    }

    await this.uploadRepository.update(
      { id: upload.id },
      {
        status: InventoryUploadStatus.PARSING,
        failedAt: null,
        lastError: null,
      },
    );

    try {
      const buffer = await this.storageService.readStoredFile(file.storagePath);
      const worksheetRows = this.extractWorksheetRows(buffer);

      if (worksheetRows.length === 0) {
        throw new BadRequestException('Uploaded file does not contain any rows');
      }

      const headers = Object.keys(worksheetRows[0] ?? {}).map((header) =>
        normalizeHeader(header),
      );
      const uploadType =
        upload.uploadType ?? this.detectUploadType(headers) ?? null;

      if (!uploadType || !SUPPORTED_UPLOAD_TYPES.has(uploadType)) {
        throw new BadRequestException(
          'Upload type is required or could not be inferred from the file structure',
        );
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
      const fingerprints = new Set<string>();

      const counters = {
        totalRows: worksheetRows.length,
        validRows: 0,
        invalidRows: 0,
        warningRows: 0,
        unresolvedMappings: 0,
      };

      await this.dataSource.transaction(async (manager) => {
        await manager.delete(InventoryStagingTransaction, {
          uploadId: upload.id,
        });
        await manager.delete(InventoryUploadMapping, {
          uploadId: upload.id,
        });
        await manager.delete(InventoryUploadError, {
          uploadId: upload.id,
        });
        await manager.delete(InventoryUploadRow, {
          uploadId: upload.id,
        });

        for (const [index, sourceRow] of worksheetRows.entries()) {
          const rowNumber = index + 2;
          const normalizedRow = this.normalizeRow(sourceRow, rowNumber, uploadType);
          const issues: ParsedUploadIssue[] = [];
          const mappings: InventoryUploadMapping[] = [];

          const fingerprint = createHash('sha1')
            .update(
              JSON.stringify({
                uploadType,
                itemReference: normalizedRow.itemReference,
                locationReference: normalizedRow.locationReference,
                targetLocationReference: normalizedRow.targetLocationReference,
                quantity: normalizedRow.quantity,
                reference: normalizedRow.reference,
                batchCode: normalizedRow.batchCode,
              }),
            )
            .digest('hex');

          if (fingerprints.has(fingerprint)) {
            issues.push({
              severity: InventoryUploadErrorSeverity.WARNING,
              code: 'DUPLICATE_ROW',
              message: 'This row duplicates a previous normalized transaction',
            });
          } else {
            fingerprints.add(fingerprint);
          }

          const itemMatch = normalizedRow.itemReference
            ? this.resolveItem(normalizedRow.itemReference, itemIndex)
            : null;
          const locationMatch = normalizedRow.locationReference
            ? this.resolveLocation(normalizedRow.locationReference, locationIndex)
            : null;
          const targetLocationMatch = normalizedRow.targetLocationReference
            ? this.resolveLocation(
                normalizedRow.targetLocationReference,
                locationIndex,
              )
            : null;

          if (normalizedRow.itemReference) {
            mappings.push(
              manager.create(InventoryUploadMapping, {
                uploadId: upload.id,
                bakeryId: upload.bakeryId,
                mappingType: 'ITEM',
                sourceValue: normalizedRow.itemReference,
                resolvedEntityType: itemMatch?.productVariantId
                  ? 'product_variant'
                  : itemMatch?.productId
                    ? 'product'
                    : null,
                resolvedEntityId:
                  itemMatch?.productVariantId ?? itemMatch?.productId ?? null,
                strategy: itemMatch?.strategy ?? 'unresolved',
                confidence: itemMatch?.confidence ?? 0,
                isApplied: itemMatch !== null,
              }),
            );
          }

          if (normalizedRow.locationReference) {
            mappings.push(
              manager.create(InventoryUploadMapping, {
                uploadId: upload.id,
                bakeryId: upload.bakeryId,
                mappingType: 'LOCATION',
                sourceValue: normalizedRow.locationReference,
                resolvedEntityType: locationMatch ? 'location' : null,
                resolvedEntityId: locationMatch?.locationId ?? null,
                strategy: locationMatch?.strategy ?? 'unresolved',
                confidence: locationMatch?.confidence ?? 0,
                isApplied: locationMatch !== null,
              }),
            );
          }

          if (normalizedRow.targetLocationReference) {
            mappings.push(
              manager.create(InventoryUploadMapping, {
                uploadId: upload.id,
                bakeryId: upload.bakeryId,
                mappingType: 'TARGET_LOCATION',
                sourceValue: normalizedRow.targetLocationReference,
                resolvedEntityType: targetLocationMatch ? 'location' : null,
                resolvedEntityId: targetLocationMatch?.locationId ?? null,
                strategy: targetLocationMatch?.strategy ?? 'unresolved',
                confidence: targetLocationMatch?.confidence ?? 0,
                isApplied: targetLocationMatch !== null,
              }),
            );
          }

          this.validateNormalizedRow(
            normalizedRow,
            uploadType,
            itemMatch,
            locationMatch,
            targetLocationMatch,
            issues,
          );

          const rowStatus = deriveRowStatus(issues);
          if (rowStatus === InventoryUploadRowStatus.INVALID) {
            counters.invalidRows += 1;
          } else {
            counters.validRows += 1;
          }

          if (
            rowStatus === InventoryUploadRowStatus.WARNING ||
            issues.some(
              (issue) => issue.severity === InventoryUploadErrorSeverity.WARNING,
            )
          ) {
            counters.warningRows += 1;
          }

          if (!itemMatch || !locationMatch) {
            counters.unresolvedMappings += 1;
          }

          const rowEntity = await manager.save(
            InventoryUploadRow,
            manager.create(InventoryUploadRow, {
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
              errorCount: issues.filter(
                (issue) => issue.severity === InventoryUploadErrorSeverity.ERROR,
              ).length,
              warningCount: issues.filter(
                (issue) => issue.severity === InventoryUploadErrorSeverity.WARNING,
              ).length,
              fingerprint,
            }),
          );

          if (mappings.length > 0) {
            await manager.save(
              InventoryUploadMapping,
              mappings.map((mapping) =>
                manager.merge(InventoryUploadMapping, mapping, {
                  uploadRowId: rowEntity.id,
                }),
              ),
            );
          }

          if (issues.length > 0) {
            await manager.save(
              InventoryUploadError,
              issues.map((issue) =>
                manager.create(InventoryUploadError, {
                  uploadId: upload.id,
                  bakeryId: upload.bakeryId,
                  uploadRowId: rowEntity.id,
                  rowNumber,
                  fieldName: issue.fieldName ?? null,
                  severity: issue.severity,
                  code: issue.code,
                  message: issue.message,
                  details: issue.details ?? null,
                }),
              ),
            );
          }

          if (rowStatus !== InventoryUploadRowStatus.INVALID) {
            const stagingTransactions = this.buildStagingTransactions(
              upload,
              rowEntity,
              normalizedRow,
              uploadType,
              itemMatch,
              locationMatch,
              targetLocationMatch,
            );

            if (stagingTransactions.length > 0) {
              await manager.save(InventoryStagingTransaction, stagingTransactions);
            }
          }
        }

        const nextStatus =
          counters.validRows === 0
            ? InventoryUploadStatus.FAILED
            : counters.invalidRows > 0
              ? InventoryUploadStatus.PARTIALLY_VALID
              : InventoryUploadStatus.VALIDATED;

        await manager.update(
          InventoryUpload,
          { id: upload.id },
          {
            uploadType,
            status: nextStatus,
            totalRows: counters.totalRows,
            validRows: counters.validRows,
            invalidRows: counters.invalidRows,
            warningRows: counters.warningRows,
            failedAt: nextStatus === InventoryUploadStatus.FAILED ? new Date() : null,
            parsingSummary: {
              uploadType,
              unresolvedMappings: counters.unresolvedMappings,
            },
          },
        );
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

      const notificationSeverity =
        parsedUpload.status === InventoryUploadStatus.FAILED
          ? NotificationSeverity.CRITICAL
          : parsedUpload.status === InventoryUploadStatus.PARTIALLY_VALID
            ? NotificationSeverity.WARNING
            : NotificationSeverity.INFO;

      await this.notificationService.createOperationalNotification({
        bakeryId: upload.bakeryId,
        severity: notificationSeverity,
        category: 'inventory_upload',
        title:
          parsedUpload.status === InventoryUploadStatus.FAILED
            ? 'Inventory upload failed validation'
            : parsedUpload.status === InventoryUploadStatus.PARTIALLY_VALID
              ? 'Inventory upload requires review'
              : 'Inventory upload validated',
        message:
          parsedUpload.status === InventoryUploadStatus.FAILED
            ? `No rows could be committed from upload ${file.originalName}.`
            : `${parsedUpload.validRows} rows are ready for commit from upload ${file.originalName}.`,
        entityType: 'inventory_upload',
        entityId: upload.id,
        audienceRoles: [UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF],
        metadata: {
          uploadId: upload.id,
          uploadType,
          invalidRows: parsedUpload.invalidRows,
          warningRows: parsedUpload.warningRows,
        },
      });

      if ((parsedUpload.parsingSummary?.unresolvedMappings as number | undefined) ?? 0 > 0) {
        await this.notificationService.createOperationalNotification({
          bakeryId: upload.bakeryId,
          severity: NotificationSeverity.WARNING,
          category: 'inventory_mapping',
          title: 'Inventory upload has unresolved mappings',
          message: `${parsedUpload.parsingSummary?.unresolvedMappings ?? 0} rows need item or branch mapping review before trustable commit outcomes.`,
          entityType: 'inventory_upload',
          entityId: upload.id,
          audienceRoles: [UserRole.OWNER, UserRole.ADMIN],
          metadata: {
            uploadId: upload.id,
            unresolvedMappings: parsedUpload.parsingSummary?.unresolvedMappings,
          },
        });
      }

      return parsedUpload;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Inventory upload parsing failed';
      this.logger.error(`Failed to parse upload ${upload.id}: ${message}`);

      await this.uploadRepository.update(
        { id: upload.id },
        {
          status: InventoryUploadStatus.FAILED,
          lastError: message,
          failedAt: new Date(),
        },
      );

      await this.notificationService.createOperationalNotification({
        bakeryId: upload.bakeryId,
        severity: NotificationSeverity.CRITICAL,
        category: 'inventory_upload',
        title: 'Inventory upload parsing failed',
        message,
        entityType: 'inventory_upload',
        entityId: upload.id,
        audienceRoles: [UserRole.OWNER, UserRole.ADMIN],
        metadata: {
          uploadId: upload.id,
          fileName: file.originalName,
        },
      });

      throw error;
    }
  }

  private async getUpload(
    uploadId: string,
    bakeryId: string,
  ): Promise<InventoryUpload> {
    const upload = await this.uploadRepository.findOne({
      where: {
        id: uploadId,
        bakeryId,
      },
    });

    if (!upload) {
      throw new NotFoundException('Inventory upload not found');
    }

    return upload;
  }

  private extractWorksheetRows(buffer: Buffer): Record<string, unknown>[] {
    const workbook = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: false,
    });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return [];
    }

    const firstSheet = workbook.Sheets[firstSheetName];

    return XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
      defval: null,
      raw: false,
    });
  }

  private detectUploadType(headers: string[]): InventoryUploadType | null {
    if (
      headers.some((header) =>
        ['destinationbranch', 'destinationlocation', 'tolocation', 'tobranch'].includes(
          header,
        ),
      )
    ) {
      return InventoryUploadType.STOCK_TRANSFER;
    }

    if (
      headers.some((header) =>
        ['lowstockthreshold', 'reorderpoint', 'reorderquantity'].includes(header),
      )
    ) {
      return InventoryUploadType.REORDER_THRESHOLD_CONFIG;
    }

    if (
      headers.some((header) =>
        ['adjustment', 'adjustmentquantity', 'delta'].includes(header),
      )
    ) {
      return InventoryUploadType.STOCK_ADJUSTMENT;
    }

    if (
      headers.some((header) =>
        ['grn', 'goodsreceipt', 'receivedquantity', 'unitcost'].includes(header),
      )
    ) {
      return InventoryUploadType.STOCK_INWARD;
    }

    if (headers.some((header) => ['wastage', 'expirydate'].includes(header))) {
      return InventoryUploadType.WASTAGE_EXPIRY_REMOVAL;
    }

    return InventoryUploadType.OPENING_STOCK;
  }

  private buildItemIndex(products: Product[]): ItemIndex {
    const bySku = new Map<string, ResolvedItemMatch>();
    const byName = new Map<string, ResolvedItemMatch>();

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

  private buildLocationIndex(locations: Location[]): LocationIndex {
    const byId = new Map<string, ResolvedLocationMatch>();
    const byName = new Map<string, ResolvedLocationMatch>();
    const bySlug = new Map<string, ResolvedLocationMatch>();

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

  private normalizeRow(
    rawRow: Record<string, unknown>,
    rowNumber: number,
    uploadType: InventoryUploadType,
  ): NormalizedUploadRow {
    const normalizedRecord = Object.fromEntries(
      Object.entries(rawRow).map(([key, value]) => [normalizeHeader(key), value]),
    );

    const unit = extractString(normalizedRecord, [
      'unit',
      'uom',
      'baseunit',
    ]);
    const quantity = parseQuantity(
      extractValue(normalizedRecord, [
        'quantity',
        'qty',
        'stockquantity',
        'receivedquantity',
        'adjustmentquantity',
        'transferquantity',
        'wastagequantity',
        'openingstock',
      ]),
      unit,
    );

    return {
      rowNumber,
      rawData: rawRow,
      normalizedData: normalizedRecord,
      itemReference:
        extractString(normalizedRecord, [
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
      locationReference:
        extractString(normalizedRecord, [
          'locationid',
          'location',
          'branch',
          'branchname',
          'locationslug',
          'branchslug',
          'sourcebranch',
          'sourcelocation',
        ]) ?? null,
      targetLocationReference:
        extractString(normalizedRecord, [
          'destinationlocation',
          'destinationbranch',
          'tolocation',
          'tobranch',
        ]) ?? null,
      quantity,
      unitCost: parseDecimal(
        extractValue(normalizedRecord, ['unitcost', 'cost', 'unitprice']),
      ),
      batchCode:
        extractString(normalizedRecord, ['batchcode', 'batch', 'lot']) ?? null,
      manufacturedAt: parseDateValue(
        extractValue(normalizedRecord, ['manufacturedate', 'manufacturedat']),
      ),
      expiresAt: parseDateValue(
        extractValue(normalizedRecord, ['expirydate', 'expiresat', 'expiry']),
      ),
      reference:
        extractString(normalizedRecord, [
          'reference',
          'grn',
          'ponumber',
          'documentnumber',
        ]) ?? null,
      reason:
        extractString(normalizedRecord, ['reason', 'remarks', 'comment']) ?? null,
      lowStockThreshold: parseInteger(
        extractValue(normalizedRecord, ['lowstockthreshold']),
      ),
      reorderPoint: parseInteger(
        extractValue(normalizedRecord, ['reorderpoint']),
      ),
      reorderQuantity: parseInteger(
        extractValue(normalizedRecord, ['reorderquantity']),
      ),
      detectedUploadType: uploadType,
    };
  }

  private resolveItem(
    reference: string,
    itemIndex: ItemIndex,
  ): ResolvedItemMatch | null {
    const normalized = normalizeLookup(reference);
    return itemIndex.bySku.get(normalized) ?? itemIndex.byName.get(normalized) ?? null;
  }

  private resolveLocation(
    reference: string,
    locationIndex: LocationIndex,
  ): ResolvedLocationMatch | null {
    const normalized = normalizeLookup(reference);
    return (
      locationIndex.byId.get(reference) ??
      locationIndex.bySlug.get(normalized) ??
      locationIndex.byName.get(normalized) ??
      null
    );
  }

  private validateNormalizedRow(
    row: NormalizedUploadRow,
    uploadType: InventoryUploadType,
    itemMatch: ResolvedItemMatch | null,
    locationMatch: ResolvedLocationMatch | null,
    targetLocationMatch: ResolvedLocationMatch | null,
    issues: ParsedUploadIssue[],
  ): void {
    if (!row.itemReference) {
      issues.push({
        fieldName: 'item',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'ITEM_REQUIRED',
        message: 'Item reference is required',
      });
    } else if (!itemMatch) {
      issues.push({
        fieldName: 'item',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'ITEM_UNRESOLVED',
        message: 'Item could not be resolved to a product or variant',
      });
    }

    if (!row.locationReference) {
      issues.push({
        fieldName: 'location',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'LOCATION_REQUIRED',
        message: 'Branch or location reference is required',
      });
    } else if (!locationMatch) {
      issues.push({
        fieldName: 'location',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'LOCATION_UNRESOLVED',
        message: 'Branch or location could not be resolved',
      });
    }

    if (uploadType === InventoryUploadType.STOCK_TRANSFER) {
      if (!row.targetLocationReference) {
        issues.push({
          fieldName: 'targetLocation',
          severity: InventoryUploadErrorSeverity.ERROR,
          code: 'TARGET_LOCATION_REQUIRED',
          message: 'Destination branch or location is required for transfers',
        });
      } else if (!targetLocationMatch) {
        issues.push({
          fieldName: 'targetLocation',
          severity: InventoryUploadErrorSeverity.ERROR,
          code: 'TARGET_LOCATION_UNRESOLVED',
          message: 'Destination branch or location could not be resolved',
        });
      } else if (locationMatch && locationMatch.locationId === targetLocationMatch.locationId) {
        issues.push({
          fieldName: 'targetLocation',
          severity: InventoryUploadErrorSeverity.ERROR,
          code: 'TRANSFER_LOCATION_DUPLICATE',
          message: 'Transfer source and destination cannot be the same',
        });
      }
    }

    if (uploadType === InventoryUploadType.REORDER_THRESHOLD_CONFIG) {
      if (
        row.lowStockThreshold === null &&
        row.reorderPoint === null &&
        row.reorderQuantity === null
      ) {
        issues.push({
          fieldName: 'lowStockThreshold',
          severity: InventoryUploadErrorSeverity.ERROR,
          code: 'THRESHOLD_VALUES_REQUIRED',
          message: 'At least one threshold field is required',
        });
      }
      return;
    }

    if (row.quantity === null || Number.isNaN(row.quantity)) {
      issues.push({
        fieldName: 'quantity',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'QUANTITY_REQUIRED',
        message: 'Quantity is required and must map to a supported base unit',
      });
    }

    if (row.quantity !== null && Math.abs(row.quantity) > 5000) {
      issues.push({
        fieldName: 'quantity',
        severity: InventoryUploadErrorSeverity.WARNING,
        code: 'QUANTITY_ANOMALY',
        message: 'Quantity is unusually high and should be reviewed',
      });
    }

    if (
      row.expiresAt &&
      Number.isNaN(row.expiresAt.getTime())
    ) {
      issues.push({
        fieldName: 'expiresAt',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'INVALID_EXPIRY_DATE',
        message: 'Expiry date could not be parsed',
      });
    }

    if (
      row.manufacturedAt &&
      row.expiresAt &&
      row.manufacturedAt.getTime() > row.expiresAt.getTime()
    ) {
      issues.push({
        fieldName: 'expiresAt',
        severity: InventoryUploadErrorSeverity.ERROR,
        code: 'EXPIRY_BEFORE_MANUFACTURE',
        message: 'Expiry date cannot precede manufacture date',
      });
    }
  }

  private buildStagingTransactions(
    upload: InventoryUpload,
    row: InventoryUploadRow,
    normalizedRow: NormalizedUploadRow,
    uploadType: InventoryUploadType,
    itemMatch: ResolvedItemMatch | null,
    locationMatch: ResolvedLocationMatch | null,
    targetLocationMatch: ResolvedLocationMatch | null,
  ): InventoryStagingTransaction[] {
    if (!itemMatch || !locationMatch) {
      return [];
    }

    if (uploadType === InventoryUploadType.REORDER_THRESHOLD_CONFIG) {
      return [
        this.dataSource.manager.create(InventoryStagingTransaction, {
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

    const quantityChange =
      uploadType === InventoryUploadType.WASTAGE_EXPIRY_REMOVAL
        ? -Math.abs(normalizedRow.quantity ?? 0)
        : uploadType === InventoryUploadType.STOCK_ADJUSTMENT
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
      case InventoryUploadType.OPENING_STOCK:
        return [
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: locationMatch.locationId,
            targetLocationId: null,
            movementType: InventoryMovementType.INITIAL_STOCK,
            quantityChange: Math.abs(quantityChange),
          }),
        ];
      case InventoryUploadType.STOCK_INWARD:
        return [
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: locationMatch.locationId,
            targetLocationId: null,
            movementType: InventoryMovementType.RESTOCK,
            quantityChange: Math.abs(quantityChange),
          }),
        ];
      case InventoryUploadType.STOCK_ADJUSTMENT:
        return [
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: locationMatch.locationId,
            targetLocationId: null,
            movementType: InventoryMovementType.MANUAL_ADJUSTMENT,
            quantityChange,
          }),
        ];
      case InventoryUploadType.WASTAGE_EXPIRY_REMOVAL:
        return [
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: locationMatch.locationId,
            targetLocationId: null,
            movementType: InventoryMovementType.WASTE,
            quantityChange: -Math.abs(quantityChange),
          }),
        ];
      case InventoryUploadType.STOCK_TRANSFER:
        if (!targetLocationMatch) {
          return [];
        }

        return [
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: locationMatch.locationId,
            targetLocationId: targetLocationMatch.locationId,
            movementType: InventoryMovementType.TRANSFER_OUT,
            quantityChange: -Math.abs(quantityChange),
          }),
          this.dataSource.manager.create(InventoryStagingTransaction, {
            ...commonShape,
            locationId: targetLocationMatch.locationId,
            targetLocationId: locationMatch.locationId,
            movementType: InventoryMovementType.TRANSFER_IN,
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
}

function deriveRowStatus(
  issues: ParsedUploadIssue[],
): InventoryUploadRowStatus {
  if (
    issues.some((issue) => issue.severity === InventoryUploadErrorSeverity.ERROR)
  ) {
    return InventoryUploadRowStatus.INVALID;
  }

  if (
    issues.some(
      (issue) => issue.severity === InventoryUploadErrorSeverity.WARNING,
    )
  ) {
    return InventoryUploadRowStatus.WARNING;
  }

  return InventoryUploadRowStatus.VALID;
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function normalizeLookup(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractValue(
  row: Record<string, unknown>,
  candidates: string[],
): unknown {
  for (const candidate of candidates) {
    if (candidate in row) {
      return row[candidate];
    }
  }

  return null;
}

function extractString(
  row: Record<string, unknown>,
  candidates: string[],
): string | null {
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

function parseDecimal(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const numeric = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(numeric) ? numeric : null;
}

function parseInteger(value: unknown): number | null {
  const parsed = parseDecimal(value);
  if (parsed === null) {
    return null;
  }

  return Math.round(parsed);
}

function parseQuantity(value: unknown, unit: string | null): number | null {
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

function unitToFactor(unit: string | null): number | null {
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

function parseDateValue(value: unknown): Date | null {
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

    return new Date(
      Date.UTC(parsed.y, parsed.m - 1, parsed.d, parsed.H, parsed.M, parsed.S),
    );
  }

  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
