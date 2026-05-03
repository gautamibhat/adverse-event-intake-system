import { NavLink } from 'react-router-dom';
import { useState } from 'react';

export default function Sidebar({ navigation = [] }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <aside className={`sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
      <button
        aria-label={sidebarOpen ? 'Collapse navigation' : 'Expand navigation'}
        className="icon-button"
        onClick={() => setSidebarOpen((open) => !open)}
        type="button"
      >
        {sidebarOpen ? '<' : '>'}
      </button>
      <nav className="side-nav" aria-label="Primary navigation">
        {navigation.map((item) => (
          <NavLink end={item.path === '/admin' || item.path === '/reviewer'} key={item.id} to={item.path}>
            <span className="nav-marker" aria-hidden="true" />
            {sidebarOpen ? <span>{item.label}</span> : null}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
