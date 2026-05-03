import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStructuredCaseExport, listReadyForMapping } from '../api/reviewerApi.js';
import TablePagination from '../components/TablePagination.jsx';

const PAGE_SIZE = 10;

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function ReviewerReadyMappingPage() {
  const [casePage, setCasePage] = useState({ items: [], page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [selectedExport, setSelectedExport] = useState(null);
  const [pending, setPending] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadCases() {
      setPending(true);
      setError('');

      try {
        const data = await listReadyForMapping({ page, limit: PAGE_SIZE });

        if (!ignore) {
          setCasePage(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Unable to load ready for mapping cases.');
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
  }, [page]);

  async function viewJson(caseNumber) {
    setError('');

    try {
      setSelectedExport(await getStructuredCaseExport(caseNumber));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to prepare structured case JSON.');
    }
  }

  return (
    <div className="stack">
      <section className="card stack table-card">
        <div className="section-heading">
          <div>
            <h2>Ready for mapping</h2>
            <p className="helper">Prepare structured case data for downstream workflow.</p>
          </div>
          <span className="status-pill">{pending ? 'Loading' : `${casePage.total} cases`}</span>
        </div>

        {error ? <p className="error">{error}</p> : null}

        <div className="table-wrap scroll-table">
          <table>
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Patient</th>
                <th>Suspect product</th>
                <th>Reaction/event</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {casePage.items.map((caseRow) => (
                <tr key={caseRow.id}>
                  <td>{caseRow.casenumber}</td>
                  <td>{caseRow.patientIdentifierSummary || '-'}</td>
                  <td>{caseRow.suspectProduct || '-'}</td>
                  <td>{caseRow.reactionSummary || '-'}</td>
                  <td>{formatDate(caseRow.updatedAt)}</td>
                  <td className="row-actions">
                    <Link to={`/reviewer/cases/${caseRow.casenumber}`}>View</Link>
                    <button onClick={() => viewJson(caseRow.casenumber)} type="button">
                      View JSON
                    </button>
                  </td>
                </tr>
              ))}
              {!pending && !casePage.items.length ? (
                <tr>
                  <td colSpan="6">No cases are ready for mapping.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <TablePagination
          onPageChange={setPage}
          page={casePage.page || page}
          pageSize={PAGE_SIZE}
          totalItems={casePage.total || 0}
        />
      </section>

      {selectedExport ? (
        <section className="card stack">
          <div className="section-heading">
            <h3>Structured case JSON</h3>
            <span className="status-pill">Not a submission</span>
          </div>
          <pre>{JSON.stringify(selectedExport, null, 2)}</pre>
        </section>
      ) : null}
    </div>
  );
}
