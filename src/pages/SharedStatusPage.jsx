import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import './app.css';

const ADKAR = [['awareness', 'Awareness'], ['desire', 'Desire'], ['knowledge', 'Knowledge'], ['ability', 'Ability'], ['reinforcement', 'Reinforce']];
const KIND = { risk: ['Risk', 'red'], issue: ['Issue', 'amber'], assumption: ['Assumption', 'lilac'], decision: ['Decision', 'blue'] };
const fmt = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set');
const color = (v) => (v >= 4 ? '#c9e6c9' : v >= 3 ? '#fbf0c9' : '#fbd4cf');

/** Public read-only program status, opened from a share link. */
export default function SharedStatusPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    fetch(`/api/share-status?token=${encodeURIComponent(token || '')}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || 'This link is no longer active');
        setData(body);
        document.title = `${body.program.name} status | ChangeView`;
      })
      .catch((e) => setError(e.message));
    return () => meta.remove();
  }, [token]);

  if (error) {
    return (
      <div className="cv-app" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div className="cv-empty"><h2>{error}</h2><p>Ask the person who shared it for a new link.</p></div>
      </div>
    );
  }
  if (!data) return <div className="cv-app" style={{ minHeight: '100vh', padding: 40, color: '#6b6f80' }}>Loading status…</div>;

  const { program, impact, readiness, tasks, training, raid, benefits, initiatives } = data;
  const days = program.go_live ? Math.ceil((new Date(`${program.go_live}T00:00:00`) - new Date()) / 86400000) : null;

  return (
    <div className="cv-app" style={{ minHeight: '100vh' }}>
      <div className="cv-page" style={{ maxWidth: 1100, margin: '0 auto', paddingTop: 28 }}>
        <div style={{ fontSize: 20, letterSpacing: '-.03em', marginBottom: 22 }}><b>Change</b>View</div>
        <div className="cv-crumb">{data.workspace} · live status, updated {new Date(data.generated_at).toLocaleString()}</div>
        <h1>{program.name}</h1>
        {program.description ? <p className="lede" style={{ marginBottom: 4 }}>{program.description}</p> : null}
        {program.change_lead ? <p style={{ fontSize: 13, color: '#6b6f80', marginBottom: 18 }}>Change lead: <b style={{ color: '#1a2240' }}>{program.change_lead}</b></p> : <div style={{ height: 14 }} />}

        <div className="cv-grid cv-g4">
          <div className="cv-kpi" style={{ background: 'var(--sky)' }}><small>Go-live</small><b>{program.go_live ? new Date(`${program.go_live}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Not set'}</b><span>{days == null ? '' : days >= 0 ? `${days} days to go` : `${-days} days ago`}</span></div>
          <div className="cv-kpi" style={{ background: 'var(--pink)' }}><small>People impacted</small><b>{impact.people.toLocaleString()}</b><span>{impact.by_team.length} teams</span></div>
          <div className="cv-kpi" style={{ background: 'var(--mint)' }}><small>Readiness</small><b>{readiness.overall != null ? `${readiness.overall}%` : '–'}</b><span>latest team scores</span></div>
          <div className="cv-kpi" style={{ background: 'var(--butter)' }}><small>Tasks done</small><b>{tasks.done}/{tasks.total}</b><span>{tasks.blocked ? `${tasks.blocked} blocked` : 'None blocked'}</span></div>
        </div>

        <div className="cv-grid cv-g11 cv-mt">
          <div className="cv-card">
            <h3>Initiatives</h3>
            {initiatives.map((i) => (
              <div key={i.name} className="cv-li"><div className="x"><b>{i.name}</b><small>Go-live {fmt(i.go_live)}</small></div><span className="cv-tag blue" style={{ textTransform: 'capitalize' }}>{i.status}</span></div>
            ))}
          </div>
          <div className="cv-card">
            <h3>Impact by team</h3>
            {impact.by_team.length === 0 ? <p style={{ color: '#6b6f80' }}>No impacts recorded yet.</p> : impact.by_team.map((t) => (
              <div key={t.team} className="cv-li"><div className="x"><b>{t.team}</b><small>{t.people} people · {t.impacts} impact{t.impacts === 1 ? '' : 's'}</small></div>{t.high ? <span className="cv-tag red">{t.high} high</span> : null}</div>
            ))}
          </div>
        </div>

        {readiness.teams.length ? (
          <div className="cv-card cv-mt" style={{ overflowX: 'auto' }}>
            <h3>Readiness by team · ADKAR</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '200px repeat(5, minmax(64px,1fr)) 90px', gap: 6, alignItems: 'center', fontSize: 12, minWidth: 680 }}>
              <div />
              {ADKAR.map(([, l]) => <div key={l} style={{ fontWeight: 700, color: '#6b6f80', textAlign: 'center' }}>{l}</div>)}
              <div style={{ fontWeight: 700, color: '#6b6f80', textAlign: 'center' }}>Adoption</div>
              {readiness.teams.map((r) => (
                <ReadinessRow key={`${r.team}${r.initiative}`} r={r} />
              ))}
            </div>
          </div>
        ) : null}

        <div className="cv-grid cv-g11 cv-mt">
          <div className="cv-card">
            <h3>Open risks and issues <span>{raid.length}</span></h3>
            {raid.length === 0 ? <p style={{ color: '#6b6f80' }}>Nothing open.</p> : raid.map((x, i) => (
              <div key={i} className="cv-li"><span className={`cv-tag ${KIND[x.kind][1]}`}>{KIND[x.kind][0]}</span><div className="x"><b>{x.title}</b><small>{x.severity ? `${x.severity} impact` : ''}{x.due_date ? ` · due ${fmt(x.due_date)}` : ''}</small></div></div>
            ))}
          </div>
          <div className="cv-card">
            <h3>Benefits and training</h3>
            {benefits.map((b) => (
              <div key={b.name} className="cv-li"><div className="x"><b>{b.name}</b><small>Now {b.current_value ?? '–'} · target {b.target ?? '–'} {b.unit || ''}</small></div></div>
            ))}
            <div className="cv-li"><div className="x"><b>Training</b><small>{training.delivered} of {training.sessions} sessions delivered · {training.attended} attended</small></div></div>
          </div>
        </div>

        <p style={{ fontSize: 12, color: '#6b6f80', marginTop: 28 }}>Shared from ChangeView. Read only. <a href="/" style={{ color: '#2f45b5', fontWeight: 700 }}>changeview.app</a></p>
      </div>
    </div>
  );
}

function ReadinessRow({ r }) {
  return (
    <>
      <div style={{ fontWeight: 700 }}>{r.team}<div style={{ fontWeight: 400, color: '#6b6f80', fontSize: 11 }}>{r.initiative} · {r.assessed_on}</div></div>
      {ADKAR.map(([k]) => <div key={k} style={{ height: 32, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 700, background: r.scores[k] ? color(r.scores[k]) : '#f2ede6' }}>{r.scores[k] ?? '–'}</div>)}
      <div style={{ height: 32, borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 700, background: '#dce6fb' }}>{r.adoption_pct != null ? `${r.adoption_pct}%` : '–'}</div>
    </>
  );
}
