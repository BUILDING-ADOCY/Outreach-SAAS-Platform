export const renderOrderConfirmationTemplate = (params: {
  customerName: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
}) => ({
  subject: `Order ${params.orderNumber} confirmed`,
  html: `<h1>Order confirmed</h1><p>Hi ${params.customerName}, your order <strong>${params.orderNumber}</strong> has been received.</p><p>Total: ${params.currency} ${params.totalAmount.toFixed(2)}</p>`,
  text: `Hi ${params.customerName}, your order ${params.orderNumber} has been received. Total: ${params.currency} ${params.totalAmount.toFixed(2)}.`,
});
