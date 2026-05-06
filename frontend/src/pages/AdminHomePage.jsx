import { useQuery } from '@tanstack/react-query';
import { getDashboard } from '../api/adminApi.js';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { AUDIT_LOG_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, LOADING_TEXT, EMPTY_STATE_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';
import MetricGrid from '../components/MetricGrid.jsx';
import PageCard from '../components/PageCard.jsx';
import { Link } from 'react-router-dom';
import DataTable from '../components/DataTable.jsx';

const METRIC_CARDS_CONFIG = [
  {
    getValue: (dashboard) => dashboard?.users?.total ?? 0,
    label: 'Total users',
    to: '/admin/users',
  },
  {
    getValue: (dashboard) => dashboard?.users?.active ?? 0,
    label: 'Active users',
    to: '/admin/users?status=active'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.total ?? 0,
    label: 'Total cases',
    to: '/admin/cases'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.draft ?? 0,
    label: 'Draft cases',
    to: '/admin/cases?status=draft'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.submitted ?? 0,
    label: 'Submitted cases',
    to: '/admin/cases?status=submitted'
  },
  {
    getValue: (dashboard) => dashboard?.cases?.underReview ?? 0,
    label: 'Assigned cases',
    to: '/admin/cases?assignment=assigned'
  }
];



const recentActivityColumns = [
  {
    key: 'createdAt',
    header: AUDIT_LOG_TABLE_COLUMNS.date
  },
  {
    key: 'actor',
    header: AUDIT_LOG_TABLE_COLUMNS.actor,
    render: (log) => log.actor?.name || log.actor?.role || 'System'
  },
  {
    key: 'action',
    header: AUDIT_LOG_TABLE_COLUMNS.action,
  },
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
  const metricCards = METRIC_CARDS_CONFIG.map(({ getValue, ...card }) => ({
    ...card,
    value: getValue(dashboard)
  }));

  if (isLoading) {
    return <section className="card">{LOADING_TEXT.dashboard}</section>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 overflow-hidden">
      {errorMessage ? <p className="error">{errorMessage}</p> : null}
      <div className="shrink-0">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {ADMIN_PAGE_TEXT.dashboard.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {ADMIN_PAGE_TEXT.dashboard.description}
        </p>
      </div>

      <section className="shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Live queue</h2>
          {errorMessage ? <p className="error">{errorMessage}</p> : null}
        </div>
        <MetricGrid cards={metricCards} />
      </section>

      <PageCard
        className="table-card"
        title={ADMIN_PAGE_TEXT.recentActivityTitle}
        action={
        <Link
            to="/admin/audit-logs"
            className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {BUTTON_LABELS.viewAll}
          </Link>
        }
        >
          <DataTable
          columns={recentActivityColumns}
          rows={dashboard?.recentActivity}
          pending={isLoading}
          emptyMessage={EMPTY_STATE_TEXT.auditLogs}
          loadingMessage={LOADING_TEXT.default}
          // getRowKey={(caseRow) => caseRow.id}
        />
        </PageCard>
    </div>
  );
}
