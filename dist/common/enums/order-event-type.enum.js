"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderEventType = void 0;
var OrderEventType;
(function (OrderEventType) {
    OrderEventType["CREATED"] = "CREATED";
    OrderEventType["STATUS_UPDATED"] = "STATUS_UPDATED";
    OrderEventType["CANCELLED"] = "CANCELLED";
    OrderEventType["REFUNDED"] = "REFUNDED";
    OrderEventType["PAYMENT_VERIFIED"] = "PAYMENT_VERIFIED";
})(OrderEventType || (exports.OrderEventType = OrderEventType = {}));
