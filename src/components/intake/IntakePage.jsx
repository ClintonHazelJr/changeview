import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { SEVERITY_LEVELS } from '../../lib/constants';
import {
  INTAKE_KINDS, SURE_CONFIDENCE, applyProposals, listBatches, listProposals,
  rejectProposals, retryIntake, saveProposalData, startIntake, undoBatch,
} from '../../lib/intake';

const STATUS_TAG = {
  uploaded: ['Waiting', 'closed'],
  reading: ['Reading', 'amber'],
  review: ['Ready to review', 'blue'],
  applied: ['Added', 'green'],
  failed: ['Could not read', 'red'],
  undone: ['Undone', 'closed'],
};

const inputStyle = {
  border: '1px solid #e4ddd2', borderRadius: 10, padding: '7px 10px', fontSize: 13, width: '100%', background: '#fff',
};
const labelStyle = { fontSize: 12, fontWeight: 700, color: '#4a4e60', display: 'block', marginBottom: 4 };

function summaryText(summary) {
  const parts = INTAKE_KINDS
    .map(({ kind, label }) => (summary?.[kind] ? `${summary[kind]} ${label.toLowerCase()}` : null))
    .filter(Boolean);
  return parts.length ? parts.join(', ') : 'Nothing found yet';
}

function NewIntake({ orgs, initiatives, onStarted }) {
  const { profile } = useAuth();
  const { activeWorkspaceId } = useWorkspace();
  const [mode, setMode] = useState('file');
  const [orgId, setOrgId] = useState('');
  const [initiativeId, setInitiativeId] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!orgId && orgs.length) setOrgId(orgs[0].id);
  }, [orgs, orgId]);

  const ready = orgId && (mode === 'file' ? file : notes.trim());

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setErr('');
    try {
      const id = await startIntake({
        accountId: profile.account_id,
        workspaceId: activeWorkspaceId,
        orgId,
        initiativeId,
        title: title.trim(),
        file: mode === 'file' ? file : null,
        notes: mode === 'notes' ? notes : null,
        userId: profile.id,
      });
      setFile(null);
      setNotes('');
      setTitle('');
      onStarted(id);
    } catch (e2) {
      setErr(e2.message);
      onStarted(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="cv-card" onSubmit={submit} style={{ marginBottom: 20 }}>
      <h3>Add client material <span>Nothing goes into ChangeView until you approve it</span></h3>
      <div className="cv-tabs" style={{ margin: '0 0 14px' }}>
        <button type="button" className={`cv-tab${mode === 'file' ? ' on' : ''}`} onClick={() => setMode('file')}>Upload a file</button>
        <button type="button" className={`cv-tab${mode === 'notes' ? ' on' : ''}`} onClick={() => setMode('notes')}>Paste workshop notes</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 12 }}>
        <label>
          <span style={labelStyle}>Organisation</span>
          <select style={inputStyle} value={orgId} onChange={(e) => setOrgId(e.target.value)} required>
            {orgs.length === 0 ? <option value="">Add an organisation in Settings first</option> : null}
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label>
          <span style={labelStyle}>Initiative (optional)</span>
          <select style={inputStyle} value={initiativeId} onChange={(e) => setInitiativeId(e.target.value)}>
            <option value="">Match from the material</option>
            {initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </label>
        <label>
          <span style={labelStyle}>Name (optional)</span>
          <input style={inputStyle} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="HR org chart, Dec 2026" />
        </label>
      </div>
      {mode === 'file' ? (
        <label>
          <span style={labelStyle}>File: org chart, project list or status report (CSV, text or PDF)</span>
          <input type="file" accept=".csv,.tsv,.txt,.md,.json,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
      ) : (
        <label>
          <span style={labelStyle}>Interview or workshop notes</span>
          <textarea style={{ ...inputStyle, minHeight: 140 }} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      )}
      {err ? <p style={{ color: '#a3271d', fontSize: 13, marginTop: 10 }}>{err}</p> : null}
      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="submit" className="cv-pill" disabled={!ready || busy}>
          {busy ? 'Reading… this can take a minute' : 'Read it'}
        </button>
        <small style={{ color: '#6b6f80' }}>Save Excel as CSV, and PowerPoint or Word as PDF.</small>
      </div>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ minWidth: 0 }}>
      <span style={{ ...labelStyle, fontWeight: 400, color: '#6b6f80' }}>{label}</span>
      {children}
    </label>
  );
}

function ProposalEditor({ p, initiatives, onChange, disabled }) {
  const d = p.data || {};
  const set = (patch) => onChange({ ...d, ...patch });
  // Renaming a team or person drops the earlier match, so it is looked up again by name when added.
  const CLEARS = { department_name: 'department_id', person_name: 'person_id' };
  const text = (key, label) => (
    <Field label={label}>
      <input
        style={inputStyle}
        disabled={disabled}
        value={d[key] ?? ''}
        onChange={(e) => set(CLEARS[key] ? { [key]: e.target.value, [CLEARS[key]]: null } : { [key]: e.target.value })}
      />
    </Field>
  );
  const initSelect = (
    <Field label="Initiative">
      <select
        style={inputStyle}
        disabled={disabled}
        value={d.initiative_id || ''}
        onChange={(e) => {
          const hit = initiatives.find((i) => i.id === e.target.value);
          set({ initiative_id: hit?.id || null, initiative_name: hit?.name || '' });
        }}
      >
        <option value="">Pick one</option>
        {initiatives.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
    </Field>
  );
  const grid = (children) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>{children}</div>
  );
  if (p.kind === 'department') return grid(<>{text('name', 'Team')}{text('location', 'Location')}</>);
  if (p.kind === 'person') {
    return grid(<>{text('name', 'Name')}{text('email', 'Email')}{text('title', 'Title')}{text('department_name', 'Team')}</>);
  }
  if (p.kind === 'impact') {
    const sevSelect = (key, label) => (
      <Field label={label}>
        <select style={inputStyle} disabled={disabled} value={d[key] || 'none'} onChange={(e) => set({ [key]: e.target.value })}>
          {SEVERITY_LEVELS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>
    );
    return (
      <>
        {grid(<>{initSelect}{text('department_name', 'Team')}<Field label="People affected"><input type="number" min="0" style={inputStyle} disabled={disabled} value={d.headcount ?? 0} onChange={(e) => set({ headcount: Number(e.target.value) || 0 })} /></Field></>)}
        <div style={{ marginTop: 8 }}>{text('description', 'What changes for them')}</div>
        <div style={{ marginTop: 8 }}>{grid(<>{sevSelect('severity_people', 'People')}{sevSelect('severity_process', 'Process')}{sevSelect('severity_system', 'System')}</>)}</div>
      </>
    );
  }
  const score = (key, label) => (
    <Field label={label}>
      <select style={inputStyle} disabled={disabled} value={d[key] || ''} onChange={(e) => set({ [key]: e.target.value ? Number(e.target.value) : null })}>
        <option value="">Unknown</option>
        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </Field>
  );
  return grid(
    <>
      {text('person_name', 'Person')}
      {initSelect}
      {text('role', 'Role')}
      {score('influence', 'Influence')}
      {score('impact_level', 'Impact')}
      <Field label="Support">
        <select style={inputStyle} disabled={disabled} value={d.support || ''} onChange={(e) => set({ support: e.target.value || null })}>
          <option value="">Unknown</option>
          <option value="supportive">Supportive</option>
          <option value="neutral">Neutral</option>
          <option value="resistant">Resistant</option>
        </select>
      </Field>
    </>,
  );
}

function ReviewQueue({ batch, initiatives, onBack, onChanged }) {
  const { profile } = useAuth();
  const [items, setItems] = useState([]);
  const [ticked, setTicked] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [errors, setErrors] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listProposals(batch.id));
    } catch (e) {
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }, [batch.id]);

  useEffect(() => { load(); }, [load]);

  const pending = items.filter((p) => p.status === 'pending');
  const isSure = (p) => (p.confidence ?? 0) >= SURE_CONFIDENCE && !(p.issues || []).length;

  const toggle = (id) => setTicked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const edit = (id, data) => setItems((prev) => prev.map((p) => (p.id === id ? { ...p, data, edited: true } : p)));

  const apply = async () => {
    setBusy(true);
    setMsg('');
    try {
      const chosen = pending.filter((p) => ticked.has(p.id));
      for (const p of chosen.filter((x) => x.edited)) await saveProposalData(p.id, p.data);
      const res = await applyProposals(batch, chosen, profile?.id);
      const errs = {};
      res.failed.forEach((f) => { errs[f.id] = f.message; });
      setErrors(errs);
      setTicked(new Set(res.failed.map((f) => f.id)));
      setMsg(`Added ${res.applied} to ChangeView.${res.failed.length ? ` ${res.failed.length} need a fix first.` : ''}`);
      await load();
      onChanged();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    setBusy(true);
    try {
      await rejectProposals(pending.filter((p) => ticked.has(p.id)).map((p) => p.id), profile?.id);
      setTicked(new Set());
      await load();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!window.confirm('Remove everything this intake added to ChangeView?')) return;
    setBusy(true);
    try {
      await undoBatch(batch.id);
      setMsg('Everything this intake added has been removed.');
      await load();
      onChanged();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const appliedCount = items.filter((p) => p.status === 'applied').length;

  return (
    <div>
      <button type="button" className="cv-pill ghost sm" onClick={onBack} style={{ marginBottom: 14 }}>Back to intakes</button>
      <h1>{batch.title}</h1>
      <p className="lede">
        Check each record against where it came from. Tick the ones that are right, fix any that are close, then add them.
        Least sure ones are first.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <button type="button" className="cv-pill ghost sm" disabled={busy} onClick={() => setTicked(new Set(pending.filter(isSure).map((p) => p.id)))}>Tick all sure ones</button>
        <button type="button" className="cv-pill sm" disabled={busy || !ticked.size} onClick={apply}>Add ticked to ChangeView ({ticked.size})</button>
        <button type="button" className="cv-pill ghost sm" disabled={busy || !ticked.size} onClick={reject}>Reject ticked</button>
        {appliedCount ? <button type="button" className="cv-pill ghost sm" disabled={busy} onClick={undo}>Undo this intake</button> : null}
      </div>
      {msg ? <p style={{ fontSize: 13, marginBottom: 12 }}>{msg}</p> : null}
      {loading ? <p style={{ color: '#6b6f80' }}>Loading…</p> : null}
      {!loading && !items.length ? <div className="cv-card"><p>Nothing was found in this material.</p></div> : null}
      {INTAKE_KINDS.map(({ kind, label }) => {
        const group = items.filter((p) => p.kind === kind);
        if (!group.length) return null;
        return (
          <div className="cv-card" key={kind} style={{ marginBottom: 16 }}>
            <h3>{label} <span>{group.filter((p) => p.status === 'pending').length} to review</span></h3>
            {group.map((p) => {
              const done = p.status !== 'pending';
              const tag = { applied: ['Added', 'green'], rejected: ['Rejected', 'closed'], undone: ['Undone', 'closed'] }[p.status];
              return (
                <div key={p.id} style={{ display: 'flex', gap: 12, padding: '12px 0', borderTop: '1px solid #f1ebe2', opacity: done ? 0.6 : 1 }}>
                  <div style={{ paddingTop: 22 }}>
                    {done ? null : <input type="checkbox" checked={ticked.has(p.id)} onChange={() => toggle(p.id)} aria-label="Approve" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <ProposalEditor p={p} initiatives={initiatives} disabled={done} onChange={(data) => edit(p.id, data)} />
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
                      {tag ? <span className={`cv-tag ${tag[1]}`}>{tag[0]}</span> : null}
                      {p.confidence != null ? (
                        <span className={`cv-tag ${p.confidence >= SURE_CONFIDENCE ? 'green' : p.confidence >= 0.5 ? 'amber' : 'red'}`}>
                          {Math.round(p.confidence * 100)}% sure
                        </span>
                      ) : null}
                      {(p.issues || []).map((issue) => <span key={issue} className="cv-tag red">{issue}</span>)}
                      {errors[p.id] ? <span className="cv-tag red">{errors[p.id]}</span> : null}
                    </div>
                    {p.source_excerpt ? (
                      <p style={{ fontSize: 12, color: '#6b6f80', marginTop: 6, fontStyle: 'italic' }}>From the material: “{p.source_excerpt}”</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function IntakePage() {
  const { activeWorkspaceId } = useWorkspace();
  const [batches, setBatches] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [initiatives, setInitiatives] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [err, setErr] = useState('');
  const [retrying, setRetrying] = useState(null);

  const load = useCallback(async () => {
    if (!activeWorkspaceId) return;
    try {
      const [b, o, i] = await Promise.all([
        listBatches(activeWorkspaceId),
        supabase.from('organizations').select('id, name').eq('workspace_id', activeWorkspaceId).eq('is_active', true).order('name'),
        supabase.from('initiatives').select('id, name').eq('workspace_id', activeWorkspaceId).is('archived_at', null).order('name'),
      ]);
      setBatches(b);
      setOrgs(o.data || []);
      setInitiatives(i.data || []);
    } catch (e) {
      setErr(e.message);
    }
  }, [activeWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  const open = useMemo(() => batches.find((b) => b.id === openId), [batches, openId]);

  if (open) {
    return (
      <div className="cv-page">
        <ReviewQueue batch={open} initiatives={initiatives} onBack={() => setOpenId(null)} onChanged={load} />
      </div>
    );
  }

  const retry = async (id) => {
    setRetrying(id);
    setErr('');
    try {
      await retryIntake(id);
    } catch (e) {
      setErr(e.message);
    } finally {
      setRetrying(null);
      load();
    }
  };

  return (
    <div className="cv-page">
      <h1>Data intake</h1>
      <p className="lede">
        Send in what the client already has: org chart exports, project lists, status reports, workshop notes.
        ChangeView reads it and suggests teams, people, impacts and stakeholders for you to check. No system access needed.
      </p>
      <NewIntake orgs={orgs} initiatives={initiatives} onStarted={(id) => { load(); if (id) setOpenId(id); }} />
      {err ? <p style={{ color: '#a3271d', fontSize: 13, marginBottom: 12 }}>{err}</p> : null}
      <div className="cv-card">
        <h3>Intakes <span>{batches.length}</span></h3>
        {!batches.length ? <p style={{ color: '#6b6f80', fontSize: 13 }}>No intakes yet.</p> : (
          <table className="cv-table">
            <thead><tr><th>Material</th><th>Found</th><th>Status</th><th /></tr></thead>
            <tbody>
              {batches.map((b) => {
                const [label, tone] = STATUS_TAG[b.status] || [b.status, 'closed'];
                return (
                  <tr key={b.id}>
                    <td>{b.title}<small>{new Date(b.created_at).toLocaleDateString()}{b.file_name ? ` · ${b.file_name}` : ''}</small></td>
                    <td style={{ fontSize: 13 }}>{b.status === 'failed' ? <span style={{ color: '#a3271d' }}>{b.error}</span> : summaryText(b.summary)}</td>
                    <td><span className={`cv-tag ${tone}`}>{label}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      {['failed', 'uploaded', 'reading'].includes(b.status) ? (
                        <button type="button" className="cv-pill ghost sm" disabled={retrying === b.id} onClick={() => retry(b.id)}>{retrying === b.id ? 'Reading…' : 'Try again'}</button>
                      ) : ['review', 'applied', 'undone'].includes(b.status) ? (
                        <button type="button" className="cv-pill ghost sm" onClick={() => setOpenId(b.id)}>Review</button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
