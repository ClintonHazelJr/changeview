import { useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { initials, parseDbError, localISODate } from '../../lib/constants';

const ADKAR = [['awareness', 'Awareness'], ['desire', 'Desire'], ['knowledge', 'Knowledge'], ['ability', 'Ability'], ['reinforcement', 'Reinforce']];
const SUPPORT = { supportive: ['Supportive', 'green', '#dcefdc'], neutral: ['Neutral', 'amber', '#fbf0c9'], resistant: ['Resistant', 'red', '#fbd4cf'] };
const today = () => localISODate();

/** Insert / update / delete helpers scoped to the active workspace. */
export function useMutate(onDone) {
  const { profile } = useAuth();
  const { activeWorkspaceId } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const { error: e } = await fn();
      if (e) throw new Error(parseDbError(e));
      await onDone?.();
      return true;
    } catch (e) {
      setError(e.message || 'Something went wrong');
      return false;
    } finally {
      setBusy(false);
    }
  };
  const scope = { account_id: profile?.account_id, workspace_id: activeWorkspaceId };
  return {
    busy,
    error,
    insert: (table, row) => run(() => supabase.from(table).insert({ ...scope, ...row })),
    update: (table, id, patch) => run(() => supabase.from(table).update(patch).eq('id', id)),
    remove: (table, id) => run(() => supabase.from(table).delete().eq('id', id)),
    userId: profile?.id,
  };
}

function Field({ label, children, wide }) {
  return (
    <label style={{ display: 'grid', gap: 4, fontSize: 12, fontWeight: 700, color: '#4a4e60', gridColumn: wide ? '1 / -1' : undefined }}>
      {label}
      {children}
    </label>
  );
}
const inputStyle = { border: '1px solid #ece4d9', borderRadius: 10, padding: '9px 11px', fontSize: 14, background: '#fff', fontWeight: 400, color: '#1a2240', fontFamily: 'inherit' };
const Input = (props) => <input {...props} style={{ ...inputStyle, ...props.style }} />;
const Select = ({ children, ...props }) => <select {...props} style={{ ...inputStyle, ...props.style }}>{children}</select>;

function FormCard({ title, onCancel, onSubmit, busy, error, children, submitLabel = 'Save' }) {
  return (
    <form className="cv-card cv-mt" onSubmit={(e) => { e.preventDefault(); onSubmit(); }} style={{ background: '#fffdfa', border: '1px solid #ece4d9' }}>
      <h3>{title}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>{children}</div>
      {error ? <p style={{ color: '#ee4034', fontSize: 13, marginTop: 10 }}>{error}</p> : null}
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button type="submit" className="cv-pill sm" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        <button type="button" className="cv-pill ghost sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

const Empty = ({ children }) => <p style={{ color: '#6b6f80' }}>{children}</p>;

/* ---------------------------------------------------------------- Readiness */

export function ReadinessTab({ program, pf }) {
  const m = useMutate(pf.reload);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ initiative_id: '', department_id: '', assessed_on: today(), awareness: 3, desire: 3, knowledge: 3, ability: 3, reinforcement: 3, adoption_pct: '', notes: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const ids = new Set(program.initiatives.map((i) => i.id));
  const latest = pf.latestReadiness.filter((r) => ids.has(r.initiative_id));
  const history = pf.readiness.filter((r) => ids.has(r.initiative_id));
  const color = (v) => (v >= 4 ? '#c9e6c9' : v >= 3 ? '#fbf0c9' : '#fbd4cf');
  const deptOptions = pf.departments.filter((d) => program.departmentIds.includes(d.id));

  const save = async () => {
    if (!form.initiative_id) return;
    const ok = await m.insert('readiness_assessments', {
      initiative_id: form.initiative_id,
      department_id: form.department_id || null,
      assessed_on: form.assessed_on,
      ...Object.fromEntries(ADKAR.map(([k]) => [k, Number(form[k])])),
      adoption_pct: form.adoption_pct === '' ? null : Number(form.adoption_pct),
      notes: form.notes || null,
      created_by: m.userId,
    });
    if (ok) setOpen(false);
  };

  return (
    <>
      <div className="cv-card">
        <h3>
          Readiness by team · ADKAR
          <span>
            {program.readiness != null ? `${program.readiness}% overall · ` : ''}
            <button type="button" className="cv-pill sm" onClick={() => setOpen(true)} disabled={!program.initiatives.length}>+ Score a team</button>
          </span>
        </h3>
        {latest.length === 0 ? (
          <Empty>No readiness scores yet. After a session or survey, score each team from 1 to 5 on awareness, desire, knowledge, ability and reinforcement.</Empty>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '190px repeat(5, minmax(70px,1fr)) 90px', gap: 6, alignItems: 'center', fontSize: 12, minWidth: 700 }}>
              <div />
              {ADKAR.map(([, l]) => <div key={l} style={{ fontWeight: 700, color: '#6b6f80', textAlign: 'center' }}>{l}</div>)}
              <div style={{ fontWeight: 700, color: '#6b6f80', textAlign: 'center' }}>Adoption</div>
              {latest.map((r) => (
                <ReadinessRow key={r.id} r={r} pf={pf} color={color} />
              ))}
            </div>
          </div>
        )}
        <div className="cv-legend"><span><i style={{ background: '#c9e6c9' }} />Ready (4 to 5)</span><span><i style={{ background: '#fbf0c9' }} />Building (3)</span><span><i style={{ background: '#fbd4cf' }} />Gap (1 to 2)</span></div>
      </div>

      {open ? (
        <FormCard title="Score a team" onCancel={() => setOpen(false)} onSubmit={save} busy={m.busy} error={m.error}>
          <Field label="Initiative">
            <Select required value={form.initiative_id} onChange={set('initiative_id')}>
              <option value="">Choose one</option>
              {program.initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </Field>
          <Field label="Team">
            <Select value={form.department_id} onChange={set('department_id')}>
              <option value="">Whole initiative</option>
              {(deptOptions.length ? deptOptions : pf.departments).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <Field label="Date"><Input type="date" value={form.assessed_on} onChange={set('assessed_on')} /></Field>
          {ADKAR.map(([k, l]) => (
            <Field key={k} label={`${l} (1 to 5)`}>
              <Select value={form[k]} onChange={set(k)}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</Select>
            </Field>
          ))}
          <Field label="Adoption % (after go-live)"><Input type="number" min="0" max="100" value={form.adoption_pct} onChange={set('adoption_pct')} placeholder="Optional" /></Field>
          <Field label="What's behind the scores" wide><Input value={form.notes} onChange={set('notes')} placeholder="e.g. Ops understand why but haven't had hands-on training" /></Field>
        </FormCard>
      ) : null}

      {history.length > latest.length ? (
        <div className="cv-card cv-mt">
          <h3>History <span>{history.length} scores</span></h3>
          {history.slice(0, 12).map((r) => (
            <div key={r.id} className="cv-li">
              <div className="cv-av blue">{pf.readinessPct(r)}%</div>
              <div className="x">
                <b>{pf.deptById[r.department_id]?.name || 'Whole initiative'} · {pf.initiativeById[r.initiative_id]?.name}</b>
                <small>{r.assessed_on}{r.notes ? ` · ${r.notes}` : ''}</small>
              </div>
              <button type="button" className="cv-pill ghost sm" onClick={() => m.remove('readiness_assessments', r.id)}>Delete</button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

function ReadinessRow({ r, pf, color }) {
  return (
    <>
      <div style={{ fontWeight: 700 }} title={r.notes || ''}>
        {pf.deptById[r.department_id]?.name || 'Whole initiative'}
        <div style={{ fontWeight: 400, color: '#6b6f80', fontSize: 11 }}>{pf.initiativeById[r.initiative_id]?.name} · {r.assessed_on}</div>
      </div>
      {ADKAR.map(([k]) => (
        <div key={k} style={{ height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 700, background: r[k] ? color(r[k]) : '#f2ede6' }}>{r[k] ?? '–'}</div>
      ))}
      <div style={{ height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 700, background: '#dce6fb' }}>{r.adoption_pct != null ? `${r.adoption_pct}%` : '–'}</div>
    </>
  );
}

/* ------------------------------------------------------------- Stakeholders */

export function StakeholdersTab({ program, pf }) {
  const m = useMutate(pf.reload);
  const [logFor, setLogFor] = useState(null);
  const [note, setNote] = useState({ engaged_on: today(), channel: 'Meeting', note: '' });
  const ids = new Set(program.initiatives.map((i) => i.id));
  const rows = pf.stakeholders.filter((s) => ids.has(s.initiative_id));
  const personById = Object.fromEntries(pf.people.map((x) => [x.id, x]));
  const engagementsBy = useMemo(() => {
    const out = {};
    pf.engagements.forEach((e) => { (out[e.stakeholder_id] ||= []).push(e); });
    return out;
  }, [pf.engagements]);

  if (rows.length === 0) {
    return <div className="cv-card"><Empty>No stakeholders mapped yet. Add them inside each initiative, then rate their influence and support here.</Empty></div>;
  }

  const plotted = rows.filter((s) => s.influence && s.impact_level);

  return (
    <>
      <div className="cv-grid cv-g2">
        <div className="cv-card">
          <h3>Influence and impact <span>{plotted.length} of {rows.length} rated</span></h3>
          <div className="cv-quad">
            <div className="q" style={{ left: 12, top: 10 }}>Keep satisfied</div>
            <div className="q" style={{ right: 12, top: 10 }}>Manage closely</div>
            <div className="q" style={{ left: 12, bottom: 10 }}>Monitor</div>
            <div className="q" style={{ right: 12, bottom: 10 }}>Keep informed</div>
            {plotted.map((s, i) => {
              const person = personById[s.person_id];
              const x = 8 + ((s.impact_level - 1) / 4) * 84 + ((i % 3) - 1) * 2;
              const y = 92 - ((s.influence - 1) / 4) * 84 + ((i % 2) * 3);
              return (
                <div key={s.id} className="pt" style={{ left: `${x}%`, top: `${y}%` }} title={`${person?.name || ''}: ${SUPPORT[s.support]?.[0] || 'Not rated'}`}>
                  <div className="cv-av" style={{ width: 34, height: 34, fontSize: 11, background: SUPPORT[s.support]?.[2] || '#eee8df', boxShadow: '0 4px 10px rgba(0,0,0,.1)' }}>{initials(person?.name || '?')}</div>
                  {(person?.name || '').split(' ')[0]}
                </div>
              );
            })}
          </div>
          <div className="cv-legend"><span>↑ Influence</span><span>→ Impact on them</span>
            {Object.values(SUPPORT).map(([l, , c]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>
        </div>
        <div className="cv-card">
          <h3>Rate each stakeholder <span>Saves as you change it</span></h3>
          {rows.map((s) => {
            const person = personById[s.person_id];
            return (
              <div key={s.id} className="cv-li" style={{ flexWrap: 'wrap' }}>
                <div className="cv-av" style={{ background: SUPPORT[s.support]?.[2] || '#eee8df' }}>{initials(person?.name || '?')}</div>
                <div className="x"><b>{person?.name || 'Unknown'}</b><small>{s.project_role || person?.title || ''} · {pf.initiativeById[s.initiative_id]?.name}</small></div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <Select value={s.support || ''} onChange={(e) => m.update('stakeholders', s.id, { support: e.target.value || null })} style={{ padding: '6px 8px', fontSize: 12 }} aria-label="Support">
                    <option value="">Support?</option>
                    {Object.entries(SUPPORT).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                  </Select>
                  <Select value={s.influence || ''} onChange={(e) => m.update('stakeholders', s.id, { influence: e.target.value ? Number(e.target.value) : null })} style={{ padding: '6px 8px', fontSize: 12 }} aria-label="Influence">
                    <option value="">Influence</option>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Influence {n}</option>)}
                  </Select>
                  <Select value={s.impact_level || ''} onChange={(e) => m.update('stakeholders', s.id, { impact_level: e.target.value ? Number(e.target.value) : null })} style={{ padding: '6px 8px', fontSize: 12 }} aria-label="Impact">
                    <option value="">Impact</option>
                    {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Impact {n}</option>)}
                  </Select>
                  <button type="button" className="cv-pill ghost sm" onClick={() => setLogFor(logFor === s.id ? null : s.id)}>
                    Log ({(engagementsBy[s.id] || []).length})
                  </button>
                </div>
                {logFor === s.id ? (
                  <div style={{ width: '100%', marginTop: 10, background: '#f6f0e8', borderRadius: 12, padding: 12 }}>
                    <form
                      style={{ display: 'grid', gridTemplateColumns: '140px 130px 1fr auto', gap: 8 }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!note.note.trim()) return;
                        const ok = await m.insert('stakeholder_engagements', { stakeholder_id: s.id, engaged_on: note.engaged_on, channel: note.channel, note: note.note.trim(), created_by: m.userId });
                        if (ok) setNote((n) => ({ ...n, note: '' }));
                      }}
                    >
                      <Input type="date" value={note.engaged_on} onChange={(e) => setNote((n) => ({ ...n, engaged_on: e.target.value }))} />
                      <Select value={note.channel} onChange={(e) => setNote((n) => ({ ...n, channel: e.target.value }))}>
                        {['Meeting', 'Workshop', 'Email', 'Call', 'Chat', 'Survey'].map((c) => <option key={c}>{c}</option>)}
                      </Select>
                      <Input value={note.note} onChange={(e) => setNote((n) => ({ ...n, note: e.target.value }))} placeholder="What was said, what they need" />
                      <button type="submit" className="cv-pill sm" disabled={m.busy}>Add</button>
                    </form>
                    {(engagementsBy[s.id] || []).map((e) => (
                      <div key={e.id} style={{ fontSize: 13, padding: '8px 2px', borderTop: '1px solid #ece4d9', display: 'flex', gap: 10 }}>
                        <span style={{ color: '#6b6f80', whiteSpace: 'nowrap' }}>{e.engaged_on} · {e.channel}</span>
                        <span style={{ flex: 1 }}>{e.note}</span>
                        <button type="button" onClick={() => m.remove('stakeholder_engagements', e.id)} style={{ background: 'none', border: 'none', color: '#6b6f80', cursor: 'pointer' }} aria-label="Delete note">×</button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          {m.error ? <p style={{ color: '#ee4034', fontSize: 13 }}>{m.error}</p> : null}
        </div>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------- Training */

export function TrainingTab({ program, pf }) {
  const m = useMutate(pf.reload);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ initiative_id: '', learning_need_id: '', title: '', session_date: '', facilitator: '', invited: '', attended: '', status: 'planned' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const ids = new Set(program.initiatives.map((i) => i.id));
  const impactIds = new Set(program.impacts.map((i) => i.id));
  const needs = (pf.learning || []).filter((l) => impactIds.has(l.impact_id));
  const sessions = program.training;
  const invited = sessions.filter((x) => x.status !== 'cancelled').reduce((a, x) => a + (x.invited || 0), 0);
  const attended = sessions.filter((x) => x.status === 'delivered').reduce((a, x) => a + (x.attended || 0), 0);
  const delivered = sessions.filter((x) => x.status === 'delivered').length;

  const save = async () => {
    if (!form.initiative_id || !form.title.trim()) return;
    const ok = await m.insert('training_sessions', {
      initiative_id: form.initiative_id,
      learning_need_id: form.learning_need_id || null,
      title: form.title.trim(),
      session_date: form.session_date || null,
      facilitator: form.facilitator || null,
      invited: Number(form.invited) || 0,
      attended: Number(form.attended) || 0,
      status: form.status,
    });
    if (ok) { setOpen(false); setForm((f) => ({ ...f, title: '', session_date: '', invited: '', attended: '' })); }
  };

  return (
    <>
      <div className="cv-grid cv-g4">
        <div className="cv-kpi" style={{ background: 'var(--sky)' }}><small>Learning needs</small><b>{needs.length}</b><span>from impacts</span></div>
        <div className="cv-kpi" style={{ background: 'var(--pink)' }}><small>Sessions</small><b>{sessions.length}</b><span>{delivered} delivered</span></div>
        <div className="cv-kpi" style={{ background: 'var(--mint)' }}><small>Attendance</small><b>{invited ? Math.round((attended / invited) * 100) : 0}%</b><span>{attended} of {invited} invited</span></div>
        <div className="cv-kpi" style={{ background: 'var(--butter)' }}><small>High impacts unplanned</small><b>{program.unplannedHigh}</b><span>need a learning plan</span></div>
      </div>
      <div className="cv-card cv-mt">
        <h3>Training sessions <span><button type="button" className="cv-pill sm" onClick={() => setOpen(true)} disabled={!program.initiatives.length}>+ Add session</button></span></h3>
        {sessions.length === 0 ? <Empty>No sessions yet. Add each workshop, demo or drop-in, then record who came.</Empty> : (
          <table className="cv-table">
            <thead><tr><th>Session</th><th>Date</th><th>Facilitator</th><th>Attended</th><th>Status</th><th /></tr></thead>
            <tbody>
              {sessions.map((x) => (
                <tr key={x.id}>
                  <td><b>{x.title}</b><small>{pf.initiativeById[x.initiative_id]?.name}</small></td>
                  <td>{x.session_date || '–'}</td>
                  <td>{x.facilitator || '–'}</td>
                  <td>
                    <Input type="number" min="0" defaultValue={x.attended} style={{ width: 70, padding: '5px 8px' }}
                      onBlur={(e) => Number(e.target.value) !== x.attended && m.update('training_sessions', x.id, { attended: Number(e.target.value) || 0 })} />
                    <small>of {x.invited}</small>
                  </td>
                  <td>
                    <Select value={x.status} onChange={(e) => m.update('training_sessions', x.id, { status: e.target.value })} style={{ padding: '5px 8px', fontSize: 12 }}>
                      <option value="planned">Planned</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
                    </Select>
                  </td>
                  <td><button type="button" className="cv-pill ghost sm" onClick={() => m.remove('training_sessions', x.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {open ? (
        <FormCard title="Add a training session" onCancel={() => setOpen(false)} onSubmit={save} busy={m.busy} error={m.error}>
          <Field label="Initiative">
            <Select required value={form.initiative_id} onChange={set('initiative_id')}>
              <option value="">Choose one</option>
              {program.initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </Field>
          <Field label="Learning need (optional)">
            <Select value={form.learning_need_id} onChange={set('learning_need_id')}>
              <option value="">None</option>
              {needs.filter((n) => !form.initiative_id || program.impacts.find((imp) => imp.id === n.impact_id)?.initiative_id === form.initiative_id)
                .map((n) => <option key={n.id} value={n.id}>{n.goal || n.team || 'Learning need'}</option>)}
            </Select>
          </Field>
          <Field label="Session name"><Input required value={form.title} onChange={set('title')} placeholder="Super user training" /></Field>
          <Field label="Date"><Input type="date" value={form.session_date} onChange={set('session_date')} /></Field>
          <Field label="Facilitator"><Input value={form.facilitator} onChange={set('facilitator')} /></Field>
          <Field label="Invited"><Input type="number" min="0" value={form.invited} onChange={set('invited')} /></Field>
          <Field label="Attended"><Input type="number" min="0" value={form.attended} onChange={set('attended')} /></Field>
          <Field label="Status">
            <Select value={form.status} onChange={set('status')}><option value="planned">Planned</option><option value="delivered">Delivered</option></Select>
          </Field>
        </FormCard>
      ) : null}
    </>
  );
}

/* --------------------------------------------------------------------- RAID */

const KINDS = [['risk', 'Risk', 'red'], ['issue', 'Issue', 'amber'], ['assumption', 'Assumption', 'lilac'], ['decision', 'Decision', 'blue']];

export function RaidTab({ program, pf }) {
  const m = useMutate(pf.reload);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('open');
  const [form, setForm] = useState({ kind: 'risk', title: '', description: '', owner_name: '', likelihood: 'medium', severity: 'medium', due_date: '', initiative_id: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const items = program.raid.filter((x) => filter === 'all' || x.status === filter);

  const save = async () => {
    if (!form.title.trim()) return;
    const isRisk = form.kind === 'risk';
    const ok = await m.insert('raid_items', {
      program_id: program.id,
      initiative_id: form.initiative_id || null,
      kind: form.kind,
      title: form.title.trim(),
      description: form.description || null,
      owner_name: form.owner_name || null,
      likelihood: isRisk ? form.likelihood : null,
      severity: form.kind === 'decision' ? null : form.severity,
      due_date: form.due_date || null,
    });
    if (ok) { setOpen(false); setForm((f) => ({ ...f, title: '', description: '' })); }
  };

  return (
    <>
      <div className="cv-card">
        <h3>
          Risks, issues, assumptions and decisions
          <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {['open', 'closed', 'all'].map((f) => (
              <button key={f} type="button" className={`cv-tab${filter === f ? ' on' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setFilter(f)}>
                {f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
            <button type="button" className="cv-pill sm" onClick={() => setOpen(true)}>+ Add</button>
          </span>
        </h3>
        {items.length === 0 ? <Empty>Nothing {filter === 'all' ? 'logged' : filter} yet. Steering committees expect to see risks, issues and decisions here.</Empty> : (
          <table className="cv-table">
            <thead><tr><th>Type</th><th>Item</th><th>Owner</th><th>Rating</th><th>Due</th><th /></tr></thead>
            <tbody>
              {items.map((x) => {
                const k = KINDS.find(([v]) => v === x.kind);
                return (
                  <tr key={x.id} style={{ opacity: x.status === 'closed' ? 0.55 : 1 }}>
                    <td><span className={`cv-tag ${k[2]}`}>{k[1]}</span></td>
                    <td><b>{x.title}</b>{x.description ? <small>{x.description}</small> : null}{x.initiative_id ? <small>{pf.initiativeById[x.initiative_id]?.name}</small> : null}</td>
                    <td>{x.owner_name || '–'}</td>
                    <td>{x.kind === 'decision' ? '–' : `${x.likelihood ? `${x.likelihood} likelihood · ` : ''}${x.severity || '–'} impact`}</td>
                    <td>{x.due_date || '–'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button type="button" className="cv-pill ghost sm" onClick={() => m.update('raid_items', x.id, { status: x.status === 'open' ? 'closed' : 'open', updated_at: new Date().toISOString() })}>
                        {x.status === 'open' ? 'Close' : 'Reopen'}
                      </button>{' '}
                      <button type="button" className="cv-pill ghost sm" onClick={() => m.remove('raid_items', x.id)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {open ? (
        <FormCard title="Add to the log" onCancel={() => setOpen(false)} onSubmit={save} busy={m.busy} error={m.error}>
          <Field label="Type">
            <Select value={form.kind} onChange={set('kind')}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          </Field>
          <Field label="Title" wide><Input required value={form.title} onChange={set('title')} placeholder="Ops not ready for June go-live" /></Field>
          <Field label="Detail" wide><Input value={form.description} onChange={set('description')} placeholder="What it is and what we'll do about it" /></Field>
          <Field label="Owner"><Input value={form.owner_name} onChange={set('owner_name')} /></Field>
          <Field label="Initiative (optional)">
            <Select value={form.initiative_id} onChange={set('initiative_id')}>
              <option value="">Whole program</option>
              {program.initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </Field>
          {form.kind === 'risk' ? (
            <Field label="Likelihood"><Select value={form.likelihood} onChange={set('likelihood')}>{['low', 'medium', 'high'].map((v) => <option key={v}>{v}</option>)}</Select></Field>
          ) : null}
          {form.kind !== 'decision' ? (
            <Field label="Impact"><Select value={form.severity} onChange={set('severity')}>{['low', 'medium', 'high'].map((v) => <option key={v}>{v}</option>)}</Select></Field>
          ) : null}
          <Field label="Due"><Input type="date" value={form.due_date} onChange={set('due_date')} /></Field>
        </FormCard>
      ) : null}
    </>
  );
}

/* ----------------------------------------------------------------- Benefits */

export function BenefitsTab({ program, pf }) {
  const m = useMutate(pf.reload);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', unit: '', baseline: '', target: '', current_value: '', owner_name: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const num = (v) => (v === '' || v == null ? null : Number(v));
  const progress = (b) => {
    if (b.baseline == null || b.target == null || b.current_value == null || Number(b.target) === Number(b.baseline)) return null;
    return Math.max(0, Math.min(100, Math.round(((b.current_value - b.baseline) / (b.target - b.baseline)) * 100)));
  };
  const save = async () => {
    if (!form.name.trim()) return;
    const ok = await m.insert('benefit_measures', {
      program_id: program.id, name: form.name.trim(), unit: form.unit || null,
      baseline: num(form.baseline), target: num(form.target), current_value: num(form.current_value),
      measured_on: form.current_value !== '' ? today() : null, owner_name: form.owner_name || null,
    });
    if (ok) { setOpen(false); setForm({ name: '', unit: '', baseline: '', target: '', current_value: '', owner_name: '' }); }
  };

  return (
    <>
      <div className="cv-card">
        <h3>Benefits <span><button type="button" className="cv-pill sm" onClick={() => setOpen(true)}>+ Add measure</button></span></h3>
        {program.benefits.length === 0 ? (
          <Empty>{program.benefits_text || 'Turn the benefits you promised into numbers you can track, like month-end close in days or adoption of the new system.'}</Empty>
        ) : program.benefits.map((b) => {
          const pct = progress(b);
          return (
            <div key={b.id} className="cv-li" style={{ flexWrap: 'wrap' }}>
              <div className="x" style={{ minWidth: 220 }}>
                <b>{b.name}</b>
                <small>From {b.baseline ?? '–'} to {b.target ?? '–'} {b.unit || ''}{b.owner_name ? ` · ${b.owner_name}` : ''}{b.measured_on ? ` · measured ${b.measured_on}` : ''}</small>
                {pct != null ? (
                  <div className="cv-tr" style={{ marginTop: 8, maxWidth: 360 }}><div className="cv-fill" style={{ width: `${Math.max(pct, 3)}%`, background: pct >= 100 ? '#5fa05f' : '#2f45b5' }} /></div>
                ) : null}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#6b6f80' }}>Now</span>
                <Input type="number" defaultValue={b.current_value ?? ''} style={{ width: 100, padding: '6px 8px' }}
                  onBlur={(e) => {
                    const v = num(e.target.value);
                    if (v !== (b.current_value == null ? null : Number(b.current_value))) m.update('benefit_measures', b.id, { current_value: v, measured_on: today(), updated_at: new Date().toISOString() });
                  }} />
                {pct != null ? <span className={`cv-tag ${pct >= 100 ? 'green' : 'blue'}`}>{pct}%</span> : null}
                <button type="button" className="cv-pill ghost sm" onClick={() => m.remove('benefit_measures', b.id)}>Delete</button>
              </div>
            </div>
          );
        })}
        {m.error && !open ? <p style={{ color: '#ee4034', fontSize: 13 }}>{m.error}</p> : null}
      </div>
      {open ? (
        <FormCard title="Add a benefit measure" onCancel={() => setOpen(false)} onSubmit={save} busy={m.busy} error={m.error}>
          <Field label="Measure" wide><Input required value={form.name} onChange={set('name')} placeholder="Month-end close" /></Field>
          <Field label="Unit"><Input value={form.unit} onChange={set('unit')} placeholder="days" /></Field>
          <Field label="Baseline"><Input type="number" value={form.baseline} onChange={set('baseline')} /></Field>
          <Field label="Target"><Input type="number" value={form.target} onChange={set('target')} /></Field>
          <Field label="Current (optional)"><Input type="number" value={form.current_value} onChange={set('current_value')} /></Field>
          <Field label="Owner"><Input value={form.owner_name} onChange={set('owner_name')} /></Field>
        </FormCard>
      ) : null}
    </>
  );
}
