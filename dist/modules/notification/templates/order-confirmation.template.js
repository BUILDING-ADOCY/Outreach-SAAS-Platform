"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderOrderConfirmationTemplate = void 0;
const renderOrderConfirmationTemplate = (params) => ({
    subject: `Order ${params.orderNumber} confirmed`,
    html: `<h1>Order confirmed</h1><p>Hi ${params.customerName}, your order <strong>${params.orderNumber}</strong> has been received.</p><p>Total: ${params.currency} ${params.totalAmount.toFixed(2)}</p>`,
    text: `Hi ${params.customerName}, your order ${params.orderNumber} has been received. Total: ${params.currency} ${params.totalAmount.toFixed(2)}.`,
});
exports.renderOrderConfirmationTemplate = renderOrderConfirmationTemplate;
