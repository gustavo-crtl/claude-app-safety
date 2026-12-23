type InvoiceOrder = { id: string; total_cents: number; shipping_address: string; customer_email: string };

// Placeholder for a PDF library: returns the invoice content.
export function invoicePdf(order: InvoiceOrder) {
  return Buffer.from(`Invoice ${order.id}\n${order.customer_email}\n${order.shipping_address}\n${order.total_cents}`);
}
