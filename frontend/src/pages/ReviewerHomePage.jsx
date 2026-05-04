import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getReviewerDashboard } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import MetricGrid from '../components/MetricGrid.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { REVIEWER_CASE_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, EMPTY_STATE_TEXT, LOADING_TEXT } from '../constants/uiLabels.js';
import { FALLBACK_CASE_PRIORITY_LABELS } from '../constants/statusText.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

const getMetricCards = (counts = {}) => [
  {
    label: 'Total reviewable cases',
    value: counts.totalReviewable,
    to: '/reviewer/cases'
  },
  {
    label: 'Needs review',
    value: counts.submittedCases,
    to: '/reviewer/cases?quickFilter=needs_triage'
  },
  {
    label: 'Follow-up pending',
    value: counts.followUpPending,
    to: '/reviewer/follow-ups'
  },
  {
    label: 'Ready for safety review',
    value: counts.readyForSafetyReview,
    to: '/reviewer/cases?quickFilter=ready_for_safety_review'
  },
  {
    label: 'Ready for mapping',
    value: counts.readyForRegMapping,
    to: '/reviewer/ready-for-mapping'
  },
  {
    label: 'Assigned to me',
    value: counts.assignedToMe,
    to: '/reviewer/assigned'
  }
];

const recentCaseColumns = [
  {
    key: 'casenumber',
    header: REVIEWER_CASE_TABLE_COLUMNS.caseId
  },
  {
    key: 'status',
    header: REVIEWER_CASE_TABLE_COLUMNS.status,
    render: (caseRow) => <StatusBadge>{caseRow.status}</StatusBadge>
  },
  {
    key: 'priority',
    header: REVIEWER_CASE_TABLE_COLUMNS.priority,
    render: (caseRow) => (
      <StatusBadge value={caseRow.priority || FALLBACK_CASE_PRIORITY_LABELS.normal}>
        {caseRow.priority || FALLBACK_CASE_PRIORITY_LABELS.normal}
      </StatusBadge>
    )
  },
  {
    key: 'updatedAt',
    header: REVIEWER_CASE_TABLE_COLUMNS.updated,
    render: (caseRow) => formatDate(caseRow.updatedAt)
  },
  {
    key: 'open',
    header: REVIEWER_CASE_TABLE_COLUMNS.open,
    render: (caseRow) => (
      <Link
        to={`/reviewer/cases/${caseRow.casenumber}`}
        className="inline-flex h-9 items-center rounded-lg border border-primary/40 px-3 text-sm font-medium text-primary hover:bg-primary/10 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {BUTTON_LABELS.view}
      </Link>
    )
  }
];

export default function ReviewerHomePage() {
  const {
    data: dashboard,
    error,
    isLoading
  } = useQuery({
    queryKey: queryKeys.reviewer.dashboard(),
    queryFn: getReviewerDashboard
  });
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load reviewer dashboard.' : '');

  const counts = dashboard?.counts || {};
  const recentCases = dashboard?.recentCases || [];

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 overflow-hidden">
      <div className="shrink-0">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          {REVIEWER_PAGE_TEXT.dashboard.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {REVIEWER_PAGE_TEXT.dashboard.description}
        </p>
      </div>

      <section className="shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Live queue</h2>
          {errorMessage ? <p className="error">{errorMessage}</p> : null}
        </div>
        <MetricGrid cards={getMetricCards(counts)} />
      </section>

      <PageCard
        className="table-card"
        title={REVIEWER_PAGE_TEXT.dashboard.recentCasesTitle}
        action={
          <Link
            to="/reviewer/cases"
            className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {BUTTON_LABELS.viewAll}
          </Link>
        }
      >
        <DataTable
          columns={recentCaseColumns}
          rows={recentCases}
          pending={isLoading}
          emptyMessage={EMPTY_STATE_TEXT.reviewableCases}
          loadingMessage={LOADING_TEXT.cases}
          getRowKey={(caseRow) => caseRow.id}
        />
      </PageCard>
    </div>
  );
}
