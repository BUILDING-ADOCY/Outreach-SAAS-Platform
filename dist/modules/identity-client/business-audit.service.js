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
var BusinessAuditService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BusinessAuditService = void 0;
const common_1 = require("@nestjs/common");
const audit_service_1 = require("../audit/audit.service");
let BusinessAuditService = BusinessAuditService_1 = class BusinessAuditService {
    constructor(auditService) {
        this.auditService = auditService;
        this.logger = new common_1.Logger(BusinessAuditService_1.name);
    }
    log(event) {
        void this.auditService.record({
            bakeryId: event.bakeryId ?? null,
            actorIdentityUserId: event.identityUserId ?? null,
            action: event.action,
            entityType: event.identityOrganizationId ? 'identity_organization' : null,
            entityId: event.identityOrganizationId ?? null,
            correlationId: event.correlationId ?? null,
            metadata: event.metadata ?? null,
        });
        this.logger.log(JSON.stringify({
            type: 'business_audit',
            ...event,
        }));
    }
};
exports.BusinessAuditService = BusinessAuditService;
exports.BusinessAuditService = BusinessAuditService = BusinessAuditService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [audit_service_1.AuditService])
], BusinessAuditService);
