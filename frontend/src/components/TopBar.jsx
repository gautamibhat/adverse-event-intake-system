import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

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
    <header className="tc-topbar">
      <h1 className="tc-topbar-title">{title}</h1>

      <div className="tc-topbar-actions">
        <button
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="tc-menu-trigger"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          Help / Profile
        </button>

        {menuOpen ? (
          <div className="tc-dropdown" role="menu">
            <a className="tc-dropdown-item" href="mailto:support@example.com" role="menuitem">
              Help
            </a>
            {authenticated ? (
              <>
                <span className="tc-dropdown-label">
                  {user?.name || user?.email}
                </span>
                <button className="tc-dropdown-item" onClick={handleLogout} role="menuitem" type="button">
                  Sign out
                </button>
              </>
            ) : (
              <NavLink className="tc-dropdown-item" role="menuitem" to="/login" onClick={() => setMenuOpen(false)}>
                Sign in
              </NavLink>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
}
