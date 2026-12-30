import { Link, useLocation } from 'react-router-dom';
import Mark from './Mark';
import { OPEN_NOTICE } from './VisitorNotice';
import LangPicker from './LangPicker';
import { crossLinks } from '../../../shared/crossLinks.js';

/** Shared nav and footer for the home page and every marketing page. */
export function SiteNav() {
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const section = (hash) => (onHome ? hash : `/${hash}`);
  const on = (path) => (pathname === path || pathname.startsWith(`${path}/`) ? 'on' : undefined);
  return (
    <nav>
      <div className="w">
        <Link className="hbrand" to="/">
          <Mark variant="full" style={{ width: 38, height: 30, display: 'block' }} />
          <span><b>Change</b>View</span>
        </Link>
        <div className="hlinks links">
          <a href={section('#how')}>How it works</a>
          <Link className={on('/blog')} to="/blog">Resources</Link>
          {onHome && <LangPicker current="en" />}
          <Link className="signin" to="/login">Sign in</Link>
          <Link className="pill" to="/sprint" style={{ padding: '10px 18px', fontSize: 14 }}>Book a sprint</Link>
        </div>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <div className="sitefoot">
      <div className="w">
        <div>© ChangeView · a Blackhand Technologies product</div>
        <div className="cols">
          <Link to="/about">About</Link>
          <Link to="/blog">Resources</Link>
          <Link to="/guide">Guide</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/contact?type=partner">Partners</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <button type="button" className="footbtn" onClick={() => window.dispatchEvent(new Event(OPEN_NOTICE))}>Visitor tracking</button>
        </div>
      </div>
      <CrossLinks />
    </div>
  );
}

/** Small row linking to Clinton's other sites. */
export function CrossLinks({ lang = 'en' }) {
  const { lead, items } = crossLinks(lang);
  return (
    <div className="w xlinks" style={{ display: 'block', marginTop: 10, lineHeight: 1.7 }}>
      {lead}{' '}
      {items.map((i, n) => (
        <span key={i.name}>
          {n > 0 && ' · '}
          <a href={i.href} style={{ textDecoration: 'underline' }}>{i.name}</a> ({i.desc})
        </span>
      ))}
    </div>
  );
}
