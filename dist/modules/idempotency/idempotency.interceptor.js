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
exports.IdempotencyInterceptor = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const rxjs_1 = require("rxjs");
const operators_1 = require("rxjs/operators");
const idempotent_decorator_1 = require("../../common/decorators/idempotent.decorator");
const request_constants_1 = require("../../common/constants/request.constants");
const idempotency_service_1 = require("./idempotency.service");
const observability_service_1 = require("../observability/observability.service");
let IdempotencyInterceptor = class IdempotencyInterceptor {
    constructor(reflector, idempotencyService, observabilityService) {
        this.reflector = reflector;
        this.idempotencyService = idempotencyService;
        this.observabilityService = observabilityService;
    }
    intercept(context, next) {
        const options = this.reflector.getAllAndOverride(idempotent_decorator_1.IDEMPOTENT_OPERATION_KEY, [context.getHandler(), context.getClass()]);
        if (!options) {
            return next.handle();
        }
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        const rawHeader = request.headers[request_constants_1.IDEMPOTENCY_KEY_HEADER];
        const idempotencyKey = typeof rawHeader === 'string'
            ? rawHeader.trim()
            : Array.isArray(rawHeader)
                ? rawHeader[0]?.trim()
                : '';
        if (!idempotencyKey) {
            throw new common_1.BadRequestException(`Header "${request_constants_1.IDEMPOTENCY_KEY_HEADER}" is required for this endpoint`);
        }
        const scope = this.resolveScope(options.scope, request);
        return (0, rxjs_1.from)(this.idempotencyService.begin({
            scope,
            idempotencyKey,
            bakeryId: request.user?.bakeryId ?? null,
            actorIdentityUserId: request.user?.identityUserId ?? null,
            requestMethod: request.method,
            requestPath: request.url,
            requestBody: request.body,
            requestQuery: request.query,
            requestParams: request.params,
        })).pipe((0, operators_1.mergeMap)((result) => {
            if (result.state === 'replayed') {
                this.observabilityService.recordIdempotency(options.scope, 'replayed');
                response.setHeader(request_constants_1.IDEMPOTENCY_REPLAY_HEADER, 'true');
                if (result.record.responseStatusCode) {
                    response.status(result.record.responseStatusCode);
                }
                return (0, rxjs_1.of)(result.record.responseBody ?? {});
            }
            return next.handle().pipe((0, operators_1.mergeMap)((payload) => (0, rxjs_1.from)(this.idempotencyService.completeSuccess(result.record.id, (payload ?? {}))).pipe((0, operators_1.mergeMap)(() => {
                this.observabilityService.recordIdempotency(options.scope, 'started');
                return (0, rxjs_1.of)(payload);
            }))), (0, operators_1.catchError)((error) => (0, rxjs_1.from)(this.idempotencyService.completeFailure(result.record.id, {
                message: error instanceof Error ? error.message : 'Request failed',
            })).pipe((0, operators_1.mergeMap)(() => {
                this.observabilityService.recordIdempotency(options.scope, 'failed');
                if (error instanceof common_1.ConflictException) {
                    return (0, rxjs_1.throwError)(() => error);
                }
                return (0, rxjs_1.throwError)(() => error);
            }))));
        }));
    }
    resolveScope(baseScope, request) {
        const tenantPart = request.user?.bakeryId ??
            request.params?.slug ??
            request.params?.bakeryId ??
            'public';
        return `${baseScope}:${tenantPart}`;
    }
};
exports.IdempotencyInterceptor = IdempotencyInterceptor;
exports.IdempotencyInterceptor = IdempotencyInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        idempotency_service_1.IdempotencyService,
        observability_service_1.ObservabilityService])
], IdempotencyInterceptor);
