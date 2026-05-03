import { NavLink } from 'react-router-dom';
import { useState } from 'react';

function IconChevronLeft({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function IconChevronRight({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
    </svg>
  );
}

export default function Sidebar({ navigation = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <aside className={`tc-sidebar ${sidebarOpen ? '' : 'tc-sidebar--collapsed'}`}>
      {sidebarOpen ? (
        <>
          <div className="tc-sidebar-top">
            <div className="tc-sidebar-head">
              <h2 className="tc-sidebar-title">Workspace</h2>
              <p className="tc-sidebar-subtitle">
                Select an area below to open tools and workflows.
              </p>
            </div>
            <button
              aria-label="Collapse navigation"
              className="tc-sidebar-toggle"
              onClick={() => setSidebarOpen(false)}
              type="button"
            >
              <IconChevronLeft />
            </button>
          </div>
          <nav className="tc-side-nav tc-sidebar-panel" aria-label="Primary navigation">
            {navigation.map((item) => (
              <NavLink
                className="tc-side-nav-link"
                end={item.path === '/admin' || item.path === '/reviewer'}
                key={item.id}
                to={item.path}
              >
                <span className="tc-nav-marker" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </>
      ) : (
        <div className="tc-sidebar-collapsed-inner">
          <button
            aria-label="Expand navigation"
            className="tc-sidebar-toggle"
            onClick={() => setSidebarOpen(true)}
            type="button"
          >
            <IconChevronRight />
          </button>
          <span className="tc-sidebar-workspace-vertical" aria-hidden="true">
            Workspace
          </span>
        </div>
      )}
    </aside>
  );
}
