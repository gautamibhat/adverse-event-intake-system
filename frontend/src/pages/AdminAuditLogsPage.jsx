import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { listAuditLogs } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { AUDIT_LOG_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { COMMON_LABELS, EMPTY_STATE_TEXT, FILTER_LABELS, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

const PAGE_SIZE = 10;

export default function AdminAuditLogsPage() {
  const [filters, setFilters] = useState({ search: '', role: '', action: '' });
  const [page, setPage] = useState(1);
  const {
    data: logs = [],
    error
  } = useQuery({
    queryKey: queryKeys.admin.auditLogs(),
    queryFn: listAuditLogs
  });
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load audit logs.' : '');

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

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  return (
    <section className="card stack table-card admin-page-fill mx-auto w-full max-w-7xl">
      <div className="section-heading">
        <h2>{ADMIN_PAGE_TEXT.auditLogs.title}</h2>
        <span className="status-pill">{filteredLogs.length} records</span>
      </div>
      {errorMessage ? <p className="error">{errorMessage}</p> : null}

      <div className="filter-row">
        <label className="field">
          {COMMON_LABELS.search}
          <input
            name="search"
            onChange={updateFilter}
            placeholder={PLACEHOLDER_TEXT.actorActionEntity}
            value={filters.search}
          />
        </label>
        <label className="field">
          {COMMON_LABELS.role}
          <select name="role" onChange={updateFilter} value={filters.role}>
            <option value="">{FILTER_LABELS.allRoles}</option>
            <option value="admin">Admin</option>
            <option value="reviewer">Reviewer</option>
            <option value="consumer">Consumer</option>
            <option value="system">System</option>
          </select>
        </label>
        <label className="field">
          {COMMON_LABELS.action}
          <select name="action" onChange={updateFilter} value={filters.action}>
            <option value="">{FILTER_LABELS.allActions}</option>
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
              <th>{AUDIT_LOG_TABLE_COLUMNS.dateTime}</th>
              <th>{AUDIT_LOG_TABLE_COLUMNS.actor}</th>
              <th>{AUDIT_LOG_TABLE_COLUMNS.role}</th>
              <th>{AUDIT_LOG_TABLE_COLUMNS.action}</th>
              <th>{AUDIT_LOG_TABLE_COLUMNS.entity}</th>
              <th>{AUDIT_LOG_TABLE_COLUMNS.details}</th>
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
              <td colSpan="6">{EMPTY_STATE_TEXT.auditLogs}</td>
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
