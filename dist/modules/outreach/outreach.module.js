"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OutreachModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const lead_activity_entity_1 = require("./entities/lead-activity.entity");
const lead_proposal_entity_1 = require("./entities/lead-proposal.entity");
const lead_entity_1 = require("./entities/lead.entity");
const outreach_controller_1 = require("./outreach.controller");
const outreach_service_1 = require("./outreach.service");
let OutreachModule = class OutreachModule {
};
exports.OutreachModule = OutreachModule;
exports.OutreachModule = OutreachModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([lead_entity_1.Lead, lead_activity_entity_1.LeadActivity, lead_proposal_entity_1.LeadProposal])],
        controllers: [outreach_controller_1.OutreachController],
        providers: [outreach_service_1.OutreachService],
        exports: [outreach_service_1.OutreachService, typeorm_1.TypeOrmModule],
    })
], OutreachModule);
