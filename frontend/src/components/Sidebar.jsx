import { BarChart3, ClipboardList, FileCheck2, Home, MessageCircle, ShieldPlus, UserCheck, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const iconMap = {
  'admin-dashboard': Home,
  'admin-users': Users,
  'admin-cases': ClipboardList,
  'admin-form-config': FileCheck2,
  'admin-audit-logs': BarChart3,
  'admin-settings': ShieldPlus,
  'reviewer-dashboard': Home,
  'reviewer-cases': ClipboardList,
  'reviewer-assigned': UserCheck,
  'reviewer-follow-ups': MessageCircle,
  'reviewer-ready-mapping': FileCheck2,
  'reviewer-reports': BarChart3
};

export default function Sidebar({ navigation = [] }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-sidebar text-sidebar-text">
      <div className="flex h-20 shrink-0 items-center gap-3 px-6 text-xl font-semibold">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <ShieldPlus className="h-6 w-6" aria-hidden="true" />
        </span>
        <span>AE Assist</span>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navigation.map((item) => (
          <NavLink key={item.id} to={item.path} end={item.path === '/admin' || item.path === '/reviewer'}>
            {({ isActive }) => {
              const Icon = iconMap[item.id] || ClipboardList;
              return (
                <span
                  className={
              [
                'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-text/80 hover:bg-muted hover:text-sidebar-text',
              ].join(' ')}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
              );
            }}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
