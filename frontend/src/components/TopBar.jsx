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
    navigate('/consumer');
  }

  return (
    <header className="header">
      <h1>{title}</h1>

      <div className="top-actions">
        <button
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="menu-button"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          Help / Profile
        </button>

        {menuOpen ? (
          <div className="dropdown" role="menu">
            <a href="mailto:support@example.com" role="menuitem">Help</a>
            {authenticated ? (
              <>
                <span className="dropdown-label">
                  {user?.name || user?.email}
                </span>
                <button onClick={handleLogout} role="menuitem" type="button">
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/login" role="menuitem" onClick={() => setMenuOpen(false)}>
                Sign in
              </NavLink>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
}
