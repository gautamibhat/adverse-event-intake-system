import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listReviewerCases } from '../api/reviewerApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  'Submitted',
  'Minimum valid',
  'Ready for safety review',
  'Ready for reg mapping'
];
const QUICK_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'needs_triage', label: 'Needs Triage' },
  { value: 'minimum_valid', label: 'Minimum Valid' },
  { value: 'ready_for_safety_review', label: 'Ready for Safety Review' },
  { value: 'follow_up_pending', label: 'Follow-Up Pending' }
];

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

function getCompletionLabel(completeness = {}) {
  if (completeness.regMappingReady) return 'Consent complete';
  if (completeness.reviewReady) return 'Review ready';
  if (completeness.minValid) return 'Minimum valid';
  return 'Needs triage';
}

function getBadgeClass(value = '') {
  const normalized = value.toLowerCase();

  if (normalized.includes('high') || normalized.includes('open') || normalized.includes('triage')) {
    return 'warning';
  }

  if (normalized.includes('ready') || normalized.includes('complete')) {
    return 'success';
  }

  return '';
}

export default function ReviewerCasesPage({
  assignedOnly = false,
  title = 'Reviewer case queue',
  description = 'Review submitted adverse event cases and request follow-up.'
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [casePage, setCasePage] = useState({
    items: [],
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1
  });
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    quickFilter: searchParams.get('quickFilter') || 'all',
    page: Number(searchParams.get('page')) || 1
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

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

  useEffect(() => {
    let ignore = false;

    async function loadCases() {
      setPending(true);
      setError('');

      try {
        const data = await listReviewerCases({
          search: filters.search,
          status: filters.status,
          quickFilter: filters.quickFilter,
          assignedToMe: assignedOnly,
          page: filters.page,
          limit: PAGE_SIZE
        });

        if (!ignore) {
          setCasePage(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Unable to load reviewer cases.');
        }
      } finally {
        if (!ignore) {
          setPending(false);
        }
      }
    }

    loadCases();

    return () => {
      ignore = true;
    };
  }, [assignedOnly, filters]);

  function updateFilter(event) {
    setFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
      page: 1
    }));
  }

  return (
    <div className="stack admin-page-fill">
      <section className="card stack table-card">
        <div className="section-heading">
          <div>
            <h2>{title}</h2>
            <p className="helper">{description}</p>
          </div>
          <span className="status-pill">{pending ? 'Loading' : `${casePage.total} cases`}</span>
        </div>

        {error ? <p className="error">{error}</p> : null}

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
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="quick-filter-row" aria-label="Reviewer case quick filters">
          {QUICK_FILTERS.map((filter) => (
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

        <div className="table-wrap scroll-table">
          <table>
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Missing minimum elements</th>
                <th>Completeness</th>
                <th>Assigned reviewer</th>
                <th>Patient</th>
                <th>Suspect product</th>
                <th>Reaction/event</th>
                <th>Updated</th>
                <th>Open</th>
              </tr>
            </thead>
            <tbody>
              {casePage.items.map((caseRow) => (
                <tr key={caseRow.id}>
                  <td>{caseRow.casenumber}</td>
                  <td>
                    <span className={`status-pill ${getBadgeClass(caseRow.status)}`}>
                      {caseRow.status}
                    </span>
                  </td>
                  <td>
                    <span className={`status-pill ${getBadgeClass(caseRow.priority)}`}>
                      {caseRow.priority || 'Normal'}
                    </span>
                  </td>
                  <td>
                    {caseRow.missingMinimumValidElements?.length
                      ? caseRow.missingMinimumValidElements.join(', ')
                      : 'None'}
                  </td>
                  <td>
                    <div className="badge-list">
                      {(caseRow.completenessBadges?.length
                        ? caseRow.completenessBadges
                        : [getCompletionLabel(caseRow.completeness)]
                      ).map((badge) => (
                        <span className={`status-pill ${getBadgeClass(badge)}`} key={badge}>
                          {badge}
                        </span>
                      ))}
                      {caseRow.followUpSummary?.open ? (
                        <span className="status-pill warning">
                          Follow-up open
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td>{caseRow.assignedReviewer?.name || 'Unassigned'}</td>
                  <td>{caseRow.patientIdentifierSummary || '-'}</td>
                  <td>{caseRow.suspectProduct || '-'}</td>
                  <td>{caseRow.reactionSummary || '-'}</td>
                  <td>{formatDate(caseRow.updatedAt || caseRow.createdAt)}</td>
                  <td>
                    <Link to={`/reviewer/cases/${caseRow.casenumber}`}>View</Link>
                  </td>
                </tr>
              ))}
              {casePage.items.length ? null : (
                <tr>
                  <td colSpan="11">
                    {pending ? 'Loading cases...' : 'No submitted or reviewable cases found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          page={casePage.page}
          pageSize={PAGE_SIZE}
          totalItems={casePage.total}
        />
      </section>
    </div>
  );
}
