import { useEffect, useMemo, useState } from 'react';
import { assignCase, getCaseDetails, listCases, listReviewers } from '../api/adminApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 10;

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—';
}

export default function AdminCasesPage() {
  const [cases, setCases] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [filters, setFilters] = useState({ status: '', reviewerId: '', search: '' });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);

  const filteredCases = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    return cases.filter((caseRow) => {
      if (!search) {
        return true;
      }

      return (
        caseRow.casenumber?.toLowerCase().includes(search) ||
        caseRow.status?.toLowerCase().includes(search) ||
        caseRow.assignedReviewer?.name?.toLowerCase().includes(search)
      );
    });
  }, [cases, filters.search]);

  const pagedCases = filteredCases.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function loadData(nextFilters = filters) {
    setPending(true);
    setError('');

    try {
      const [caseRows, reviewerRows] = await Promise.all([
        listCases(nextFilters),
        listReviewers()
      ]);
      setCases(caseRows);
      setReviewers(reviewerRows);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load cases.');
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateFilter(event) {
    const nextFilters = { ...filters, [event.target.name]: event.target.value };
    setFilters(nextFilters);
    setPage(1);
    loadData(nextFilters);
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
      await loadData();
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
          <span className="status-pill">{pending ? 'Loading' : `${filteredCases.length} cases`}</span>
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
              <option value="Incomplete">Incomplete</option>
              <option value="Submitted">Submitted</option>
              <option value="Minimum valid">Minimum valid</option>
              <option value="Ready for safety review">Ready for safety review</option>
              <option value="Ready for reg mapping">Ready for reg mapping</option>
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
              {pagedCases.map((caseRow) => (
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
              {pagedCases.length ? null : (
                <tr>
                  <td colSpan="6">No cases found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          onPageChange={setPage}
          page={page}
          pageSize={PAGE_SIZE}
          totalItems={filteredCases.length}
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
