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
        className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium"
      >
        View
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
    <div className="space-y-6">
      <PageCard
        title={REVIEWER_PAGE_TEXT.dashboard.title}
        description={REVIEWER_PAGE_TEXT.dashboard.description}
        status={isLoading ? LOADING_TEXT.default : 'Live queue'}
        error={errorMessage}
      >
        <MetricGrid cards={getMetricCards(counts)} />
      </PageCard>

      <PageCard
        title={REVIEWER_PAGE_TEXT.dashboard.recentCasesTitle}
        action={
          <Link
            to="/reviewer/cases"
            className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium"
          >
            {BUTTON_LABELS.viewAll}
          </Link>
        }
      >
        <div className="flex h-full flex-col overflow-hidden rounded-lg border">
          <DataTable
            columns={recentCaseColumns}
            rows={recentCases}
            pending={isLoading}
            emptyMessage={EMPTY_STATE_TEXT.reviewableCases}
            loadingMessage={LOADING_TEXT.cases}
            getRowKey={(caseRow) => caseRow.id}
          />
         
        </div>
      </PageCard>
    </div>
  );
}
