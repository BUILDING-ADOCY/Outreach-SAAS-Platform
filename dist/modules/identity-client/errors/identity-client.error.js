"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityServiceUnavailableError = exports.IdentityClientError = void 0;
const common_1 = require("@nestjs/common");
function normalizeIdentityError(fallbackMessage, payload) {
    if (payload && typeof payload === 'object') {
        const record = payload;
        const nestedError = record.error && typeof record.error === 'object'
            ? record.error
            : null;
        const candidate = record.message ?? nestedError?.message;
        if (Array.isArray(candidate)) {
            const errors = candidate
                .map((value) => (typeof value === 'string' ? value : String(value)))
                .filter(Boolean);
            return {
                message: errors.join(', ') || fallbackMessage,
                errors,
            };
        }
        if (typeof candidate === 'string') {
            return {
                message: candidate,
                errors: [],
            };
        }
    }
    return {
        message: fallbackMessage,
        errors: [],
    };
}
class IdentityClientError extends common_1.HttpException {
    constructor(message, statusCode, payload) {
        const normalized = normalizeIdentityError(message, payload);
        super({
            message: normalized.message,
            errors: normalized.errors,
        }, statusCode);
        this.statusCode = statusCode;
        this.payload = payload;
    }
}
exports.IdentityClientError = IdentityClientError;
class IdentityServiceUnavailableError extends common_1.ServiceUnavailableException {
    constructor(message = 'Identity service is unavailable') {
        super(message);
    }
}
exports.IdentityServiceUnavailableError = IdentityServiceUnavailableError;
