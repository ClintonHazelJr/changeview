import { adminClient } from './_adminAuth.js';
import { clientIp, consumeRateLimit } from './_rateLimit.js';

const TOKEN_RE = /^[a-f0-9]{32,64}$/;
const SEV = { none: 0, low: 1, medium: 2, high: 3 };
const SEV_KEYS = ['severity_org', 'severity_people', 'severity_process', 'severity_system', 'severity_environment'];
const ADKAR = ['awareness', 'desire', 'knowledge', 'ability', 'reinforcement'];

/**
 * Public, read-only program status for a share link. Returns aggregates only:
 * no names or emails of impacted people or stakeholders.
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const token = String(req.query?.token || '');
  if (!TOKEN_RE.test(token)) return res.status(404).json({ error: 'Not found' });
  if (!consumeRateLimit(`share:${clientIp(req)}`, { limit: 120, windowMs: 60 * 60 * 1000 })) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  const admin = adminClient();
  if (!admin) return res.status(500).json({ error: 'Not configured' });

  const { data: link } = await admin
    .from('share_links')
    .select('program_id, workspace_id, revoked_at')
    .eq('token', token)
    .maybeSingle();
  if (!link || link.revoked_at) return res.status(404).json({ error: 'This link is no longer active' });

  const pid = link.program_id;
  const { data: program } = await admin
    .from('programs')
    .select('id, name, description, goal, status, start_date, proposed_go_live_date, change_lead_name, workspace_id, archived_at')
    .eq('id', pid)
    .maybeSingle();
  if (!program || program.workspace_id !== link.workspace_id) return res.status(404).json({ error: 'Not found' });

  const { data: inits } = await admin
    .from('initiatives')
    .select('id, name, status, start_date, proposed_go_live_date, archived_at')
    .eq('program_id', pid);
  const initiatives = (inits || []).filter((i) => !i.archived_at);
  const ids = initiatives.map((i) => i.id);
  const safeIds = ids.length ? ids : ['00000000-0000-0000-0000-000000000000'];

  const [impactsR, deptsR, tasksR, readinessR, raidR, benefitsR, trainingR, ws] = await Promise.all([
    admin.from('impacts').select(`initiative_id, department_id, headcount_impacted, ${SEV_KEYS.join(', ')}`).in('initiative_id', safeIds),
    admin.from('departments').select('id, name').eq('workspace_id', program.workspace_id),
    admin.from('tasks').select('status').in('initiative_id', safeIds),
    admin.from('readiness_assessments').select(`initiative_id, department_id, assessed_on, adoption_pct, ${ADKAR.join(', ')}`).in('initiative_id', safeIds).order('assessed_on', { ascending: false }),
    admin.from('raid_items').select('kind, title, severity, likelihood, status, due_date').eq('program_id', pid).eq('status', 'open').order('created_at', { ascending: false }),
    admin.from('benefit_measures').select('name, unit, baseline, target, current_value, measured_on').eq('program_id', pid),
    admin.from('training_sessions').select('status, invited, attended').in('initiative_id', safeIds),
    admin.from('workspaces').select('name').eq('id', program.workspace_id).maybeSingle(),
  ]);

  const deptName = Object.fromEntries((deptsR.data || []).map((d) => [d.id, d.name]));
  const impacts = impactsR.data || [];
  const byDept = {};
  impacts.forEach((imp) => {
    const name = deptName[imp.department_id] || 'Other';
    const score = Math.max(...SEV_KEYS.map((k) => SEV[imp[k]] ?? 0));
    byDept[name] ||= { team: name, impacts: 0, people: 0, high: 0 };
    byDept[name].impacts += 1;
    byDept[name].people += Number(imp.headcount_impacted) || 0;
    if (score === 3) byDept[name].high += 1;
  });

  const seen = new Set();
  const readiness = [];
  (readinessR.data || []).forEach((r) => {
    const key = `${r.initiative_id}:${r.department_id || 'all'}`;
    if (seen.has(key)) return;
    seen.add(key);
    const vals = ADKAR.map((k) => r[k]).filter((v) => v != null);
    readiness.push({
      team: deptName[r.department_id] || 'Whole initiative',
      initiative: initiatives.find((i) => i.id === r.initiative_id)?.name || '',
      assessed_on: r.assessed_on,
      pct: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / (vals.length * 5)) * 100) : null,
      adoption_pct: r.adoption_pct,
      scores: Object.fromEntries(ADKAR.map((k) => [k, r[k]])),
    });
  });
  const pcts = readiness.map((r) => r.pct).filter((v) => v != null);

  const tasks = tasksR.data || [];
  const training = (trainingR.data || []).filter((t) => t.status !== 'cancelled');

  return res.status(200).json({
    workspace: ws.data?.name || null,
    program: {
      name: program.name,
      description: program.description || program.goal || null,
      status: program.status,
      start_date: program.start_date,
      go_live: program.proposed_go_live_date,
      change_lead: program.change_lead_name,
      closed: Boolean(program.archived_at),
    },
    initiatives: initiatives.map((i) => ({ name: i.name, status: i.status, start_date: i.start_date, go_live: i.proposed_go_live_date })),
    impact: {
      total: impacts.length,
      people: impacts.reduce((s, i) => s + (Number(i.headcount_impacted) || 0), 0),
      by_team: Object.values(byDept).sort((a, b) => b.high - a.high || b.impacts - a.impacts),
    },
    readiness: { overall: pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null, teams: readiness },
    tasks: { total: tasks.length, done: tasks.filter((t) => t.status === 'done').length, blocked: tasks.filter((t) => t.status === 'blocked').length },
    training: {
      sessions: training.length,
      delivered: training.filter((t) => t.status === 'delivered').length,
      invited: training.reduce((s, t) => s + (t.invited || 0), 0),
      attended: training.filter((t) => t.status === 'delivered').reduce((s, t) => s + (t.attended || 0), 0),
    },
    raid: (raidR.data || []).map((x) => ({ kind: x.kind, title: x.title, severity: x.severity, likelihood: x.likelihood, due_date: x.due_date })),
    benefits: benefitsR.data || [],
    generated_at: new Date().toISOString(),
  });
}
