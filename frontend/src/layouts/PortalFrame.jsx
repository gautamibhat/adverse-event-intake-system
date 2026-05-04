import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function PortalFrame({ title }) {
  const { authenticated, loading, navigation } = useAuth();

  return (
    <div className="h-screen overflow-hidden bg-background text-foreground">
      {authenticated ? <Sidebar navigation={navigation} /> : null}

      <div className={`${authenticated ? 'ml-64' : ''} flex h-screen min-h-0 flex-col overflow-hidden pb-16 pt-16`}>
        {loading ? (
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-6">
            <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <p className="text-sm text-muted-foreground">Loading...</p>
            </section>
          </main>
        ) : (
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden p-6">
            <Outlet />
          </main>
        )}
      </div>
    </div>
  );
}
