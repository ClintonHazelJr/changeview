import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Mark from '../components/landing/Mark';
import { SOFTWARE_PAGES } from '../../shared/softwarePages.js';
import './home.css';
import './software.css';

const LANE_STYLES = [
  { l: 0, w: 58, bg: 'var(--sky)', c: 'var(--navy)' },
  { l: 25, w: 34, bg: '#fbd4cf', c: '#a3271d' },
  { l: 33, w: 25, bg: 'var(--lilac)', c: '#4b3a78' },
  { l: 17, w: 50, bg: 'var(--mint)', c: '#2f6b40' },
  { l: 58, w: 33, bg: 'var(--peach)', c: '#8a4a1f' },
  { l: 8, w: 17, bg: 'var(--butter)', c: '#7a6210' },
];
const SIDE_COLORS = ['var(--blue)', 'var(--navy)', 'var(--red)', '#7180d6', '#9fc79a', '#e8a87c', '#c4a6e0'];
const LOADS = [
  { w: 94, bg: 'var(--red)', warn: true },
  { w: 72, bg: '#f2a08a' },
  { w: 64, bg: '#f2a08a' },
  { w: 38, bg: 'var(--blue)' },
];
const KPI_BG = ['var(--sky)', 'var(--pink)', 'var(--mint)'];

/** Software-only landing page in Spanish or Portuguese. No consulting. */
export default function SoftwarePage({ locale }) {
  const t = SOFTWARE_PAGES[locale];
  const root = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', company: '', size: '', message: '' });
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const prev = document.title;
    const prevLang = document.documentElement.lang;
    document.title = t.title;
    document.documentElement.lang = t.lang;
    const id = 'cv-caveat-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap';
      document.head.appendChild(link);
    }
    return () => { document.title = prev || 'ChangeView'; document.documentElement.lang = prevLang || 'en'; };
  }, [t]);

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
  }, [locale]);

  const submit = (e) => {
    e.preventDefault();
    const f = t.form;
    const body = [
      `${f.name}: ${form.name.trim()}`,
      `${f.email}: ${form.email.trim()}`,
      form.company.trim() ? `${f.company}: ${form.company.trim()}` : null,
      form.size ? `${f.size}: ${form.size}` : null,
      `Page: ${t.path}`,
      '',
      form.message.trim(),
    ].filter((l) => l !== null).join('\n');
    const subject = `${f.subject}${form.company.trim() ? ` · ${form.company.trim()}` : ''}`;
    window.location.href = `mailto:hello@changeview.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  const cards = {
    gantt: (
      <div className="card rv d1">
        <h4>{t.gantt.title} <span>{t.gantt.count}</span></h4>
        {t.gantt.lanes.map(([name, who], i) => (
          <div className="lane" key={name}>
            <b>{name}</b>
            <div className="track">
              <div className="bar" data-l={LANE_STYLES[i].l} data-w={LANE_STYLES[i].w} style={{ background: LANE_STYLES[i].bg, color: LANE_STYLES[i].c }}>{who}</div>
              {i === 0 ? <div className="clash" style={{ left: '24%', width: '28%' }}></div> : null}
            </div>
          </div>
        ))}
        <div className="hand" style={{ color: 'var(--red)', fontSize: '22px', marginTop: '10px' }}>{t.gantt.note}</div>
      </div>
    ),
    loads: (
      <div className="card rv">
        <h4>{t.loads.title} <span>{t.loads.when}</span></h4>
        {t.loads.teams.map(([team, note], i) => (
          <div className="load" key={team}>
            <div className="top"><span>{team}</span>{LOADS[i].warn ? <span className="warn">{note}</span> : <span style={{ fontSize: '12px', color: 'var(--muted)' }}>{note}</span>}</div>
            <div className="tr"><div className="fill" data-w={LOADS[i].w} style={{ background: LOADS[i].bg }}></div></div>
          </div>
        ))}
      </div>
    ),
    ready: (
      <div className="card rv d1">
        <h4>{t.ready.title} <span>{t.ready.count}</span></h4>
        {t.ready.done.map((x) => <div className="ck" key={x}><i className="y">✓</i>{x}</div>)}
        {t.ready.todo.map((x) => <div className="ck" key={x}><i></i>{x}</div>)}
      </div>
    ),
  };

  return (
    <div className="cv-home cv-soft" ref={root} lang={t.lang}>
      <nav>
        <div className="w">
          <Link className="hbrand" to={t.path}>
            <Mark variant="full" style={{ width: 38, height: 30, display: 'block' }} />
            <span><b>Change</b>View</span>
          </Link>
          <div className="hlinks links">
            <span className="langs">
              <Link to="/" hrefLang="en">EN</Link>
              <Link to="/es" hrefLang="es" className={locale === 'es' ? 'on' : undefined}>ES</Link>
              <Link to="/pt" hrefLang="pt-BR" className={locale === 'pt' ? 'on' : undefined}>PT</Link>
            </span>
            <Link className="signin" to="/login">{t.nav.signin}</Link>
            <a className="pill" href="#precio" style={{ padding: '10px 18px', fontSize: 14 }}>{t.nav.cta}</a>
          </div>
        </div>
      </nav>

      <header className="hero">
        <span className="dot" style={{ width: '14px', height: '14px', background: 'var(--red)', left: '22%', top: '40px' }} />
        <span className="dot" style={{ width: '26px', height: '26px', background: '#c9dcc4', left: '14%', top: '150px' }} />
        <span className="dot" style={{ width: '18px', height: '18px', background: 'var(--pink)', right: '20%', top: '140px' }} />
        <div className="hand note2" style={{ color: 'var(--blue)' }}>{t.hero.hand}</div>
        <div className="w">
          <h1 className="rv">{t.hero.h1}</h1>
          <p className="rv d1">{t.hero.p}</p>
          <div className="rv d2" style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <a className="pill" href="#precio">{t.hero.cta} →</a>
            <a className="pill ghost" href="#ver" style={{ padding: '13px 22px', fontSize: '15px' }}>{t.hero.ghost}</a>
          </div>
          <div className="frame rv d2">
            <div className="screen">
              <div className="side">
                <div style={{ fontWeight: '700', fontSize: '13px', margin: '0 0 12px 8px' }}>{t.mock.org}</div>
                {t.mock.items.map((x, i) => <div className={i === 0 ? 'it on' : 'it'} key={x}><i style={{ background: SIDE_COLORS[i] }}></i>{x}</div>)}
              </div>
              <div className="main">
                <h3>{t.mock.hello}</h3>
                <div className="s">{t.mock.sub}</div>
                <div className="kp">
                  {t.mock.kpis.map(([a, b, c], i) => <div key={a} style={{ background: KPI_BG[i] }}><span>{a}</span><b>{b}</b><span>{c}</span></div>)}
                </div>
                <div className="mini-g">
                  {t.gantt.lanes.slice(0, 5).map(([name], i) => (
                    <div className="r" key={name}><span>{name}</span><div className="t"><div className="b" style={{ left: `${LANE_STYLES[i].l}%`, width: `${LANE_STYLES[i].w}%`, background: SIDE_COLORS[i + 1] }}></div></div></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="base"></div>
        </div>
      </header>

      <div className="strip w rv">
        <small>{t.chipsLabel}</small>
        <div className="chips">{t.chips.map((c) => <span key={c}>{c}</span>)}</div>
      </div>

      <div className="w" id="ver">
        {t.rows.map((r, i) => (
          <div className={i % 2 ? 'row flip' : 'row'} key={r.id}>
            <div className={i % 2 ? 'txt rv d1' : 'txt rv'}>
              <h2>{r.h2}</h2>
              <p className="sub">{r.p}</p>
            </div>
            {cards[r.id]}
          </div>
        ))}
      </div>

      <section className="wrong"><div className="w">
        <h2 className="rv">{t.featuresH2}</h2>
        <div className="wlist">
          {t.features.map(([h, p], i) => <div className={`wi rv d${i % 3}`} key={h}><h4>{h}</h4><p>{p}</p></div>)}
        </div>
      </div></section>

      <section className="plat"><div className="w">
        <h2 className="rv">{t.licence.h2}</h2>
        <p className="sub rv d1" style={{ margin: '12px auto 0' }}>{t.licence.sub}</p>
        <div className="ptiers one" style={{ maxWidth: 420, marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="pt pop rv">
            <h3>{t.licence.name}</h3>
            <div className="price" style={{ fontSize: 22 }}>{t.licence.price}</div>
            <p>{t.licence.p}</p>
            <a className="pill" href="#precio">{t.nav.cta}</a>
          </div>
        </div>
      </div></section>

      <section className="soft-faq"><div className="w">
        <h2 className="rv">{t.faqH2}</h2>
        {t.faq.map(([q, a]) => <details className="rv" key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>

      <section className="final rv" id="precio">
        <div className="hand" style={{ fontSize: '26px', color: 'var(--blue)', marginBottom: '10px' }}>{t.form.hand}</div>
        <h2>{t.form.h2}</h2>
        <p>{t.form.p}</p>
        {sent ? (
          <p className="soft-sent">{t.form.sent}</p>
        ) : (
          <form className="soft-form" onSubmit={submit}>
            <label>{t.form.name}<input type="text" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label>{t.form.email}<input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
            <label>{t.form.company}<input type="text" value={form.company} onChange={set('company')} autoComplete="organization" /></label>
            <label>{t.form.size}
              <select value={form.size} onChange={set('size')}>
                <option value="">-</option>
                {t.form.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="full">{t.form.message}<textarea rows={3} value={form.message} onChange={set('message')} /></label>
            <button type="submit" className="pill full">{t.form.submit}</button>
          </form>
        )}
      </section>

      <div className="sitefoot">
        <div className="w">
          <div>© ChangeView · Blackhand Technologies</div>
          <div className="cols">
            <Link to="/">{t.footer.english}</Link>
            <Link to="/privacy">{t.footer.privacy}</Link>
            <Link to="/terms">{t.footer.terms}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
