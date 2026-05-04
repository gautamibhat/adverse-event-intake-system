import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';
import LoginForm from '../components/LoginForm.jsx';

export default function LoginPage() {
  const { authenticated, dismissAuthMessage, message, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const redirectTo = location.state?.from?.pathname || getDefaultPathForUser(user);
  const sessionNotice = message || location.state?.message || '';

  function handleDismissNotice() {
    dismissAuthMessage();
    if (location.state?.message) {
      navigate(location.pathname, {
        replace: true,
        state: location.state?.from ? { from: location.state.from } : {}
      });
    }
  }

  if (authenticated) {
    return <Navigate to={user?.mustChangePassword ? '/change-password' : redirectTo} replace />;
  }

  return (
    <main className="flex h-screen flex-col items-center overflow-hidden bg-background px-6 pb-20 pt-32 text-foreground">
      {sessionNotice ? (
        <div
          className="mb-4 w-full max-w-md rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground"
          role="alert"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <p className="pr-2 font-medium">{sessionNotice}</p>
            <button
              className="h-9 shrink-0 self-start border border-border bg-card px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:self-auto"
              onClick={handleDismissNotice}
              type="button"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <LoginForm suppressSessionMessage />
      </section>
    </main>
  );
}
