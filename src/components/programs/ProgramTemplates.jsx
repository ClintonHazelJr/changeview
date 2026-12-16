import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { usePrograms } from '../../hooks/usePrograms';
import { parseDbError, localISODate } from '../../lib/constants';

/** Starter programs: initiatives with timing (months from start), plus RAID and benefit measures. */
export const TEMPLATES = [
  {
    key: 'system',
    title: 'System rollout',
    desc: 'A new system like finance, HR or CRM, from design to hypercare.',
    months: 6,
    initiatives: [
      ['Design and process mapping', 0, 2],
      ['Build and testing', 1, 3],
      ['Training and readiness', 3, 2],
      ['Go-live and hypercare', 5, 1],
    ],
    raid: [
      ['risk', 'Users not ready at go-live', 'high', 'medium'],
      ['risk', 'Data migration delays training environment', 'medium', 'medium'],
      ['assumption', 'Super users released for training two days a week', null, null],
      ['decision', 'Go-live date and cutover approach', null, null],
    ],
    benefits: [['System adoption', '%', 0, 90], ['Process cycle time', 'days', null, null]],
  },
  {
    key: 'restructure',
    title: 'Restructure',
    desc: 'New team structure, roles or reporting lines, handled with care.',
    months: 4,
    initiatives: [
      ['Design and consultation', 0, 2],
      ['Announcement and leader briefings', 2, 1],
      ['Transition to new roles', 2, 2],
      ['Settle and review', 3, 1],
    ],
    raid: [
      ['risk', 'Key people leave during uncertainty', 'high', 'medium'],
      ['risk', 'News leaks before leaders are briefed', 'high', 'low'],
      ['issue', 'Consultation obligations to confirm with HR', 'medium', null],
      ['decision', 'Announcement date and sequence', null, null],
    ],
    benefits: [['Voluntary turnover', '%', null, null], ['Engagement score', 'pts', null, null]],
  },
  {
    key: 'office',
    title: 'Office move',
    desc: 'New office, new ways of working, moving day and settling in.',
    months: 4,
    initiatives: [
      ['Workplace design and ways of working', 0, 2],
      ['Moving day planning', 1, 2],
      ['Move and settle in', 3, 1],
    ],
    raid: [
      ['risk', 'Hybrid rules unclear before the move', 'medium', 'high'],
      ['assumption', 'Fit-out finishes two weeks before moving day', null, null],
      ['decision', 'Desk booking approach', null, null],
    ],
    benefits: [['Office attendance', 'days/week', null, null], ['Workplace satisfaction', '%', null, null]],
  },
  {
    key: 'ai',
    title: 'AI adoption',
    desc: 'Rolling out AI tools with guardrails, training and real use.',
    months: 5,
    initiatives: [
      ['Policy and guardrails', 0, 1],
      ['Pilot with early adopters', 1, 2],
      ['Wider rollout and training', 2, 3],
    ],
    raid: [
      ['risk', 'Low use after launch', 'high', 'medium'],
      ['risk', 'Sensitive data entered into AI tools', 'high', 'low'],
      ['decision', 'Which teams join the pilot', null, null],
    ],
    benefits: [['Weekly active users', '%', 0, 70], ['Hours saved per person', 'hrs/week', 0, 2]],
  },
];

const addMonths = (dateStr, n) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setMonth(d.getMonth() + n);
  return localISODate(d);
};

export default function ProgramTemplates({ onClose, onCreated }) {
  const { profile } = useAuth();
  const { activeWorkspaceId } = useWorkspace();
  const { orgs } = usePrograms();
  const activeOrgs = (orgs || []).filter((o) => o.is_active !== false);
  const [pick, setPick] = useState(TEMPLATES[0].key);
  const [name, setName] = useState('');
  const [orgId, setOrgId] = useState('');
  const [start, setStart] = useState(localISODate());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = TEMPLATES.find((x) => x.key === pick);

  const create = async () => {
    const organizationId = orgId || activeOrgs[0]?.id;
    if (!organizationId) { setError('Add an organisation in Settings first.'); return; }
    setBusy(true);
    setError('');
    const scope = { account_id: profile.account_id, workspace_id: activeWorkspaceId };
    try {
      const { data: prog, error: e1 } = await supabase.from('programs').insert({
        ...scope,
        organization_id: organizationId,
        name: name.trim() || t.title,
        description: t.desc,
        status: 'planning',
        start_date: start,
        proposed_go_live_date: addMonths(start, t.months),
      }).select().single();
      if (e1) throw e1;
      const { error: e2 } = await supabase.from('initiatives').insert(t.initiatives.map(([n, off, len]) => ({
        ...scope, program_id: prog.id, name: n, status: 'planning',
        start_date: addMonths(start, off), proposed_go_live_date: addMonths(start, off + len),
      })));
      if (e2) throw e2;
      const { error: e3 } = await supabase.from('raid_items').insert(t.raid.map(([kind, title, severity, likelihood]) => ({
        ...scope, program_id: prog.id, kind, title, severity, likelihood: kind === 'risk' ? likelihood : null,
      })));
      if (e3) throw e3;
      const { error: e4 } = await supabase.from('benefit_measures').insert(t.benefits.map(([n, unit, baseline, target]) => ({
        ...scope, program_id: prog.id, name: n, unit, baseline, target,
      })));
      if (e4) throw e4;
      window.dispatchEvent(new Event('cv:programs-changed'));
      onCreated(prog.id);
    } catch (e) {
      setError(parseDbError(e) || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(26,34,64,.35)', zIndex: 50, display: 'grid', placeItems: 'center', padding: 20 }} onClick={onClose} role="presentation">
      <div className="cv-card" style={{ width: 'min(760px, 100%)', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Start from a template">
        <h3>Start from a template <span><button type="button" className="cv-pill ghost sm" onClick={onClose}>Close</button></span></h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          {TEMPLATES.map((x, i) => (
            <button key={x.key} type="button" onClick={() => setPick(x.key)}
              style={{ textAlign: 'left', padding: 14, borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit',
                border: pick === x.key ? '2px solid #1a2240' : '1px solid #ece4d9',
                background: ['#dce6fb', '#fbd4cf', '#e6e0f7', '#dcefdc'][i] }}>
              <b style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>{x.title}</b>
              <span style={{ fontSize: 12, color: '#4a4e60' }}>{x.desc}</span>
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginTop: 16 }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Program name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.title} style={{ border: '1px solid #ece4d9', borderRadius: 10, padding: '9px 11px', fontFamily: 'inherit', fontSize: 14 }} />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Start date
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} style={{ border: '1px solid #ece4d9', borderRadius: 10, padding: '9px 11px', fontFamily: 'inherit', fontSize: 14 }} />
          </label>
          {activeOrgs.length > 1 ? (
            <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700 }}>Organisation
              <select value={orgId} onChange={(e) => setOrgId(e.target.value)} style={{ border: '1px solid #ece4d9', borderRadius: 10, padding: '9px 11px', fontFamily: 'inherit', fontSize: 14 }}>
                {activeOrgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
          ) : null}
        </div>
        <div style={{ background: '#f6f0e8', borderRadius: 14, padding: 14, marginTop: 14, fontSize: 13, color: '#4a4e60' }}>
          <b style={{ color: '#1a2240' }}>You&apos;ll get:</b> {t.initiatives.length} initiatives over {t.months} months ({t.initiatives.map((x) => x[0]).join(', ')}),
          {' '}{t.raid.length} starter RAID items and {t.benefits.length} benefit measures. Change anything afterwards.
        </div>
        {error ? <p style={{ color: '#ee4034', fontSize: 13, marginTop: 10 }}>{error}</p> : null}
        <button type="button" className="cv-pill cv-mt" onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create program'}</button>
      </div>
    </div>
  );
}
