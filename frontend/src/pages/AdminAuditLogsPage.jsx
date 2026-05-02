import { useEffect, useMemo, useState } from 'react';
import { listAuditLogs } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 10;

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', role: '', action: '' });
  const [page, setPage] = useState(1);

  const filteredLogs = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return logs.filter((log) => {
      const matchesSearch = !search ||
        log.actor?.name?.toLowerCase().includes(search) ||
        log.actor?.email?.toLowerCase().includes(search) ||
        log.action?.toLowerCase().includes(search) ||
        log.entityId?.toLowerCase().includes(search);
      const matchesRole = !filters.role || log.actor?.role === filters.role;
      const matchesAction = !filters.action || log.action === filters.action;

      return matchesSearch && matchesRole && matchesAction;
    });
  }, [filters, logs]);

  const pagedLogs = filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const actions = [...new Set(logs.map((log) => log.action).filter(Boolean))];

  useEffect(() => {
    listAuditLogs()
      .then(setLogs)
      .catch((err) => setError(err.response?.data?.message || 'Unable to load audit logs.'));
  }, []);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  return (
    <section className="card stack table-card admin-page-fill">
      <div className="section-heading">
        <h2>Audit logs</h2>
        <span className="status-pill">{filteredLogs.length} records</span>
      </div>
      {error ? <p className="error">{error}</p> : null}

      <div className="filter-row">
        <label className="field">
          Search
          <input
            name="search"
            onChange={updateFilter}
            placeholder="Actor, action, entity"
            value={filters.search}
          />
        </label>
        <label className="field">
          Role
          <select name="role" onChange={updateFilter} value={filters.role}>
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="reviewer">Reviewer</option>
            <option value="consumer">Consumer</option>
            <option value="system">System</option>
          </select>
        </label>
        <label className="field">
          Action
          <select name="action" onChange={updateFilter} value={filters.action}>
            <option value="">All actions</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="table-wrap scroll-table">
        <table>
          <thead>
            <tr>
              <th>Date/time</th>
              <th>Actor</th>
              <th>Role</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {pagedLogs.map((log) => (
              <tr key={log.id}>
                <td>{formatDate(log.createdAt)}</td>
                <td>{log.actor?.name || log.actor?.email || 'System'}</td>
                <td>{log.actor?.role || '—'}</td>
                <td>{log.action}</td>
                <td>{log.entityType} {log.entityId}</td>
                <td>
                  <code>{JSON.stringify(log.details || {})}</code>
                </td>
              </tr>
            ))}
            {pagedLogs.length ? null : (
              <tr>
                <td colSpan="6">No audit logs found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <TablePagination
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        totalItems={filteredLogs.length}
      />
    </section>
  );
}
