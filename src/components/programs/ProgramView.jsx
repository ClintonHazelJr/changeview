import { useState } from 'react';
import { usePortfolio, impactScore, SEV_KEYS } from '../../hooks/usePortfolio';
import { initials } from '../../lib/constants';
import { ReadinessTab, StakeholdersTab, TrainingTab, RaidTab, BenefitsTab, useMutate } from './ProgramTabs';
import { supabase } from '../../lib/supabase';

const RAG = {
  green: ['On track', 'green'], amber: ['Watch', 'amber'], red: ['At risk', 'red'], closed: ['Closed', 'closed'],
};
const STATUS_TAG = { planning: 'blue', delivery: 'lilac', hypercare: 'amber', closed: 'closed' };
const TASK_COLS = [
  ['backlog', 'Backlog'], ['ready', 'Ready'], ['in_progress', 'In progress'], ['blocked', 'Blocked'], ['done', 'Done'],
];

const fmt = (d) => (d ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set');

export default function ProgramView({ programId, onNavigate, onOpenInitiative }) {
  const pf = usePortfolio();
  const [tab, setTab] = useState('ov');

  if (pf.loading || !pf.programs) {
    return <div className="cv-page"><p style={{ color: '#6b6f80' }}>Loading…</p></div>;
  }
  const p = pf.programById[programId];
  if (!p) {
    return (
      <div className="cv-page">
        <p style={{ color: '#6b6f80' }}>That program isn&apos;t in this workspace.</p>
        <button type="button" className="cv-pill sm" onClick={() => onNavigate({ section: 'dashboard' })}>Back to portfolio</button>
      </div>
    );
  }

  const [ragLabel, ragClass] = RAG[p.rag];
  const kidIds = new Set(p.initiatives.map((i) => i.id));
  const tasks = pf.tasks.filter((t) => kidIds.has(t.initiative_id));
  const stakeholders = pf.stakeholders.filter((s) => kidIds.has(s.initiative_id));
  const personById = Object.fromEntries(pf.people.map((x) => [x.id, x]));
  const deptName = (id) => pf.deptById[id]?.name || 'No department';
  const reqs = pf.requirements.filter((r) => kidIds.has(r.initiative_id));

  return (
    <div className="cv-page">
      <div className="cv-ph">
        <div>
          <div className="cv-crumb">
            <button type="button" onClick={() => onNavigate({ section: 'dashboard' })}>Portfolio</button> › {p.name}
          </div>
          <h1>{p.name}</h1>
          {p.description || p.goal ? <p className="lede" style={{ marginBottom: 4 }}>{p.description || p.goal}</p> : null}
          <ChangeLead program={p} pf={pf} />
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`cv-tag ${ragClass}`}>{ragLabel}</span>
          <ShareButton program={p} pf={pf} />
          <button type="button" className="cv-pill ghost sm" onClick={() => onNavigate({ section: 'reports' })}>Reports</button>
          <button type="button" className="cv-pill sm" onClick={() => onNavigate({ section: 'initiatives' })}>+ Add initiative</button>
        </div>
      </div>

      <div className="cv-tabs">
        {[['ov', 'Overview'], ['im', 'Impacts'], ['st', 'Stakeholders'], ['rd', 'Readiness'], ['tr', 'Training'], ['raid', 'RAID log'], ['bn', 'Benefits'], ['tk', 'Tasks']].map(([k, l]) => (
          <button key={k} type="button" className={`cv-tab${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'ov' ? (
        <>
          <div className="cv-grid cv-g4">
            <div className="cv-kpi" style={{ background: 'var(--sky)' }}>
              <small>Go-live</small><b>{p.end ? p.end.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Not set'}</b>
              <span>{p.daysToGoLive == null ? 'Add a go-live date' : p.daysToGoLive >= 0 ? `${p.daysToGoLive} days to go` : `${-p.daysToGoLive} days past`}</span>
            </div>
            <div className="cv-kpi" style={{ background: 'var(--pink)' }}>
              <small>People impacted</small><b>{p.headcount.toLocaleString()}</b>
              <span>{p.departmentIds.map(deptName).slice(0, 3).join(', ') || 'No teams yet'}</span>
            </div>
            <div className="cv-kpi" style={{ background: 'var(--mint)' }}>
              <small>Readiness</small><b>{p.readiness != null ? `${p.readiness}%` : '–'}</b>
              <span>{p.readiness != null ? 'latest team scores' : 'Score teams in Readiness'}</span>
            </div>
            <div className="cv-kpi" style={{ background: 'var(--butter)' }}>
              <small>Tasks done</small><b>{p.tasksDone}/{p.tasksTotal}</b>
              <span>{p.blockedTasks ? `${p.blockedTasks} blocked` : 'None blocked'}</span>
            </div>
          </div>
          <div className="cv-grid cv-g11 cv-mt">
            <div className="cv-card">
              <h3>Initiatives <span>Click to open</span></h3>
              {p.initiatives.length === 0 ? <p style={{ color: '#6b6f80' }}>No initiatives yet.</p> : p.initiatives.map((i, idx) => {
                const imps = p.impacts.filter((imp) => imp.initiative_id === i.id);
                return (
                  <div key={i.id} className="cv-li" style={{ cursor: 'pointer' }} role="button" tabIndex={0}
                    onClick={() => onOpenInitiative(i.id)} onKeyDown={(e) => e.key === 'Enter' && onOpenInitiative(i.id)}>
                    <div className="cv-av blue">{idx + 1}</div>
                    <div className="x">
                      <b>{i.name}</b>
                      <small>{[...new Set(imps.map((imp) => deptName(imp.department_id)))].slice(0, 3).join(', ') || 'No impacts yet'} · {imps.length} impact{imps.length === 1 ? '' : 's'}</small>
                    </div>
                    <span className={`cv-tag ${STATUS_TAG[i.status] || 'blue'}`} style={{ textTransform: 'capitalize' }}>{i.status}</span>
                  </div>
                );
              })}
            </div>
            <div className="cv-card">
              <h3>At a glance</h3>
              <div className="cv-li"><div className="cv-av blue">▶</div><div className="x"><b>Start</b><small>{fmt(p.start)}</small></div></div>
              <div className="cv-li"><div className="cv-av lilac">◎</div><div className="x"><b>Go-live</b><small>{fmt(p.end)}</small></div></div>
              <div className="cv-li"><div className="cv-av amber">✎</div><div className="x"><b>Requirements</b><small>{reqs.filter((r) => r.status === 'approved').length} approved, {reqs.filter((r) => r.status === 'draft').length} in draft</small></div></div>
              <div className="cv-li"><div className="cv-av green">✓</div><div className="x"><b>Stakeholders</b><small>{new Set(stakeholders.map((s) => s.person_id)).size} people mapped</small></div></div>
              <div className="cv-li"><div className="cv-av red">!</div><div className="x"><b>Open risks and issues</b><small>{p.openRisks} open in the RAID log</small></div></div>
              <div className="cv-li"><div className="cv-av" style={{ background: 'var(--peach)' }}>★</div><div className="x"><b>Benefits</b><small>{p.benefits.length ? `${p.benefits.length} measure${p.benefits.length === 1 ? '' : 's'} tracked` : (p.benefits_text || 'None tracked yet')}</small></div></div>
              <div className="cv-li"><div className="cv-av lilac">⌂</div><div className="x"><b>Impacts</b><small>{p.impacts.length} total, {p.highImpacts} high{p.unplannedHigh ? `, ${p.unplannedHigh} without a learning plan` : ''}</small></div></div>
            </div>
          </div>
        </>
      ) : null}

      {tab === 'im' ? (
        <div className="cv-card" style={{ overflowX: 'auto' }}>
          <h3>Change impact assessment <span>{p.impacts.length} impacts across {p.initiatives.length} initiatives</span></h3>
          {p.impacts.length === 0 ? <p style={{ color: '#6b6f80' }}>No impacts recorded yet. Add them inside each initiative.</p> : (
            <table className="cv-table">
              <thead><tr><th>Impact</th><th>Team</th><th>Initiative</th><th>Severity</th><th>People</th><th>Learning plan</th></tr></thead>
              <tbody>
                {[...p.impacts].sort((a, b) => impactScore(b) - impactScore(a)).map((imp) => {
                  const score = impactScore(imp);
                  const plans = (pf.learningByImpact[imp.id] || []).length;
                  return (
                    <tr key={imp.id}>
                      <td><b>{(imp.impact_description || 'Untitled impact').slice(0, 90)}</b><small style={{ textTransform: 'capitalize' }}>{imp.status}</small></td>
                      <td>{deptName(imp.department_id)}</td>
                      <td>{pf.initiativeById[imp.initiative_id]?.name}</td>
                      <td><div className="cv-dots" title={SEV_KEYS.map((k) => `${k.replace('severity_', '')}: ${imp[k] || 'none'}`).join(', ')}>{[1, 2, 3].map((n) => <i key={n} className={n <= score ? 'on' : ''} />)}</div></td>
                      <td>{imp.headcount_impacted || 0}</td>
                      <td>{plans ? `${plans} planned` : score === 3 ? <span className="cv-tag red">Needed</span> : 'None'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : null}

      {tab === 'st' ? <StakeholdersTab program={p} pf={pf} /> : null}
      {tab === 'rd' ? <ReadinessTab program={p} pf={pf} /> : null}
      {tab === 'tr' ? <TrainingTab program={p} pf={pf} /> : null}
      {tab === 'raid' ? <RaidTab program={p} pf={pf} /> : null}
      {tab === 'bn' ? <BenefitsTab program={p} pf={pf} /> : null}

      {tab === 'tk' ? (
        tasks.length === 0 ? (
          <div className="cv-card"><p style={{ color: '#6b6f80' }}>No tasks yet for this program.</p>
            <button type="button" className="cv-pill sm cv-mt" onClick={() => onNavigate({ section: 'tasks' })}>Open tasks</button></div>
        ) : (
          <div className="cv-kan">
            {TASK_COLS.map(([key, label]) => {
              const col = tasks.filter((t) => t.status === key);
              return (
                <div key={key} className="cv-col">
                  <h4>{label}<span>{col.length}</span></h4>
                  {col.slice(0, 8).map((t) => (
                    <div key={t.id} className="cv-tk"><b>{t.name}</b>
                      <small>{pf.initiativeById[t.initiative_id]?.name}{t.finish_date ? ` · due ${t.finish_date}` : ''}</small></div>
                  ))}
                  {col.length > 8 ? <small style={{ color: '#6b6f80', marginLeft: 4 }}>+{col.length - 8} more</small> : null}
                </div>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}

function ChangeLead({ program, pf }) {
  const m = useMutate(pf.reload);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(program.change_lead_name || '');
  if (editing) {
    return (
      <form style={{ display: 'flex', gap: 6, marginTop: 6 }} onSubmit={async (e) => { e.preventDefault(); if (await m.update('programs', program.id, { change_lead_name: name.trim() || null })) setEditing(false); }}>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Change lead name"
          style={{ border: '1px solid #ece4d9', borderRadius: 10, padding: '6px 10px', fontSize: 13, fontFamily: 'inherit' }} />
        <button type="submit" className="cv-pill sm" disabled={m.busy}>Save</button>
        <button type="button" className="cv-pill ghost sm" onClick={() => setEditing(false)}>Cancel</button>
      </form>
    );
  }
  return (
    <button type="button" onClick={() => setEditing(true)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 13, color: '#6b6f80', marginTop: 4 }}>
      Change lead: <b style={{ color: '#1a2240' }}>{program.change_lead_name || 'Not set'}</b> <span style={{ color: '#2f45b5' }}>· edit</span>
    </button>
  );
}

function ShareButton({ program, pf }) {
  const m = useMutate(pf.reload);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const urlFor = (token) => `${window.location.origin}/s/${token}`;

  const load = async () => {
    const { data } = await supabase.from('share_links').select('id, token, created_at').eq('program_id', program.id).is('revoked_at', null).order('created_at', { ascending: false }).limit(1);
    setLink(data?.[0] || null);
  };
  const create = async () => {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    if (await m.insert('share_links', { program_id: program.id, token, created_by: m.userId })) await load();
  };
  const revoke = async () => {
    if (link && (await m.update('share_links', link.id, { revoked_at: new Date().toISOString() }))) setLink(null);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" className="cv-pill ghost sm" onClick={() => { setOpen(!open); if (!open) load(); }}>Share status</button>
      {open ? (
        <div className="cv-card" style={{ position: 'absolute', right: 0, top: 42, width: 340, zIndex: 30, border: '1px solid #ece4d9' }}>
          <h3>Share a live status page</h3>
          <p style={{ fontSize: 13, color: '#6b6f80', marginBottom: 10 }}>
            Sponsors and leaders can see progress, readiness, risks and benefits without logging in. No names of impacted people are shown.
          </p>
          {link ? (
            <>
              <input readOnly value={urlFor(link.token)} onFocus={(e) => e.target.select()}
                style={{ width: '100%', border: '1px solid #ece4d9', borderRadius: 10, padding: '8px 10px', fontSize: 12, fontFamily: 'inherit' }} />
              <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                <button type="button" className="cv-pill sm" onClick={async () => { await navigator.clipboard?.writeText(urlFor(link.token)); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                  {copied ? 'Copied' : 'Copy link'}
                </button>
                <a className="cv-pill ghost sm" href={urlFor(link.token)} target="_blank" rel="noopener noreferrer">Open</a>
                <button type="button" className="cv-pill ghost sm" onClick={revoke}>Turn off</button>
              </div>
            </>
          ) : (
            <button type="button" className="cv-pill sm" onClick={create} disabled={m.busy}>{m.busy ? 'Creating…' : 'Create link'}</button>
          )}
          {m.error ? <p style={{ color: '#ee4034', fontSize: 12, marginTop: 8 }}>{m.error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
