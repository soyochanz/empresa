// Only trusted Supabase app_metadata may grant this role; never user_metadata.
export type StaffIdentity = { app_metadata?: Record<string, unknown>; email_confirmed_at?: string };
export const isAccountingStaff = (user?: StaffIdentity | null): boolean =>
 !!user?.email_confirmed_at && user.app_metadata?.althera_role === 'crm_accounting';
export const accountingScreens = new Set(['crm', 'finanzas', 'calendar']);
export function accountingApiAllowed(method: string, originalUrl: string): boolean {
 const path = originalUrl.split('?')[0].replace(/\/+$/, '');
 const routes: Record<string, string[]> = {
 GET: ['/api/stripe/balance','/api/stripe/client-checkout-session','/api/stripe/finance-overview','/api/stripe/retrieve-session','/api/finance/icons','/api/finance/forecast-exclusions','/api/finance/exchange-rates','/api/finance/fiscal-profile','/api/finance/fiscal-profile/history'],
 POST: ['/api/stripe/reconcile-finance','/api/stripe/create-checkout-session','/api/stripe/invalidate-checkout-sessions','/api/stripe/create-portal-session','/api/stripe/customer-overview','/api/stripe/replace-agenda-recurrence','/api/stripe/cancel-subscription','/api/finance/future-installments/inspect','/api/finance/future-installments','/api/finance/receipt-invoice','/api/finance/icons','/api/finance/forecast-exclusions'],
 PUT: ['/api/finance/fiscal-profile']
 };
 return !!routes[method]?.includes(path) || (method === 'POST' && /^\/api\/stripe\/subscriptions\/sub_[A-Za-z0-9]+\/final-charge-date$/.test(path));
}
