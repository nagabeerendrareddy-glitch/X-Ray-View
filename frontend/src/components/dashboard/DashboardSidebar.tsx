import {
  ArrowUpRight,
  BookOpen,
  FolderOpen,
  Layers,
  LayoutGrid,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import type { WorkspaceSection } from '@engine/workspace';
import { Logo } from '../Logo';

interface DashboardSidebarProps {
  activeSection: WorkspaceSection;
  briefCount: number;
  mobileOpen: boolean;
  onSelect: (section: WorkspaceSection) => void;
  onNewBrief: () => void;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  activeSection,
  briefCount,
  mobileOpen,
  onSelect,
  onNewBrief,
  onCloseMobile,
}: DashboardSidebarProps) {
  const go = (section: WorkspaceSection) => {
    onSelect(section);
    onCloseMobile();
  };

  return (
    <>
      <div
        className={`ws-sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside className={`ws-sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Workspace navigation">
        <div className="ws-sidebar-brand">
          <button
            type="button"
            className="brand-btn"
            onClick={() => go('overview')}
            aria-label="X-Ray View Workspace Overview"
          >
            <Logo size={24} showWordmark />
          </button>
          {mobileOpen && (
            <button
              type="button"
              className="icon-btn"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="ws-sidebar-label">Workspace</div>

        <nav className="ws-nav">
          <button
            type="button"
            className={`ws-nav-item ${activeSection === 'overview' ? 'active' : ''}`}
            aria-current={activeSection === 'overview' ? 'page' : undefined}
            onClick={() => go('overview')}
          >
            <span className="ws-nav-item-left">
              <LayoutGrid size={17} aria-hidden="true" />
              <span>Overview</span>
            </span>
            {activeSection === 'overview' && <span className="ws-nav-dot" aria-hidden="true" />}
          </button>

          <button
            type="button"
            className={`ws-nav-item ${activeSection === 'new-brief' ? 'active' : ''}`}
            onClick={() => {
              onCloseMobile();
              onNewBrief();
            }}
          >
            <span className="ws-nav-item-left">
              <Plus size={17} aria-hidden="true" />
              <span>New Brief</span>
            </span>
          </button>

          <button
            type="button"
            className={`ws-nav-item ${activeSection === 'briefs' || activeSection === 'review' ? 'active' : ''}`}
            aria-current={activeSection === 'briefs' ? 'page' : undefined}
            onClick={() => go('briefs')}
          >
            <span className="ws-nav-item-left">
              <FolderOpen size={17} aria-hidden="true" />
              <span>My Briefs</span>
            </span>
            <span className="ws-nav-count">{briefCount}</span>
          </button>

          <button
            type="button"
            className={`ws-nav-item ${activeSection === 'templates' ? 'active' : ''}`}
            aria-current={activeSection === 'templates' ? 'page' : undefined}
            onClick={() => go('templates')}
          >
            <span className="ws-nav-item-left">
              <Layers size={17} aria-hidden="true" />
              <span>Templates</span>
            </span>
          </button>

          <button
            type="button"
            className={`ws-nav-item ${activeSection === 'settings' ? 'active' : ''}`}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            onClick={() => go('settings')}
          >
            <span className="ws-nav-item-left">
              <Settings size={17} aria-hidden="true" />
              <span>Settings</span>
            </span>
          </button>
        </nav>

        <div className="ws-sidebar-footer">
          <button
            type="button"
            className="ws-guide-btn"
            onClick={() => go('guide')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={15} aria-hidden="true" />
              <span>Evidence guide</span>
            </span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </button>

          <div className="ws-studio-card">
            <span className="ws-studio-avatar" aria-hidden="true">XR</span>
            <div className="ws-studio-meta">
              <div className="ws-studio-name">X-Ray View Studio</div>
              <div className="ws-studio-sub">Local browser workspace</div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
