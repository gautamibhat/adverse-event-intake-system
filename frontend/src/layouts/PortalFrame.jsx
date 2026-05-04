import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function PortalFrame({ title }) {
  const { authenticated, loading, navigation } = useAuth();

  return (
    <div className={`tc-app-shell ${authenticated ? '' : 'tc-app-shell--guest'}`}>
      {authenticated ? <Sidebar navigation={navigation} /> : null}

      <div className={`ml-64 tc-content-shell ${authenticated ? '' : 'tc-content-shell--solo'}`}>
        <header className="tc-portal-header">
          <h2 className="tc-portal-title">{title}</h2>
        </header>

        {loading ? (
          <main className="tc-portal-main">
            <section className="tc-portal-card">
              <p className="tc-portal-muted">Loading...</p>
            </section>
          </main>
        ) : (
          <main className="tc-portal-main">
            <div className="tc-portal-outlet">
              <Outlet />
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
