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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const common_1 = require("@nestjs/common");
const queue_service_1 = require("../../infrastructure/queue/queue.service");
const queue_constants_1 = require("../../infrastructure/queue/queue.constants");
const notification_provider_interface_1 = require("./providers/notification-provider.interface");
const bakery_welcome_template_1 = require("./templates/bakery-welcome.template");
const order_confirmation_template_1 = require("./templates/order-confirmation.template");
const order_status_update_template_1 = require("./templates/order-status-update.template");
let NotificationService = class NotificationService {
    constructor(queueService, notificationProvider) {
        this.queueService = queueService;
        this.notificationProvider = notificationProvider;
    }
    async sendBakeryWelcomeEmail(params) {
        const template = (0, bakery_welcome_template_1.renderBakeryWelcomeTemplate)(params);
        await this.enqueue({
            to: params.to,
            ...template,
        });
        return true;
    }
    async sendOrderConfirmationEmail(params) {
        if (!params.to) {
            return false;
        }
        const template = (0, order_confirmation_template_1.renderOrderConfirmationTemplate)({
            customerName: params.customerName,
            orderNumber: params.orderNumber,
            totalAmount: params.totalAmount,
            currency: params.currency,
        });
        await this.enqueue({
            to: params.to,
            ...template,
        });
        return true;
    }
    async sendOrderStatusUpdateEmail(params) {
        if (!params.to) {
            return false;
        }
        const template = (0, order_status_update_template_1.renderOrderStatusUpdateTemplate)({
            customerName: params.customerName,
            orderNumber: params.orderNumber,
            status: params.status,
        });
        await this.enqueue({
            to: params.to,
            ...template,
        });
        return true;
    }
    async deliver(message) {
        await this.notificationProvider.send(message);
    }
    async enqueue(message) {
        await this.queueService.enqueue(queue_constants_1.APP_QUEUE_NAMES.NOTIFICATIONS, 'notification.send', {
            message,
        });
    }
};
exports.NotificationService = NotificationService;
exports.NotificationService = NotificationService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Inject)(notification_provider_interface_1.NOTIFICATION_PROVIDER)),
    __metadata("design:paramtypes", [queue_service_1.AppQueueService, Object])
], NotificationService);
