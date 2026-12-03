import test from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import {isMigratedSourceSubscription, MIGRATION_SOURCE, MIGRATION_TARGET} from './stripeMigrationGuard';

function fixture() {
  const old = {id:'sub_old', customer:'cus_same', metadata:{althera_migrated_to:'sub_new', althera_migration_target_account:MIGRATION_TARGET}} as unknown as Stripe.Subscription;
  const next = {id:'sub_new', customer:'cus_same', metadata:{althera_migration_source_account:MIGRATION_SOURCE, althera_migration_source_subscription:'sub_old'}} as unknown as Stripe.Subscription;
  const source = {id:MIGRATION_SOURCE, client:{subscriptions:{retrieve:async()=>old}} as unknown as Stripe};
  const target = {id:MIGRATION_TARGET, client:{subscriptions:{retrieve:async()=>next}} as unknown as Stripe};
  return {old,next,source,target};
}
test('queued pre-migration cancellation cannot replace the destination in the CRM',async()=>{
  const {source,target}=fixture();
  const stale={id:'sub_old',customer:'cus_same',metadata:{},status:'canceled'} as unknown as Stripe.Subscription;
  assert.equal(await isMigratedSourceSubscription(stale,source,[source,target]),true);
});
test('ordinary subscriptions and destination events retain their existing behavior',async()=>{
  const {old,source,target}=fixture(); old.metadata={};
  assert.equal(await isMigratedSourceSubscription(old,source,[source,target]),false);
  target.client.subscriptions.retrieve=async()=>{throw new Error('must not read destination event');};
  assert.equal(await isMigratedSourceSubscription(old,target,[source,target]),false);
});
test('wrong customer or nonreciprocal mapping blocks the webhook instead of overwriting data',async()=>{
  const {old,next,source,target}=fixture(); next.customer='cus_other';
  await assert.rejects(isMigratedSourceSubscription(old,source,[source,target]),/does not match/);
  next.customer='cus_same'; next.metadata.althera_migration_source_subscription='sub_unrelated';
  await assert.rejects(isMigratedSourceSubscription(old,source,[source,target]),/does not match/);
});
test('unavailable destination and permission failures are not treated as unmigrated',async()=>{
  const {old,source,target}=fixture();
  await assert.rejects(isMigratedSourceSubscription(old,source,[source]),/unavailable/);
  target.client.subscriptions.retrieve=async()=>{throw new Error('permission denied');};
  await assert.rejects(isMigratedSourceSubscription(old,source,[source,target]),/permission denied/);
});
