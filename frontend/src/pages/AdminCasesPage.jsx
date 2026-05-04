import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { assignCase, getCaseDetails, listCases, listReviewers } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';
import { ADMIN_PAGE_TEXT } from '../constants/pageText.js';
import { ADMIN_CASE_TABLE_COLUMNS } from '../constants/tableColumns.js';
import { BUTTON_LABELS, COMMON_LABELS, EMPTY_STATE_TEXT, FILTER_LABELS, LOADING_TEXT, PLACEHOLDER_TEXT } from '../constants/uiLabels.js';
import { queryKeys } from '../query/queryKeys.js';
import { formatDate } from '../utils/formatters.js';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { apiValue: 'Incomplete', label: 'Draft', queryValue: 'draft' },
  { apiValue: 'Submitted', label: 'Submitted', queryValue: 'submitted' },
  { apiValue: 'Minimum valid', label: 'Minimum valid', queryValue: 'minimum_valid' },
  {
    apiValue: 'Ready for safety review',
    label: 'Ready for safety review',
    queryValue: 'ready_for_safety_review'
  },
  {
    apiValue: 'Ready for reg mapping',
    label: 'Ready for reg mapping',
    queryValue: 'ready_for_reg_mapping'
  }
];

function getStatusOption(value) {
  return STATUS_OPTIONS.find((option) =>
    option.queryValue === value || option.apiValue === value
  );
}

function getFiltersFromSearchParams(searchParams) {
  const assignment = searchParams.get('assignment');
  const statusOption = getStatusOption(searchParams.get('status'));
  const page = Math.max(Number(searchParams.get('page')) || 1, 1);

  return {
    assignment: ['assigned', 'unassigned'].includes(assignment) ? assignment : '',
    reviewerId: searchParams.get('reviewerId') || '',
    search: searchParams.get('search') || '',
    status: statusOption?.queryValue || '',
    page
  };
}

function buildSearchParamsFromFilters(filters) {
  const params = new URLSearchParams();

  if (filters.search) {
    params.set('search', filters.search);
  }

  if (filters.status) {
    params.set('status', filters.status);
  }

  if (filters.assignment) {
    params.set('assignment', filters.assignment);
  }

  if (filters.reviewerId) {
    params.set('reviewerId', filters.reviewerId);
  }

  if (filters.page > 1) {
    params.set('page', String(filters.page));
  }

  return params;
}

function buildCaseApiFilters(filters) {
  return {
    assignment: filters.assignment,
    reviewerId: filters.reviewerId,
    search: filters.search,
    status: getStatusOption(filters.status)?.apiValue || '',
    page: filters.page,
    limit: PAGE_SIZE
  };
}

function filtersAreEqual(first, second) {
  return first.assignment === second.assignment &&
    first.reviewerId === second.reviewerId &&
    first.search === second.search &&
    first.status === second.status &&
    first.page === second.page;
}

export default function AdminCasesPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCaseNumber, setSelectedCaseNumber] = useState('');
  const [filters, setFilters] = useState(() => getFiltersFromSearchParams(searchParams));
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState('');
  const {
    data: casePage,
    error: casesError,
    isFetching: casesFetching
  } = useQuery({
    queryKey: queryKeys.admin.cases(filters),
    queryFn: () => listCases(buildCaseApiFilters(filters)),
    placeholderData: (previousData) => previousData ?? {
      items: [],
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1
    }
  });
  const {
    data: reviewers = [],
    error: reviewersError,
    isFetching: reviewersFetching
  } = useQuery({
    queryKey: queryKeys.admin.reviewers(),
    queryFn: listReviewers
  });
  const {
    data: selectedCase,
    error: selectedCaseError,
    isFetching: selectedCaseFetching
  } = useQuery({
    queryKey: queryKeys.admin.case(selectedCaseNumber),
    queryFn: () => getCaseDetails(selectedCaseNumber),
    enabled: Boolean(selectedCaseNumber)
  });
  const safeCasePage = casePage ?? {
    items: [],
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1
  };
  const assignMutation = useMutation({
    mutationFn: ({ caseNumber, reviewerId }) => assignCase(caseNumber, reviewerId),
    onSuccess: async (_updatedCase, { caseNumber }) => {
      setNotice(`Case ${caseNumber} assigned.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.casesRoot() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.case(caseNumber) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reviewer.all })
      ]);
    },
    onError: (err) => {
      setLocalError(err.response?.data?.message || 'Unable to assign case.');
    }
  });
  const pending = casesFetching ||
    reviewersFetching ||
    selectedCaseFetching ||
    assignMutation.isPending;
  const error = localError ||
    casesError?.response?.data?.message ||
    reviewersError?.response?.data?.message ||
    selectedCaseError?.response?.data?.message ||
    (casesError || reviewersError ? 'Unable to load cases.' : '') ||
    (selectedCaseError ? 'Unable to load case details.' : '');

  useEffect(() => {
    const nextFilters = getFiltersFromSearchParams(searchParams);

    setFilters((current) => {
      if (filtersAreEqual(current, nextFilters)) {
        return current;
      }

      return nextFilters;
    });
  }, [searchParams]);

  function updateFilter(event) {
    const nextFilters = {
      ...filters,
      [event.target.name]: event.target.value,
      page: 1
    };

    setFilters(nextFilters);
    setSearchParams(buildSearchParamsFromFilters(nextFilters));
  }

  function handleSelectCase(caseNumber) {
    setLocalError('');
    setSelectedCaseNumber(caseNumber);
  }

  function closeSelectedCase() {
    setSelectedCaseNumber('');
  }

  function handleAssign(caseNumber, reviewerId) {
    if (!reviewerId) {
      return;
    }

    setLocalError('');
    setNotice('');
    assignMutation.mutate({ caseNumber, reviewerId });
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack table-card">
        <div className="section-heading">
          <div>
            <h2>{ADMIN_PAGE_TEXT.cases.title}</h2>
            <p className="helper">{ADMIN_PAGE_TEXT.cases.description}</p>
          </div>
          <span className="status-pill">{pending ? LOADING_TEXT.default : `${safeCasePage.total} cases`}</span>
        </div>

        {error ? <p className="error">{error}</p> : null}
        {notice ? <p className="success">{notice}</p> : null}

        <div className="filter-row">
          <label className="field">
            {COMMON_LABELS.search}
            <input
              name="search"
              onChange={updateFilter}
              placeholder={PLACEHOLDER_TEXT.caseIdStatusReviewer}
              value={filters.search}
            />
          </label>

          <label className="field">
            {COMMON_LABELS.status}
            <select name="status" onChange={updateFilter} value={filters.status}>
              <option value="">{FILTER_LABELS.allStatuses}</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.queryValue} value={option.queryValue}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            {COMMON_LABELS.assignment}
            <select name="assignment" onChange={updateFilter} value={filters.assignment}>
              <option value="">{FILTER_LABELS.allAssignments}</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </label>

          <label className="field">
            {ADMIN_CASE_TABLE_COLUMNS.reviewer}
            <select name="reviewerId" onChange={updateFilter} value={filters.reviewerId}>
              <option value="">{FILTER_LABELS.allReviewers}</option>
              {reviewers.map((reviewer) => (
                <option key={reviewer.id} value={reviewer.id}>
                  {reviewer.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="table-wrap scroll-table">
          <table>
            <thead>
              <tr>
                <th>{ADMIN_CASE_TABLE_COLUMNS.caseId}</th>
                <th>{ADMIN_CASE_TABLE_COLUMNS.status}</th>
                <th>{ADMIN_CASE_TABLE_COLUMNS.reviewer}</th>
                <th>{ADMIN_CASE_TABLE_COLUMNS.updated}</th>
                <th>{ADMIN_CASE_TABLE_COLUMNS.assign}</th>
                <th>{ADMIN_CASE_TABLE_COLUMNS.details}</th>
              </tr>
            </thead>
            <tbody>
              {safeCasePage.items.map((caseRow) => (
                <tr key={caseRow.casenumber}>
                  <td>{caseRow.casenumber}</td>
                  <td>{caseRow.status}</td>
                  <td>{caseRow.assignedReviewer?.name || 'Unassigned'}</td>
                  <td>{formatDate(caseRow.updatedAt)}</td>
                  <td>
                    <select
                      aria-label={`Assign ${caseRow.casenumber}`}
                      onChange={(event) => handleAssign(caseRow.casenumber, event.target.value)}
                      value={caseRow.assignedReviewer?.id || ''}
                    >
                      <option value="">Select reviewer</option>
                      {reviewers.map((reviewer) => (
                        <option key={reviewer.id} value={reviewer.id}>
                          {reviewer.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button onClick={() => handleSelectCase(caseRow.casenumber)} type="button">
                      {BUTTON_LABELS.view}
                    </button>
                  </td>
                </tr>
              ))}
              {safeCasePage.items.length ? null : (
                <tr>
                  <td colSpan="6">{EMPTY_STATE_TEXT.cases}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          onPageChange={(page) => {
            const nextFilters = { ...filters, page };
            setFilters(nextFilters);
            setSearchParams(buildSearchParamsFromFilters(nextFilters));
          }}
          page={safeCasePage.page}
          pageSize={PAGE_SIZE}
          totalItems={safeCasePage.total}
        />
      </section>

      {selectedCase ? (
        <section className="card stack">
          <div className="section-heading">
            <h2>{selectedCase.casenumber}</h2>
            <div className="flex items-center gap-3">
              <span className="status-pill">{selectedCase.status}</span>
              <button
                aria-label="Close case details"
                className="inline-flex h-9 w-9 items-center justify-center border border-border p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={closeSelectedCase}
                title="Close details"
                type="button"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <dl className="detail-grid">
            <div>
              <dt>{COMMON_LABELS.assignedReviewer}</dt>
              <dd>{selectedCase.assignedReviewer?.name || 'Unassigned'}</dd>
            </div>
            <div>
              <dt>Patient initials</dt>
              <dd>{selectedCase.patient?.patientinitial || '—'}</dd>
            </div>
            <div>
              <dt>Report type</dt>
              <dd>{selectedCase.safetyreport?.reporttype || '—'}</dd>
            </div>
            <div>
              <dt>Reactions</dt>
              <dd>{selectedCase.reactionCount ?? 0}</dd>
            </div>
            <div>
              <dt>Drugs</dt>
              <dd>{selectedCase.drugCount ?? 0}</dd>
            </div>
            <div>
              <dt>{COMMON_LABELS.updated}</dt>
              <dd>{formatDate(selectedCase.updatedAt)}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
