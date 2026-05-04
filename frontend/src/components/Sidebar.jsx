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
    <aside className="fixed bottom-12 left-0 top-0 z-40 hidden w-64 flex-col border-r border-blue-950/40 bg-gradient-to-b from-slate-950 via-blue-950 to-slate-900 text-white shadow-xl lg:flex">
      <div className="flex h-20 shrink-0 items-center gap-3 px-6 text-xl font-semibold">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white">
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
                  : 'text-white/75 hover:bg-white/10 hover:text-white',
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
