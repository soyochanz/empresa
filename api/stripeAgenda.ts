import type Stripe from 'stripe';

// Status-specific pages can overlap if Stripe finalizes an invoice while we read them.
export function agendaInvoices(paid:Stripe.Invoice[],open:Stripe.Invoice[],drafts:Stripe.Invoice[]) {
  const selected = new Map<string,Stripe.Invoice>();
  for (const invoice of [...paid,...open,...drafts]) {
    if (selected.has(invoice.id)) continue;
    if (invoice.status==='draft' && (!invoice.auto_advance ||
        invoice.collection_method!=='charge_automatically' || invoice.amount_remaining<=0)) continue;
    selected.set(invoice.id,invoice);
  }
  return [...selected.values()];
}

export function agendaTiming(invoice:Stripe.Invoice, chargeStatus?:string) {
  const paid=invoice.status==='paid';
  const processing=!paid && chargeStatus==='pending';
  const automatic=invoice.collection_method==='charge_automatically' && invoice.auto_advance;
  const attempt=automatic && !processing && !paid ? invoice.next_payment_attempt : null;
  const scheduled=invoice.status==='draft' || !!attempt;
  const timestamp=paid ? invoice.status_transitions?.paid_at :
    attempt || (invoice.status==='draft' ? invoice.automatically_finalizes_at : invoice.due_date);
  return {
    date:new Date((timestamp || invoice.created)*1000).toISOString(),
    stripeScheduled:scheduled,
    processing,
    status:paid?'paid':!scheduled && chargeStatus==='failed'?'failed':'pending',
  };
}
