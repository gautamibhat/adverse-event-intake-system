import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';

function getPasswordValidationMessage(password) {
  if (password.length < 10) {
    return 'New password must be at least 10 characters long.';
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'New password must include uppercase, lowercase, and number characters.';
  }

  return '';
}

export default function ChangePasswordPage() {
  const { authenticated, changePassword, user } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  if (!authenticated) {
    return <Navigate to="/" replace />;
  }

  if (!user?.mustChangePassword) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const validationMessage = getPasswordValidationMessage(newPassword);

    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setPending(true);

    try {
      const nextSession = await changePassword({ currentPassword, newPassword });
      navigate(getDefaultPathForUser(nextSession.user), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page flex h-full min-h-0 w-full min-w-0 flex-col items-center justify-center overflow-y-auto p-6">
      <form className="card auth-card stack" onSubmit={handleSubmit}>
        <div>
          <h1>Change password</h1>
          <p className="helper">Set a permanent password before continuing.</p>
        </div>

        {error ? <p className="error">{error}</p> : null}

        <label className="field">
          Current temporary password
          <input
            autoComplete="current-password"
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            type="password"
            value={currentPassword}
          />
        </label>

        <label className="field">
          New password
          <input
            autoComplete="new-password"
            onChange={(event) => setNewPassword(event.target.value)}
            required
            type="password"
            value={newPassword}
          />
        </label>

        <label className="field">
          Confirm new password
          <input
            autoComplete="new-password"
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            type="password"
            value={confirmPassword}
          />
        </label>

        <div className="actions">
          <button disabled={pending} type="submit">
            {pending ? 'Saving...' : 'Change password'}
          </button>
        </div>
      </form>
    </main>
  );
}
