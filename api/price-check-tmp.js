import { createStripeClient } from './_stripeClient.js';
const IDS = ['price_1U4h9dI8kaSRc1f4N1VRcXY7','price_1U4h9cI8kaSRc1f4FeIgxvdC','price_1U4h9cI8kaSRc1f4TxxBrWl4','price_1U4h9bI8kaSRc1f47fZ3PMRR'];
export default async function handler(req, res) {
  const stripe = createStripeClient();
  const out = [];
  for (const id of IDS) {
    try {
      const p = await stripe.prices.retrieve(id, { expand: ['product'] });
      out.push({ id, amount: p.unit_amount / 100, currency: p.currency, interval: p.recurring?.interval, count: p.recurring?.interval_count, active: p.active, livemode: p.livemode, product: p.product?.name });
    } catch (e) { out.push({ id, error: e.message }); }
  }
  res.status(200).json(out);
}
