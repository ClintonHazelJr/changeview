import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hasAuthRedirectParams } from '../lib/authUrls';
import { SiteNav, SiteFooter } from '../components/landing/SiteChrome';
import { HOME_READING } from '../../shared/homeReading.js';
import './home.css';
import { savedLang, browserLangPage } from '../components/landing/LangPicker';

const SPRINT = '/sprint';


const PAGE_TITLE = 'Change Management Services and Software | ChangeView';

/* Survey figures. Source and sample are shown under the section. Change a number only with the report open. */
const NUMBERS_SOURCE = 'https://www.deloitte.com/us/en/insights/topics/business-strategy-growth/change-management-roi.html';
const NUMBERS = [
  { n: 83, color: 'var(--blue)', says: 'run several big changes at the same time', fix: 'Your heat map shows every change, and where they collide.' },
  { n: 84, color: 'var(--red)', says: 'say people do the change work on top of their normal job', fix: 'You see which teams carry the most, so you can share it out.' },
  { n: 54, color: '#7180d6', says: 'say nobody can pause a change when people are at their limit', fix: 'Leaders get the facts on load and readiness, so they can make the call.' },
];

/* Example heat map in the hero: team, bar width, label, colour, overloaded. */
const LOADS = [
  ['Finance', 94, 'Overloaded · 4 changes', 'var(--red)', true],
  ['Operations', 72, '3 changes', '#f2a08a', false],
  ['Sales', 64, '3 changes', '#f2a08a', false],
  ['Leadership', 38, '2 changes', 'var(--blue)', false],
];

export default function LandingPage() {
  const navigate = useNavigate();
  const root = useRef(null);
  const accountDeleted = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('account') === 'deleted';

  useEffect(() => {
    if (!hasAuthRedirectParams()) return;
    navigate(`/auth/callback${window.location.search}${window.location.hash}`, { replace: true });
  }, [navigate]);

  // First visit with a Spanish or Portuguese browser: show that page instead,
  // unless the visitor already picked a language.
  useEffect(() => {
    if (hasAuthRedirectParams() || window.location.search || savedLang()) return;
    const page = browserLangPage();
    if (page) navigate(page, { replace: true });
  }, [navigate]);

  useEffect(() => {
    const prev = document.title;
    document.title = PAGE_TITLE;
    const id = 'cv-caveat-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap';
      document.head.appendChild(link);
    }
    return () => { document.title = prev || 'ChangeView'; };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const reveal = (node) => {
      node.classList.add('in');
      node.querySelectorAll('.bar').forEach((b, i) => {
        b.style.left = `${b.dataset.l}%`;
        setTimeout(() => { b.style.width = `${b.dataset.w}%`; }, 300 + i * 130);
      });
      node.querySelectorAll('.fill').forEach((f, i) => {
        setTimeout(() => { f.style.width = `${f.dataset.w}%`; }, 300 + i * 160);
      });
      node.querySelectorAll('[data-count]').forEach((c) => {
        const to = Number(c.dataset.count);
        const start = performance.now();
        const tick = (t) => {
          const k = Math.min(1, Math.max(0, (t - start) / 1200));
          c.textContent = `${Math.round(to * (1 - (1 - k) ** 3))}%`;
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    };
    const nodes = el.querySelectorAll('.rv');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach(reveal);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        reveal(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15 });
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);


  return (
    <div className="cv-home" ref={root}>
      {accountDeleted ? (
        <div className="notice">Your account has been deleted. Billing is cancelled and all data was removed.</div>
      ) : null}

      <SiteNav />

      <header className="hero">
        <span className="dot" style={{width:'14px',height:'14px',background:'var(--red)',left:'22%',top:'40px'}} />
        <span className="dot" style={{width:'26px',height:'26px',background:'#c9dcc4',left:'14%',top:'150px'}} />
        <span className="dot" style={{width:'18px',height:'18px',background:'var(--pink)',right:'20%',top:'140px'}} />
        <svg className="doodle float" style={{left:'10%',top:'30px'}} width="70" height="60" viewBox="0 0 70 60" fill="none" stroke="#1a2240" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 30 L64 6 L44 54 L32 36 Z"/><path d="M32 36 L64 6"/></svg>
        <div className="hand note1">Six changes.<br />Zero burnout.</div>

        <div className="w">
          <h1 className="rv">So much is changing. Are your people ready?</h1>
          <p className="rv d1">New systems, restructures, moves and AI, all landing on the same people. An Impact Sprint shows who's ready and who's overloaded. No integration, no IT review. Send us what you already have and see your team heat map in 5 days.</p>
          <div className="rv d2">
            <Link className="pill big" to={SPRINT}>Book an Impact Sprint →</Link>
            <div className="cta-note">Fixed fee · 1 to 4 weeks · We reply within 2 business days</div>
          </div>

          <div className="card rv d2 hero-map" aria-label="Example team heat map">
            <h4>Your team heat map · example <span>Day 5</span></h4>
            {LOADS.map(([team, w, label, color, warn]) => (
              <div className="load" key={team}>
                <div className="top"><span>{team}</span><span className={warn ? 'warn' : 'lmuted'}>{label}</span></div>
                <div className="tr"><div className="fill" data-w={w} style={{ background: color }}></div></div>
              </div>
            ))}
            <div className="hand" style={{color:'var(--red)',fontSize:'22px',marginTop:'6px'}}>↑ 4 changes hit Finance in April</div>
          </div>
        </div>
      </header>

      <section className="nums" id="numbers"><div className="w">
        <h2 className="rv">You're not the only one running too much at once</h2>
        <p className="sub rv d1">1,000 leaders of big change programs were asked how it's going. Here's what they said, and what we do about it.</p>
        <div className="nhead" aria-hidden="true"><span>What leaders say</span><span className="hand">What the sprint does</span></div>
        <ul className="nlist">
          {NUMBERS.map(({ n, color, says, fix }) => (
            <li className="nrow rv" key={n}>
              <div className="nsay">
                <b data-count={n}>0%</b>
                <div><p>{says}</p><div className="ntr"><div className="fill" data-w={n} style={{ background: color }}></div></div></div>
              </div>
              <p className="nfix">{fix}</p>
            </li>
          ))}
        </ul>
        <div className="nend rv">
          <Link className="pill" to={SPRINT}>Book an Impact Sprint →</Link>
          <p>Source: <a href={NUMBERS_SOURCE} target="_blank" rel="noopener noreferrer">Deloitte and Workplace Intelligence, 2026 Change Management Study</a>. 1,000 change leaders in the US, UK, Australia and Canada. ChangeView isn't connected with Deloitte.</p>
        </div>
      </div></section>

      <section className="how" id="how"><div className="w">
        <h2 className="rv">How an Impact Sprint works</h2>
        <p className="sub rv d1" style={{margin:'12px auto 0'}}>One fixed fee. Your whole team gets the ChangeView platform while it runs.</p>
        <div className="steps">
          <div className="step rv"><div className="ic">📂</div><h4>You send what you have</h4><p>Org chart, project list, status reports. We never touch your systems.</p></div>
          <div className="step rv d1"><div className="ic">🗺️</div><h4>Heat map in 5 days</h4><p>Every change, every team and who is carrying too much, on one view.</p></div>
          <div className="step rv d2"><div className="ic">👂</div><h4>We talk to your people</h4><p>The leaders driving each change and the teams living it.</p></div>
          <div className="step rv d3"><div className="ic">🧭</div><h4>You get a clear plan</h4><p>What to move, what to share out and what's next. You keep the reports.</p></div>
        </div>
        <figure className="appshot rv">
          <img src="/assets/app-dashboard.webp" width="1060" height="530" loading="lazy" alt="The ChangeView dashboard: programs in planning and delivery, high severity impacts and recently updated initiatives" />
          <figcaption>The ChangeView platform your team uses during the sprint, and keeps on a licence if you want.</figcaption>
        </figure>
      </div></section>

      <div className="w">
        <div className="row">
          <div className="txt rv">
            <h2>A real person, inside your business</h2>
            <p className="sub">Your change lead runs the sessions, writes the comms and talks to the people who are worried. Software can't do that part.</p>
            <Link className="pill" to={SPRINT}>Book an Impact Sprint →</Link>
          </div>
          <div className="rv d1" style={{position:'relative'}}>
            <div className="photo"></div>
            <div className="tagnote float" style={{left:'-14px',bottom:'26px'}}><b>Stakeholder session</b>Finance team · week 1</div>
            <div className="tagnote float2" style={{right:'-10px',top:'22px',background:'var(--mint)'}}><b>Heat map ready</b>day 5</div>
          </div>
        </div>
      </div>

      <section className="svc" id="options"><div className="w">
        <h2 className="rv">Three ways to work with us</h2>
        <p className="sub rv d1" style={{margin:'12px auto 0'}}>We recommend starting with a sprint.</p>
        <div className="tiers">
          <div className="tier rv" style={{background:'var(--card)'}}>
            <h3>System only</h3><div className="term">The ChangeView platform</div>
            <p>For change teams who want to run it themselves.</p>
            <ul><li>Every change on one timeline</li><li>Change load by team</li><li>Impact and readiness tracking</li><li>Status reports to PDF</li></ul>
            <div className="tprice">Contact us for pricing</div>
            <Link className="pill ghost" to="/contact?type=platform">Ask about a licence</Link>
          </div>
          <div className="tier pop rv d1" style={{background:'var(--sky)'}}>
            <span className="badge">Recommended</span>
            <h3>Impact Sprint</h3><div className="term">1 to 4 weeks · fixed fee</div>
            <p>No integration, no IT review. Send us what you already have and see your team heat map in 5 days.</p>
            <ul><li>Data intake from your org chart, project list and status reports</li><li>Stakeholder map</li><li>Impact assessment</li><li>Team heat map</li><li>A clear plan for what's next</li></ul>
            <Link className="pill" to={SPRINT}>Book an Impact Sprint →</Link>
          </div>
          <div className="tier rv d2" style={{background:'var(--card)'}}>
            <h3>Ongoing change consultant</h3><div className="term">Monthly · per program</div>
            <p>A change lead runs the people side of your changes, from kick-off to go-live and beyond.</p>
            <ul><li>Dedicated change lead</li><li>Comms and training</li><li>Resistance management</li><li>Fortnightly status reports</li></ul>
            <div className="tprice">Contact us for pricing</div>
            <Link className="pill ghost" to="/contact?type=program">Talk to us</Link>
          </div>
        </div>
      </div></section>

      <section className="fit" id="who-its-for"><div className="w fitrow">
        <div className="fitph rv" role="img" aria-label="A team working together"></div>
        <div className="nf yes rv d1">
          <h2>Right for you if</h2>
          <ul>
            <li><b>You're running several changes at once</b> and worried about overload and fatigue.</li>
            <li><b>Someone on your side owns change</b> and can make calls with us.</li>
            <li><b>You want no lock-in.</b> Keep the PDF reports, and keep using ChangeView on a licence only if you want to.</li>
          </ul>
        </div>
      </div></section>

      <section className="reading" id="change-management" aria-labelledby="reading-h"><div className="w rg">
        <h2 id="reading-h" className="rv">{HOME_READING.heading}</h2>
        <div className="rtx">
          {HOME_READING.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </div></section>

      <section className="final rv" id="talk">
        <span className="dot" style={{width:'22px',height:'22px',background:'var(--red)',left:'8%',top:'30px'}} />
        <span className="dot" style={{width:'34px',height:'34px',background:'#c9dcc4',right:'9%',bottom:'40px'}} />
        <span className="dot" style={{width:'16px',height:'16px',background:'var(--pink)',right:'18%',top:'40px'}} />
        <div className="hand" style={{fontSize:'26px',color:'var(--blue)',marginBottom:'10px'}}>ready when you are</div>
        <h2>How many changes are landing on your people this year?</h2>
        <p>If you can't answer that in one look, a sprint can. Tell us what you're changing and see where it collides in 5 days. We'll come back with a fixed-price proposal, not a sales pitch.</p>
        <Link className="pill big" to={SPRINT}>Book an Impact Sprint →</Link>
      </section>

      <SiteFooter />
      <div className="w" style={{ fontSize: 11, color: 'var(--muted)', paddingBottom: 30 }}>Photos: Unsplash (wocintechchat)</div>
    </div>
  );
}
