"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildValidationPipe = void 0;
const common_1 = require("@nestjs/common");
const buildValidationPipe = () => new common_1.ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    transformOptions: {
        enableImplicitConversion: true,
    },
    validationError: {
        target: false,
        value: false,
    },
});
exports.buildValidationPipe = buildValidationPipe;
