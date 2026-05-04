import { Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function PortalFrame({ title }) {
  const { authenticated, loading, navigation } = useAuth();

  return (
    <div
      className={`flex h-full min-h-0 w-full min-w-0 flex-col bg-background text-foreground ${authenticated ? 'lg:pl-64' : ''}`}
    >
      {authenticated ? <Sidebar navigation={navigation} /> : null}

      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
        {loading ? (
          <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6 pb-8 sm:px-6 lg:px-8">
            <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <p className="text-sm text-muted-foreground">Loading...</p>
            </section>
          </main>
        ) : (
          <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6 pb-8 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        )}
      </div>
    </div>
  );
}
