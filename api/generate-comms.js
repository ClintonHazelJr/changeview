import { adminClient } from './_adminAuth.js';
import { consumeRateLimit } from './_rateLimit.js';

export default async function handler(req, res) {

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Only signed-in, active ChangeView users can generate comms, so strangers can't use the AI key.
  const admin = adminClient();
  if (!admin) {
    return res.status(500).json({ error: 'Server not configured' });
  }
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) {
    return res.status(401).json({ error: 'Please sign in again.' });
  }
  const { data: authData, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !authData?.user) {
    return res.status(401).json({ error: 'Please sign in again.' });
  }
  const { data: caller } = await admin
    .from('users')
    .select('id, is_active')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (!caller || caller.is_active === false) {
    return res.status(403).json({ error: 'Your account cannot use this.' });
  }
  const limit = consumeRateLimit(`generate-comms:${caller.id}`, { limit: 30, windowMs: 60 * 60 * 1000 });
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ error: 'You have hit the hourly limit for AI drafts. Try again soon.' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'AI service not configured' });
  }

  const {
    initiativeName,
    initiativeDescription,
    impact,
    keyMessage,
    audience,
    tone,
    channel,
    extraInstructions,
  } = req.body;

  const systemPrompt = `You write internal change management communications. Structure every message with: what's changing, why it's happening, what's different for the reader specifically, what they need to do, and where to get help. Keep it tight, no filler, no corporate jargon. Match the requested tone exactly. Output only the message itself, no preamble, no explanation, no subject line label.`;

  let userPrompt = `Initiative: ${initiativeName || 'Untitled'}\nInitiative description: ${initiativeDescription || ''}\n`;

  if (impact) {
    userPrompt += `Impact context: ${impact.department} team, current state "${impact.currentProcess || ''}" moving to "${impact.futureProcess || ''}". Severity: people impact is ${impact.severityPeople || 'unknown'}, system impact is ${impact.severitySystem || 'unknown'}.\n`;
  }

  userPrompt += `Key message to convey: ${keyMessage || 'General update on this initiative'}\n`;
  userPrompt += `Audience: ${(audience || []).join(', ') || 'Internal'}\n`;
  userPrompt += `Tone: ${tone || 'professional'}\n`;
  userPrompt += `Channel: ${(channel || []).join(', ') || 'Email'}\n`;
  if (extraInstructions) {
    userPrompt += `Additional instructions: ${extraInstructions}\n`;
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Anthropic API error' });
    }

    const content = (data.content || []).map((b) => b.text || '').join('\n');
    return res.status(200).json({ content });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate comms' });
  }
}
