import { adminClient, setCors } from './_adminAuth.js';
import { clientIp, consumeRateLimit } from './_rateLimit.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CHANGE_TYPES = new Set([
  'System rollout', 'Restructure', 'Office move', 'AI adoption', 'Merger',
  'Policy change', 'New ways of working', 'Something else',
]);
const PEOPLE = new Set(['Under 50', '50 to 200', '200 to 500', '500 to 2,000', 'Over 2,000']);

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/**
 * Public Impact Sprint sign-up. Saves to sprint_requests (service role only).
 * Rate-limited: 5 / hour / IP. Honeypot "website" filled → silent fake success.
 */
export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (body.website) return res.status(200).json({ ok: true });

  const limit = consumeRateLimit(`sprint:${clientIp(req)}`, { limit: 5 });
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ error: 'Too many requests. Try again later.' });
  }

  const row = {
    name: clean(body.name, 80),
    email: clean(body.email, 160).toLowerCase(),
    company: clean(body.company, 120),
    changes: Array.isArray(body.changes) ? body.changes.filter((c) => CHANGE_TYPES.has(c)).slice(0, 8) : [],
    people: PEOPLE.has(body.people) ? body.people : null,
    message: String(body.message ?? '').trim().slice(0, 2000) || null,
    source: clean(body.source, 300) || null,
  };
  if (!row.name || !row.company || !EMAIL_RE.test(row.email)) {
    return res.status(400).json({ error: 'Name, work email and organisation are needed.' });
  }

  const admin = adminClient();
  if (!admin) return res.status(500).json({ error: 'Service not configured' });

  const { error } = await admin.from('sprint_requests').insert(row);
  if (error) {
    console.error('[sprint-request] insert failed', error.message);
    return res.status(500).json({ error: 'Could not save your request.' });
  }
  return res.status(200).json({ ok: true });
}
