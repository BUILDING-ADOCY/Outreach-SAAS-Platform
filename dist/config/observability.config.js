"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.observabilityConfig = void 0;
const config_1 = require("@nestjs/config");
exports.observabilityConfig = (0, config_1.registerAs)('observability', () => ({
    metricsEnabled: (process.env.METRICS_ENABLED ?? 'true') === 'true',
    serviceName: process.env.OTEL_SERVICE_NAME ?? 'bakestake-backend',
}));
