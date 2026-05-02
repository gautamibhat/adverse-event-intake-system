import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function PortalFrame({ title }) {
  const { authenticated, loading, navigation } = useAuth();

  return (
    <div className={`app-shell ${authenticated ? '' : 'guest-shell'}`}>
      {authenticated ? <Sidebar navigation={navigation} /> : null}

      <div className="content-shell">
        <header className="page-header">
          <h2>{title}</h2>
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
