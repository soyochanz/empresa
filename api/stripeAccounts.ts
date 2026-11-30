import { AsyncLocalStorage } from 'node:async_hooks';
import Stripe from 'stripe';

export type StripeAccount = { id: string; client: Stripe; webhookSecret?: string };
const objectAccount = new WeakMap<object, string>();
export const stripeObjectAccount = (value: unknown): string | undefined =>
  value && typeof value === 'object' ? objectAccount.get(value) : undefined;
const missing = (error: any) => error?.code === 'resource_missing' && error?.statusCode === 404;
const listResources = new Set(['customers', 'subscriptions', 'invoices', 'charges', 'paymentIntents', 'invoicePayments', 'checkout.sessions']);

/** Transitional account routing. Never retry a write in a different account.
 * Existing object operations resolve ownership with GET first; new objects use
 * the primary account. Webhooks pin all nested calls to the verified sender.
 */
export function createStripeAccounts(accounts: StripeAccount[]) {
  if (!accounts.length) throw new Error('Stripe no está configurado.');
  const context = new AsyncLocalStorage<StripeAccount>();
  const primary = accounts[0];
  const resource = (account: StripeAccount, path: string) => path ? path.split('.').reduce((value: any, key) => value[key], account.client) : account.client;
  const tag = <T>(value: T, account: StripeAccount): T => {
    if (value && typeof value === 'object') objectAccount.set(value, account.id);
    return value;
  };
  async function owner(path: string, id: string): Promise<StripeAccount> {
    const pinned = context.getStore();
    if (pinned) return pinned;
    let lastError: unknown;
    for (const account of accounts) {
      try { await resource(account, path).retrieve(id); return account; }
      catch (error) { if (!missing(error)) throw error; lastError = error; }
    }
    throw lastError;
  }
  function list(path: string, args: any[]) {
    const scoped = context.getStore();
    if (scoped || accounts.length === 1) return resource(scoped || primary, path).list(...args);
    // A Stripe cursor belongs to one account; never broadcast it to both.
    if (args[0]?.starting_after || args[0]?.ending_before) throw new Error('Selecciona una cuenta para paginar Stripe.');
    const collect = async (paging?: {limit: number}) => {
      const pages = await Promise.all(accounts.map(async account => {
        try {
          const request = resource(account, path).list(...args);
          const page = paging ? {data: await request.autoPagingToArray(paging), has_more: false} : await request;
          return {...page, data: page.data.map((item: any) => tag(item, account))};
        } catch (error) {
          // A customer/subscription filter may legitimately exist in just one account.
          if (missing(error) && (args[0]?.customer || args[0]?.subscription || args[0]?.payment_intent)) return {data: [], has_more: false};
          throw error; // Permission/network errors must not appear as zero revenue.
        }
      }));
      const unique = new Map<string, any>();
      for (const page of pages) for (const item of page.data) {
        const key = path === 'customers' ? item.id : `${stripeObjectAccount(item)}:${item.id}`;
        if (!unique.has(key)) unique.set(key, item);
      }
      const all = [...unique.values()].sort((a,b) => Number(b.created || 0)-Number(a.created || 0));
      const limit = paging?.limit || args[0]?.limit || 10;
      return {object: 'list', url: pages[0]?.url, data: all.slice(0,limit), has_more: pages.some(p=>p.has_more) || all.length>limit};
    };
    // Preserve the SDK's awaitable list / autoPagingToArray interface.
    return {
      then: (resolve: any, reject: any) => collect().then(resolve,reject),
      autoPagingToArray: async (options: {limit:number}) => (await collect(options)).data,
    };
  }
  const cache = new Map<string, any>();
  function proxy(path = ''): any {
    if (cache.has(path)) return cache.get(path);
    const target = path ? resource(primary,path) : primary.client;
    const result = new Proxy(target, {
      get(target, key: string) {
        const value = target[key];
        if (typeof value !== 'function') return value && typeof value === 'object' ? proxy(path ? `${path}.${key}` : key) : value;
        if (key === 'list' && listResources.has(path)) return (...args: any[]) => list(path,args);
        if (['retrieve','update','cancel','expire','del'].includes(key) && typeof target.retrieve === 'function' && path !== 'balance') {
          return async (...args: any[]) => {
            if (typeof args[0] !== 'string') return resource(context.getStore() || primary,path)[key](...args);
            const account = await owner(path,args[0]);
            return tag(await resource(account,path)[key](...args),account);
          };
        }
        if (path === 'invoices' && key === 'createPreview') return async (...args: any[]) => {
          const account = args[0]?.subscription ? await owner('subscriptions',args[0].subscription) : context.getStore() || primary;
          return tag(await resource(account,path)[key](...args),account);
        };
        return (...args: any[]) => resource(context.getStore() || primary,path)[key](...args);
      },
    });
    cache.set(path,result); return result;
  }
  return {
    client: proxy() as Stripe,
    primary,
    accounts,
    owner,
    async billingAccount(customerId: string) {
      const candidates: StripeAccount[] = [];
      const active: StripeAccount[] = [];
      for (const account of accounts) {
        try {
          await account.client.customers.retrieve(customerId);
          candidates.push(account);
          const subscriptions = await account.client.subscriptions.list({customer:customerId,status:'all',limit:100});
          if (subscriptions.data.some(s => !['canceled','incomplete_expired'].includes(s.status))) active.push(account);
        } catch (error) { if (!missing(error)) throw error; }
      }
      if (active.length > 1) throw new Error('Este cliente tiene suscripciones en ambas cuentas. Abre la suscripción concreta desde Stripe para gestionarla.');
      if (active.length === 1) return active[0];
      if (candidates.length) return candidates[0];
      throw new Error('Cliente no encontrado en Stripe.');
    },
    run: <T>(account: StripeAccount, fn: () => T): T => context.run(account,fn),
    current: () => context.getStore(),
    verify(body: Buffer, signature: string) {
      for (const account of accounts) {
        if (!account.webhookSecret) continue;
        try { return {account, event: account.client.webhooks.constructEvent(body,signature,account.webhookSecret)}; }
        catch (error: any) { if (error?.type !== 'StripeSignatureVerificationError') throw error; }
      }
      throw new Error('Firma Stripe no válida.');
    },
  };
}

let registry: ReturnType<typeof createStripeAccounts> | undefined;
export function stripeAccounts() {
  if (!registry) {
    const accounts: StripeAccount[] = [];
    if (process.env.STRIPE_UAE_SECRET_KEY && process.env.STRIPE_UAE_ENABLED === 'true') {
      if (!process.env.STRIPE_UAE_WEBHOOK_SECRET) throw new Error('Falta configurar el webhook de Stripe Emiratos.');
      accounts.push({id:'acct_1UOtALHJlgS1C2ZZ',client:new Stripe(process.env.STRIPE_UAE_SECRET_KEY),webhookSecret:process.env.STRIPE_UAE_WEBHOOK_SECRET});
    }
    if (process.env.STRIPE_SECRET_KEY) accounts.push({id:'acct_1PBeU1RoCyq5J2Nt',client:new Stripe(process.env.STRIPE_SECRET_KEY),webhookSecret:process.env.STRIPE_WEBHOOK_SECRET});
    registry = createStripeAccounts(accounts);
  }
  return registry;
}

export function stripeDashboard(value: {id:string;livemode?:boolean}, resource: string, id = value.id) {
  const account = stripeObjectAccount(value);
  return `https://dashboard.stripe.com${account ? `/${account}` : ''}${value.livemode === false ? '/test' : ''}/${resource}/${id}`;
}
