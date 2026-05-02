import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';

export default function PortalFrame({ title }) {
  const { authenticated, loading, navigation, signOut, user } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await signOut();
    setMenuOpen(false);
    navigate('/consumer');
  }

  return (
    <div className="app-shell">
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
          {(navigation ?? []).map((item) => (
            <NavLink key={item.id} to={item.path}>
              <span className="nav-marker" aria-hidden="true" />
              {sidebarOpen ? <span>{item.label}</span> : null}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="content-shell">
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

        {loading ? (
          <main>
            <section className="card">
              <p>Loading...</p>
            </section>
          </main>
        ) : (
          <main>
            <Outlet />
          </main>
        )}
      </div>
    </div>
  );
}
