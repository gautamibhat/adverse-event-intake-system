import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getReviewerDashboard } from '../api/reviewerApi.js';

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function ReviewerHomePage() {
  const [dashboard, setDashboard] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      setPending(true);
      setError('');

      try {
        const data = await getReviewerDashboard();

        if (!ignore) {
          setDashboard(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Unable to load reviewer dashboard.');
        }
      } finally {
        if (!ignore) {
          setPending(false);
        }
      }
    }

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, []);

  const counts = dashboard?.counts || {};
  const cards = [
    { label: 'Total reviewable cases', value: counts.totalReviewable, to: '/reviewer/cases' },
    { label: 'Needs review', value: counts.submittedCases, to: '/reviewer/cases?quickFilter=needs_triage' },
    { label: 'Follow-up pending', value: counts.followUpPending, to: '/reviewer/follow-ups' },
    { label: 'Ready for safety review', value: counts.readyForSafetyReview, to: '/reviewer/cases?quickFilter=ready_for_safety_review' },
    { label: 'Ready for mapping', value: counts.readyForRegMapping, to: '/reviewer/ready-for-mapping' },
    { label: 'Assigned to me', value: counts.assignedToMe, to: '/reviewer/assigned' }
  ];

  return (
    <div className="stack">
      <section className="card stack">
        <div className="section-heading">
          <div>
            <h2>Reviewer dashboard</h2>
            <p className="helper">Triage submitted cases and monitor review work.</p>
          </div>
          <span className="status-pill">{pending ? 'Loading' : 'Live queue'}</span>
        </div>

        {error ? <p className="error">{error}</p> : null}

        <div className="metric-grid">
          {cards.map((card) => (
            <Link className="card metric-card metric-link" key={card.label} to={card.to}>
              <span>{card.label}</span>
              <strong>{card.value ?? 0}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="card stack">
        <div className="section-heading">
          <h3>Recently updated cases</h3>
          <Link to="/reviewer/cases">View all</Link>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Updated</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {(dashboard?.recentCases || []).map((caseRow) => (
                <tr key={caseRow.id}>
                  <td>{caseRow.casenumber}</td>
                  <td>{caseRow.status}</td>
                  <td>{caseRow.priority || 'Normal'}</td>
                  <td>{formatDate(caseRow.updatedAt)}</td>
                  <td><Link to={`/reviewer/cases/${caseRow.casenumber}`}>View</Link></td>
                </tr>
              ))}
              {!pending && !dashboard?.recentCases?.length ? (
                <tr>
                  <td colSpan="5">No reviewable cases found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
