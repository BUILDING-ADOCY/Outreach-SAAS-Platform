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
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityHttpService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const request_constants_1 = require("../../common/constants/request.constants");
const identity_client_error_1 = require("./errors/identity-client.error");
let IdentityHttpService = class IdentityHttpService {
    constructor(configService) {
        this.configService = configService;
    }
    async request(options) {
        const timeoutMs = this.configService.get('identity.requestTimeoutMs', 5000);
        const baseUrl = this.configService
            .get('identity.baseUrl', 'http://localhost:4001')
            .replace(/\/$/, '');
        for (let attempt = 1; attempt <= (options.retryable ? 2 : 1); attempt += 1) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), timeoutMs);
            try {
                const response = await fetch(`${baseUrl}${options.path}`, {
                    method: options.method ?? 'GET',
                    headers: {
                        'content-type': 'application/json',
                        ...(options.correlationId
                            ? { [request_constants_1.CORRELATION_ID_HEADER]: options.correlationId }
                            : {}),
                        ...options.headers,
                    },
                    body: options.body === undefined
                        ? undefined
                        : JSON.stringify(options.body),
                    signal: controller.signal,
                });
                clearTimeout(timeout);
                const contentType = response.headers.get('content-type') ?? '';
                const payload = contentType.includes('application/json')
                    ? await response.json()
                    : await response.text();
                if (!response.ok) {
                    throw new identity_client_error_1.IdentityClientError(`Identity service request failed with status ${response.status}`, response.status, payload);
                }
                const cookies = typeof response.headers.getSetCookie === 'function'
                    ? response.headers.getSetCookie()
                    : [];
                return {
                    data: payload,
                    cookies,
                };
            }
            catch (error) {
                clearTimeout(timeout);
                if (error instanceof identity_client_error_1.IdentityClientError) {
                    throw error;
                }
                if (attempt === (options.retryable ? 2 : 1)) {
                    throw new identity_client_error_1.IdentityServiceUnavailableError();
                }
            }
        }
        throw new identity_client_error_1.IdentityServiceUnavailableError();
    }
};
exports.IdentityHttpService = IdentityHttpService;
exports.IdentityHttpService = IdentityHttpService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], IdentityHttpService);
