import { useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import SettingsPanel from '../components/SettingsPanel.jsx';

const ROLE_TABS = [
  { to: '/consumer', label: 'Consumer' },
  { to: '/reviewer', label: 'Reviewer' },
  { to: '/admin', label: 'Admin' }
];

function IconChevronLeft() {
  return (
    <svg className="dash-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg className="dash-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
    </svg>
  );
}

function IconHelp() {
  return (
    <svg className="dash-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg className="dash-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

export default function PortalFrame({ title }) {
  const location = useLocation();
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsAnchorRef = useRef(null);

  const active =
    ROLE_TABS.find((t) => location.pathname.startsWith(t.to)) ?? ROLE_TABS[0];

  function collapseSidebar() {
    setSidebarExpanded(false);
  }

  function expandSidebar() {
    setSidebarExpanded(true);
  }

  function handleRoleNavigate() {
    setSidebarExpanded(false);
  }

  return (
    <div className="dash-root">
      <div className="dash-app-frame">
        <div className="dash-sidebar-column">
          <div
            className={`dash-sidebar-shell ${sidebarExpanded ? 'is-expanded' : 'is-collapsed'}`}
          >
            <aside
              className="dash-sidebar panel-card"
              aria-label="Workspace navigation"
              aria-expanded={sidebarExpanded}
            >
              {sidebarExpanded ? (
                <div className="dash-sidebar-inner dash-sidebar-inner-expanded">
                  <div className="dash-sidebar-toolbar">
                    <h2 className="dash-sidebar-heading">Workspace</h2>
                    <button
                      type="button"
                      className="dash-sidebar-toggle"
                      onClick={collapseSidebar}
                      aria-label="Collapse workspace panel"
                      title="Collapse"
                    >
                      <IconChevronLeft />
                    </button>
                  </div>

                  <p className="dash-pill-row-label">Choose role</p>
                  <div
                    className="dash-pill-col"
                    role="group"
                    aria-label="Role selection"
                  >
                    {ROLE_TABS.map((tab) => (
                      <NavLink
                        key={tab.to}
                        to={tab.to}
                        onClick={handleRoleNavigate}
                        className={({ isActive }) =>
                          `dash-pill dash-pill-block ${isActive ? 'dash-pill-active' : ''}`
                        }
                      >
                        {tab.label}
                      </NavLink>
                    ))}
                  </div>

                  <p className="dash-sidebar-desc">
                    {active.to === '/consumer' &&
                      'Intake wizard: save drafts and submit when ready.'}
                    {active.to === '/reviewer' &&
                      'Reviewer queue and follow-up (scaffold).'}
                    {active.to === '/admin' &&
                      'Admin governance (scaffold).'}
                  </p>

                  <div className="dash-status-strip">
                    <span className="dash-status-dot" aria-hidden="true" />
                    <span>
                      View: <strong>{title}</strong>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="dash-sidebar-slim">
                  <button
                    type="button"
                    className="dash-sidebar-toggle dash-sidebar-toggle-slim"
                    onClick={expandSidebar}
                    aria-label="Open workspace roles"
                    title="Open workspace"
                  >
                    <IconChevronRight />
                  </button>
                  <span className="dash-workspace-vertical" aria-hidden="true">
                    Workspace
                  </span>
                </div>
              )}
            </aside>
          </div>
        </div>

        <div className="dash-right-column">
          <header className="dash-header">
            <div className="dash-header-left">
              <div className="dash-logo" aria-hidden="true">
                AE
              </div>
              <div className="dash-header-titles">
                <h1 className="dash-app-title">AE Assist</h1>
              </div>
            </div>

            <div className="dash-header-actions">
              <button
                type="button"
                className="dash-icon-btn"
                title="Help"
                aria-label="Help"
                onClick={() => {}}
              >
                <IconHelp />
              </button>
              <div className="dash-settings-anchor" ref={settingsAnchorRef}>
                <button
                  type="button"
                  className={`dash-icon-btn ${settingsOpen ? 'dash-icon-btn-active' : ''}`}
                  title="Settings"
                  aria-label="Settings"
                  aria-expanded={settingsOpen}
                  aria-haspopup="dialog"
                  onClick={() => setSettingsOpen((open) => !open)}
                >
                  <IconSettings />
                </button>
                <SettingsPanel
                  open={settingsOpen}
                  onClose={() => setSettingsOpen(false)}
                  anchorRef={settingsAnchorRef}
                />
              </div>
            </div>
          </header>

          <main className="dash-main">
            <div className="dash-main-canvas panel-card">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
