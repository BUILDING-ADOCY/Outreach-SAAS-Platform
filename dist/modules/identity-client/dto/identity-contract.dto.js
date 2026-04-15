"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityRole = exports.VerificationPurpose = void 0;
const openapi = require("@nestjs/swagger");
var VerificationPurpose;
(function (VerificationPurpose) {
    VerificationPurpose["CHANGE_PRIMARY_EMAIL"] = "CHANGE_PRIMARY_EMAIL";
    VerificationPurpose["CHANGE_PHONE_NUMBER"] = "CHANGE_PHONE_NUMBER";
    VerificationPurpose["CHANGE_PASSWORD"] = "CHANGE_PASSWORD";
    VerificationPurpose["INVITE_ADMIN_STAFF"] = "INVITE_ADMIN_STAFF";
    VerificationPurpose["RESET_CRITICAL_STORE_SETTINGS"] = "RESET_CRITICAL_STORE_SETTINGS";
    VerificationPurpose["CONNECT_PAYMENT_ACCOUNT"] = "CONNECT_PAYMENT_ACCOUNT";
    VerificationPurpose["EXPORT_CUSTOMER_ORDER_DATA"] = "EXPORT_CUSTOMER_ORDER_DATA";
})(VerificationPurpose || (exports.VerificationPurpose = VerificationPurpose = {}));
var IdentityRole;
(function (IdentityRole) {
    IdentityRole["PLATFORM_ADMIN"] = "platform_admin";
    IdentityRole["MERCHANT_OWNER"] = "merchant_owner";
    IdentityRole["MERCHANT_ADMIN"] = "merchant_admin";
    IdentityRole["MERCHANT_STAFF"] = "merchant_staff";
})(IdentityRole || (exports.IdentityRole = IdentityRole = {}));
