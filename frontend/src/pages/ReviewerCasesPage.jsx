import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listReviewerCases } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TablePagination from '../components/TablePagination.jsx';
import useAsyncData from '../hooks/useAsyncData.js';
import { formatDate } from '../utils/formatters.js';
import {
  getCompletionLabel,
  joinOrFallback,
  REVIEWER_CASE_PAGE_SIZE,
  REVIEWER_QUICK_FILTERS,
  REVIEWER_STATUS_OPTIONS
} from '../utils/reviewerUi.js';

const INITIAL_CASE_PAGE = {
  items: [],
  page: 1,
  limit: REVIEWER_CASE_PAGE_SIZE,
  total: 0,
  totalPages: 1
};

function getCompletenessBadges(caseRow) {
  return caseRow.completenessBadges?.length
    ? caseRow.completenessBadges
    : [getCompletionLabel(caseRow.completeness)];
}

export default function ReviewerCasesPage({
  assignedOnly = false,
  title = 'Reviewer case queue',
  description = 'Review submitted adverse event cases and request follow-up.'
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    quickFilter: searchParams.get('quickFilter') || 'all',
    page: Number(searchParams.get('page')) || 1
  });

  const {
    data: casePage,
    pending,
    error
  } = useAsyncData({
    load: () => listReviewerCases({
      search: filters.search,
      status: filters.status,
      quickFilter: filters.quickFilter,
      assignedToMe: assignedOnly,
      page: filters.page,
      limit: REVIEWER_CASE_PAGE_SIZE
    }),
    dependencies: [assignedOnly, filters],
    initialData: INITIAL_CASE_PAGE,
    errorMessage: 'Unable to load reviewer cases.'
  });

  useEffect(() => {
    const params = new URLSearchParams();

    if (filters.search) params.set('search', filters.search);
    if (filters.status) params.set('status', filters.status);
    if (filters.quickFilter && filters.quickFilter !== 'all') {
      params.set('quickFilter', filters.quickFilter);
    }
    if (filters.page > 1) params.set('page', String(filters.page));

    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  function updateFilter(event) {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
      page: 1
    }));
  }

  const columns = [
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
      key: 'missingMinimumValidElements',
      header: 'Missing minimum elements',
      render: (caseRow) => (
        caseRow.missingMinimumValidElements?.length
          ? caseRow.missingMinimumValidElements.join(', ')
          : 'None'
      )
    },
    {
      key: 'completeness',
      header: 'Completeness',
      render: (caseRow) => (
        <div className="badge-list">
          {getCompletenessBadges(caseRow).map((badge) => (
            <StatusBadge key={badge}>{badge}</StatusBadge>
          ))}

          {caseRow.followUpSummary?.open ? (
            <StatusBadge value="open">Follow-up open</StatusBadge>
          ) : null}
        </div>
      )
    },
    {
      key: 'assignedReviewer',
      header: 'Assigned reviewer',
      render: (caseRow) => caseRow.assignedReviewer?.name || 'Unassigned'
    },
    {
      key: 'patientIdentifierSummary',
      header: 'Patient',
      render: (caseRow) => caseRow.patientIdentifierSummary || '-'
    },
    {
      key: 'suspectProduct',
      header: 'Suspect product',
      render: (caseRow) => caseRow.suspectProduct || '-'
    },
    {
      key: 'reactionSummary',
      header: 'Reaction/event',
      render: (caseRow) => caseRow.reactionSummary || '-'
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      render: (caseRow) => formatDate(caseRow.updatedAt || caseRow.createdAt)
    },
    {
      key: 'open',
      header: 'Open',
      render: (caseRow) => (
        <Link to={`/reviewer/cases/${caseRow.casenumber}`}>View</Link>
      )
    }
  ];

  return (
    <div className="stack admin-page-fill">
      <PageCard
        className="table-card"
        description={description}
        error={error}
        status={pending ? 'Loading' : `${casePage.total} cases`}
        title={title}
      >
        <div className="filter-row">
          <label className="field">
            Search
            <input
              name="search"
              onChange={updateFilter}
              placeholder="Case number or UUID"
              value={filters.search}
            />
          </label>

          <label className="field">
            Status
            <select name="status" onChange={updateFilter} value={filters.status}>
              <option value="">All statuses</option>
              {REVIEWER_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="quick-filter-row" aria-label="Reviewer case quick filters">
          {REVIEWER_QUICK_FILTERS.map((filter) => (
            <button
              className={filters.quickFilter === filter.value ? 'active' : ''}
              key={filter.value}
              onClick={() => setFilters((current) => ({
                ...current,
                quickFilter: filter.value,
                page: 1
              }))}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>

        <DataTable
          columns={columns}
          emptyMessage="No submitted or reviewable cases found."
          getRowKey={(caseRow) => caseRow.id}
          loadingMessage="Loading cases..."
          pending={pending}
          rows={casePage.items}
        />

        <TablePagination
          onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          page={casePage.page}
          pageSize={REVIEWER_CASE_PAGE_SIZE}
          totalItems={casePage.total}
        />
      </PageCard>
    </div>
  );
}