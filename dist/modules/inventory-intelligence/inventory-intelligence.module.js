"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryIntelligenceModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const audit_module_1 = require("../audit/audit.module");
const location_entity_1 = require("../location/entities/location.entity");
const inventory_movement_entity_1 = require("../menu/entities/inventory-movement.entity");
const inventory_stock_entity_1 = require("../menu/entities/inventory-stock.entity");
const product_variant_entity_1 = require("../menu/entities/product-variant.entity");
const product_entity_1 = require("../menu/entities/product.entity");
const notification_module_1 = require("../notification/notification.module");
const outbox_module_1 = require("../outbox/outbox.module");
const inventory_intelligence_controller_1 = require("./inventory-intelligence.controller");
const inventory_upload_worker_service_1 = require("./inventory-upload.worker.service");
const inventory_staging_transaction_entity_1 = require("./entities/inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("./entities/inventory-upload-error.entity");
const inventory_upload_file_entity_1 = require("./entities/inventory-upload-file.entity");
const inventory_upload_mapping_entity_1 = require("./entities/inventory-upload-mapping.entity");
const inventory_upload_row_entity_1 = require("./entities/inventory-upload-row.entity");
const inventory_upload_entity_1 = require("./entities/inventory-upload.entity");
const stock_batch_entity_1 = require("./entities/stock-batch.entity");
const stock_threshold_entity_1 = require("./entities/stock-threshold.entity");
const inventory_intelligence_service_1 = require("./services/inventory-intelligence.service");
const inventory_parser_service_1 = require("./services/inventory-parser.service");
const inventory_propagation_service_1 = require("./services/inventory-propagation.service");
const inventory_upload_storage_service_1 = require("./services/inventory-upload-storage.service");
let InventoryIntelligenceModule = class InventoryIntelligenceModule {
};
exports.InventoryIntelligenceModule = InventoryIntelligenceModule;
exports.InventoryIntelligenceModule = InventoryIntelligenceModule = __decorate([
    (0, common_1.Module)({
        imports: [
            audit_module_1.AuditModule,
            notification_module_1.NotificationModule,
            outbox_module_1.OutboxModule,
            typeorm_1.TypeOrmModule.forFeature([
                inventory_upload_entity_1.InventoryUpload,
                inventory_upload_file_entity_1.InventoryUploadFile,
                inventory_upload_row_entity_1.InventoryUploadRow,
                inventory_upload_error_entity_1.InventoryUploadError,
                inventory_upload_mapping_entity_1.InventoryUploadMapping,
                inventory_staging_transaction_entity_1.InventoryStagingTransaction,
                stock_threshold_entity_1.StockThreshold,
                stock_batch_entity_1.StockBatch,
                product_entity_1.Product,
                product_variant_entity_1.ProductVariant,
                inventory_stock_entity_1.InventoryStock,
                inventory_movement_entity_1.InventoryMovement,
                location_entity_1.Location,
            ]),
        ],
        controllers: [inventory_intelligence_controller_1.InventoryIntelligenceController],
        providers: [
            inventory_intelligence_service_1.InventoryIntelligenceService,
            inventory_parser_service_1.InventoryParserService,
            inventory_propagation_service_1.InventoryPropagationService,
            inventory_upload_storage_service_1.InventoryUploadStorageService,
            inventory_upload_worker_service_1.InventoryUploadWorkerService,
        ],
        exports: [inventory_intelligence_service_1.InventoryIntelligenceService],
    })
], InventoryIntelligenceModule);
