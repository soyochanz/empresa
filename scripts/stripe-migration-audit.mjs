// Read-only preflight. Run on the existing server: no credentials are printed.
// Customer-level output must remain outside Git.
// Advisory only: card fingerprints are not cross-account identity guarantees.
// Migration requires the authoritative Stripe customer/payment-method mapping CSV.
import Stripe from 'stripe';
const SOURCE = 'acct_1PBeU1RoCyq5J2Nt';
const TARGET = 'acct_1UOtALHJlgS1C2ZZ';
if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_UAE_SECRET_KEY) {
  throw new Error('Both existing Stripe account keys are required.');
}
const es = new Stripe(process.env.STRIPE_SECRET_KEY);
const ae = new Stripe(process.env.STRIPE_UAE_SECRET_KEY);
const id = value => typeof value === 'string' ? value : value?.id;
const [sourceAccount, targetAccount] = await Promise.all([es.accounts.retrieve(), ae.accounts.retrieve()]);
if (sourceAccount.id !== SOURCE || targetAccount.id !== TARGET || targetAccount.country !== 'AE') {
  throw new Error('Account identity mismatch; no migration may proceed.');
}
const existing = await ae.subscriptions.list({status:'all',limit:100}).autoPagingToArray({limit:10000});
const schedules = await ae.subscriptionSchedules.list({limit:100}).autoPagingToArray({limit:10000});
const rows = await es.subscriptions.list({status:'all',limit:100}).autoPagingToArray({limit:10000});
const results = [];
for (const s of rows) {
  const row = {sourceSubscription:s.id, sourceCustomer:id(s.customer), sourceStatus:s.status,
    cancelAt:s.cancel_at, cancelAtPeriodEnd:s.cancel_at_period_end, trialEnd:s.trial_end,
    billingCycleAnchor:s.billing_cycle_anchor, collectionMethod:s.collection_method,
    pauseCollection:s.pause_collection, automaticTax:s.automatic_tax?.enabled,
    items:s.items.data.map(i=>({price:i.price.id, product:id(i.price.product), currency:i.price.currency,
      unitAmount:i.price.unit_amount, quantity:i.quantity, recurring:i.price.recurring,
      periodStart:i.current_period_start, periodEnd:i.current_period_end})),
    discounts:s.discounts, destinationSubscriptions:existing.filter(x=>id(x.customer)===id(s.customer)).map(x=>({id:x.id,status:x.status,metadata:x.metadata})),
    destinationSchedules:schedules.filter(x=>id(x.customer)===id(s.customer)).map(x=>({id:x.id,status:x.status,metadata:x.metadata})),
    blocks:[]};
  if (['canceled','incomplete_expired'].includes(s.status)) {
    row.blocks.push('historical_terminal_subscription_do_not_reactivate'); results.push(row); continue;
  }
  const customer = await es.customers.retrieve(id(s.customer));
  if (customer.deleted) throw new Error(`Deleted customer on ${s.id}`);
  const pmId = id(s.default_payment_method) || id(customer.invoice_settings?.default_payment_method);
  if (!pmId) row.blocks.push('no_default_payment_method_or_legacy_source_requires_review');
  else {
    const method = await es.paymentMethods.retrieve(pmId);
    row.sourcePaymentMethod = pmId;
    row.methodType = method.type;
    if (method.type !== 'card') row.blocks.push(`excluded_payment_method_${method.type}`);
    else {
      try {
        const copied = await ae.paymentMethods.list({customer:id(s.customer),type:'card',limit:100}).autoPagingToArray({limit:1000});
        const matches = copied.filter(p=>method.card?.fingerprint && p.card?.fingerprint===method.card.fingerprint);
        if(matches.length===1) row.destinationPaymentMethod=matches[0].id;
        else row.blocks.push(matches.length?'ambiguous_payment_method_mapping':'missing_matching_copied_card');
      } catch(error) {
        if(error.code==='resource_missing' && error.statusCode===404) row.blocks.push('customer_copy_not_available');
        else throw error;
      }
    }
  }
  const invoices = await es.invoices.list({subscription:s.id,limit:100}).autoPagingToArray({limit:10000});
  row.unsettledInvoices=invoices.filter(i=>!['paid','void'].includes(i.status)).map(i=>({id:i.id,status:i.status,amountRemaining:i.amount_remaining,nextPaymentAttempt:i.next_payment_attempt}));
  if(row.unsettledInvoices.length) row.blocks.push('unsettled_source_invoices_require_review');
  if(s.schedule) row.blocks.push('source_schedule_requires_phase_review');
  if(s.pause_collection) row.blocks.push('paused_collection_requires_review');
  if(s.items.data.some(i=>i.price.recurring?.usage_type==='metered'))row.blocks.push('metered_billing_requires_usage_cutover');
  if(!['active','trialing'].includes(s.status))row.blocks.push('non_current_status_requires_review');
  results.push(row);
}
process.stdout.write(JSON.stringify({readOnly:true,source:SOURCE,target:TARGET,targetChargesEnabled:targetAccount.charges_enabled,checkedAt:new Date().toISOString(),subscriptions:results},null,2)+'\n');
