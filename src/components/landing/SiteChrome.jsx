import { Link, useLocation } from 'react-router-dom';
import Mark from './Mark';
import { OPEN_NOTICE } from './VisitorNotice';
import LangPicker from './LangPicker';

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
          <a href={section('#see')}>How we help</a>
          <a href={section('#services')}>Services</a>
          <a href={section('#partners')}>Partners</a>
          <Link className={on('/blog')} to="/blog">Resources</Link>
          {onHome && <LangPicker current="en" />}
          <Link className="signin" to="/login">Sign in</Link>
          <Link className="pill" to="/contact?type=sprint" style={{ padding: '10px 18px', fontSize: 14 }}>Talk to us</Link>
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
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <button type="button" className="footbtn" onClick={() => window.dispatchEvent(new Event(OPEN_NOTICE))}>Visitor tracking</button>
        </div>
      </div>
    </div>
  );
}
