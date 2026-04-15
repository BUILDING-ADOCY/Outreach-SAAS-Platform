"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueConfig = void 0;
const config_1 = require("@nestjs/config");
exports.queueConfig = (0, config_1.registerAs)('queue', () => ({
    workersEnabled: (process.env.ENABLE_QUEUE_WORKERS ?? 'true') === 'true',
    defaultAttempts: parseInt(process.env.QUEUE_DEFAULT_ATTEMPTS ?? '3', 10),
    defaultBackoffMs: parseInt(process.env.QUEUE_DEFAULT_BACKOFF_MS ?? '5000', 10),
}));
