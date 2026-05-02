import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';

export default function LoginPage() {
  const { authenticated, message, signIn, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const redirectTo = location.state?.from?.pathname || getDefaultPathForUser(user);
  const sessionMessage = location.state?.message || message;

  if (authenticated) {
    return <Navigate to={user?.mustChangePassword ? '/change-password' : redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      const nextSession = await signIn({ email, password });
      const nextPath = location.state?.from?.pathname || getDefaultPathForUser(nextSession.user);
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card stack" onSubmit={handleSubmit}>
        <div>
          <h1>Sign in</h1>
          <p className="helper">Internal reviewer and admin access only.</p>
        </div>

        {sessionMessage && !error ? <p className="error">{sessionMessage}</p> : null}
        {error ? <p className="error">{error}</p> : null}

        <label className="field">
          Email
          <input
            autoComplete="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>

        <label className="field">
          Password
          <input
            autoComplete="current-password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>

        <div className="actions">
          <button disabled={pending} type="submit">
            {pending ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </form>
    </main>
  );
}
