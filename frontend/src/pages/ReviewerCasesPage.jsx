import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listReviewerCases } from '../api/reviewerApi.js';
import DataTable from '../components/DataTable.jsx';
import PageCard from '../components/PageCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import TablePagination from '../components/TablePagination.jsx';
import { REVIEWER_PAGE_TEXT } from '../constants/pageText.js';
import { FALLBACK_CASE_PRIORITY_LABELS } from '../constants/statusText.js';
import { REVIEWER_CASE_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { COMMON_LABELS, EMPTY_STATE_TEXT, FILTER_LABELS, LOADING_TEXT, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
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
  title = REVIEWER_PAGE_TEXT.cases.title,
  description = REVIEWER_PAGE_TEXT.cases.description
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
    error,
    isFetching
  } = useQuery({
    queryKey: queryKeys.reviewer.cases(assignedOnly, filters),
    queryFn: () => listReviewerCases({
      search: filters.search,
      status: filters.status,
      quickFilter: filters.quickFilter,
      assignedToMe: assignedOnly,
      page: filters.page,
      limit: REVIEWER_CASE_PAGE_SIZE
    }),
    placeholderData: (previousData) => previousData ?? INITIAL_CASE_PAGE
  });
  const safeCasePage = casePage ?? INITIAL_CASE_PAGE;
  const errorMessage = error?.response?.data?.message || (error ? 'Unable to load reviewer cases.' : '');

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
      key: 'missingMinimumValidElements',
      header: REVIEWER_CASE_TABLE_COLUMNS.missingMinimumElements,
      render: (caseRow) => (
        caseRow.missingMinimumValidElements?.length
          ? caseRow.missingMinimumValidElements.join(', ')
          : 'None'
      )
    },
    {
      key: 'completeness',
      header: REVIEWER_CASE_TABLE_COLUMNS.completeness,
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
      header: REVIEWER_CASE_TABLE_COLUMNS.assignedReviewer,
      render: (caseRow) => caseRow.assignedReviewer?.name || 'Unassigned'
    },
    {
      key: 'patientIdentifierSummary',
      header: REVIEWER_CASE_TABLE_COLUMNS.patient,
      render: (caseRow) => caseRow.patientIdentifierSummary || '-'
    },
    {
      key: 'suspectProduct',
      header: REVIEWER_CASE_TABLE_COLUMNS.suspectProduct,
      render: (caseRow) => caseRow.suspectProduct || '-'
    },
    {
      key: 'reactionSummary',
      header: REVIEWER_CASE_TABLE_COLUMNS.reactionEvent,
      render: (caseRow) => caseRow.reactionSummary || '-'
    },
    {
      key: 'updatedAt',
      header: REVIEWER_CASE_TABLE_COLUMNS.updated,
      render: (caseRow) => formatDate(caseRow.updatedAt || caseRow.createdAt)
    },
    {
      key: 'open',
      header: REVIEWER_CASE_TABLE_COLUMNS.open,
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
        error={errorMessage}
        status={isFetching ? 'Loading' : `${safeCasePage.total} cases`}
        title={title}
      >
        <div className="filter-row">
          <label className="field">
            {COMMON_LABELS.search}
            <input
              name="search"
              onChange={updateFilter}
              placeholder={PLACEHOLDER_TEXT.caseNumberOrUuid}
              value={filters.search}
            />
          </label>

          <label className="field">
            {COMMON_LABELS.status}
            <select name="status" onChange={updateFilter} value={filters.status}>
              <option value="">{FILTER_LABELS.allStatuses}</option>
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
          emptyMessage={EMPTY_STATE_TEXT.reviewerCases}
          getRowKey={(caseRow) => caseRow.id}
          loadingMessage={LOADING_TEXT.cases}
          pending={isFetching}
          rows={safeCasePage.items}
        />

        <TablePagination
          onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          page={safeCasePage.page}
          pageSize={REVIEWER_CASE_PAGE_SIZE}
          totalItems={safeCasePage.total}
        />
      </PageCard>
    </div>
  );
}
