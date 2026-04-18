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
exports.InventoryUploadWorkerService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const queue_constants_1 = require("../../infrastructure/queue/queue.constants");
const queue_service_1 = require("../../infrastructure/queue/queue.service");
const inventory_parser_service_1 = require("./services/inventory-parser.service");
let InventoryUploadWorkerService = class InventoryUploadWorkerService {
    constructor(configService, queueService, inventoryParserService) {
        this.configService = configService;
        this.queueService = queueService;
        this.inventoryParserService = inventoryParserService;
    }
    onModuleInit() {
        if (!this.configService.get('queue.workersEnabled', true)) {
            return;
        }
        this.queueService.createWorker(queue_constants_1.APP_QUEUE_NAMES.INVENTORY_UPLOADS, async (job) => {
            await this.inventoryParserService.parseUpload(job.data.uploadId);
        }, 2);
    }
};
exports.InventoryUploadWorkerService = InventoryUploadWorkerService;
exports.InventoryUploadWorkerService = InventoryUploadWorkerService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        queue_service_1.AppQueueService,
        inventory_parser_service_1.InventoryParserService])
], InventoryUploadWorkerService);
