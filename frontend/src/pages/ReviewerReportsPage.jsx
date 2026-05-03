import { useEffect, useState } from 'react';
import { getReviewReports } from '../api/reviewerApi.js';

export default function ReviewerReportsPage() {
  const [reports, setReports] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadReports() {
      setPending(true);
      setError('');

      try {
        const data = await getReviewReports();

        if (!ignore) {
          setReports(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Unable to load review reports.');
        }
      } finally {
        if (!ignore) {
          setPending(false);
        }
      }
    }

    loadReports();

    return () => {
      ignore = true;
    };
  }, []);

  const cards = [
    ['Cases submitted this week', reports?.casesSubmittedThisWeek],
    ['Cases reviewed this week', reports?.casesReviewedThisWeek],
    ['Follow-up requests created', reports?.followUpsCreatedThisWeek],
    ['Cases ready for mapping', reports?.readyForMapping],
    ['Incomplete cases', reports?.incompleteCount],
    ['Minimum valid cases', reports?.minimumValidCount]
  ];

  return (
    <section className="card stack">
      <div className="section-heading">
        <div>
          <h2>Review reports</h2>
          <p className="helper">Simple reviewer metrics for the current week and case pool.</p>
        </div>
        <span className="status-pill">{pending ? 'Loading' : 'Updated'}</span>
      </div>

      {error ? <p className="error">{error}</p> : null}

      <div className="metric-grid">
        {cards.map(([label, value]) => (
          <div className="card metric-card" key={label}>
            <span>{label}</span>
            <strong>{value ?? 0}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
