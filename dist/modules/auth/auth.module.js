"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const bakery_entity_1 = require("../bakery/entities/bakery.entity");
const bakery_settings_entity_1 = require("../bakery/entities/bakery-settings.entity");
const identity_client_module_1 = require("../identity-client/identity-client.module");
const location_entity_1 = require("../location/entities/location.entity");
const auth_controller_1 = require("./auth.controller");
const auth_service_1 = require("./auth.service");
const dev_auth_controller_1 = require("./dev-auth.controller");
const isDevelopment = (process.env.NODE_ENV ?? 'development') === 'development';
let AuthModule = class AuthModule {
};
exports.AuthModule = AuthModule;
exports.AuthModule = AuthModule = __decorate([
    (0, common_1.Module)({
        imports: [
            identity_client_module_1.IdentityClientModule,
            jwt_1.JwtModule.register({}),
            typeorm_1.TypeOrmModule.forFeature([bakery_entity_1.Bakery, bakery_settings_entity_1.BakerySettings, location_entity_1.Location]),
        ],
        controllers: [auth_controller_1.AuthController, ...(isDevelopment ? [dev_auth_controller_1.DevAuthController] : [])],
        providers: [auth_service_1.AuthService],
        exports: [auth_service_1.AuthService, jwt_1.JwtModule, typeorm_1.TypeOrmModule],
    })
], AuthModule);
