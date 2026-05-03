import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listFollowUps } from '../api/reviewerApi.js';

const STATUS_OPTIONS = ['', 'Open', 'Responded', 'Closed'];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function ReviewerFollowUpsPage() {
  const [status, setStatus] = useState('');
  const [followUps, setFollowUps] = useState([]);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadFollowUps() {
      setPending(true);
      setError('');

      try {
        const data = await listFollowUps({ status });

        if (!ignore) {
          setFollowUps(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Unable to load follow-up requests.');
        }
      } finally {
        if (!ignore) {
          setPending(false);
        }
      }
    }

    loadFollowUps();

    return () => {
      ignore = true;
    };
  }, [status]);

  return (
    <section className="card stack table-card">
      <div className="section-heading">
        <div>
          <h2>Follow-up requests</h2>
          <p className="helper">Track open, responded, and closed follow-up questions.</p>
        </div>
        <span className="status-pill">{pending ? 'Loading' : `${followUps.length} requests`}</span>
      </div>

      {error ? <p className="error">{error}</p> : null}

      <label className="field">
        Status
        <select onChange={(event) => setStatus(event.target.value)} value={status}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option || 'all'} value={option}>
              {option || 'All statuses'}
            </option>
          ))}
        </select>
      </label>

      <div className="table-wrap scroll-table">
        <table>
          <thead>
            <tr>
              <th>Case ID</th>
              <th>Status</th>
              <th>Questions</th>
              <th>Updated</th>
              <th>Open case</th>
            </tr>
          </thead>
          <tbody>
            {followUps.map((request) => (
              <tr key={request.id}>
                <td>{request.case?.casenumber || '-'}</td>
                <td><span className="status-pill">{request.status}</span></td>
                <td>{request.questions?.join(' ') || '-'}</td>
                <td>{formatDate(request.updatedAt)}</td>
                <td>
                  {request.case?.casenumber ? (
                    <Link to={`/reviewer/cases/${request.case.casenumber}`}>View</Link>
                  ) : '-'}
                </td>
              </tr>
            ))}
            {!pending && !followUps.length ? (
              <tr>
                <td colSpan="5">No follow-up requests found.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
