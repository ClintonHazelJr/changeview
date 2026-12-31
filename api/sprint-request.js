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
 * Email alert for a new sprint request, sent with Resend.
 * Needs RESEND_API_KEY in Vercel. Sends to SPRINT_ALERT_TO (or PLATFORM_ADMIN_EMAIL,
 * or hello@changeview.app). From SPRINT_ALERT_FROM, or Resend's test sender, which only
 * delivers to the email the Resend account was made with. A failed alert never blocks the sign-up.
 */
async function sendAlert(row) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = process.env.SPRINT_ALERT_TO || process.env.PLATFORM_ADMIN_EMAIL || 'hello@changeview.app';
  const from = process.env.SPRINT_ALERT_FROM || 'ChangeView <onboarding@resend.dev>';
  const text = [
    'New Impact Sprint request on changeview.app',
    '',
    `Name: ${row.name}`,
    `Email: ${row.email}`,
    `Organisation: ${row.company}`,
    `Changes: ${row.changes.length ? row.changes.join(', ') : 'none picked'}`,
    `People affected: ${row.people || 'not given'}`,
    `Anything else: ${row.message || 'nothing'}`,
    `Came from: ${row.source || 'unknown'}`,
    '',
    'All requests are in the sprint_requests table in Supabase.',
  ].join('\n');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: row.email, subject: `New sprint request: ${row.company}`, text }),
      signal: ctrl.signal,
    });
    if (!r.ok) console.error('[sprint-request] alert failed', r.status, (await r.text()).slice(0, 300));
  } catch (err) {
    console.error('[sprint-request] alert error', err?.message);
  } finally {
    clearTimeout(timer);
  }
}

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
  await sendAlert(row);
  return res.status(200).json({ ok: true });
}
