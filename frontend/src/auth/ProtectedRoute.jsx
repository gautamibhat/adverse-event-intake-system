import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

export default function ProtectedRoute({ allowPasswordChangeRequired = false, permissions = [] }) {
  const { authenticated, loading, message, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex h-full min-h-0 w-full min-w-0 items-center justify-center overflow-y-auto bg-background p-6 text-foreground">
        <section className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </section>
      </main>
    );
  }

  if (!authenticated) {
    return <Navigate to="/" replace state={{ from: location, message }} />;
  }

  if (user?.mustChangePassword && !allowPasswordChangeRequired) {
    return <Navigate to="/change-password" replace state={{ from: location }} />;
  }

  const userPermissions = new Set(user?.permissions ?? []);
  const allowed = permissions.every((permission) => userPermissions.has(permission));

  if (!allowed) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
