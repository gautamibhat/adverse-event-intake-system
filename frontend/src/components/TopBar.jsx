import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { Bell, ChevronDown } from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';

export default function TopBar({ title }) {
  const { authenticated, signOut, user } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await signOut();
    setMenuOpen(false);
    navigate('/');
  }

  return (
    <header className={`fixed top-0 z-50 border-b border-border bg-card/95 text-card-foreground backdrop-blur ${authenticated ? 'left-64 w-[calc(100%-16rem)]' : 'left-0 w-full'}`}>
      <nav className="flex h-16 w-full items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          {title ? <h1 className="text-sm font-semibold text-muted-foreground">{title}</h1> : null}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex items-center gap-3">
            {authenticated ?
              <button
                aria-label="Notifications"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                type="button"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
              </button>

              : null}

            <ThemeToggle />

            {authenticated ?
              <button
                aria-label="Open profile menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-10 items-center gap-3 rounded-full border border-border bg-card px-2 pr-3 text-sm text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onClick={() => setMenuOpen((open) => !open)}
                type="button"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {user?.name?.slice(0, 2).toUpperCase() || user?.email?.slice(0, 2).toUpperCase() || 'AE'}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-medium leading-4">{user?.name || user?.email || 'Guest'}</span>
                  <span className="block text-xs text-muted-foreground">{user?.role || ''}</span>
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </button>
              : null}

            {menuOpen ? (
              <div className="absolute right-0 top-full mt-2 min-w-48 rounded-xl border border-border bg-card p-2 text-card-foreground shadow-lg" role="menu">
                <a className="block rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href="mailto:support@example.com" role="menuitem">
                  Help
                </a>

                {authenticated ? (
                  <>
                    <span className="block px-3 py-2 text-sm font-medium">
                      {user?.name || user?.email}
                    </span>

                    <button className="block w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" onClick={handleLogout} role="menuitem" type="button" >
                      Sign out
                    </button>
                  </>
                ) : (
                  <NavLink className="block rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" role="menuitem" to="/login" onClick={() => setMenuOpen(false)} >
                    Sign in
                  </NavLink>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </nav>
    </header>
  );
}
