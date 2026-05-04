import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { Bell, ChevronDown, CircleHelp, ShieldPlus, UserRound } from 'lucide-react';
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
      <nav className={`flex w-full items-center justify-between ${authenticated ? 'h-16 px-4 sm:px-6' : 'h-[5.5rem] px-6 sm:px-10 lg:px-14'}`}>
        <div className="flex items-center gap-4">
          {authenticated ? (
            title ? <h1 className="text-sm font-semibold text-muted-foreground">{title}</h1> : null
          ) : (
            <NavLink className="flex items-center gap-3 text-foreground hover:no-underline" to="/">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                <ShieldPlus className="h-8 w-8" aria-hidden="true" />
              </span>
              <span className="text-[1.75rem] font-semibold tracking-tight">AE Assist</span>
            </NavLink>
          )}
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

            <ThemeToggle showLabel={!authenticated} />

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

            {!authenticated ? (
              <>
                <span className="hidden h-8 w-px bg-border sm:block" />
                <a
                  aria-label="Help"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-muted hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  href="mailto:support@example.com"
                >
                  <CircleHelp className="h-6 w-6" aria-hidden="true" />
                </a>
                <NavLink
                  aria-label="Sign in"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-muted hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  to="/login"
                >
                  <UserRound className="h-6 w-6" aria-hidden="true" />
                </NavLink>
              </>
            ) : null}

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
