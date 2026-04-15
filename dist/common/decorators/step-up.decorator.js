"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequireStepUp = exports.STEP_UP_PURPOSE_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.STEP_UP_PURPOSE_KEY = 'stepUpPurpose';
const RequireStepUp = (purpose) => (0, common_1.SetMetadata)(exports.STEP_UP_PURPOSE_KEY, purpose);
exports.RequireStepUp = RequireStepUp;
