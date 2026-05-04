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

    <aside className="fixed left-0 top-14 h-[calc(100vh-3.5rem)] w-64 border-r">
      <nav className="flex h-full flex-col justify-evenly p-6">
        {navigation.map((item) => (
          <NavLink
            className="block rounded-md px-3 py-2 text-sm font-medium"
            end={item.path === '/admin' || item.path === '/reviewer'}
            key={item.id}
            to={item.path}
          >
            <span />
            <span>{item.label}</span>
          </NavLink>
        ))}

      </nav>
    </aside>
  );
}
