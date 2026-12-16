import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useState } from 'react';
import { usePortfolio, monthLabel } from '../../hooks/usePortfolio';
import ProgramTemplates from '../programs/ProgramTemplates';

const RAG_LABEL = { green: 'On track', amber: 'Watch', red: 'At risk', closed: 'Closed' };
const RAG_CLASS = { green: 'green', amber: 'amber', red: 'red', closed: 'closed' };

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Timeline({ programs, windowMonths, todayPct, onOpenProgram, firstClash }) {
  return (
    <>
      <div className="cv-months">
        <div />
        {windowMonths.map((m) => (
          <div key={m.toISOString()}>{m.toLocaleDateString(undefined, { month: 'short' })}</div>
        ))}
      </div>
      {programs.map((p, i) => (
        <button key={p.id} type="button" className="cv-lane" onClick={() => onOpenProgram(p.id)} title={`Open ${p.name}`}>
          <b>{p.name}</b>
          <div className="cv-track">
            {p.bar ? (
              <div className="cv-bar" style={{ left: `${p.bar.left}%`, width: `${p.bar.width}%`, background: p.color.bg, color: p.color.fg }}>
                {p.initiatives.length} initiative{p.initiatives.length === 1 ? '' : 's'}
              </div>
            ) : (
              <span className="cv-nodate">Add a start or go-live date to place it</span>
            )}
            {i === 0 && todayPct != null ? <div className="cv-today" style={{ left: `${todayPct}%` }} title="Today" /> : null}
          </div>
        </button>
      ))}
      {firstClash ? (
        <div className="hand" style={{ color: '#ee4034', fontSize: 22, marginTop: 8 }}>
          {firstClash.count} changes land on {firstClash.department} in {monthLabel(firstClash.month)}.
        </div>
      ) : null}
    </>
  );
}

export function LoadBars({ load, limit = 6 }) {
  if (!load.length) {
    return <p style={{ color: '#6b6f80' }}>Link impacts to departments to see where the load sits.</p>;
  }
  return load.slice(0, limit).map((r) => {
    const color = r.level === 'overloaded' ? '#ee4034' : r.level === 'high' ? '#f2a08a' : '#2f45b5';
    return (
      <div key={r.id} className="cv-load">
        <div className="t">
          {r.name}
          <span className={r.level === 'overloaded' ? 'warn' : ''}>
            {r.initiatives} change{r.initiatives === 1 ? '' : 's'}{r.level === 'overloaded' ? ' · overloaded' : ''}
          </span>
        </div>
        <div className="cv-tr"><div className="cv-fill" style={{ width: `${Math.max(r.pct, 4)}%`, background: color }} /></div>
      </div>
    );
  });
}

export default function Portfolio({ onNavigate, onOpenProgram }) {
  const { profile } = useAuth();
  const { activeWorkspace } = useWorkspace();
  const pf = usePortfolio();
  const [templates, setTemplates] = useState(false);
  const templateModal = templates ? (
    <ProgramTemplates onClose={() => setTemplates(false)} onCreated={(id) => { setTemplates(false); pf.reload(); onOpenProgram(id); }} />
  ) : null;
  const firstName = (profile?.full_name || '').split(' ')[0];

  if (pf.loading || !pf.programs) {
    return <div className="cv-page"><p style={{ color: '#6b6f80' }}>Loading your portfolio…</p></div>;
  }

  const { programs, kpis, attention, load } = pf;
  const open = programs.filter((p) => p.status !== 'closed');

  if (programs.length === 0) {
    return (
      <div className="cv-page">
        <h1>{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
        <p className="lede">{activeWorkspace?.name}</p>
        <div className="cv-empty">
          <span className="hand">let&apos;s map your first change</span>
          <h2>Every change, in one view</h2>
          <p>Add a program for each big change you&apos;re running, like a new system, a restructure or an office move. Then add initiatives and impacts, and this page shows where they collide.</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="cv-pill" onClick={() => setTemplates(true)}>Start from a template</button>
            <button type="button" className="cv-pill ghost" onClick={() => onNavigate({ section: 'program' })}>+ Blank program</button>
          </div>
        </div>
        {templateModal}
      </div>
    );
  }

  return (
    <div className="cv-page">
      {templateModal}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <h1>{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="cv-pill ghost sm" onClick={() => setTemplates(true)}>Start from a template</button>
          <button type="button" className="cv-pill sm" onClick={() => onNavigate({ section: 'program' })}>+ New program</button>
        </div>
      </div>
      <p className="lede">
        {open.length} change{open.length === 1 ? '' : 's'} running at {activeWorkspace?.name || 'this workspace'}.
        {attention.length ? " Here's what needs you this week." : ' Nothing urgent this week.'}
      </p>

      <div className="cv-grid cv-g4">
        <div className="cv-kpi" style={{ background: 'var(--sky)' }}>
          <small>Programs running</small><b>{kpis.active}</b>
          <span>{kpis.needAttention ? `${kpis.needAttention} need attention` : 'All on track'}</span>
        </div>
        <div className="cv-kpi" style={{ background: 'var(--pink)' }}>
          <small>People impacted</small><b>{kpis.headcount.toLocaleString()}</b>
          <span>across {kpis.deptsTouched} team{kpis.deptsTouched === 1 ? '' : 's'}</span>
        </div>
        <div className="cv-kpi" style={{ background: 'var(--mint)' }}>
          <small>Avg readiness</small><b>{kpis.avgReadiness != null ? `${kpis.avgReadiness}%` : '–'}</b>
          <span>{kpis.avgReadiness != null ? `${kpis.highImpacts} high impacts open` : 'Score teams on a program'}</span>
        </div>
        <div className="cv-kpi" style={{ background: 'var(--peach)' }}>
          <small>Clashes ahead</small><b>{kpis.clashes}</b>
          <span>{kpis.firstClash ? `${kpis.firstClash.department} in ${monthLabel(kpis.firstClash.month).split(' ')[0]}` : 'None found'}</span>
        </div>
      </div>

      <div className="cv-card cv-mt">
        <h3>Change portfolio <span>Click a program to open it</span></h3>
        <Timeline
          programs={programs}
          windowMonths={pf.windowMonths}
          todayPct={pf.todayPct}
          onOpenProgram={onOpenProgram}
          firstClash={kpis.firstClash}
        />
      </div>

      <div className="cv-grid cv-g2 cv-mt">
        <div className="cv-card">
          <h3>Needs attention <span>{attention.length} item{attention.length === 1 ? '' : 's'}</span></h3>
          {attention.length === 0 ? (
            <p style={{ color: '#6b6f80' }}>Nothing needs you right now. Nice work.</p>
          ) : attention.slice(0, 6).map((a, i) => (
            <div key={i} className="cv-li">
              <div className={`cv-av ${a.tone}`}>{a.icon}</div>
              <div className="x"><b>{a.title}</b><small>{a.detail}</small></div>
              {a.action ? (
                <button
                  type="button"
                  className={`cv-pill sm${i === 0 ? '' : ' ghost'}`}
                  onClick={() => (a.action.programId ? onOpenProgram(a.action.programId) : onNavigate({ section: a.action.section }))}
                >
                  {a.action.label}
                </button>
              ) : null}
            </div>
          ))}
        </div>
        <div className="cv-card">
          <h3>Change load by team <span>Open programs</span></h3>
          <LoadBars load={load} />
        </div>
      </div>

      <div className="cv-card cv-mt">
        <h3>Programs <span>{programs.length} total</span></h3>
        {programs.map((p) => (
          <div key={p.id} className="cv-li" style={{ cursor: 'pointer' }} onClick={() => onOpenProgram(p.id)} onKeyDown={(e) => e.key === 'Enter' && onOpenProgram(p.id)} role="button" tabIndex={0}>
            <div className="cv-av" style={{ background: p.color.bg, color: p.color.fg }}>{p.name.slice(0, 1).toUpperCase()}</div>
            <div className="x">
              <b>{p.name}</b>
              <small>
                {p.initiatives.length} initiative{p.initiatives.length === 1 ? '' : 's'} · {p.headcount.toLocaleString()} people
                {p.end ? ` · go-live ${p.end.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
              </small>
            </div>
            <span className={`cv-tag ${RAG_CLASS[p.rag]}`}>{RAG_LABEL[p.rag]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
