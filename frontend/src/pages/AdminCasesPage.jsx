import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { assignCase, getCaseDetails, listCases, listReviewers } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';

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

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [casePage, setCasePage] = useState({
    items: [],
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1
  });
  const [reviewers, setReviewers] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [filters, setFilters] = useState(() => getFiltersFromSearchParams(searchParams));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function loadData(nextFilters = filters) {
    setPending(true);
    setError('');

    try {
      const [caseRows, reviewerRows] = await Promise.all([
        listCases(buildCaseApiFilters(nextFilters)),
        listReviewers()
      ]);
      setCasePage(caseRows);
      setReviewers(reviewerRows);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load cases.');
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    const nextFilters = getFiltersFromSearchParams(searchParams);

    setFilters((current) => {
      if (filtersAreEqual(current, nextFilters)) {
        return current;
      }

      return nextFilters;
    });
  }, [searchParams]);

  useEffect(() => {
    loadData(filters);
  }, [filters.assignment, filters.reviewerId, filters.search, filters.status, filters.page]);

  function updateFilter(event) {
    const nextFilters = {
      ...filters,
      [event.target.name]: event.target.value,
      page: 1
    };

    setFilters(nextFilters);
    setSearchParams(buildSearchParamsFromFilters(nextFilters));
  }

  async function handleSelectCase(caseNumber) {
    setPending(true);
    setError('');

    try {
      setSelectedCase(await getCaseDetails(caseNumber));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load case details.');
    } finally {
      setPending(false);
    }
  }

  async function handleAssign(caseNumber, reviewerId) {
    if (!reviewerId) {
      return;
    }

    setPending(true);
    setError('');
    setNotice('');

    try {
      const updatedCase = await assignCase(caseNumber, reviewerId);
      setNotice(`Case ${caseNumber} assigned.`);
      setSelectedCase((current) =>
        current?.casenumber === caseNumber ? updatedCase : current
      );
      await loadData(filters);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to assign case.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack table-card">
        <div className="section-heading">
          <div>
            <h2>Case management</h2>
            <p className="helper">View submitted cases and assign them to reviewers.</p>
          </div>
          <span className="status-pill">{pending ? 'Loading' : `${casePage.total} cases`}</span>
        </div>

        {error ? <p className="error">{error}</p> : null}
        {notice ? <p className="success">{notice}</p> : null}

        <div className="filter-row">
          <label className="field">
            Search
            <input
              name="search"
              onChange={updateFilter}
              placeholder="Case ID, status, reviewer"
              value={filters.search}
            />
          </label>

          <label className="field">
            Status
            <select name="status" onChange={updateFilter} value={filters.status}>
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.queryValue} value={option.queryValue}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Assignment
            <select name="assignment" onChange={updateFilter} value={filters.assignment}>
              <option value="">All assignments</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </label>

          <label className="field">
            Reviewer
            <select name="reviewerId" onChange={updateFilter} value={filters.reviewerId}>
              <option value="">All reviewers</option>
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
                <th>Case ID</th>
                <th>Status</th>
                <th>Reviewer</th>
                <th>Updated</th>
                <th>Assign</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {casePage.items.map((caseRow) => (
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
                      View
                    </button>
                  </td>
                </tr>
              ))}
              {casePage.items.length ? null : (
                <tr>
                  <td colSpan="6">No cases found.</td>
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
          page={casePage.page}
          pageSize={PAGE_SIZE}
          totalItems={casePage.total}
        />
      </section>

      {selectedCase ? (
        <section className="card stack">
          <div className="section-heading">
            <h2>{selectedCase.casenumber}</h2>
            <span className="status-pill">{selectedCase.status}</span>
          </div>
          <dl className="detail-grid">
            <div>
              <dt>Assigned reviewer</dt>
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
              <dd>{selectedCase.reaction?.length ?? 0}</dd>
            </div>
            <div>
              <dt>Drugs</dt>
              <dd>{selectedCase.drugs?.length ?? 0}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{formatDate(selectedCase.updatedAt)}</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
