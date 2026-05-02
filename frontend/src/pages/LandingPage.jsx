import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { getDefaultPathForUser } from '../auth/redirects.js';
import LandingOptionCard from '../components/LandingOptionCard.jsx';

export default function LandingPage() {
  const { authenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <main className="landing-page">
        <section className="card">
          <p>Loading...</p>
        </section>
      </main>
    );
  }

  if (authenticated) {
    return <Navigate to={getDefaultPathForUser(user)} replace />;
  }

  return (
    <main className="landing-page">
      <section className="landing-panel">
        <div className="landing-copy">
          <p className="helper">AE Assist</p>
          <h1>Adverse event intake</h1>
          <p>
            Submit a public adverse event report, or sign in to continue as an internal user.
          </p>
        </div>

        <div className="landing-options">
          <LandingOptionCard
            description="Continue without creating an account."
            label="Report an adverse event"
            to="/consumer"
          />
          <LandingOptionCard
            description="For reviewers, admins, and internal users."
            label="Login as a user"
            to="/login"
          />
        </div>
      </section>
    </main>
  );
}
