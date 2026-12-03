import type Stripe from 'stripe';

export const MIGRATION_SOURCE = 'acct_1PBeU1RoCyq5J2Nt';
export const MIGRATION_TARGET = 'acct_1UOtALHJlgS1C2ZZ';

type Account = { id: string; client: Pick<Stripe, 'subscriptions'> };
const customerId = (s: Stripe.Subscription) => typeof s.customer === 'string' ? s.customer : s.customer.id;

/** Read the live source to handle webhooks queued before migration markers were set.
 * Only a reciprocal, same-customer destination proves that the old subscription
 * has been superseded. API errors must retry the webhook, never overwrite the CRM.
 */
export async function isMigratedSourceSubscription(
  eventSubscription: Stripe.Subscription,
  source: Account | undefined,
  accounts: Account[],
): Promise<boolean> {
  if (source?.id !== MIGRATION_SOURCE) return false;
  const current = await source.client.subscriptions.retrieve(eventSubscription.id);
  const destinationId = current.metadata.althera_migrated_to;
  if (!destinationId) return false;
  if (current.metadata.althera_migration_target_account !== MIGRATION_TARGET || !/^sub_[A-Za-z0-9]+$/.test(destinationId)) {
    throw new Error('Invalid Stripe subscription migration marker.');
  }
  const destination = accounts.find(a => a.id === MIGRATION_TARGET);
  if (!destination) throw new Error('Stripe migration destination is unavailable.');
  const replacement = await destination.client.subscriptions.retrieve(destinationId);
  if (replacement.metadata.althera_migration_source_account !== MIGRATION_SOURCE ||
      replacement.metadata.althera_migration_source_subscription !== current.id ||
      customerId(replacement) !== customerId(current)) {
    throw new Error('Stripe migration mapping does not match the source subscription.');
  }
  return true;
}
