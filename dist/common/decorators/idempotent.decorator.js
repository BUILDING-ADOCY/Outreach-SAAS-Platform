"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Idempotent = exports.IDEMPOTENT_OPERATION_KEY = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const request_constants_1 = require("../constants/request.constants");
const idempotency_interceptor_1 = require("../../modules/idempotency/idempotency.interceptor");
exports.IDEMPOTENT_OPERATION_KEY = 'idempotent:operation';
const Idempotent = (options) => (0, common_1.applyDecorators)((0, common_1.SetMetadata)(exports.IDEMPOTENT_OPERATION_KEY, options), (0, common_1.UseInterceptors)(idempotency_interceptor_1.IdempotencyInterceptor), (0, swagger_1.ApiHeader)({
    name: request_constants_1.IDEMPOTENCY_KEY_HEADER,
    required: options.required ?? true,
    description: 'Deduplicates retried create or mutation requests for the same tenant and route scope.',
}));
exports.Idempotent = Idempotent;
