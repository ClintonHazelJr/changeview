import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getChoice, isPublicPage, saveChoice, syncTracking } from '../../lib/visitorTracking';
import './visitorNotice.css';

export const OPEN_NOTICE = 'cv-open-visitor-notice';

/** Small notice on the public pages: names the tracker and lets people say no. */
export default function VisitorNotice() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    syncTracking(pathname);
  }, [pathname]);

  useEffect(() => {
    if (getChoice() === null) setOpen(true);
    const show = () => setOpen(true);
    window.addEventListener(OPEN_NOTICE, show);
    return () => window.removeEventListener(OPEN_NOTICE, show);
  }, []);

  if (!open || !isPublicPage(pathname)) return null;

  const choose = (choice) => {
    setOpen(false);
    saveChoice(choice);
  };

  return (
    <section className="cv-vn" aria-label="Visitor tracking">
      <p>
        We use Apollo to see which companies visit this site, so we can follow up about our services. It can store a
        cookie. <Link to="/privacy">Read more</Link>
      </p>
      <div>
        <button type="button" onClick={() => choose('no')}>No thanks</button>
        <button type="button" onClick={() => choose('yes')}>That&apos;s fine</button>
      </div>
    </section>
  );
}
