/**
 * GET /api/plan-prices
 * ChangeView pricing is quote only, so this public feed returns no amounts.
 * Licences: up to 25 users and up to 100 users. Contact /contact?type=platform.
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  return res.status(200).json({
    source: 'contact',
    contact: '/contact?type=platform',
    licences: [
      { tier: 'small', name: 'Team Licence', users: 25 },
      { tier: 'enterprise', name: 'Corporate Licence', users: 100 },
    ],
    plans: {},
  });
}
