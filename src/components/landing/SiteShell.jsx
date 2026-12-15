import { useEffect } from 'react';
import { SiteNav, SiteFooter } from './SiteChrome';
import '../../pages/landing.css';
import '../../pages/home.css';
import '../../pages/site.css';

/**
 * Shared marketing chrome for About, Contact, Blog, Guide, Privacy and Terms.
 * Uses the same nav and footer as the home page.
 */
export default function SiteShell({ title, children, notice }) {
  useEffect(() => {
    const id = 'cv-caveat-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap';
      document.head.appendChild(link);
    }
    const prev = document.title;
    if (title) document.title = title;
    return () => {
      document.title = prev || 'ChangeView';
    };
  }, [title]);

  return (
    <div className="cv-landing cv-site">
      {notice}
      <div className="cv-home cv-chrome">
        <SiteNav />
      </div>
      {children}
      <div className="cv-home cv-chrome">
        <SiteFooter />
      </div>
    </div>
  );
}
