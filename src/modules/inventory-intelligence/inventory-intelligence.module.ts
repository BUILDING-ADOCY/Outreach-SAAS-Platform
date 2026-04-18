import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { Location } from '../location/entities/location.entity';
import { InventoryMovement } from '../menu/entities/inventory-movement.entity';
import { InventoryStock } from '../menu/entities/inventory-stock.entity';
import { ProductVariant } from '../menu/entities/product-variant.entity';
import { Product } from '../menu/entities/product.entity';
import { NotificationModule } from '../notification/notification.module';
import { OutboxModule } from '../outbox/outbox.module';
import { InventoryIntelligenceController } from './inventory-intelligence.controller';
import { InventoryUploadWorkerService } from './inventory-upload.worker.service';
import { InventoryStagingTransaction } from './entities/inventory-staging-transaction.entity';
import { InventoryUploadError } from './entities/inventory-upload-error.entity';
import { InventoryUploadFile } from './entities/inventory-upload-file.entity';
import { InventoryUploadMapping } from './entities/inventory-upload-mapping.entity';
import { InventoryUploadRow } from './entities/inventory-upload-row.entity';
import { InventoryUpload } from './entities/inventory-upload.entity';
import { StockBatch } from './entities/stock-batch.entity';
import { StockThreshold } from './entities/stock-threshold.entity';
import { InventoryIntelligenceService } from './services/inventory-intelligence.service';
import { InventoryParserService } from './services/inventory-parser.service';
import { InventoryPropagationService } from './services/inventory-propagation.service';
import { InventoryUploadStorageService } from './services/inventory-upload-storage.service';

@Module({
  imports: [
    AuditModule,
    NotificationModule,
    OutboxModule,
    TypeOrmModule.forFeature([
      InventoryUpload,
      InventoryUploadFile,
      InventoryUploadRow,
      InventoryUploadError,
      InventoryUploadMapping,
      InventoryStagingTransaction,
      StockThreshold,
      StockBatch,
      Product,
      ProductVariant,
      InventoryStock,
      InventoryMovement,
      Location,
    ]),
  ],
  controllers: [InventoryIntelligenceController],
  providers: [
    InventoryIntelligenceService,
    InventoryParserService,
    InventoryPropagationService,
    InventoryUploadStorageService,
    InventoryUploadWorkerService,
  ],
  exports: [InventoryIntelligenceService],
})
export class InventoryIntelligenceModule {}
