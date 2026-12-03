import type Stripe from 'stripe';
import { MIGRATION_SOURCE, MIGRATION_TARGET } from './stripeMigrationGuard';

export function migrationPredecessor(current: Stripe.Subscription, subscriptions: Stripe.Subscription[], accountOf: (value: unknown) => string | undefined) {
  if (accountOf(current) !== MIGRATION_TARGET || current.metadata.althera_migration_source_account !== MIGRATION_SOURCE) return undefined;
  const id = current.metadata.althera_migration_source_subscription;
  const customer = (s: Stripe.Subscription) => typeof s.customer === 'string' ? s.customer : s.customer.id;
  return subscriptions.find(s => s.id === id && accountOf(s) === MIGRATION_SOURCE &&
    s.metadata.althera_migrated_to === current.id && s.metadata.althera_migration_target_account === MIGRATION_TARGET && customer(s) === customer(current));
}
