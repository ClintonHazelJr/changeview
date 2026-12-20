import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase, ChevronDown, Check, Plus, Pencil, CircleHelp,
} from 'lucide-react';
import { C, HEAD, BODY, tint, initials, PLAN_LABELS } from '../../lib/constants';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import Modal from '../ui/Modal';
import { FormWorkspace } from '../forms/AdminForms';
import GlobalSearch from './GlobalSearch';

export default function TopNav({ onNavigate }) {
  const { profile } = useAuth();
  const {
    workspaces, activeWorkspace, activeWorkspaceId, planTier,
    trialActive, trialDaysLeft, hasPaidFeatures,
    switchWorkspace, createWorkspace, renameWorkspace,
  } = useWorkspace();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState('');
  const isOwner = profile?.role === 'owner';
  const trialUrgent = trialActive && trialDaysLeft <= 2;
  const selectedPlanLabel = PLAN_LABELS[planTier] || planTier || 'your plan';

  const trialBannerText = (() => {
    if (!trialActive) return '';
    if (trialDaysLeft === 0) {
      return `Trial ends today — your card will be charged for ${selectedPlanLabel} automatically.`;
    }
    if (trialDaysLeft === 1) {
      return `Trial ends tomorrow — your card will be charged for ${selectedPlanLabel} automatically.`;
    }
    if (trialUrgent) {
      return `Trial: ${trialDaysLeft} days left — you're on full Enterprise access. ${selectedPlanLabel} billing starts when the trial ends (card already on file).`;
    }
    return `Trial: ${trialDaysLeft} days left — you're experiencing full Enterprise access (unlimited Workspaces, Schedule, Tasks, Reports). Your selected ${selectedPlanLabel} plan applies when the trial ends.`;
  })();

  const handleCreateWorkspace = async (name) => {
    await createWorkspace(name);
    setModal(null);
  };

  const startRename = (w, e) => {
    e.stopPropagation();
    setRenamingId(w.id);
    setRenameValue(w.name);
    setRenameError('');
  };

  const commitRename = async () => {
    if (!renamingId) return;
    const current = workspaces.find((w) => w.id === renamingId);
    const next = renameValue.trim();
    if (!next || next === current?.name) {
      setRenamingId(null);
      setRenameError('');
      return;
    }
    try {
      await renameWorkspace(renamingId, next);
      setRenamingId(null);
      setRenameError('');
    } catch (err) {
      setRenameError(err.message);
    }
  };

  return (
    <>
      {trialActive && (
        <div
          className="px-6 py-2.5 text-xs font-semibold text-center shrink-0"
          style={{
            ...BODY,
            background: trialUrgent ? C.butter : C.sky,
            color: trialUrgent ? C.ink : C.navy,
          }}
        >
          <span className="inline-block max-w-4xl leading-relaxed">
            {trialBannerText}
          </span>
        </div>
      )}
      <div className="cv-top" style={BODY}>
        <div className="relative shrink-0" data-tour="workspace-picker">
          <button
            type="button"
            onClick={() => { setPickerOpen(!pickerOpen); setRenamingId(null); }}
            className="ws"
            title="Switch workspace"
          >
            <i>{initials(activeWorkspace?.name || 'W').slice(0, 1)}</i>
            <span className="truncate" style={{ maxWidth: 220 }}>{activeWorkspace?.name || 'Workspace'}</span>
            <ChevronDown size={14} className={pickerOpen ? 'rotate-180 transition-transform' : 'transition-transform'} style={{ color: C.sub }} />
          </button>
          {pickerOpen && (
            <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 border" style={{ borderColor: C.border }}>
              <div className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide border-b" style={{ color: C.sub, borderColor: C.border }}>
                Your Workspaces
              </div>
              {workspaces.map((w) => (
                <div key={w.id} className="flex items-center gap-1 px-2 py-1 hover:bg-gray-50">
                  {renamingId === w.id ? (
                    <input
                      autoFocus
                      className="flex-1 text-sm px-2 py-1.5 rounded-lg outline-none border"
                      style={{ borderColor: C.border, color: C.ink }}
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename();
                        }
                        if (e.key === 'Escape') {
                          setRenamingId(null);
                          setRenameError('');
                        }
                      }}
                      onBlur={commitRename}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => { switchWorkspace(w.id); setPickerOpen(false); }}
                      className="flex-1 flex items-center justify-between px-2 py-1.5 text-sm text-left min-w-0"
                    >
                      <span className="truncate" style={{ color: w.id === activeWorkspaceId ? C.ink : C.sub, fontWeight: w.id === activeWorkspaceId ? 700 : 500 }}>
                        {w.name}
                      </span>
                      {w.id === activeWorkspaceId && <Check size={14} className="shrink-0 ml-2" style={{ color: C.teal }} />}
                    </button>
                  )}
                  {isOwner && renamingId !== w.id && (
                    <button
                      type="button"
                      title="Rename workspace"
                      aria-label={`Rename ${w.name}`}
                      className="p-1.5 rounded-lg shrink-0"
                      style={{ color: C.sub }}
                      onClick={(e) => startRename(w, e)}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                </div>
              ))}
              {renameError && (
                <div className="px-4 py-2 text-[11px]" style={{ color: C.coral }}>{renameError}</div>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => { setModal('newWorkspace'); setPickerOpen(false); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm border-t font-semibold"
                  style={{ color: C.purple, borderColor: C.border }}
                >
                  <Plus size={14} /> New workspace
                </button>
              )}
              {planTier === 'solo' && !hasPaidFeatures && (
                <div className="px-4 py-2 text-[11px] border-t" style={{ color: C.sub, borderColor: C.border }}>
                  {PLAN_LABELS.solo} includes 1 workspace. A {PLAN_LABELS.small} or {PLAN_LABELS.enterprise} gives you unlimited workspaces.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="search">
          <GlobalSearch onNavigate={onNavigate} />
        </div>

        <div className="flex items-center gap-2 shrink-0" style={{ marginLeft: 'auto' }}>
          <Link
            to="/guide"
            target="_blank"
            rel="noopener noreferrer"
            title="User guide"
            aria-label="Open user guide"
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ color: C.sub, background: C.card }}
          >
            <CircleHelp size={17} />
          </Link>
          <button
            type="button"
            onClick={() => onNavigate?.({ section: 'profile' })}
            title="Profile"
            className="me"
            style={{ marginLeft: 0 }}
          >
            {initials(profile?.full_name || activeWorkspace?.name)}
          </button>
        </div>
      </div>

      {modal === 'newWorkspace' && (
        <Modal title="New Workspace" onClose={() => setModal(null)}>
          <FormWorkspace onSave={handleCreateWorkspace} />
        </Modal>
      )}
    </>
  );
}
