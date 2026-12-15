import { useCallback, useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { C, BODY, PLAN_LABELS } from '../lib/constants';
import { useAuth } from '../contexts/AuthContext';
import { WorkspaceProvider, useWorkspace } from '../contexts/WorkspaceContext';
import TopNav from '../components/layout/TopNav';
import AppSidebar, { MobileNav } from '../components/layout/AppSidebar';
import SystemAdmin from '../components/admin/SystemAdmin';
import InitiativesPanel from '../components/initiatives/InitiativesPanel';
import Portfolio from '../components/dashboard/Portfolio';
import HeatMapPage from '../components/dashboard/HeatMapPage';
import ProgramView from '../components/programs/ProgramView';
import './app.css';
import ProgramsPanel from '../components/programs/ProgramsPanel';
import RequirementsPanel from '../components/requirements/RequirementsPanel';
import SchedulePanel from '../components/schedule/SchedulePanel';
import ReportsPanel from '../components/reports/ReportsPanel';
import ProfilePanel from '../components/profile/ProfilePanel';
import UsersPanel from '../components/users/UsersPanel';
import TasksPanel from '../components/tasks/TasksPanel';
import UpgradePrompt from '../components/ui/UpgradePrompt';
import BillingGate from '../components/ui/BillingGate';

function AppShell() {
  const { profile, session } = useAuth();
  const {
    hasPaidFeatures: paid,
    trialActive,
    pastDue,
    needsCheckout: checkoutNeeded,
    reload,
  } = useWorkspace();
  const isOwner = profile?.role === 'owner';
  // Trial must unlock Schedule/Tasks/Users even on Single Project tier.
  const featuresUnlocked = paid || trialActive;
  const [params, setParams] = useSearchParams();
  const [checkoutMsg, setCheckoutMsg] = useState('');

  const [section, setSection] = useState('dashboard');
  const [initiativeFocusId, setInitiativeFocusId] = useState(null);
  const [adminTabFocus, setAdminTabFocus] = useState(null);
  const [programId, setProgramId] = useState(null);

  useEffect(() => {
    const id = 'cv-caveat-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    const checkout = params.get('checkout');
    if (checkout === 'cancelled') {
      setCheckoutMsg('Checkout cancelled — add a card to start your trial.');
      params.delete('checkout');
      setParams(params, { replace: true });
      return undefined;
    }

    const sessionId = params.get('session_id');
    if (checkout !== 'success' || !sessionId || !session?.access_token) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/complete-checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ sessionId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not activate plan');
        if (!cancelled) {
          setCheckoutMsg(
            data.status === 'trialing'
              ? 'Trial started — you will not be charged until it ends.'
              : 'Subscription activated. Welcome back.',
          );
          await reload();
        }
      } catch (err) {
        if (!cancelled) setCheckoutMsg(err.message);
      } finally {
        if (!cancelled) {
          params.delete('checkout');
          params.delete('session_id');
          setParams(params, { replace: true });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [params, setParams, session?.access_token, reload]);

  const openInitiative = (id) => {
    setInitiativeFocusId(id);
    setSection('initiatives');
  };

  const openProgram = (id) => {
    setProgramId(id);
    setSection('programView');
  };

  const handleNavigate = useCallback((target) => {
    if (!target?.section) return;
    setSection(target.section);
    if (target.programId) setProgramId(target.programId);
    if (target.initiativeId) setInitiativeFocusId(target.initiativeId);
    if (target.adminTab) setAdminTabFocus(target.adminTab);
    else if (target.section !== 'settings') setAdminTabFocus(null);
  }, []);

  let body = null;
  if (section === 'dashboard') body = <Portfolio onNavigate={handleNavigate} onOpenProgram={openProgram} />;
  else if (section === 'heatmap') body = <HeatMapPage onNavigate={handleNavigate} onOpenProgram={openProgram} />;
  else if (section === 'programView') {
    body = <ProgramView programId={programId} onNavigate={handleNavigate} onOpenInitiative={openInitiative} />;
  }
  else if (section === 'program') body = <ProgramsPanel />;
  else if (section === 'initiatives') {
    body = (
      <InitiativesPanel
        initialSelectedId={initiativeFocusId}
        onSelectedConsumed={() => setInitiativeFocusId(null)}
      />
    );
  } else if (section === 'requirements') body = <RequirementsPanel />;
  else if (section === 'tasks') {
    body = featuresUnlocked
      ? <TasksPanel />
      : <UpgradePrompt feature="Tasks" />;
  } else if (section === 'schedule') {
    body = featuresUnlocked
      ? <SchedulePanel />
      : <UpgradePrompt feature="Schedule" />;
  } else if (section === 'reports') {
    body = <ReportsPanel />;
  } else if (section === 'users') {
    if (!featuresUnlocked) {
      body = (
        <UpgradePrompt
          feature="Users"
          title="Multi-user access requires a paid plan"
          body={(
            <>
              {PLAN_LABELS.tier_1} is single-user. Upgrade to {PLAN_LABELS.small} or {PLAN_LABELS.tier_2} to invite
              colleagues and assign them to workspaces.
            </>
          )}
        />
      );
    } else if (!isOwner) {
      body = (
        <UpgradePrompt
          title="Owners only"
          body="Only the account owner can manage users and invitations on this account."
        />
      );
    } else {
      body = <UsersPanel />;
    }
  } else if (section === 'profile') body = <ProfilePanel />;
  else if (section === 'settings') {
    body = (
      <SystemAdmin
        initialTab={adminTabFocus}
        onInitialTabConsumed={() => setAdminTabFocus(null)}
      />
    );
  }

  const showIncompleteGate = isOwner && checkoutNeeded && !pastDue;
  const showPastDueGate = isOwner && pastDue;

  return (
    <div className="cv-app min-h-screen w-full flex" style={{ ...BODY, background: C.bg }}>
      {showIncompleteGate && <BillingGate mode="incomplete" />}
      {showPastDueGate && <BillingGate mode="past_due" />}
      <AppSidebar section={section} setSection={setSection} programId={programId} onOpenProgram={openProgram} />
      <div className="flex-1 min-w-0 flex flex-col" style={{ height: '100vh' }}>
        <TopNav onNavigate={handleNavigate} />
        <MobileNav section={section} setSection={setSection} />
        {checkoutMsg && (
          <div
            className="mx-8 mb-2 px-4 py-2.5 text-xs font-semibold text-center rounded-xl"
            style={{ background: C.mint, color: C.ink }}
          >
            {checkoutMsg}
            <button type="button" className="ml-3 underline" onClick={() => setCheckoutMsg('')}>Dismiss</button>
          </div>
        )}
        <main className="flex-1 min-h-0 flex flex-col overflow-y-auto">
          {body}
        </main>
      </div>
    </div>
  );
}

function tintSafe(hex) {
  return `${hex}22`;
}

export default function AppPage() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: C.bg }}>
        <div className="text-sm" style={{ color: C.sub }}>Loading...</div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  return (
    <WorkspaceProvider>
      <AppShell />
    </WorkspaceProvider>
  );
}
