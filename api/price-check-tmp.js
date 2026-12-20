import { createStripeClient } from './_stripeClient.js';
export default async function handler(req, res) {
  const stripe = createStripeClient();
  const list = await stripe.prices.list({ limit: 20, expand: ['data.product'] });
  res.status(200).json(list.data.map((p) => ({ id: p.id, amount: p.unit_amount / 100, currency: p.currency, interval: p.recurring?.interval, active: p.active, product: p.product?.name, created: new Date(p.created * 1000).toISOString() })));
}
