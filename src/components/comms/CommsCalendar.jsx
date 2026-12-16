import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { usePortfolio } from '../../hooks/usePortfolio';
import { localISODate } from '../../lib/constants';

const monthKey = (d) => d.slice(0, 7);
const monthName = (k) => {
  const [y, m] = k.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};

/** Every message across every program, in date order. */
export default function CommsCalendar({ onOpenInitiative, onOpenProgram }) {
  const { activeWorkspaceId } = useWorkspace();
  const pf = usePortfolio();
  const [comms, setComms] = useState(null);
  const [programFilter, setProgramFilter] = useState('');
  const [showPast, setShowPast] = useState(false);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    supabase
      .from('comms')
      .select('id, initiative_id, department_id, delivery_date, key_message, audience, channel, status')
      .eq('workspace_id', activeWorkspaceId)
      .order('delivery_date', { ascending: true, nullsFirst: false })
      .then(({ data }) => setComms(data || []));
  }, [activeWorkspaceId]);

  const today = localISODate();
  const rows = useMemo(() => {
    if (!comms || !pf.initiativeById) return [];
    return comms
      .filter((c) => pf.initiativeById[c.initiative_id])
      .filter((c) => !programFilter || pf.initiativeById[c.initiative_id].program_id === programFilter)
      .filter((c) => showPast || !c.delivery_date || c.delivery_date >= today);
  }, [comms, pf.initiativeById, programFilter, showPast, today]);

  const groups = useMemo(() => {
    const out = {};
    rows.forEach((c) => { (out[c.delivery_date ? monthKey(c.delivery_date) : 'none'] ||= []).push(c); });
    return Object.entries(out).sort((a, b) => (a[0] === 'none' ? 1 : b[0] === 'none' ? -1 : a[0].localeCompare(b[0])));
  }, [rows]);

  // Busy weeks: the same team getting 3+ messages in one week.
  const busy = useMemo(() => {
    const perWeek = {};
    rows.forEach((c) => {
      if (!c.delivery_date || !c.department_id) return;
      const d = new Date(`${c.delivery_date}T00:00:00`);
      const monday = new Date(d);
      monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const key = `${c.department_id}:${localISODate(monday)}`;
      perWeek[key] = (perWeek[key] || 0) + 1;
    });
    return Object.entries(perWeek).filter(([, n]) => n >= 3).map(([k, n]) => {
      const [dept, week] = k.split(':');
      return { dept: pf.deptById?.[dept]?.name || 'A team', week, n };
    });
  }, [rows, pf.deptById]);

  if (pf.loading || comms === null) return <div className="cv-page"><p style={{ color: '#6b6f80' }}>Loading…</p></div>;

  return (
    <div className="cv-page">
      <h1>Comms calendar</h1>
      <p className="lede">Every message across every program, so no team gets five emails in one week.</p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button type="button" className={`cv-tab${!programFilter ? ' on' : ''}`} onClick={() => setProgramFilter('')}>All programs</button>
        {pf.programs.map((p) => (
          <button key={p.id} type="button" className={`cv-tab${programFilter === p.id ? ' on' : ''}`} onClick={() => setProgramFilter(p.id)}>
            <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: p.color.dot, marginRight: 6 }} />{p.name}
          </button>
        ))}
        <label style={{ marginLeft: 'auto', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, color: '#4a4e60' }}>
          <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Show sent and past
        </label>
      </div>

      {busy.length ? (
        <div className="cv-card" style={{ background: '#fbd4cf', marginBottom: 16 }}>
          {busy.map((b) => (
            <div key={b.dept + b.week} style={{ fontSize: 14, fontWeight: 700 }}>
              {b.dept} gets {b.n} messages in the week of {new Date(`${b.week}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}. Consider combining them.
            </div>
          ))}
        </div>
      ) : null}

      {groups.length === 0 ? (
        <div className="cv-empty">
          <span className="hand">nothing scheduled</span>
          <h2>No upcoming messages</h2>
          <p>Add comms inside each initiative with a delivery date, and they show up here across every program.</p>
        </div>
      ) : groups.map(([key, list]) => (
        <div key={key} className="cv-card cv-mt">
          <h3>{key === 'none' ? 'No date yet' : monthName(key)} <span>{list.length} message{list.length === 1 ? '' : 's'}</span></h3>
          {list.map((c) => {
            const init = pf.initiativeById[c.initiative_id];
            const prog = pf.programById[init.program_id];
            const d = c.delivery_date ? new Date(`${c.delivery_date}T00:00:00`) : null;
            return (
              <div key={c.id} className="cv-li">
                <div className="cv-av" style={{ background: prog.color.bg, color: prog.color.fg, borderRadius: 12, width: 46, height: 46, flexDirection: 'column', lineHeight: 1.05 }}>
                  {d ? <><b style={{ fontSize: 16 }}>{d.getDate()}</b><span style={{ fontSize: 10 }}>{d.toLocaleDateString(undefined, { weekday: 'short' })}</span></> : '–'}
                </div>
                <div className="x">
                  <b>{c.key_message || 'Untitled message'}</b>
                  <small>
                    {[c.audience, pf.deptById[c.department_id]?.name, c.channel].filter(Boolean).join(' · ')}
                    {' · '}
                    <button type="button" onClick={() => onOpenProgram(prog.id)} style={{ background: 'none', border: 'none', padding: 0, color: '#2f45b5', cursor: 'pointer', fontSize: 12 }}>{prog.name}</button>
                  </small>
                </div>
                <span className={`cv-tag ${c.status === 'sent' || c.status === 'approved' ? 'green' : 'amber'}`} style={{ textTransform: 'capitalize' }}>{c.status || 'draft'}</span>
                <button type="button" className="cv-pill ghost sm" onClick={() => onOpenInitiative(init.id)}>Open</button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
