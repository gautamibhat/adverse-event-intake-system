import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { UserCircle } from "lucide-react";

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
    <header className="fixed top-0 left-0 z-50 w-full">
      <nav className="flex h-16 w-full items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <h1>{title}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex items-center gap-3">
            <button
              aria-label="Open profile menu"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div className="absolute right-0 top-full mt-2 min-w-44 rounded-md border p-2 shadow-md" role="menu">
                <a className="block rounded-md px-3 py-2 text-sm" href="mailto:support@example.com" role="menuitem">
                  Help
                </a>

                {authenticated ? (
                  <>
                    <span className="block px-3 py-2 text-sm font-medium">
                      {user?.name || user?.email}
                    </span>

                    <button className="block w-full rounded-md px-3 py-2 text-left text-sm" onClick={handleLogout} role="menuitem" type="button" >
                      Sign out
                    </button>
                  </>
                ) : (
                  <NavLink className="block rounded-md px-3 py-2 text-sm" role="menuitem" to="/login" onClick={() => setMenuOpen(false)} >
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
