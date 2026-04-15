"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BakeryModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const identity_client_module_1 = require("../identity-client/identity-client.module");
const bakery_controller_1 = require("./bakery.controller");
const bakery_service_1 = require("./bakery.service");
const bakery_settings_entity_1 = require("./entities/bakery-settings.entity");
const bakery_entity_1 = require("./entities/bakery.entity");
let BakeryModule = class BakeryModule {
};
exports.BakeryModule = BakeryModule;
exports.BakeryModule = BakeryModule = __decorate([
    (0, common_1.Module)({
        imports: [
            identity_client_module_1.IdentityClientModule,
            typeorm_1.TypeOrmModule.forFeature([bakery_entity_1.Bakery, bakery_settings_entity_1.BakerySettings]),
        ],
        controllers: [bakery_controller_1.BakeryController],
        providers: [bakery_service_1.BakeryService],
        exports: [bakery_service_1.BakeryService, typeorm_1.TypeOrmModule],
    })
], BakeryModule);
