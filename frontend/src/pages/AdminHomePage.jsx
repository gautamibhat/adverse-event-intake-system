import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getDashboard } from '../api/adminApi.js';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { AUDIT_LOG_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { LOADING_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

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
  const {
    data: dashboard,
    error,
    isLoading
  } = useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: getDashboard
  });
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load admin dashboard.' : '');

  if (isLoading) {
    return <section className="card">{LOADING_TEXT.dashboard}</section>;
  }

  return (
    <div className="stack">
      {errorMessage ? <p className="error">{errorMessage}</p> : null}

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
        <h2>{ADMIN_PAGE_TEXT.recentActivityTitle}</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{AUDIT_LOG_TABLE_COLUMNS.date}</th>
                <th>{AUDIT_LOG_TABLE_COLUMNS.actor}</th>
                <th>{AUDIT_LOG_TABLE_COLUMNS.action}</th>
                <th>{AUDIT_LOG_TABLE_COLUMNS.entity}</th>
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
