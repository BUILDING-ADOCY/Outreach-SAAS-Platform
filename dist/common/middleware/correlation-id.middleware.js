"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CorrelationIdMiddleware = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const request_constants_1 = require("../constants/request.constants");
let CorrelationIdMiddleware = class CorrelationIdMiddleware {
    use(request, response, next) {
        const headerValue = request.headers[request_constants_1.CORRELATION_ID_HEADER];
        const correlationId = (typeof headerValue === 'string' ? headerValue.trim() : '') ||
            (0, crypto_1.randomUUID)();
        request.correlationId = correlationId;
        response.setHeader(request_constants_1.CORRELATION_ID_HEADER, correlationId);
        next();
    }
};
exports.CorrelationIdMiddleware = CorrelationIdMiddleware;
exports.CorrelationIdMiddleware = CorrelationIdMiddleware = __decorate([
    (0, common_1.Injectable)()
], CorrelationIdMiddleware);
