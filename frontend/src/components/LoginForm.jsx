import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';

export default function LoginForm({ onSuccess, suppressSessionMessage = false }) {
  const { message, signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  // When suppressSessionMessage, parent page shows auth/router notices; keep form for field errors only.
  const sessionMessage = suppressSessionMessage ? '' : location.state?.message || message;

  async function handleSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError('');

    try {
      const nextSession = await signIn({ email, password });
      const nextPath = location.state?.from?.pathname || getDefaultPathForUser(nextSession.user);

      if (onSuccess) {
        onSuccess(nextSession, nextPath);
      } else {
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Internal reviewer and admin access only.</p>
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

      <button
        className="inline-flex h-10 w-fit items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        disabled={pending}
        type="submit"
      >
        {pending ? 'Signing in...' : 'Sign in'}
      </button>
    </form>
  );
}
