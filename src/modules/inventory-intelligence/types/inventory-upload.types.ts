import { InventoryUploadErrorSeverity } from '../../../common/enums/inventory-upload-error-severity.enum';
import { InventoryUploadType } from '../../../common/enums/inventory-upload-type.enum';

export interface ParsedUploadIssue {
  fieldName?: string | null;
  severity: InventoryUploadErrorSeverity;
  code: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface NormalizedUploadRow {
  rowNumber: number;
  rawData: Record<string, unknown>;
  normalizedData: Record<string, unknown>;
  itemReference: string | null;
  locationReference: string | null;
  targetLocationReference: string | null;
  quantity: number | null;
  unitCost: number | null;
  batchCode: string | null;
  manufacturedAt: Date | null;
  expiresAt: Date | null;
  reference: string | null;
  reason: string | null;
  lowStockThreshold: number | null;
  reorderPoint: number | null;
  reorderQuantity: number | null;
  detectedUploadType: InventoryUploadType | null;
}

export interface ResolvedItemMatch {
  productId: string;
  productVariantId: string | null;
  sourceValue: string;
  strategy: string;
  confidence: number;
}

export interface ResolvedLocationMatch {
  locationId: string;
  sourceValue: string;
  strategy: string;
  confidence: number;
}
