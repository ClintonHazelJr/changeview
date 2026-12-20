/**
 * ChangeView no longer shows prices on the site or in the app.
 * Licences (up to 25 or up to 100 users) are quoted through the contact form.
 * These helpers stay so older imports keep working, but return no amounts.
 */
export const FALLBACK_PLAN_PRICES = {};

export const ANNUAL_SAVE_LABEL = '';

export function formatUsdAmount(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '';
  return Math.round(n).toLocaleString('en-US');
}

export function priceAmount() {
  return null;
}

/** Prices are not shown publicly. */
export function formatPlanPrice() {
  return '';
}

export function pricePeriodLabel(billingCycle) {
  return billingCycle === 'annual' ? '/ yr' : '/ mo';
}
