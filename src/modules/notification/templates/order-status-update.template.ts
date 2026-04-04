export const renderOrderStatusUpdateTemplate = (params: {
  customerName: string;
  orderNumber: string;
  status: string;
}) => ({
  subject: `Order ${params.orderNumber} is now ${params.status}`,
  html: `<h1>Order update</h1><p>Hi ${params.customerName}, your order <strong>${params.orderNumber}</strong> status is now <strong>${params.status}</strong>.</p>`,
  text: `Hi ${params.customerName}, your order ${params.orderNumber} status is now ${params.status}.`,
});
