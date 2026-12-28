import { useState } from 'react';
import SiteShell from '../components/landing/SiteShell';

const CHANGE_TYPES = [
  'System rollout',
  'Restructure',
  'Office move',
  'AI adoption',
  'Merger',
  'Policy change',
  'New ways of working',
  'Something else',
];

const PEOPLE = ['Under 50', '50 to 200', '200 to 500', '500 to 2,000', 'Over 2,000'];

const EMPTY = { name: '', email: '', company: '', people: '', message: '', website: '' };

/** The one sign-up page every home page button leads to. Saves the request, no email app needed. */
export default function SprintPage() {
  const [form, setForm] = useState(EMPTY);
  const [changes, setChanges] = useState([]);
  const [state, setState] = useState('idle'); // idle | sending | done | error
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (c) => setChanges((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c]));

  const mailtoFallback = () => {
    const body = [
      'Request: Impact sprint',
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      `Organisation: ${form.company.trim()}`,
      changes.length ? `Changes running: ${changes.join(', ')}` : null,
      form.people ? `People affected: ${form.people}` : null,
      '',
      form.message.trim(),
    ].filter((l) => l !== null).join('\n');
    const subject = `Impact sprint request from ${form.company.trim() || form.name.trim()}`;
    return `mailto:hello@changeview.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const submit = async (e) => {
    e.preventDefault();
    setState('sending');
    try {
      const r = await fetch('/api/sprint-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, changes, source: document.referrer || '' }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState('done');
    } catch {
      setState('error');
    }
  };

  return (
    <SiteShell title="Book an Impact Sprint | ChangeView">
      <main className="page">
        <div className="w" style={{ maxWidth: 1120, margin: '0 auto', padding: '0 24px' }}>
          <div className="prose" style={{ maxWidth: 680, marginBottom: 28 }}>
            <span className="page-hand">see it in 5 days</span>
            <h1>Book your Impact Sprint</h1>
            <p className="lede-sm">
              No integration, no IT review. Send us what you already have and see your team heat map in 5 days.
              Tell us a little about your changes and we&apos;ll come back with a fixed-price proposal.
            </p>
          </div>

          <div className="contact-grid">
            {state === 'done' ? (
              <div className="sprint-form" role="status">
                <h2 style={{ fontSize: 26 }}>Thanks, {form.name.trim().split(' ')[0] || 'we have it'}.</h2>
                <p>Your request is in. We&apos;ll email {form.email.trim()} within 2 business days to book a 30 minute scoping call.</p>
              </div>
            ) : (
              <form className="sprint-form" onSubmit={submit}>
                <div className="two">
                  <label>Name<input type="text" required maxLength={80} value={form.name} onChange={set('name')} autoComplete="name" /></label>
                  <label>Work email<input type="email" required maxLength={160} value={form.email} onChange={set('email')} autoComplete="email" /></label>
                </div>
                <label>Organisation<input type="text" required maxLength={120} value={form.company} onChange={set('company')} autoComplete="organization" /></label>

                <label>
                  What are you changing? <span className="hint">Pick any that apply</span>
                  <div className="seg">
                    {CHANGE_TYPES.map((c) => (
                      <button key={c} type="button" className={changes.includes(c) ? 'on' : ''} aria-pressed={changes.includes(c)} onClick={() => toggle(c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                </label>

                <label>
                  People affected <span className="hint">Optional</span>
                  <select value={form.people} onChange={set('people')}>
                    <option value="">Choose one</option>
                    {PEOPLE.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </label>

                <label>
                  Anything else? <span className="hint">Optional</span>
                  <textarea rows={4} maxLength={2000} value={form.message} onChange={set('message')}
                    placeholder="Go-live dates, which teams are worried, who signs off." />
                </label>

                <label className="hp" aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }}>
                  Website<input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                </label>

                <button type="submit" className="btn btn-red submit" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Sending…' : 'Book my Impact Sprint'}
                </button>
                {state === 'error' ? (
                  <p className="sent">
                    That didn&apos;t send. <a href={mailtoFallback()}>Send it by email instead</a>, or write to{' '}
                    <a href="mailto:hello@changeview.app">hello@changeview.app</a>.
                  </p>
                ) : null}
              </form>
            )}

            <aside>
              <div className="next">
                <h3>What happens next</h3>
                <ol>
                  <li><span className="n">1</span><span><b>We reply within 2 business days</b>to book a 30 minute scoping call.</span></li>
                  <li><span className="n">2</span><span><b>A fixed-price proposal</b>within 48 hours of the call.</span></li>
                  <li><span className="n">3</span><span><b>You send what you have</b>like your org chart, project list and status reports.</span></li>
                  <li><span className="n">4</span><span><b>Your heat map in 5 days</b>with every change and every team on one view.</span></li>
                </ol>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
