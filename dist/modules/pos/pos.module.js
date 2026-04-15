"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const audit_module_1 = require("../audit/audit.module");
const queue_module_1 = require("../../infrastructure/queue/queue.module");
const external_mapping_entity_1 = require("./entities/external-mapping.entity");
const pos_connection_entity_1 = require("./entities/pos-connection.entity");
const sync_job_entity_1 = require("./entities/sync-job.entity");
const pos_controller_1 = require("./pos.controller");
const pos_service_1 = require("./pos.service");
let PosModule = class PosModule {
};
exports.PosModule = PosModule;
exports.PosModule = PosModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([pos_connection_entity_1.PosConnection, external_mapping_entity_1.ExternalMapping, sync_job_entity_1.SyncJob]),
            queue_module_1.QueueModule,
            audit_module_1.AuditModule,
        ],
        controllers: [pos_controller_1.PosController],
        providers: [pos_service_1.PosService],
        exports: [pos_service_1.PosService],
    })
], PosModule);
