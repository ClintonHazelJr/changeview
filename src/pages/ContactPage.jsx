import { useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import SiteShell from '../components/landing/SiteShell';

const HELP_TYPES = [
  ['sprint', 'Impact sprint'],
  ['program', 'Program delivery'],
  ['portfolio', 'Portfolio'],
  ['partner', 'Become a delivery partner'],
  ['platform', 'Platform question'],
];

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
const BUDGETS = ['Not sure yet', 'Under $10k', '$10k to $25k', '$25k to $50k', '$50k plus'];

export default function ContactPage() {
  const [params] = useSearchParams();
  const initialType = HELP_TYPES.some(([k]) => k === params.get('type')) ? params.get('type') : 'sprint';
  const [type, setType] = useState(initialType);
  const [changes, setChanges] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', company: '', role: '', people: '', teams: '', dates: '', budget: '', message: '',
  });
  const [sent, setSent] = useState(false);
  const isPartner = type === 'partner';
  const isPlatform = type === 'platform';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleChange = (c) => setChanges((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]));
  const typeLabel = useMemo(() => HELP_TYPES.find(([k]) => k === type)?.[1] || 'Enquiry', [type]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const lines = [
      `Request: ${typeLabel}`,
      `Name: ${form.name.trim()}`,
      `Email: ${form.email.trim()}`,
      form.company.trim() ? `Company: ${form.company.trim()}` : null,
      form.role.trim() ? `Role: ${form.role.trim()}` : null,
    ];
    if (!isPartner && !isPlatform) {
      lines.push(
        changes.length ? `Changes running: ${changes.join(', ')}` : null,
        form.people ? `People affected: ${form.people}` : null,
        form.teams.trim() ? `Teams most affected: ${form.teams.trim()}` : null,
        form.dates.trim() ? `Key dates: ${form.dates.trim()}` : null,
        form.budget ? `Budget range: ${form.budget}` : null,
      );
    }
    lines.push('', form.message.trim());
    const body = lines.filter((l) => l !== null).join('\n');
    const subject = `${typeLabel} request${form.company.trim() ? ` from ${form.company.trim()}` : ''}`;
    window.location.href = `mailto:hello@changeview.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  // Sprint requests have their own sign-up page that saves the request.
  if (params.get('type') === 'sprint') return <Navigate to="/sprint" replace />;

  return (
    <SiteShell title="Book an Impact Sprint | ChangeView">
      <main className="page">
        <div className="w" style={{ maxWidth: 1120, margin: '0 auto', padding: '0 24px' }}>
          <div className="prose" style={{ maxWidth: 680, marginBottom: 28 }}>
            <span className="page-hand">let&apos;s get it done</span>
            <h1>{isPartner ? 'Deliver change with us' : 'Tell us what you’re changing'}</h1>
            <p className="lede-sm">
              {isPartner
                ? 'Experienced change managers deliver ChangeView programs on our platform. Tell us about your experience and we’ll be in touch.'
                : 'A few details help us shape the right sprint. We’ll come back with a fixed-price proposal, not a sales pitch.'}
            </p>
          </div>

          <div className="contact-grid">
            <form className="sprint-form" onSubmit={handleSubmit}>
              <label>
                What do you need?
                <div className="seg" role="group" aria-label="Type of request">
                  {HELP_TYPES.map(([k, label]) => (
                    <button key={k} type="button" className={type === k ? 'on' : ''} aria-pressed={type === k} onClick={() => setType(k)}>
                      {label}
                    </button>
                  ))}
                </div>
              </label>

              <div className="two">
                <label>Name<input type="text" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
                <label>Work email<input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
              </div>
              <div className="two">
                <label>{isPartner ? 'Your business (if any)' : 'Organisation'}<input type="text" value={form.company} onChange={set('company')} autoComplete="organization" /></label>
                <label>{isPartner ? 'Years in change management' : 'Your role'}<input type="text" value={form.role} onChange={set('role')} autoComplete="organization-title" /></label>
              </div>

              {!isPartner && !isPlatform ? (
                <>
                  <label>
                    Which changes are you running? <span className="hint">Pick all that apply</span>
                    <div className="seg">
                      {CHANGE_TYPES.map((c) => (
                        <button key={c} type="button" className={changes.includes(c) ? 'on' : ''} aria-pressed={changes.includes(c)} onClick={() => toggleChange(c)}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </label>
                  <div className="two">
                    <label>
                      People affected
                      <select value={form.people} onChange={set('people')}>
                        <option value="">Choose one</option>
                        {PEOPLE.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </label>
                    <label>
                      Budget range <span className="hint">Optional</span>
                      <select value={form.budget} onChange={set('budget')}>
                        {BUDGETS.map((b) => <option key={b} value={b === 'Not sure yet' ? '' : b}>{b}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="two">
                    <label>Teams most affected<input type="text" value={form.teams} onChange={set('teams')} placeholder="Finance, Operations" /></label>
                    <label>Key dates<input type="text" value={form.dates} onChange={set('dates')} placeholder="Go-live in June" /></label>
                  </div>
                </>
              ) : null}

              <label>
                {isPartner ? 'Tell us about the work you’ve done' : 'Anything else we should know?'}
                <textarea rows={5} required value={form.message} onChange={set('message')}
                  placeholder={isPartner ? 'Programs you’ve led, industries, and how much time you have.' : 'What’s worrying you, who signs off, and what done looks like.'} />
              </label>

              <button type="submit" className="btn btn-red submit">
                {isPartner ? 'Send my details' : 'Send my request'}
              </button>
              {sent ? (
                <p className="sent">
                  Your email app should open with everything filled in. Just press send. If it didn&apos;t open, email{' '}
                  <a href="mailto:hello@changeview.app">hello@changeview.app</a>.
                </p>
              ) : null}
            </form>

            <aside>
              <div className="next">
                <h3>What happens next</h3>
                <ol>
                  <li><span className="n">1</span><span><b>We reply within 2 business days</b>to book a 30 minute scoping call.</span></li>
                  <li><span className="n">2</span><span><b>A short call</b>about your changes, your people and your dates.</span></li>
                  <li><span className="n">3</span><span><b>A fixed-price proposal</b>within 48 hours of the call.</span></li>
                  <li><span className="n">4</span><span><b>Your sprint starts</b>with every change mapped on the platform in the first two weeks.</span></li>
                </ol>
              </div>
              <div className="aside-card">
                Prefer email? Write to <a href="mailto:hello@changeview.app">hello@changeview.app</a>.
                <br />
                Already a customer? Use Help inside the app or email <a href="mailto:support@changeview.app">support@changeview.app</a>.
              </div>
            </aside>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
