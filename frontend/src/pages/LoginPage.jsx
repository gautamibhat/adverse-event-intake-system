import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';
import LoginForm from '../components/LoginForm.jsx';

export default function LoginPage() {
  const { authenticated, user } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || getDefaultPathForUser(user);

  if (authenticated) {
    return <Navigate to={user?.mustChangePassword ? '/change-password' : redirectTo} replace />;
  }

  return (
    <main className="flex h-screen items-start justify-center overflow-hidden bg-background px-6 pb-20 pt-32 text-foreground">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <LoginForm />
      </section>
    </main>
  );
}
