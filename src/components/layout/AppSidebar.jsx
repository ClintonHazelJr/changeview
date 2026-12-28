import {
  LayoutDashboard, Grid3X3, Layers, LayoutGrid, ClipboardList,
  CalendarRange, BarChart3, Settings, Users, CheckSquare, Plug, Megaphone, Inbox,
} from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePrograms } from '../../hooks/usePrograms';
import { programColor } from '../../hooks/usePortfolio';

const TOP = [
  { key: 'dashboard', label: 'Portfolio', icon: LayoutDashboard },
  { key: 'heatmap', label: 'Team heat map', icon: Grid3X3 },
];

const WORK = [
  { key: 'program', label: 'Manage programs', icon: Layers },
  { key: 'initiatives', label: 'Initiatives', icon: LayoutGrid },
  { key: 'requirements', label: 'Requirements', icon: ClipboardList },
  { key: 'tasks', label: 'Tasks', icon: CheckSquare, paid: true },
  { key: 'schedule', label: 'Schedule', icon: CalendarRange, paid: true },
  { key: 'comms', label: 'Comms calendar', icon: Megaphone },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
];

function NavItem({ item, active, locked, onClick, tour }) {
  const Icon = item.icon;
  return (
    <button type="button" className={`ni${active ? ' on' : ''}`} onClick={onClick} data-tour={tour}>
      <Icon size={16} style={{ color: active ? '#2f45b5' : '#6b6f80', flexShrink: 0 }} />
      <span className="lbl">{item.label}</span>
      {locked ? <span className="lock">{locked}</span> : null}
    </button>
  );
}

export default function AppSidebar({ section, setSection, programId, onOpenProgram }) {
  const { hasPaidFeatures: paid, trialActive } = useWorkspace();
  const { profile } = useAuth();
  const { programs } = usePrograms();
  const isOwner = profile?.role === 'owner';
  const featuresUnlocked = paid || trialActive;
  const visiblePrograms = [...programs].filter((p) => !p.archived_at).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const items = [
    ...TOP.map((item) => ({ ...item, onClick: () => setSection(item.key) })),
  ];

  return (
    <>
      <aside className="cv-sb">
        <div className="wm"><b>Change</b>View</div>

        {items.map((item) => (
          <NavItem key={item.key} item={item} active={section === item.key} onClick={item.onClick} />
        ))}

        <div className="navh">Programs</div>
        {visiblePrograms.length === 0 ? (
          <button type="button" className="ni" onClick={() => setSection('program')}>
            <span className="d" style={{ background: '#d8cfc2' }} />
            <span className="lbl">Add your first program</span>
          </button>
        ) : visiblePrograms.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            className={`ni${section === 'programView' && programId === p.id ? ' on' : ''}`}
            onClick={() => onOpenProgram(p.id)}
            title={p.name}
          >
            <span className="d" style={{ background: programColor(idx).dot }} />
            <span className="lbl">{p.name}</span>
            {p.status === 'closed' ? <span className="ct" style={{ background: '#eee8df', color: '#6b6f80' }}>Closed</span> : null}
          </button>
        ))}

        <div className="navh">Work</div>
        {WORK.map((item) => (
          <NavItem
            key={item.key}
            item={item}
            active={section === item.key}
            locked={item.paid && !featuresUnlocked ? 'Upgrade' : null}
            onClick={() => setSection(item.key)}
            tour={item.key === 'initiatives' ? 'nav-initiatives' : undefined}
          />
        ))}

        <div className="help">
          <span className="hand">Need a hand?</span>
          A ChangeView change lead can run the people side of your programs with you.
          <br />
          <a className="cv-pill sm" href="/contact?type=program" target="_blank" rel="noopener noreferrer">Talk to us</a>
        </div>

        <div className="foot">
          <NavItem
            item={{ label: 'Users', icon: Users }}
            active={section === 'users'}
            locked={!isOwner ? 'Owner' : null}
            onClick={() => setSection('users')}
          />
          <NavItem item={{ label: 'Integrations', icon: Plug }} active={section === 'integrations'} onClick={() => setSection('integrations')} />
          <NavItem item={{ label: 'Data intake', icon: Inbox }} active={section === 'intake'} onClick={() => setSection('intake')} />
          <NavItem item={{ label: 'Settings', icon: Settings }} active={section === 'settings'} onClick={() => setSection('settings')} tour="nav-settings" />
        </div>
      </aside>

    </>
  );
}

export function MobileNav({ section, setSection }) {
  return (
    <nav className="cv-mnav" aria-label="App sections">
      {[...TOP, ...WORK, { key: 'intake', label: 'Data intake' }, { key: 'settings', label: 'Settings' }].map((item) => (
        <button key={item.key} type="button" className={section === item.key ? 'on' : ''} onClick={() => setSection(item.key)}>
          {item.label}
        </button>
      ))}
    </nav>
  );
}
