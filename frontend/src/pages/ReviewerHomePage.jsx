import { Link } from 'react-router-dom';
import { getReviewerDashboard } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import MetricGrid from '../components/MetricGrid.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import useAsyncData from '../hooks/useAsyncData.js';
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
    header: 'Case ID'
  },
  {
    key: 'status',
    header: 'Status',
    render: (caseRow) => <StatusBadge>{caseRow.status}</StatusBadge>
  },
  {
    key: 'priority',
    header: 'Priority',
    render: (caseRow) => (
      <StatusBadge value={caseRow.priority || 'Normal'}>
        {caseRow.priority || 'Normal'}
      </StatusBadge>
    )
  },
  {
    key: 'updatedAt',
    header: 'Updated',
    render: (caseRow) => formatDate(caseRow.updatedAt)
  },
  {
    key: 'open',
    header: 'Open',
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
    pending,
    error
  } = useAsyncData({
    load: getReviewerDashboard,
    initialData: null,
    errorMessage: 'Unable to load reviewer dashboard.'
  });

  const counts = dashboard?.counts || {};
  const recentCases = dashboard?.recentCases || [];

  return (
    <div className="space-y-6">
      <PageCard
        title="Reviewer dashboard"
        description="Triage submitted cases and monitor review work."
        status={pending ? 'Loading' : 'Live queue'}
        error={error}
      >
        <MetricGrid cards={getMetricCards(counts)} />
      </PageCard>

      <PageCard
        title="Recently updated cases"
        action={
          <Link
            to="/reviewer/cases"
            className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium"
          >
            View all
          </Link>
        }
      >
        <div className="flex h-full flex-col overflow-hidden rounded-lg border">
          <DataTable
            columns={recentCaseColumns}
            rows={recentCases}
            pending={pending}
            emptyMessage="No reviewable cases found."
            loadingMessage="Loading cases..."
            getRowKey={(caseRow) => caseRow.id}
          />
         
        </div>
      </PageCard>
    </div>
  );
}