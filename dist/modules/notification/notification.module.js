"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const queue_module_1 = require("../../infrastructure/queue/queue.module");
const notification_controller_1 = require("./notification.controller");
const app_notification_entity_1 = require("./entities/app-notification.entity");
const notification_delivery_entity_1 = require("./entities/notification-delivery.entity");
const console_notification_provider_1 = require("./providers/console-notification.provider");
const notification_provider_interface_1 = require("./providers/notification-provider.interface");
const notification_service_1 = require("./notification.service");
const notification_worker_service_1 = require("./notification.worker.service");
let NotificationModule = class NotificationModule {
};
exports.NotificationModule = NotificationModule;
exports.NotificationModule = NotificationModule = __decorate([
    (0, common_1.Module)({
        imports: [
            queue_module_1.QueueModule,
            typeorm_1.TypeOrmModule.forFeature([app_notification_entity_1.AppNotification, notification_delivery_entity_1.NotificationDelivery]),
        ],
        controllers: [notification_controller_1.NotificationController],
        providers: [
            notification_service_1.NotificationService,
            notification_worker_service_1.NotificationWorkerService,
            console_notification_provider_1.ConsoleNotificationProvider,
            {
                provide: notification_provider_interface_1.NOTIFICATION_PROVIDER,
                useExisting: console_notification_provider_1.ConsoleNotificationProvider,
            },
        ],
        exports: [notification_service_1.NotificationService],
    })
], NotificationModule);
