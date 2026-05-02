import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard } from '../api/adminApi.js';

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

const METRIC_CARDS = [
  {
    getValue: (dashboard) => dashboard?.users?.total ?? 0,
    label: 'Total users',
    hint: 'View all users',
    to: '/admin/users'
  },
  {
    getValue: (dashboard) => dashboard?.users?.active ?? 0,
    label: 'Active users',
    hint: 'View active users',
    to: '/admin/users?status=active'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.total ?? 0,
    label: 'Total cases',
    hint: 'View all cases',
    to: '/admin/cases'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.draft ?? 0,
    label: 'Draft cases',
    hint: 'View draft cases',
    to: '/admin/cases?status=draft'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.submitted ?? 0,
    label: 'Submitted cases',
    hint: 'View submitted cases',
    to: '/admin/cases?status=submitted'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.underReview ?? 0,
    label: 'Assigned cases',
    hint: 'View assigned cases',
    to: '/admin/cases?assignment=assigned'
  }
];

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
        {METRIC_CARDS.map((metric) => (
          <Link
            aria-label={`${metric.hint}: ${metric.getValue(dashboard)}`}
            className="card metric-card metric-link"
            key={metric.label}
            to={metric.to}
          >
            <span>{metric.label}</span>
            <strong>{metric.getValue(dashboard)}</strong>
            <small>{metric.hint}</small>
          </Link>
        ))}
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
