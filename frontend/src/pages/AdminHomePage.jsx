import { useEffect, useState } from 'react';
import { getDashboard } from '../api/adminApi.js';

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

export default function AdminHomePage() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getDashboard()
      .then((data) => {
        if (active) {
          setDashboard(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load admin dashboard.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <section className="card">Loading dashboard...</section>;
  }

  return (
    <div className="stack">
      {error ? <p className="error">{error}</p> : null}

      <section className="metric-grid">
        <article className="card metric-card">
          <span>Total users</span>
          <strong>{dashboard?.users?.total ?? 0}</strong>
        </article>
        <article className="card metric-card">
          <span>Active users</span>
          <strong>{dashboard?.users?.active ?? 0}</strong>
        </article>
        <article className="card metric-card">
          <span>Total cases</span>
          <strong>{dashboard?.cases?.total ?? 0}</strong>
        </article>
        <article className="card metric-card">
          <span>Draft cases</span>
          <strong>{dashboard?.cases?.draft ?? 0}</strong>
        </article>
        <article className="card metric-card">
          <span>Submitted cases</span>
          <strong>{dashboard?.cases?.submitted ?? 0}</strong>
        </article>
        <article className="card metric-card">
          <span>Assigned cases</span>
          <strong>{dashboard?.cases?.underReview ?? 0}</strong>
        </article>
      </section>

      <section className="card stack">
        <h2>Recent activity</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
              </tr>
            </thead>
            <tbody>
              {(dashboard?.recentActivity ?? []).map((log) => (
                <tr key={log.id}>
                  <td>{formatDate(log.createdAt)}</td>
                  <td>{log.actor?.name || log.actor?.role || 'System'}</td>
                  <td>{log.action}</td>
                  <td>{log.entityType} {log.entityId}</td>
                </tr>
              ))}
              {dashboard?.recentActivity?.length ? null : (
                <tr>
                  <td colSpan="4">No activity yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
