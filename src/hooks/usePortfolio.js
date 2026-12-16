import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useWorkspace } from '../contexts/WorkspaceContext';

export const SEV_KEYS = ['severity_org', 'severity_people', 'severity_process', 'severity_system', 'severity_environment'];
export const SEV_SCORE = { none: 0, low: 1, medium: 2, high: 3 };

/** Colours for program lanes, in order. Bar background + text colour. */
export const PROGRAM_COLORS = [
  { dot: '#2f45b5', bg: '#dce6fb', fg: '#1f2f8f' },
  { dot: '#ee4034', bg: '#fbd4cf', fg: '#a3271d' },
  { dot: '#7180d6', bg: '#e6e0f7', fg: '#4b3a78' },
  { dot: '#5fa05f', bg: '#dcefdc', fg: '#2f6b40' },
  { dot: '#e08a4c', bg: '#fbe3d3', fg: '#8a4a1f' },
  { dot: '#c9a227', bg: '#fbf0c9', fg: '#7a6210' },
];

export const programColor = (index) => PROGRAM_COLORS[index % PROGRAM_COLORS.length];

const toDate = (v) => (v ? new Date(`${String(v).slice(0, 10)}T00:00:00`) : null);
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};

/** Highest-severity score on one impact (0 to 3). */
export function impactScore(imp) {
  return SEV_KEYS.reduce((max, k) => Math.max(max, SEV_SCORE[imp[k]] ?? 0), 0);
}

/** Months (YYYY-MM) an item is active between two dates, capped at 36. */
function monthsBetween(start, end) {
  const out = [];
  if (!start && !end) return out;
  const s = start || end;
  const e = end || start;
  const cur = new Date(s.getFullYear(), s.getMonth(), 1);
  const last = new Date(e.getFullYear(), e.getMonth(), 1);
  while (cur <= last && out.length < 36) {
    out.push(monthKey(cur));
    cur.setMonth(cur.getMonth() + 1);
  }
  return out;
}

/**
 * Loads everything the Portfolio, Program and Heat map screens need for the
 * active workspace, and works out lanes, change load and clashes.
 */
export function usePortfolio() {
  const { activeWorkspaceId } = useWorkspace();
  const [raw, setRaw] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeWorkspaceId) {
      setRaw(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ws = activeWorkspaceId;
    const [programs, initiatives, impacts, departments, requirements, tasks, learning, stakeholders, people,
      readiness, raid, benefits, training, engagements] = await Promise.all([
      supabase.from('programs').select('id, name, description, status, organization_id, start_date, proposed_go_live_date, goal, benefits, change_lead_name, archived_at, created_at').eq('workspace_id', ws).order('created_at'),
      supabase.from('initiatives').select('id, program_id, name, status, start_date, proposed_go_live_date, archived_at, updated_at').eq('workspace_id', ws),
      supabase.from('impacts').select(`id, initiative_id, department_id, headcount_impacted, impact_description, status, ${SEV_KEYS.join(', ')}`).eq('workspace_id', ws),
      supabase.from('departments').select('id, name, is_active').eq('workspace_id', ws).order('name'),
      supabase.from('requirements').select('id, initiative_id, status').eq('workspace_id', ws),
      supabase.from('tasks').select('id, initiative_id, name, status, finish_date').eq('workspace_id', ws),
      supabase.from('learning_needs').select('id, impact_id, status, team, goal, headcount, type').eq('workspace_id', ws),
      supabase.from('stakeholders').select('id, initiative_id, person_id, project_role, raci_responsible, raci_accountable, raci_consulted, raci_informed, influence, impact_level, support').eq('workspace_id', ws),
      supabase.from('people').select('id, name, title, department_id').eq('workspace_id', ws),
      supabase.from('readiness_assessments').select('*').eq('workspace_id', ws).order('assessed_on', { ascending: false }),
      supabase.from('raid_items').select('*').eq('workspace_id', ws).order('created_at', { ascending: false }),
      supabase.from('benefit_measures').select('*').eq('workspace_id', ws).order('created_at'),
      supabase.from('training_sessions').select('*').eq('workspace_id', ws).order('session_date'),
      supabase.from('stakeholder_engagements').select('*').eq('workspace_id', ws).order('engaged_on', { ascending: false }),
    ]);
    setRaw({
      programs: (programs.data || []).filter((p) => !p.archived_at),
      initiatives: (initiatives.data || []).filter((i) => !i.archived_at),
      impacts: impacts.data || [],
      departments: (departments.data || []).filter((d) => d.is_active !== false),
      requirements: requirements.data || [],
      tasks: tasks.data || [],
      learning: learning.data || [],
      stakeholders: stakeholders.data || [],
      people: people.data || [],
      readiness: readiness.data || [],
      raid: raid.data || [],
      benefits: benefits.data || [],
      training: training.data || [],
      engagements: engagements.data || [],
    });
    setLoading(false);
  }, [activeWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  const model = useMemo(() => (raw ? buildModel(raw) : null), [raw]);
  return { loading, reload: load, ...(model || {}) };
}

export function buildModel(raw) {
  const today = new Date();
  const programs = raw.programs.map((p, idx) => ({ ...p, color: programColor(idx) }));
  const programById = Object.fromEntries(programs.map((p) => [p.id, p]));
  const initiatives = raw.initiatives.filter((i) => programById[i.program_id]);
  const initiativeById = Object.fromEntries(initiatives.map((i) => [i.id, i]));
  const deptById = Object.fromEntries(raw.departments.map((d) => [d.id, d]));
  const impacts = raw.impacts.filter((imp) => initiativeById[imp.initiative_id]);
  const impactsByInitiative = {};
  impacts.forEach((imp) => { (impactsByInitiative[imp.initiative_id] ||= []).push(imp); });
  const learningByImpact = {};
  raw.learning.forEach((l) => { (learningByImpact[l.impact_id] ||= []).push(l); });

  const isActive = (status) => status !== 'closed';

  // Program windows: own dates, else the span of their initiatives.
  programs.forEach((p) => {
    const kids = initiatives.filter((i) => i.program_id === p.id);
    const starts = [toDate(p.start_date), ...kids.map((k) => toDate(k.start_date))].filter(Boolean);
    const ends = [toDate(p.proposed_go_live_date), ...kids.map((k) => toDate(k.proposed_go_live_date))].filter(Boolean);
    p.start = starts.length ? new Date(Math.min(...starts)) : null;
    p.end = ends.length ? new Date(Math.max(...ends)) : null;
    p.initiatives = kids;
    const progImpacts = kids.flatMap((k) => impactsByInitiative[k.id] || []);
    p.impacts = progImpacts;
    p.headcount = progImpacts.reduce((s, imp) => s + (Number(imp.headcount_impacted) || 0), 0);
    p.departmentIds = [...new Set(progImpacts.map((imp) => imp.department_id).filter(Boolean))];
    const kidIds = new Set(kids.map((k) => k.id));
    const pTasks = raw.tasks.filter((t) => kidIds.has(t.initiative_id));
    p.tasksDone = pTasks.filter((t) => t.status === 'done').length;
    p.tasksTotal = pTasks.length;
    p.blockedTasks = pTasks.filter((t) => t.status === 'blocked').length;
    p.highImpacts = progImpacts.filter((imp) => impactScore(imp) === 3).length;
    p.daysToGoLive = p.end ? Math.ceil((p.end - today) / 86400000) : null;
    // Simple RAG: red if blocked work or past go-live while open; amber if high impacts lack learning plans.
    const unplannedHigh = progImpacts.filter((imp) => impactScore(imp) === 3 && !(learningByImpact[imp.id] || []).length).length;
    p.unplannedHigh = unplannedHigh;
    if (!isActive(p.status)) p.rag = 'closed';
    else if (p.blockedTasks > 0 || (p.daysToGoLive != null && p.daysToGoLive < 0)) p.rag = 'red';
    else if (unplannedHigh > 0) p.rag = 'amber';
    else p.rag = 'green';
  });

  // Timeline window: 12 months, starting at the earliest active start (or 2 months ago).
  const activePrograms = programs.filter((p) => isActive(p.status));
  const starts = activePrograms.map((p) => p.start).filter(Boolean);
  const anchor = starts.length ? new Date(Math.min(...starts)) : new Date(today.getFullYear(), today.getMonth() - 2, 1);
  const startIdx = Math.max(anchor.getFullYear() * 12 + anchor.getMonth(), today.getFullYear() * 12 + today.getMonth() - 6);
  const windowStart = new Date(Math.floor(startIdx / 12), startIdx % 12, 1);
  const windowMonths = [];
  for (let i = 0; i < 12; i += 1) {
    windowMonths.push(new Date(windowStart.getFullYear(), windowStart.getMonth() + i, 1));
  }
  const windowEnd = new Date(windowStart.getFullYear(), windowStart.getMonth() + 12, 1);
  const span = windowEnd - windowStart;
  const pct = (d) => Math.max(0, Math.min(100, ((d - windowStart) / span) * 100));
  programs.forEach((p) => {
    if (!p.start && !p.end) { p.bar = null; return; }
    const s = p.start || p.end;
    const e = p.end || p.start;
    const left = pct(s);
    const right = pct(new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1));
    p.bar = right > left ? { left, width: Math.max(right - left, 2) } : null;
  });
  const todayPct = today >= windowStart && today < windowEnd ? pct(today) : null;

  // Change load by department: active initiatives that touch it, plus severity.
  const load = raw.departments.map((d) => {
    const deptImpacts = impacts.filter((imp) => imp.department_id === d.id && isActive(initiativeById[imp.initiative_id]?.status));
    const inits = [...new Set(deptImpacts.map((imp) => imp.initiative_id))];
    const progs = [...new Set(inits.map((id) => initiativeById[id]?.program_id))];
    const score = deptImpacts.reduce((s, imp) => s + impactScore(imp), 0);
    return { id: d.id, name: d.name, initiatives: inits.length, programs: progs.length, score };
  }).filter((r) => r.initiatives > 0).sort((a, b) => b.score - a.score || b.initiatives - a.initiatives);
  const maxScore = Math.max(1, ...load.map((r) => r.score));
  load.forEach((r) => {
    r.pct = Math.round((r.score / maxScore) * 100);
    r.level = r.initiatives >= 4 || (r.pct >= 90 && r.initiatives >= 3) ? 'overloaded' : r.pct >= 60 ? 'high' : 'ok';
  });

  // Clashes: a department with 3+ active initiatives live in the same month.
  const clashes = [];
  raw.departments.forEach((d) => {
    const perMonth = {};
    impacts.filter((imp) => imp.department_id === d.id).forEach((imp) => {
      const init = initiativeById[imp.initiative_id];
      if (!init || !isActive(init.status)) return;
      const months = monthsBetween(toDate(init.start_date), toDate(init.proposed_go_live_date));
      months.forEach((m) => { (perMonth[m] ||= new Set()).add(init.id); });
    });
    const nowKey = monthKey(new Date(today.getFullYear(), today.getMonth(), 1));
    const worst = Object.entries(perMonth)
      .filter(([m, set]) => m >= nowKey && set.size >= 3)
      .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))[0];
    if (worst) clashes.push({ departmentId: d.id, department: d.name, month: worst[0], count: worst[1].size, initiativeIds: [...worst[1]] });
  });
  clashes.sort((a, b) => b.count - a.count || a.month.localeCompare(b.month));

  // Heat map: programs x departments, summed severity of each program's impacts.
  const heatDepts = raw.departments.filter((d) => impacts.some((imp) => imp.department_id === d.id));
  const heat = programs.map((p) => ({
    program: p,
    cells: heatDepts.map((d) => {
      const imps = p.impacts.filter((imp) => imp.department_id === d.id);
      const max = imps.reduce((m, imp) => Math.max(m, impactScore(imp)), 0);
      const level = imps.length === 0 ? 0 : max === 3 && imps.length > 1 ? 4 : Math.max(max, 1);
      return { departmentId: d.id, level, count: imps.length };
    }),
  }));
  const heatTotals = heatDepts.map((d, i) => heat.reduce((s, row) => s + row.cells[i].level, 0));

  // Needs attention list.
  const attention = [];
  clashes.slice(0, 2).forEach((c) => attention.push({
    tone: 'red', icon: '!', title: `${c.department} has ${c.count} changes landing in ${monthLabel(c.month)}`,
    detail: c.initiativeIds.map((id) => initiativeById[id]?.name).filter(Boolean).join(', '), action: { label: 'See heat map', section: 'heatmap' },
  }));
  programs.filter((p) => p.rag === 'red').forEach((p) => attention.push({
    tone: 'red', icon: '!', title: `${p.name} needs attention`,
    detail: p.blockedTasks ? `${p.blockedTasks} blocked task${p.blockedTasks === 1 ? '' : 's'}` : 'Go-live date has passed and the program is still open',
    action: { label: 'Open program', section: 'programView', programId: p.id },
  }));
  const unplanned = impacts.filter((imp) => impactScore(imp) === 3 && !(learningByImpact[imp.id] || []).length && isActive(initiativeById[imp.initiative_id]?.status));
  if (unplanned.length) attention.push({
    tone: 'amber', icon: '◐', title: `${unplanned.length} high impact${unplanned.length === 1 ? '' : 's'} with no learning plan`,
    detail: [...new Set(unplanned.map((imp) => deptById[imp.department_id]?.name).filter(Boolean))].slice(0, 4).join(', ') || 'Across your programs',
    action: { label: 'Open initiatives', section: 'initiatives' },
  });
  const draftReqs = raw.requirements.filter((r) => r.status === 'draft' && initiativeById[r.initiative_id]).length;
  if (draftReqs) attention.push({
    tone: 'blue', icon: '✎', title: `${draftReqs} requirement${draftReqs === 1 ? '' : 's'} waiting for sign-off`,
    detail: 'Draft requirements across your programs', action: { label: 'Review', section: 'requirements' },
  });
  const impactsDraft = impacts.filter((imp) => imp.status === 'draft').length;
  if (impactsDraft) attention.push({
    tone: 'lilac', icon: '✓', title: `${impactsDraft} impact${impactsDraft === 1 ? '' : 's'} still in draft`,
    detail: 'Approve them so plans and reports pick them up', action: { label: 'Open initiatives', section: 'initiatives' },
  });

  // Readiness: latest assessment per initiative + team, averaged to a percentage (1-5 scale).
  const ADKAR = ['awareness', 'desire', 'knowledge', 'ability', 'reinforcement'];
  const latestReadiness = {};
  (raw.readiness || []).forEach((r) => {
    const key = `${r.initiative_id}:${r.department_id || 'all'}`;
    if (!latestReadiness[key]) latestReadiness[key] = r;
  });
  const readinessPct = (r) => {
    const vals = ADKAR.map((k) => r[k]).filter((v) => v != null);
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / (vals.length * 5)) * 100) : null;
  };
  const latestList = Object.values(latestReadiness).filter((r) => initiativeById[r.initiative_id]);
  programs.forEach((p) => {
    const ids = new Set(p.initiatives.map((i) => i.id));
    const mine = latestList.filter((r) => ids.has(r.initiative_id)).map(readinessPct).filter((v) => v != null);
    p.readiness = mine.length ? Math.round(mine.reduce((a, b) => a + b, 0) / mine.length) : null;
    p.raid = (raw.raid || []).filter((x) => x.program_id === p.id);
    p.openRisks = p.raid.filter((x) => x.status === 'open' && (x.kind === 'risk' || x.kind === 'issue')).length;
    p.benefits_text = p.benefits_text ?? (typeof p.benefits === 'string' ? p.benefits : null);
    p.benefits = (raw.benefits || []).filter((x) => x.program_id === p.id);
    p.training = (raw.training || []).filter((x) => ids.has(x.initiative_id));
  });
  const allReady = latestList.map(readinessPct).filter((v) => v != null);
  const avgReadiness = allReady.length ? Math.round(allReady.reduce((a, b) => a + b, 0) / allReady.length) : null;

  const highRaid = (raw.raid || []).filter((x) => x.status === 'open' && x.kind !== 'decision' && x.severity === 'high' && programById[x.program_id]);
  highRaid.slice(0, 2).forEach((x) => attention.push({
    tone: 'red', icon: '!', title: `${x.kind === 'issue' ? 'Issue' : 'Risk'}: ${x.title}`,
    detail: `${programById[x.program_id].name}${x.owner_name ? ` · ${x.owner_name}` : ''}`,
    action: { label: 'Open program', section: 'programView', programId: x.program_id },
  }));

  const active = activePrograms.length;
  const headcount = programs.filter((p) => isActive(p.status)).reduce((s, p) => s + p.headcount, 0);
  const deptsTouched = new Set(impacts.map((imp) => imp.department_id).filter(Boolean)).size;
  const highImpacts = impacts.filter((imp) => impactScore(imp) === 3 && isActive(initiativeById[imp.initiative_id]?.status)).length;

  return {
    programs,
    programById,
    initiatives,
    initiativeById,
    impacts,
    departments: raw.departments,
    deptById,
    learningByImpact,
    readiness: raw.readiness || [],
    latestReadiness: latestList,
    readinessPct,
    engagements: raw.engagements || [],
    learning: raw.learning,
    stakeholders: raw.stakeholders,
    people: raw.people,
    tasks: raw.tasks,
    requirements: raw.requirements,
    windowMonths,
    todayPct,
    load,
    clashes,
    heat,
    heatDepts,
    heatTotals,
    attention,
    kpis: {
      active,
      needAttention: programs.filter((p) => p.rag === 'red' || p.rag === 'amber').length,
      headcount,
      deptsTouched,
      highImpacts,
      clashes: clashes.length,
      firstClash: clashes[0] || null,
      avgReadiness,
    },
  };
}
